import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Store,
  User,
} from 'lucide-react';
import apiClient from '../api/client';
import useAuthStore from '../store/authStore';
import AuthSplitLayout, { AuthInput } from '../components/auth/AuthSplitLayout';

function normalizeIndianPhone(input) {
  let digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  return digits.slice(0, 10);
}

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

function PasswordStrengthBar({ password }) {
  if (!password) return null;
  const len = password.length;
  const score = len >= 10 ? 4 : len >= 8 ? 3 : len >= 6 ? 2 : 1;
  const colors = ['', 'bg-rose-500', 'bg-amber-500', 'bg-sky-500', 'bg-[#007AFF]'];
  const labels = ['', 'Too short', 'Good', 'Strong', 'Very strong'];
  return (
    <div className="flex items-center gap-2 pt-0.5">
      <div className="flex-1 grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((lvl) => (
          <div
            key={lvl}
            className={`h-1 rounded-full transition-colors ${
              lvl <= score ? colors[score] : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
        {labels[score]}
      </span>
    </div>
  );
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
            aria-label={`OTP digit ${i + 1}`}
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

const INITIAL_FORM = {
  name: '',
  storeName: '',
  phone: '',
  pincode: '',
  email: '',
  password: '',
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [form, setForm] = useState(INITIAL_FORM);
  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const { remaining: countdown, reset: resetCountdown } = useCountdown(0);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      setForm((p) => ({ ...p, phone: normalizeIndianPhone(value) }));
    } else if (name === 'pincode') {
      setForm((p) => ({ ...p, pincode: value.replace(/\D/g, '').slice(0, 6) }));
    } else {
      setForm((p) => ({ ...p, [name]: value }));
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Please enter your full name.');
      return;
    }
    if (!form.storeName.trim()) {
      toast.error('Please enter your kirana or store name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (form.pincode && !/^\d{6}$/.test(form.pincode)) {
      toast.error('Shop pincode must be 6 digits.');
      return;
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/auth/send-otp', {
        email: form.email.trim(),
        phone: form.phone,
        storeName: form.storeName.trim(),
      });
      toast.success(`Verification code sent to ${form.email.trim()}!`);
      setOtp('');
      resetCountdown(60);
      setStep('otp');
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to send verification code. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setLoading(true);
    try {
      await apiClient.post('/auth/resend-otp', {
        email: form.email.trim(),
        storeName: form.storeName.trim(),
      });
      toast.success('A new verification code has been sent.');
      setOtp('');
      resetCountdown(60);
    } catch (err) {
      const wait = err.response?.data?.waitSeconds;
      toast.error(err.response?.data?.message || 'Please wait before requesting another code.');
      if (wait) resetCountdown(wait);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    if (otp.length < 6) {
      toast.error('Please enter all 6 digits of your verification code.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/verify-otp-register', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        storeName: form.storeName.trim(),
        pincode: form.pincode || undefined,
        password: form.password,
        otp: otp.trim(),
      });
      const payload = res.data?.data || res.data;
      if (!payload?.accessToken) {
        throw new Error('Account created, please sign in.');
      }
      setAuth(payload.user, payload.accessToken, true);
      toast.success(`Welcome to InventIQ, ${payload.user?.name || 'Shopkeeper'}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || 'Verification failed. Please check the code.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="signup"
      heading={step === 'otp' ? 'Verify Your Email' : 'Create Store Account'}
      subheading={
        step === 'otp'
          ? `Enter the 6-digit code sent to ${form.email}`
          : 'Start preventing stockouts & dead stock in 60 seconds'
      }
    >
      {step === 'details' ? (
        <>
          <form onSubmit={handleSendOtp} className="space-y-3">
            <AuthInput
              id="name"
              label="Owner Full Name"
              placeholder="e.g. Sunil Gupta"
              icon={User}
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
            />

            <AuthInput
              id="storeName"
              label="Kirana / Store Name"
              placeholder="e.g. Om Sai Kirana Store"
              icon={Store}
              value={form.storeName}
              onChange={handleChange}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AuthInput
                id="phone"
                label="Phone (WhatsApp)"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="98765 43210"
                icon={Phone}
                prefixText="+91"
                maxLength={10}
                value={form.phone}
                onChange={handleChange}
              />

              <AuthInput
                id="pincode"
                label="Shop Pincode"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 110085"
                icon={MapPin}
                maxLength={6}
                required={false}
                value={form.pincode}
                onChange={handleChange}
              />
            </div>

            <AuthInput
              id="email"
              label="Email Address"
              type="email"
              autoComplete="email"
              placeholder="owner@store.com"
              icon={Mail}
              value={form.email}
              onChange={handleChange}
            />

            <div>
              <AuthInput
                id="password"
                label="Password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                icon={Lock}
                value={form.password}
                onChange={handleChange}
              />
              <PasswordStrengthBar password={form.password} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-1 rounded-lg bg-[#007AFF] hover:bg-[#0062CC] disabled:opacity-65 disabled:cursor-not-allowed text-white font-bold text-sm py-3 shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 cursor-pointer min-h-[46px]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Verification OTP...</span>
                </>
              ) : (
                <>
                  <span>Create Free Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Already have a store account?{' '}
            <Link to="/login" className="font-bold text-[#007AFF] hover:underline">
              Login
            </Link>
          </p>
        </>
      ) : (
        <form onSubmit={handleVerifyAndRegister} className="space-y-4">
          <div className="rounded-xl bg-[#F2F7FF] border border-blue-100 p-3 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-bold text-[#041C3A] truncate">{form.storeName}</p>
              <p className="text-slate-500 truncate">
                +91 {form.phone} · {form.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep('details')}
              className="text-[#007AFF] font-bold hover:underline shrink-0 cursor-pointer"
            >
              Edit
            </button>
          </div>

          <div className="space-y-2 text-center">
            <label className="block text-xs font-semibold text-[#041C3A]">
              Enter 6-Digit Email Verification Code
            </label>
            <OtpSixBoxes value={otp} onChange={setOtp} />
          </div>

          <div className="text-center text-xs text-slate-500">
            Didn&apos;t receive the code?{' '}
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
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
            </button>
          </div>

          {import.meta.env.DEV && (
            <div className="rounded-xl bg-[#FAF8F4] border border-amber-200 px-3 py-2 text-[11px] text-amber-800">
              Development mode: if SMTP isn&apos;t set, check the backend terminal for the OTP.
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('details');
                setOtp('');
              }}
              className="px-4 py-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#041C3A] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <button
              type="submit"
              disabled={loading || otp.length < 6}
              className="flex-1 rounded-lg bg-[#007AFF] hover:bg-[#0062CC] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm py-3 shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verify &amp; Create Account</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </AuthSplitLayout>
  );
}
