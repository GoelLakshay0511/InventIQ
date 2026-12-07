/**
 * Email Service — sends transactional OTP & password-reset emails.
 *
 * RENDER / CLOUD HOSTING NOTE:
 *   Render Free Tier blocks outbound SMTP ports (25, 465, 587). Direct Gmail SMTP
 *   via Nodemailer works locally but times out on Render Free Tier.
 *   To work reliably on Render Free Tier, configure ANY HTTPS (port 443) provider below:
 *     1. Brevo HTTP API   → set BREVO_API_KEY (+ EMAIL_FROM / BREVO_SENDER_EMAIL)
 *     2. Gmail Webhook    → set GMAIL_WEBHOOK_URL (Google Apps Script Web App)
 *     3. Resend HTTP API  → set RESEND_API_KEY (+ EMAIL_FROM)
 *     4. SMTP (Local/Paid)→ set SMTP_USER + SMTP_PASS (+ optional SMTP_HOST/PORT)
 *
 * DEVELOPMENT FALLBACK:
 *   When NODE_ENV !== 'production' and no provider is configured, OTPs print to console.
 */

const nodemailer = require('nodemailer');

const REQUEST_TIMEOUT_MS = 15000;

/**
 * Parse a "Display Name <email@domain>" or plain email string into parts.
 * @param {string} [raw]
 */
function parseAddress(raw) {
  if (!raw || typeof raw !== 'string') return { name: '', email: '' };
  const trimmed = raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  const match = trimmed.match(/^(?:"?([^"]*?)"?\s*)?<([^>]+@[^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || '').trim(),
      email: match[2].trim(),
    };
  }
  if (trimmed.includes('@')) {
    return { name: '', email: trimmed };
  }
  return { name: trimmed, email: '' };
}

/** Resolve sender identity across HTTPS APIs and SMTP. */
function resolveSender() {
  const fromParsed = parseAddress(process.env.EMAIL_FROM);
  const email =
    process.env.BREVO_SENDER_EMAIL?.trim() ||
    fromParsed.email ||
    process.env.SMTP_USER?.trim() ||
    '';
  const name =
    process.env.BREVO_SENDER_NAME?.trim() ||
    fromParsed.name ||
    'InventIQ';
  const formatted = email ? `"${name.replace(/"/g, '')}" <${email}>` : '';
  return { name, email, formatted };
}

/** Determine which email transport is active (HTTPS APIs take precedence over SMTP). */
function getActiveProvider() {
  if (process.env.BREVO_API_KEY?.trim()) return 'brevo';
  if (process.env.GMAIL_WEBHOOK_URL?.trim()) return 'gmail-webhook';
  if (process.env.RESEND_API_KEY?.trim()) return 'resend';
  if (process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) return 'smtp';
  return 'none';
}

/** Backwards-compatible check: returns true if ANY real delivery transport is configured. */
function isSMTPConfigured() {
  return getActiveProvider() !== 'none';
}

/** Lazy-init reusable Nodemailer SMTP transporter. */
let _transporter = null;
function getTransporter() {
  if (_transporter) return _transporter;

  _transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for port 465, false for 587
    family: 4, // Force IPv4 to avoid ENETUNREACH on IPv6-disabled hosts
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: process.env.SMTP_USER?.trim(),
      pass: process.env.SMTP_PASS?.replace(/\s+/g, ''),
    },
  });

  return _transporter;
}

/** Create a structured service error with HTTP statusCode. */
function emailError(message, statusCode = 502) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/** Send transactional email over HTTPS (Port 443) via Brevo REST API v3. */
async function sendViaBrevo({ to, subject, text, html, sender }) {
  if (!sender.email) {
    throw emailError(
      'BREVO_SENDER_EMAIL (or EMAIL_FROM / SMTP_USER) must be set to your verified Brevo sender email.',
      503
    );
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY.trim(),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: sender.name, email: sender.email },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const bodyText = await res.text();
  let parsed = {};
  try {
    parsed = bodyText ? JSON.parse(bodyText) : {};
  } catch {
    parsed = { raw: bodyText };
  }

  if (!res.ok) {
    console.error('❌ [EmailService][Brevo] API error:', res.status, parsed);
    throw emailError(
      parsed.message || `Brevo email API failed with status ${res.status}`,
      502
    );
  }

  return { messageId: parsed.messageId || 'brevo-sent', previewUrl: null };
}

