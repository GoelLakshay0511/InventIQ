import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Eye, EyeOff, ShieldCheck, Smartphone } from 'lucide-react';
import BrandLogo from '../shared/BrandLogo';
import AuthShowcasePanel from './AuthShowcasePanel';

const isNativeApp = () => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

/** Shared accessible form input styled with Electric Blue focus & left Lucide icon */
export function AuthInput({
  id,
  name,
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  icon: Icon,
  inputMode,
  autoComplete,
  maxLength,
  required = true,
  prefixText,
  hint,
}) {
  const [showPwd, setShowPwd] = useState(false);
  const isPwd = type === 'password';
  const resolvedType = isPwd ? (showPwd ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#041C3A]">
        {label}
      </label>
      <div className="relative flex items-center">
        {Icon && (
          <Icon
            className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          />
        )}
        {prefixText && (
          <span className="absolute left-9 text-xs font-bold text-slate-500 pr-2 border-r border-slate-200 pointer-events-none">
            {prefixText}
          </span>
        )}
        <input
          id={id}
          name={name || id}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          maxLength={maxLength}
          required={required}
          style={isPwd ? { WebkitAppearance: 'none' } : undefined}
          className={`w-full rounded-lg border border-slate-200 bg-white py-2.5 text-base sm:text-sm text-[#041C3A] placeholder-slate-400 outline-none transition focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 min-h-[44px] ${
            prefixText ? 'pl-[4.75rem]' : Icon ? 'pl-10' : 'pl-3.5'
          } ${isPwd ? 'pr-10' : 'pr-3.5'}`}
        />
        {isPwd && (
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            aria-label={showPwd ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 p-1.5 text-slate-400 hover:text-[#041C3A] rounded-md transition cursor-pointer"
          >
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

/**
 * 45/55 Desktop Split Auth Layout + Responsive Native-Friendly Mobile Layout.
 * Supports Web split layout and a dedicated compact native app header when run inside Capacitor.
 */
export default function AuthSplitLayout({
  mode = 'login', // 'login' | 'signup' | 'reset'
  heading,
  subheading,
  children,
}) {
  const native = isNativeApp();

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col lg:flex-row overflow-x-clip"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* Hide native browser password reveal buttons cleanly so our single Eye toggle renders */}
      <style>{`
        input[type="password"]::-ms-reveal,
        input[type="password"]::-ms-clear { display: none !important; }
      `}</style>

      {/* ── LEFT COLUMN (45% desktop, 100% mobile) ────────────────────────── */}
      <div
        className="w-full lg:w-[45%] relative flex flex-col justify-between min-h-[100dvh]"
        style={{
          background: 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #EEF5FF 58%, #E6F0FF 100%)',
        }}
      >
        {/* Faint Dot-Matrix Patterns (Top-Left & Bottom-Right corners) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-44 h-44 opacity-45"
          style={{
            backgroundImage: 'radial-gradient(#CBD5E1 1.4px, transparent 1.4px)',
            backgroundSize: '14px 14px',
            maskImage: 'radial-gradient(circle at top left, black 25%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(circle at top left, black 25%, transparent 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 w-44 h-44 opacity-45"
          style={{
            backgroundImage: 'radial-gradient(#CBD5E1 1.4px, transparent 1.4px)',
            backgroundSize: '14px 14px',
            maskImage: 'radial-gradient(circle at bottom right, black 25%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(circle at bottom right, black 25%, transparent 75%)',
          }}
        />

        {/* Dedicated Native Mobile App Header Banner (shown on Capacitor Android/iOS) */}
        {native ? (
          <div className="bg-gradient-to-br from-[#021D3A] via-[#042D5C] to-[#007AFF] text-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-10 rounded-b-[28px] shadow-md text-center relative z-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold mb-3">
              <Smartphone className="w-3.5 h-3.5 text-sky-200" />
              <span>InventIQ Mobile App</span>
            </div>
            <div className="flex items-center justify-center gap-2.5">
              <BrandLogo size={42} className="shadow-md" />
              <div className="text-left">
                <p className="font-heading text-xl font-extrabold leading-none">InventIQ</p>
                <p className="text-xs text-sky-200 mt-0.5">Kirana Reorder &amp; Inventory Forecaster</p>
              </div>
            </div>
          </div>
        ) : (
          /* Standard Responsive Header (Desktop & Mobile Browser) */
          <div className="relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))] px-5 sm:px-8 text-center">
            <Link to="/" className="inline-flex flex-col items-center group">
              <BrandLogo
                size={52}
                className="mb-2.5 shadow-lg shadow-blue-500/20 rounded-[14px] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2"
              />
              <span className="font-heading text-2xl font-extrabold text-[#041C3A] tracking-tight leading-tight">
                InventIQ
              </span>
              <span className="text-xs sm:text-sm font-medium text-[#007AFF] mt-0.5">
                Kirana Reorder &amp; Inventory Forecaster
              </span>
            </Link>
          </div>
        )}

        {/* Floating White Auth Card */}
        <div
          className={`relative z-10 w-full px-4 sm:px-6 ${
            native ? '-mt-6 mb-4' : 'my-5'
          }`}
        >
          <div className="max-w-md w-full mx-auto bg-white rounded-2xl shadow-[0_20px_50px_rgba(2,29,58,0.08)] border border-slate-100 p-6 sm:p-7">
            {/* Compact Top Mode Switcher Pill for Login <-> Sign Up */}
            {(mode === 'login' || mode === 'signup') && (
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F2F7FF] border border-slate-100 mb-5">
                <Link
                  to="/login"
                  className={`text-center py-1.5 rounded-lg text-xs font-bold transition ${
                    mode === 'login'
                      ? 'bg-white text-[#041C3A] shadow-xs'
                      : 'text-slate-500 hover:text-[#041C3A]'
                  }`}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className={`text-center py-1.5 rounded-lg text-xs font-bold transition ${
                    mode === 'signup'
                      ? 'bg-white text-[#041C3A] shadow-xs'
                      : 'text-slate-500 hover:text-[#041C3A]'
                  }`}
                >
                  Sign Up
                </Link>
              </div>
            )}

            <div className="text-center mb-5">
              <h1 className="font-heading text-xl font-bold text-[#041C3A] tracking-tight">
                {heading}
              </h1>
              {subheading && (
                <p className="text-xs text-slate-500 mt-1">{subheading}</p>
              )}
            </div>

            {children}
          </div>

          {/* Mobile-only compact capability highlights so phone users get key highlights without clutter */}
          <div className="lg:hidden max-w-md mx-auto mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-[#041C3A]/80">
            <span className="px-2.5 py-1 rounded-full bg-white/80 border border-slate-200/80">
              60s Quick-Tap Sales
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/80 border border-slate-200/80">
              Bill OCR &amp; Expiry Alerts
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/80 border border-slate-200/80">
              1-Click WhatsApp Reorder
            </span>
          </div>
        </div>

        {/* Bottom Trust Line & Copyright */}
        <footer className="relative z-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] px-5 text-center space-y-1.5">
          <div className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#007AFF] shrink-0" />
            <span>Secure. Reliable. Built for Indian Kiranas.</span>
          </div>
          <div className="flex items-center justify-center gap-3 text-xs text-slate-400">
            <span>© 2026 InventIQ. All rights reserved.</span>
            <span>·</span>
            <Link to="/" className="hover:text-[#007AFF] transition">
              Home
            </Link>
          </div>
        </footer>
      </div>

      {/* ── RIGHT COLUMN (55% desktop, hidden on mobile) ───────────────────── */}
      <AuthShowcasePanel />
    </div>
  );
}
