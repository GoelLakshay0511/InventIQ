import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
} from 'lucide-react';
import apiClient from '../api/client';
import AuthSplitLayout, { AuthInput } from '../components/auth/AuthSplitLayout';

function useCountdown(initial = 0) {
  const [remaining, setRemaining] = useState(initial);
  const reset = useCallback((s = 60) => setRemaining(s), []);
  useEffect(() => {
    if (remaining <= 0) return;
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining]);
  return { remaining, reset };
}

function OtpSixBoxes({ value, onChange }) {
  const refs = useRef([]);

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = value.slice(0, idx) + value.slice(idx + 1);
      onChange(next);
      if (idx > 0) refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      refs.current[idx + 1]?.focus();
    }
  };

  const handleInput = (idx, e) => {
    const ch = e.target.value.replace(/\D/g, '').slice(-1);
    if (!ch) return;
    const arr = value.padEnd(6, ' ').split('');
    arr[idx] = ch;
    const next = arr.join('').trimEnd().slice(0, 6);
    onChange(next);
    if (idx < 5) setTimeout(() => refs.current[idx + 1]?.focus(), 0);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    onChange(pasted);
    setTimeout(() => refs.current[Math.min(pasted.length, 5)]?.focus(), 0);
  };

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5">
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const filled = value.length > i;
        return (
          <input
            key={i}
            ref={(el) => (refs.current[i] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={filled ? value[i] : ''}
            onChange={(e) => handleInput(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            aria-label={`Reset OTP digit ${i + 1}`}
            className={`w-10 h-12 sm:w-12 sm:h-13 text-center text-lg font-extrabold rounded-xl border-2 outline-none transition ${
              filled
                ? 'border-[#007AFF] bg-[#F2F7FF] text-[#041C3A]'
                : 'border-slate-200 bg-slate-50 text-[#041C3A] focus:border-[#007AFF] focus:bg-white'
            }`}
          />
        );
      })}
    </div>
  );
}

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [needsEmail, setNeedsEmail] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState('');

  const [otp, setOtp] = useState('');
  const { remaining: countdown, reset: resetCountdown } = useCountdown(0);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (needsEmail && (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/forgot-password', {
        phone,
        ...(needsEmail && email.trim() ? { email: email.trim() } : {}),
      });
      const data = res.data?.data || res.data;
      setMaskedEmail(data?.maskedEmail || email || '');
      toast.success('Reset code sent to your email!');
      setOtp('');
      resetCountdown(60);
      setStep(2);
    } catch (err) {
      const body = err.response?.data;
      if (body?.needsEmail) {
        setNeedsEmail(true);
        toast.error(body.message || 'Please provide your recovery email to continue.');
      } else {
        toast.error(body?.message || 'Unable to send recovery code. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/forgot-password', {
        phone,
        ...(email.trim() ? { email: email.trim() } : {}),
      });
      const data = res.data?.data || res.data;
      setMaskedEmail(data?.maskedEmail || maskedEmail);
      toast.success('New reset code sent!');
      setOtp('');
      resetCountdown(60);
    } catch (err) {
      const body = err.response?.data;
      toast.error(body?.message || 'Please wait before requesting another code.');
      if (body?.waitSeconds) resetCountdown(body.waitSeconds);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCodeStep = (e) => {
    e.preventDefault();
    if (otp.length < 6) {
      toast.error('Please enter all 6 digits.');
      return;
    }
    setStep(3);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/auth/reset-password', { phone, otp, newPassword });
      toast.success('Password updated! Sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      const body = err.response?.data;
      toast.error(body?.message || 'Reset failed. Please verify your code.');
      if (err.response?.status === 400 || err.response?.status === 429) {
        setStep(2);
      }
    } finally {
      setLoading(false);
    }
  };

  const headings = {
    1: { title: 'Forgot Password?', sub: 'Enter your registered store phone to recover access' },
    2: { title: 'Check Your Inbox', sub: `Enter the 6-digit code sent to ${maskedEmail || 'your email'}` },
    3: { title: 'Set New Password', sub: 'Create a strong new password for your store' },
  };

  return (
    <AuthSplitLayout
      mode="reset"
      heading={headings[step].title}
      subheading={headings[step].sub}
    >
      {/* Compact 3-Step Indicator */}
      <div className="flex items-center justify-center gap-2 mb-5">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center transition ${
                step >= s ? 'bg-[#007AFF] text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {s}
            </div>
            {s < 3 && (
              <div className={`w-7 h-0.5 rounded-full ${step > s ? 'bg-[#007AFF]' : 'bg-slate-200'}`} />
            )}
          </div>
        ))}
      </div>

      {step === 1 && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <AuthInput
            id="phone"
            label="Registered Mobile Number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="98765 43210"
            icon={Phone}
            prefixText="+91"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
          />

          {needsEmail && (
            <div className="space-y-3">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This older account has no email saved yet. Enter an email below to receive your
                  code and save it for future recovery.
                </span>
              </div>
              <AuthInput
                id="email"
                label="Recovery Email Address"
                type="email"
                autoComplete="email"
                placeholder="owner@store.com"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#007AFF] hover:bg-[#0062CC] disabled:opacity-65 text-white font-bold text-sm py-3 shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sending Code...</span>
              </>
            ) : (
              <>
                <Mail className="w-4 h-4" />
                <span>Send Reset Code</span>
              </>
            )}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyCodeStep} className="space-y-4">
          <div className="space-y-2 text-center">
            <OtpSixBoxes value={otp} onChange={setOtp} />
          </div>

          <div className="text-center text-xs text-slate-500">
            Didn&apos;t receive it?{' '}
            <button
              type="button"
              disabled={countdown > 0 || loading}
              onClick={handleResend}
              className={`font-bold ${
                countdown > 0
                  ? 'text-slate-400 cursor-not-allowed'
                  : 'text-[#007AFF] hover:underline cursor-pointer'
              }`}
            >
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
            </button>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtp('');
              }}
              className="px-4 py-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#041C3A] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <button
              type="submit"
              disabled={otp.length < 6}
              className="flex-1 rounded-lg bg-[#007AFF] hover:bg-[#0062CC] disabled:opacity-60 text-white font-bold text-sm py-3 shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Verify Code</span>
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <AuthInput
            id="newPassword"
            label="New Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            icon={Lock}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />

          <AuthInput
            id="confirmPassword"
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            icon={KeyRound}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          {confirmPassword.length > 0 && (
            <p
              className={`text-xs font-semibold ${
                newPassword === confirmPassword ? 'text-[#007AFF]' : 'text-rose-500'
              }`}
            >
              {newPassword === confirmPassword ? '✓ Passwords match' : 'Passwords do not match'}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || newPassword !== confirmPassword || newPassword.length < 6}
            className="w-full rounded-lg bg-[#007AFF] hover:bg-[#0062CC] disabled:opacity-60 text-white font-bold text-sm py-3 shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Updating Password...</span>
              </>
            ) : (
              <span>Reset Password &amp; Login</span>
            )}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-slate-500">
        Remember your password?{' '}
        <Link to="/login" className="font-bold text-[#007AFF] hover:underline">
          Back to Login
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
