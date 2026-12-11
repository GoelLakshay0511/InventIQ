import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import BrandLogo from './BrandLogo';
import SiteFooter from './SiteFooter';

/**
 * Shared public page shell for About, Contact, Privacy, and Terms pages.
 * Keeps public pages aligned with the Midnight Navy + Electric Blue + Warm Cream system.
 */
export default function PublicPageShell({ badge, title, subtitle, maxWidth = 'max-w-5xl', children }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const isLoggedIn = !!accessToken;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-white text-[#041C3A] antialiased overflow-x-clip">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <BrandLogo size={32} className="transition-transform duration-200 group-hover:scale-105" />
            <span className="font-heading text-lg font-extrabold text-[#041C3A] tracking-tight">
              InventIQ
            </span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <Link
              to="/"
              className="hidden sm:inline-block text-sm font-medium text-slate-600 hover:text-[#041C3A] transition"
            >
              Home
            </Link>
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="bg-[#007AFF] hover:bg-[#0062CC] text-white text-xs sm:text-sm font-bold px-3.5 sm:px-4 py-2 rounded-lg transition shadow-xs"
              >
                Dashboard &rarr;
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#041C3A] px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-[#007AFF] hover:bg-[#0062CC] text-white text-xs sm:text-sm font-bold px-3.5 sm:px-4 py-2 rounded-lg shadow-sm shadow-blue-500/20 transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Band */}
      <section className="relative bg-[#021D3A] text-white py-12 sm:py-16 px-4 overflow-hidden text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(ellipse 70% 80% at 50% 0%, rgba(23,138,254,0.45) 0%, transparent 70%)',
          }}
        />
        <div className="relative z-10 max-w-3xl mx-auto">
          {badge && (
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-sky-200 mb-4">
              {badge}
            </span>
          )}
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </section>

      {/* Main Content */}
      <main className={`flex-1 w-full ${maxWidth} mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14`}>
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