/** Send transactional email over HTTPS (Port 443) via Google Apps Script Gmail Webhook. */
async function sendViaGmailWebhook({ to, subject, text, html, sender }) {
  const webhookUrl = process.env.GMAIL_WEBHOOK_URL.trim();
  const payload = {
    to,
    subject,
    text,
    html,
    senderName: sender.name,
  };
  if (process.env.GMAIL_WEBHOOK_SECRET?.trim()) {
    payload.secret = process.env.GMAIL_WEBHOOK_SECRET.trim();
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    redirect: 'follow',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const rawText = await res.text();
  let parsed = null;
  try {
    parsed = rawText ? JSON.parse(rawText) : null;
  } catch {
    // Non-JSON usually means Apps Script Web App access is not set to "Anyone" (returned HTML login page)
    console.error('❌ [EmailService][GmailWebhook] Unexpected non-JSON response:', res.status, rawText.slice(0, 200));
    throw emailError(
      'Gmail webhook did not return JSON. Ensure the Google Apps Script Web App is deployed with access set to "Anyone".',
      502
    );
  }

  if (!res.ok || (parsed && parsed.ok === false) || parsed?.status === 'error') {
    console.error('❌ [EmailService][GmailWebhook] Send error:', res.status, parsed);
    throw emailError(
      parsed?.error || parsed?.message || `Gmail webhook failed with status ${res.status}`,
      502
    );
  }

  return { messageId: parsed?.messageId || 'gmail-webhook', previewUrl: null };
}

/** Send transactional email over HTTPS (Port 443) via Resend API. */
async function sendViaResend({ to, subject, text, html, sender }) {
  const from = sender.formatted || 'InventIQ <onboarding@resend.dev>';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const parsed = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('❌ [EmailService][Resend] API error:', res.status, parsed);
    throw emailError(parsed.message || `Resend email API failed with status ${res.status}`, 502);
  }

  return { messageId: parsed.id || 'resend-sent', previewUrl: null };
}

/** Send email via Nodemailer SMTP (local dev / paid servers allowing ports 465/587). */
async function sendViaSmtp({ to, subject, text, html, sender }) {
  const transporter = getTransporter();
  try {
    const info = await transporter.sendMail({
      from: sender.formatted || `"InventIQ" <${process.env.SMTP_USER.trim()}>`,
      to,
      subject,
      text,
      html,
    });
    return { messageId: info.messageId, previewUrl: null };
  } catch (err) {
    const netCodes = new Set(['ETIMEDOUT', 'ESOCKET', 'ECONNREFUSED', 'ECONNRESET', 'ENETUNREACH', 'EHOSTUNREACH']);
    if (netCodes.has(err.code) || /timeout/i.test(err.message)) {
      console.error(
        `❌ [EmailService][SMTP] Connection failed (${err.code || err.message}). ` +
          'Render Free Tier blocks outbound SMTP ports 25/465/587 — set BREVO_API_KEY or GMAIL_WEBHOOK_URL (HTTPS port 443) in environment variables.'
      );
      throw emailError(
        'Unable to connect to SMTP email server from host. Please try again later or contact support.',
        503
      );
    }
    console.error('❌ [EmailService][SMTP] Send failed:', err.message);
    throw emailError(err.message || 'Failed to send email via SMTP', 502);
  }
}

/**
 * Dispatch an email using the highest-priority configured provider.
 */
