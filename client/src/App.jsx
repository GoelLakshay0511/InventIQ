import { Routes, Route, Navigate, Outlet, Link } from 'react-router-dom';
import { PackageSearch, ArrowLeft, Headphones } from 'lucide-react';

import ProtectedRoute from './components/shared/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import useAuthStore from './store/authStore';

// Page imports — code-split automatically by Vite
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import DashboardPage from './pages/DashboardPage';
import QuickTapPage from './pages/QuickTapPage';
import ProductsPage from './pages/ProductsPage';
import BillOcrPage from './pages/BillOcrPage';
import ReorderPage from './pages/ReorderPage';
import DistributorsPage from './pages/DistributorsPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import GuidePage from './pages/GuidePage';
import FaqPage from './pages/FaqPage';
import HelpCenterPage from './pages/HelpCenterPage';

/** D-inventy styled 404 page */
function NotFound() {
  const isLoggedIn = useAuthStore((s) => Boolean(s.accessToken));

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-lg max-w-md w-full p-7 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#EEF5FF] text-[#007AFF] mx-auto flex items-center justify-center">
          <PackageSearch size={28} />
        </div>
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#EEF5FF] text-[#007AFF]">
          404 Error
        </span>
        <h1 className="text-2xl font-extrabold text-[#041C3A] font-heading">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-500 leading-relaxed">
          The InventIQ page you requested doesn&apos;t exist or may have moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <Link
            to={isLoggedIn ? '/dashboard' : '/'}
            className="btn-primary flex-1 text-xs sm:text-sm py-2.5"
          >
            <ArrowLeft size={15} />
            <span>{isLoggedIn ? 'Back to Dashboard' : 'Back to Home'}</span>
          </Link>
          <Link
            to="/help"
            className="btn-outline flex-1 text-xs sm:text-sm py-2.5"
          >
            <Headphones size={15} />
            <span>Help Center</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Wraps support pages with AppLayout when logged in, or direct outlet (PublicPageShell) when logged out */
function OptionalAuthShell() {
  const isLoggedIn = useAuthStore((s) => Boolean(s.accessToken));
  return isLoggedIn ? <AppLayout /> : <Outlet />;
}

/** Auth redirect — send authenticated users to dashboard if they try to access login/register */
function AuthRedirect({ children }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  if (accessToken) return <Navigate to="/dashboard" replace />;
  return children;
}

/** Root route — if user is logged in, immediately open Dashboard */
function RootRoute() {
  const accessToken = useAuthStore((s) => s.accessToken);
  if (accessToken) return <Navigate to="/dashboard" replace />;
  return <LandingPage />;
}

export default function App() {
  return (
    <Routes>
      {/* ── Public routes ─────────────────────────────────────────────── */}
      <Route path="/" element={<RootRoute />} />
      <Route path="/home" element={<LandingPage />} />
      <Route path="/landing" element={<LandingPage />} />
      <Route path="/login" element={<AuthRedirect><LoginPage /></AuthRedirect>} />
      <Route path="/register" element={<AuthRedirect><RegisterPage /></AuthRedirect>} />
      <Route path="/signup" element={<AuthRedirect><RegisterPage /></AuthRedirect>} />
      <Route path="/forgot-password" element={<AuthRedirect><ForgotPasswordPage /></AuthRedirect>} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />

      {/* ── Support routes (AppLayout when signed in, PublicPageShell otherwise) */}
      <Route element={<OptionalAuthShell />}>
        <Route path="/guide" element={<GuidePage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/help" element={<HelpCenterPage />} />
      </Route>

      {/* ── Protected routes (require valid access token) ─────────────── */}
      <Route element={<ProtectedRoute />}>
        {/* All protected pages share the AppLayout shell */}
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/sales/quick-tap" element={<QuickTapPage />} />
          <Route path="/sales-entry" element={<QuickTapPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/inventory" element={<ProductsPage />} />
          <Route path="/bill-ocr" element={<BillOcrPage />} />
          <Route path="/reorder" element={<ReorderPage />} />
          <Route path="/distributors" element={<DistributorsPage />} />
          <Route path="/suppliers" element={<DistributorsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      {/* ── Catch-all ────────────────────────────────────────────────── */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
