import { Link } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import BrandLogo from './BrandLogo';

export default function SiteFooter() {
  const isLoggedIn = useAuthStore((s) => Boolean(s.accessToken));

  return (
    <footer className="bg-[#021D3A] text-white pt-7 pb-5 sm:pt-10 sm:pb-6 mt-auto w-full border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-3 md:grid-cols-[2fr_1fr_1fr_1fr] gap-4 sm:gap-8 pb-5 sm:pb-8 border-b border-white/10">
          <div className="col-span-3 md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2 text-base sm:text-lg font-extrabold text-white">
              <BrandLogo size={30} />
              <span>InventIQ</span>
            </Link>
            <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed max-w-xs">
              Smart Kirana Inventory Forecaster. Daily 60-second sales tracking, Bill OCR, and 1-click WhatsApp restocking.
            </p>
          </div>

          <div>
            <p className="text-[10.5px] sm:text-xs font-bold uppercase tracking-wider text-slate-300 mb-2 sm:mb-3">Platform</p>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-sm text-slate-400">
              <li><a href="/home#features" className="hover:text-white transition">Features</a></li>
              <li><a href="/home#modules" className="hover:text-white transition">Modules</a></li>
              <li><a href="/home#faq" className="hover:text-white transition">FAQs</a></li>
            </ul>
          </div>

          <div>
            <p className="text-[10.5px] sm:text-xs font-bold uppercase tracking-wider text-slate-300 mb-2 sm:mb-3">Company</p>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-sm text-slate-400">
              <li><Link to="/about" className="hover:text-white transition">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-[10.5px] sm:text-xs font-bold uppercase tracking-wider text-slate-300 mb-2 sm:mb-3">Account</p>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-sm text-slate-400">
              {isLoggedIn ? (
                <>
                  <li><Link to="/dashboard" className="hover:text-white transition">Dashboard</Link></li>
                  <li><Link to="/sales/quick-tap" className="hover:text-white transition">Quick-Tap</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/login" className="hover:text-white transition">Login</Link></li>
                  <li><Link to="/register" className="hover:text-white transition">Sign Up Free</Link></li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="pt-4 sm:pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400">
          <p>© 2026 InventIQ. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-white transition">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-white transition">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