async function dispatchEmail({ to, subject, text, html, devBannerTitle, otp, devMetaLabel }) {
  const provider = getActiveProvider();
  const sender = resolveSender();

  if (provider === 'none') {
    const allowConsoleFallback =
      process.env.NODE_ENV !== 'production' || process.env.ALLOW_CONSOLE_EMAIL_FALLBACK === 'true';

    if (!allowConsoleFallback) {
      console.error(
        '❌ [EmailService] Email NOT sent — no email provider is configured in production. ' +
          'Set BREVO_API_KEY, GMAIL_WEBHOOK_URL, RESEND_API_KEY, or SMTP credentials in your host Environment Variables.'
      );
      throw emailError('Email delivery service is not configured on the server.', 503);
    }

    console.log('\n' + '═'.repeat(60));
    console.log(`  ${devBannerTitle}  (Dev Mode — no email provider set)`);
    console.log('═'.repeat(60));
    console.log(`  To      : ${to}`);
    if (devMetaLabel) console.log(`  ${devMetaLabel}`);
    console.log(`  OTP Code: \x1b[32m\x1b[1m ${otp} \x1b[0m`);
    console.log('  Expires : 10 minutes from now');
    console.log('═'.repeat(60) + '\n');
    return { messageId: 'console-fallback', previewUrl: null, provider: 'console' };
  }

  let result;
  if (provider === 'brevo') {
    result = await sendViaBrevo({ to, subject, text, html, sender });
  } else if (provider === 'gmail-webhook') {
    result = await sendViaGmailWebhook({ to, subject, text, html, sender });
  } else if (provider === 'resend') {
    result = await sendViaResend({ to, subject, text, html, sender });
  } else {
    result = await sendViaSmtp({ to, subject, text, html, sender });
  }

  console.log(`📧 Email sent via [${provider}] to ${to} [messageId: ${result.messageId}]`);
  return { ...result, provider };
}

/**
 * Build the HTML body for the OTP email.
 */
function buildOtpEmailHtml(otp, storeName) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your InventIQ account</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:'Segoe UI',system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">

        <!-- Header accent bar -->
        <tr><td style="height:4px;background:linear-gradient(90deg,#16a34a,#4ade80,#34d399);"></td></tr>

        <!-- Logo + heading -->
        <tr><td style="padding:36px 40px 20px;text-align:center;">
          <div style="width:56px;height:56px;background:linear-gradient(135deg,#15803d,#22c55e);border-radius:14px;display:inline-flex;align-items:center;justify-content:center;font-size:28px;margin-bottom:16px;">📦</div>
          <h1 style="margin:0;font-size:22px;font-weight:800;color:#111827;letter-spacing:-0.02em;">Verify your email</h1>
          <p style="margin:8px 0 0;font-size:14px;color:#6b7280;">
            ${storeName ? `Welcome, ${storeName}! ` : ''}Use the code below to complete your InventIQ registration.
          </p>
        </td></tr>

        <!-- OTP box -->
        <tr><td style="padding:8px 40px 32px;text-align:center;">
          <div style="display:inline-block;background:#f0fdf4;border:2px solid #bbf7d0;border-radius:12px;padding:20px 36px;margin:8px 0;">
            <p style="margin:0 0 4px;font-size:12px;font-weight:600;color:#16a34a;letter-spacing:0.08em;text-transform:uppercase;">Your verification code</p>
            <p style="margin:0;font-size:40px;font-weight:800;color:#14532d;letter-spacing:0.25em;font-family:'Courier New',monospace;">${otp}</p>
          </div>
          <p style="margin:16px 0 0;font-size:13px;color:#9ca3af;">This code expires in <strong>10 minutes</strong>.</p>
        </td></tr>

        <!-- Warning -->
        <tr><td style="padding:0 40px 32px;">
          <div style="background:#fefce8;border:1px solid #fde68a;border-radius:10px;padding:14px 18px;">
            <p style="margin:0;font-size:12.5px;color:#92400e;">
              🔒 <strong>Never share this code.</strong> InventIQ will never ask for it over phone or chat. If you didn't request this, ignore this email.
            </p>
          </div>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:20px 40px;text-align:center;">
          <p style="margin:0;font-size:12px;color:#9ca3af;">
            © 2026 InventIQ Technologies Inc. · All rights reserved
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Send a 6-digit OTP verification email.
 *
 * @param {string} toEmail    - Recipient email address
 * @param {string} otp        - Plain-text OTP (6 digits)
 * @param {string} [storeName]- Optional store name for personalisation
 */
