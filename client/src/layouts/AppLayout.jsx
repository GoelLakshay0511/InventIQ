import { useEffect, useState } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  RefreshCw,
  Truck,
  Settings,
  LogOut,
  MoreHorizontal,
  Plus,
  Boxes,
  X,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import apiClient from '../api/client';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/sales/quick-tap', label: 'Daily Sales', Icon: ShoppingCart },
  { to: '/products', label: 'Inventory', Icon: Package },
  { to: '/reorder', label: 'Reorder', Icon: RefreshCw },
  { to: '/distributors', label: 'Suppliers', Icon: Truck },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

/* Mobile bottom bar keeps the 4 most-used tabs; the rest live under "More". */
const bottomTabs = navItems.slice(0, 4);
const moreItems = navItems.slice(4);

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/sales/quick-tap': 'Daily Sales',
  '/products': 'Inventory',
  '/reorder': 'Reorder',
  '/distributors': 'Suppliers',
  '/settings': 'Settings',
};

const sidebarLinkClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${
    isActive ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

const bottomLinkClass = ({ isActive }) =>
  `flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 transition-colors select-none ${
    isActive ? 'text-emerald-700' : 'text-slate-500'
  }`;

function BrandMark({ className = '' }) {
  return (
    <span className={`flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white ${className}`}>
      <Boxes size={20} aria-hidden="true" />
    </span>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const pageTitle = pageTitles[pathname] ?? 'InventIQ';
  const moreActive = moreItems.some(({ to }) => pathname.startsWith(to));

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moreOpen]);

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore server errors — we still log out client-side
    } finally {
      logout();
      navigate('/login', { replace: true });
      toast.success('Logged out successfully');
    }
  };

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-app-bg">
      {/* ── Desktop sidebar (240px) ───────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white md:flex">
        <Link to="/landing" className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <BrandMark />
          <div className="min-w-0">
            <h1 className="font-heading text-lg font-bold leading-tight text-slate-900">InventIQ</h1>
            {user?.storeName && (
              <span className="mt-0.5 inline-block max-w-[150px] truncate rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                {user.storeName}
              </span>
            )}
          </div>
        </Link>

        <nav aria-label="Main" className="scroll-thin flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={sidebarLinkClass} end={to === '/dashboard'}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 px-3 py-4">
          {user?.name && <p className="mb-2 truncate px-3 text-xs text-slate-500">{user.name}</p>}
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ── Main column ───────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col md:ml-60">
        {/* Mobile header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
          <Link to="/landing" className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <div className="min-w-0">
              <h1 className="font-heading text-base font-bold leading-tight text-slate-900">{pageTitle}</h1>
              {user?.storeName && <span className="block max-w-[160px] truncate text-[11px] text-slate-500">{user.storeName}</span>}
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Logout"
          >
            <LogOut size={19} aria-hidden="true" />
          </button>
        </header>

        {/* Desktop top bar */}
        <header className="sticky top-0 z-20 hidden items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur md:flex">
          <h1 className="font-heading text-xl font-bold text-slate-900">{pageTitle}</h1>
          <Link
            to="/sales/quick-tap"
            className="btn-primary px-4 text-sm"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Bill / Sale</span>
          </Link>
        </header>

        <main className="w-full max-w-full flex-1 overflow-x-hidden pb-28 md:pb-10">
          <div className="mx-auto w-full max-w-7xl p-4 sm:p-5 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>

      {/* ── Mobile "More" sheet ───────────────────────────────────── */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-slate-900/40 md:hidden"
          onClick={(e) => { if (e.target === e.currentTarget) setMoreOpen(false); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More options"
            className="w-full rounded-t-2xl bg-white p-4 pb-[max(16px,env(safe-area-inset-bottom,16px))] shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-slate-900">More</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1">
              {moreItems.map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={sidebarLinkClass}
                  onClick={() => setMoreOpen(false)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <LogOut size={18} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile bottom navigation ──────────────────────────────── */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 flex w-full items-stretch justify-around border-t border-slate-200 bg-white/95 px-2 pt-1.5 backdrop-blur md:hidden"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom, 8px))' }}
      >
        {bottomTabs.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/dashboard'} className={bottomLinkClass}>
            {({ isActive }) => (
              <>
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${isActive ? 'bg-emerald-50' : ''}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className={`max-w-full truncate text-[11px] leading-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 select-none ${
            moreActive || moreOpen ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <span className={`flex h-7 w-12 items-center justify-center rounded-full ${moreActive || moreOpen ? 'bg-emerald-50' : ''}`}>
            <MoreHorizontal size={20} aria-hidden="true" />
          </span>
          <span className={`text-[11px] leading-tight ${moreActive ? 'font-semibold' : 'font-medium'}`}>More</span>
        </button>
      </nav>
    </div>
  );
}
