import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Loader2, Lock, Phone } from 'lucide-react';
import apiClient from '../api/client';
import useAuthStore from '../store/authStore';
import AuthSplitLayout, { AuthInput } from '../components/auth/AuthSplitLayout';

/** Keep only a 10-digit Indian mobile number, stripping optional +91 / 0 prefix if pasted. */
function normalizeIndianPhone(input) {
  let digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedPhone = phone.trim();

    if (!cleanedPhone) {
      toast.error('Please enter your 10-digit Indian mobile number.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      toast.error('Please enter a valid 10-digit Indian mobile number (starts with 6–9).');
      return;
    }
    if (!password) {
      toast.error('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', {
        phone: cleanedPhone,
        password,
      });
      const payload = res.data?.data || res.data;
      if (!payload?.accessToken) {
        throw new Error(res.data?.message || 'Login failed: missing access token');
      }
      setAuth(payload.user, payload.accessToken, rememberMe);
      toast.success(`Welcome back, ${payload.user?.name || 'Shopkeeper'}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          'Invalid credentials. Please check your phone number and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="login"
      heading="Welcome Back"
      subheading="Sign in with your Indian mobile number"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthInput
          id="phone"
          label="Indian Mobile Number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="98765 43210"
          icon={Phone}
          prefixText="+91"
          maxLength={10}
          value={phone}
          onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
        />

        <AuthInput
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          icon={Lock}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="flex items-center justify-between pt-0.5 text-xs">
          <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded accent-[#007AFF] cursor-pointer"
            />
            <span>Remember Me</span>
          </label>
          <Link
            to="/forgot-password"
            className="font-semibold text-[#007AFF] hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#007AFF] hover:bg-[#0062CC] disabled:opacity-65 disabled:cursor-not-allowed text-white font-bold text-sm py-3 shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 cursor-pointer min-h-[46px]"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <span>Login</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
        New store owner?{' '}
        <Link to="/register" className="font-bold text-[#007AFF] hover:underline">
          Create free account
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