async function sendOtpEmail(toEmail, otp, storeName = '') {
  return dispatchEmail({
    to: toEmail,
    subject: `${otp} is your InventIQ verification code`,
    text: `Your InventIQ verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not request this, please ignore this email.`,
    html: buildOtpEmailHtml(otp, storeName),
    devBannerTitle: '📧  EMAIL VERIFICATION OTP',
    devMetaLabel: `Store   : ${storeName || 'N/A'}`,
    otp,
  });
}

/**
 * Build the HTML body for the password reset OTP email.
 */
function buildPasswordResetEmailHtml(otp, userName) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your InventIQ password</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:'Segoe UI',system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">

        <!-- Header accent bar -->
        <tr><td style="height:4px;background:linear-gradient(90deg,#16a34a,#4ade80,#34d399);"></td></tr>

        <!-- Logo + heading -->
        <tr><td style="padding:36px 40px 20px;text-align:center;">
          <div style="width:56px;height:56px;background:linear-gradient(135deg,#15803d,#22c55e);border-radius:14px;display:inline-flex;align-items:center;justify-content:center;font-size:28px;margin-bottom:16px;">📦</div>
          <h1 style="margin:0;font-size:22px;font-weight:800;color:#111827;letter-spacing:-0.02em;">Reset your password</h1>
          <p style="margin:8px 0 0;font-size:14px;color:#6b7280;">
            ${userName ? `Hi ${userName}, ` : ''}use the code below to reset your InventIQ account password.
          </p>
        </td></tr>

        <!-- OTP box -->
        <tr><td style="padding:8px 40px 32px;text-align:center;">
          <div style="display:inline-block;background:#fef2f2;border:2px solid #fecaca;border-radius:12px;padding:20px 36px;margin:8px 0;">
            <p style="margin:0 0 4px;font-size:12px;font-weight:600;color:#dc2626;letter-spacing:0.08em;text-transform:uppercase;">Password reset code</p>
            <p style="margin:0;font-size:40px;font-weight:800;color:#7f1d1d;letter-spacing:0.25em;font-family:'Courier New',monospace;">${otp}</p>
          </div>
          <p style="margin:16px 0 0;font-size:13px;color:#9ca3af;">This code expires in <strong>10 minutes</strong>.</p>
        </td></tr>

        <!-- Warning -->
        <tr><td style="padding:0 40px 32px;">
          <div style="background:#fefce8;border:1px solid #fde68a;border-radius:10px;padding:14px 18px;">
            <p style="margin:0;font-size:12.5px;color:#92400e;">
              🔒 <strong>Never share this code.</strong> If you did not request a password reset, your account may be at risk — change your password immediately.
            </p>
          </div>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:20px 40px;text-align:center;">
          <p style="margin:0;font-size:12px;color:#9ca3af;">
            © 2026 InventIQ Technologies Inc. · All rights reserved
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Send a password reset OTP email.
 *
 * @param {string} toEmail  - Recipient email address
 * @param {string} otp      - Plain-text OTP (6 digits)
 * @param {string} [userName] - Optional user name for personalisation
 */
async function sendPasswordResetEmail(toEmail, otp, userName = '') {
  return dispatchEmail({
    to: toEmail,
    subject: `${otp} — InventIQ password reset code`,
    text: `Your InventIQ password reset code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not request a password reset, please ignore this email.`,
    html: buildPasswordResetEmailHtml(otp, userName),
    devBannerTitle: '🔑  PASSWORD RESET OTP',
    devMetaLabel: `User    : ${userName || 'N/A'}`,
    otp,
  });
}

module.exports = {
  sendOtpEmail,
  sendPasswordResetEmail,
  isSMTPConfigured,
  getActiveProvider,
};
