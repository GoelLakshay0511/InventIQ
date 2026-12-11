import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  ChevronDown,
  ClipboardList,
  Clock,
  Headphones,
  HelpCircle,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  ScanLine,
  Search,
  Settings,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import apiClient from '../api/client';
import BrandLogo from '../components/shared/BrandLogo';

const MAIN_NAV = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutGrid, exact: true },
  { to: '/sales/quick-tap', altPaths: ['/sales-entry'], label: 'Quick-Tap Sales', Icon: Zap },
  { to: '/products', altPaths: ['/inventory'], label: 'Inventory & Stock', Icon: Boxes },
  { to: '/bill-ocr', label: 'GST Bill OCR', Icon: ScanLine },
  { to: '/reorder', label: 'Reorder List', Icon: ClipboardList, showCriticalBadge: true },
  { to: '/distributors', altPaths: ['/suppliers'], label: 'Suppliers', Icon: Truck },
  { to: '/reports', label: 'Reports & Insights', Icon: BarChart3 },
];

const SUPPORT_NAV = [
  { to: '/guide', label: 'User Guide', Icon: BookOpen },
  { to: '/faq', label: 'FAQ', Icon: HelpCircle },
  { to: '/help', label: 'Help Center', Icon: Headphones },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

const PAGE_TITLES = [
  { prefix: '/dashboard', title: 'Dashboard' },
  { prefix: '/sales/quick-tap', title: 'Quick-Tap Sales' },
  { prefix: '/sales-entry', title: 'Quick-Tap Sales' },
  { prefix: '/products', title: 'Inventory & Stock' },
  { prefix: '/inventory', title: 'Inventory & Stock' },
  { prefix: '/bill-ocr', title: 'GST Bill OCR' },
  { prefix: '/reorder', title: 'Reorder List' },
  { prefix: '/distributors', title: 'Suppliers' },
  { prefix: '/suppliers', title: 'Suppliers' },
  { prefix: '/reports', title: 'Reports & Insights' },
  { prefix: '/guide', title: 'User Guide' },
  { prefix: '/faq', title: 'Frequently Asked Questions' },
  { prefix: '/help', title: 'Help Center' },
  { prefix: '/settings', title: 'Store Settings' },
];

function getPageTitle(pathname) {
  const match = PAGE_TITLES.find((item) => pathname.startsWith(item.prefix));
  return match?.title || 'Dashboard';
}

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  // Close popovers on click outside / Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const onClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  // Close mobile drawer on route navigation
  useEffect(() => {
    setMobileDrawerOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  // Lightweight cached queries for badge counters, notifications & global search
  const { data: reorderItems = [] } = useQuery({
    queryKey: ['reorder-suggestions'],
    queryFn: async () => {
      const res = await apiClient.get('/reorder/suggestions');
      const payload = res.data?.data || res.data;
      return payload?.suggestion?.items || payload?.items || [];
    },
    staleTime: 60_000,
  });

  const { data: expiryAlerts = [] } = useQuery({
    queryKey: ['expiry-alerts'],
    queryFn: async () => {
      const res = await apiClient.get('/products/expiry-alerts?days=14');
      const payload = res.data?.data || res.data;
      return Array.isArray(payload?.alerts) ? payload.alerts : [];
    },
    staleTime: 60_000,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await apiClient.get('/products');
      const payload = res.data?.data || res.data;
      return payload?.products || (Array.isArray(payload) ? payload : []);
    },
    staleTime: 60_000,
  });

  const safeReorders = Array.isArray(reorderItems) ? reorderItems : [];
  const criticalCount = safeReorders.filter(
    (s) => s?.urgency === 'critical' || s?.urgency === 'high'
  ).length;
  const totalNotifs = criticalCount + (Array.isArray(expiryAlerts) ? expiryAlerts.length : 0);

  const searchMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q || !Array.isArray(products)) return [];
    return products
      .filter((p) => p?.name?.toLowerCase().includes(q) || p?.category?.toLowerCase().includes(q))
      .slice(0, 5);
  }, [globalQuery, products]);

  const handleGlobalSearchSubmit = (e) => {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    setGlobalQuery('');
    navigate(`/products?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network issues; always sign out client state
    } finally {
      logout();
      navigate('/login', { replace: true });
      toast.success('Logged out successfully');
    }
  };

  const pageTitle = getPageTitle(location.pathname);
  const storeInitials = (user?.storeName || user?.name || 'IQ')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const isPathActive = (item) => {
    if (item.exact) return location.pathname === item.to;
    if (location.pathname.startsWith(item.to)) return true;
    return item.altPaths?.some((alt) => location.pathname.startsWith(alt)) ?? false;
  };

  const renderNavItem = (item, onAfterClick) => {
    const active = isPathActive(item);
    const Icon = item.Icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onAfterClick}
        title={collapsed ? item.label : undefined}
        className={`group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
          active
            ? 'bg-[#EEF5FF] text-[#007AFF] font-semibold'
            : 'text-slate-600 hover:bg-[#F5F7FA] hover:text-[#041C3A]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </div>
        {item.showCriticalBadge && criticalCount > 0 && !collapsed && (
          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#FEE2E2] text-[#B91C1C] nums shrink-0">
            {criticalCount}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <div className="min-h-[100dvh] w-full flex bg-[#F5F7FA] text-[#111827] overflow-x-clip">
      {/* ── DESKTOP COLLAPSIBLE SIDEBAR (lg+) ─────────────────────────────── */}
      <aside
        className={`hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 bg-white border-r border-slate-100 transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Top Brand Row + Collapse Button */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0 group">
            <BrandLogo size={32} className="transition-transform duration-200 group-hover:scale-105" />
            {!collapsed && (
              <span className="font-heading text-lg font-extrabold text-[#041C3A] tracking-tight truncate">
                InventIQ
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            {collapsed ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Navigation Lists */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto scroll-thin px-3 py-4">
          <nav className="space-y-1" aria-label="Primary sidebar navigation">
            {MAIN_NAV.map((item) => renderNavItem(item))}
          </nav>

          <div className="pt-4 mt-4 border-t border-slate-100 space-y-1">
            {SUPPORT_NAV.map((item) => renderNavItem(item))}
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT AREA ─────────────────────────────────────────────── */}
      <div
        className={`flex-1 flex flex-col min-w-0 min-h-[100dvh] transition-all duration-200 ${
          collapsed ? 'lg:ml-20' : 'lg:ml-64'
        }`}
      >
        {/* Sticky Top Header Bar (Unified Desktop & Compact Mobile) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-100 px-3 sm:px-6 flex items-center justify-between gap-3 pt-[env(safe-area-inset-top)]">
          {/* Left: Mobile Drawer Trigger + Dynamic Page Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-[#041C3A] hover:bg-slate-50 shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="font-heading text-base sm:text-xl font-bold text-[#041C3A] truncate leading-tight">
                {pageTitle}
              </h1>
              {user?.storeName && (
                <p className="text-[11px] text-[#64748B] truncate lg:hidden">{user.storeName}</p>
              )}
            </div>
          </div>

          {/* Right: Pill Search Input (Desktop), Notification Bell Popover, Store Profile Dropdown */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Search Input (Desktop md+) */}
            <div className="relative hidden md:block" ref={searchRef}>
              <form
                onSubmit={handleGlobalSearchSubmit}
                className="flex items-center gap-2 rounded-full bg-[#F5F7FA] border border-slate-200/70 px-3.5 py-2 w-60 xl:w-72 focus-within:bg-white focus-within:border-[#007AFF] transition"
              >
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search SKUs, bills, suppliers..."
                  className="bg-transparent text-xs text-[#111827] placeholder-[#64748B] outline-none w-full"
                />
              </form>

              {searchMatches.length > 0 && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                  <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Matching Inventory SKUs
                  </p>
                  {searchMatches.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => {
                        setGlobalQuery('');
                        navigate(`/products?q=${encodeURIComponent(p.name)}`);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#F5F7FA] flex items-center justify-between gap-2 text-xs cursor-pointer"
                    >
                      <span className="font-semibold text-[#041C3A] truncate">{p.name}</span>
                      <span className="text-slate-500 shrink-0">
                        {p.currentStock} {p.unit}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell + Live Stockout / Expiry Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Open stock and expiry alerts"
                className="relative w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-[#041C3A] transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {totalNotifs > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center">
                    {totalNotifs > 9 ? '9+' : totalNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="text-xs font-extrabold text-[#041C3A]">
                      Store Alerts ({totalNotifs})
                    </span>
                    <Link
                      to="/reorder"
                      className="text-[11px] font-bold text-[#007AFF] hover:underline"
                    >
                      View Reorders
                    </Link>
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-2 scroll-thin">
                    {totalNotifs === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">
                        All shelves and batches are in healthy shape.
                      </p>
                    ) : (
                      <>
                        {safeReorders
                          .filter((s) => s.urgency === 'critical' || s.urgency === 'high')
                          .slice(0, 4)
                          .map((item, i) => (
                            <Link
                              key={item.productId?._id || item.productId || i}
                              to="/reorder"
                              className="flex items-start gap-2.5 p-2 rounded-xl bg-[#FEF2F2]/70 hover:bg-[#FEE2E2]/70 transition"
                            >
                              <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                              <div className="min-w-0 text-xs">
                                <p className="font-bold text-[#041C3A] truncate">
                                  {item.productName || item.productId?.name || 'Low Stock SKU'}
                                </p>
                                <p className="text-[11px] text-[#B91C1C]">
                                  Only {item.currentStock} left · Order {item.suggestedOrderQty}
                                </p>
                              </div>
                            </Link>
                          ))}
                        {expiryAlerts.slice(0, 3).map((a) => (
                          <Link
                            key={`${a.productId}-${a.batchId}`}
                            to="/products?filter=expiring"
                            className="flex items-start gap-2.5 p-2 rounded-xl bg-[#FEF3C7]/60 hover:bg-[#FEF3C7] transition"
                          >
                            <Clock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                            <div className="min-w-0 text-xs">
                              <p className="font-bold text-[#041C3A] truncate">{a.productName}</p>
                              <p className="text-[11px] text-[#B45309]">
                                Batch {a.batchNumber} ·{' '}
                                {a.daysLeft < 0 ? 'Expired' : `${a.daysLeft}d left`}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Store Profile Avatar Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Open store account menu"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 pl-1.5 pr-2 sm:pr-3 py-1 transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#021D3A] to-[#007AFF] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  {storeInitials || 'IQ'}
                </div>
                <span className="hidden sm:inline text-xs font-bold text-[#041C3A] max-w-[130px] truncate">
                  {user?.storeName || user?.name || 'My Store'}
                </span>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-extrabold text-[#041C3A] truncate">
                      {user?.storeName || 'Kirana Store'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      +91 {user?.phone || 'Store Owner'}
                    </p>
                  </div>
                  <Link
                    to="/settings"
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F7FA]"
                  >
                    <Settings className="w-4 h-4 text-[#007AFF]" /> Store Settings
                  </Link>
                  <Link
                    to="/home"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F7FA]"
                  >
                    <Home className="w-4 h-4 text-[#007AFF]" /> Home
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* ── MOBILE SLIDE-OVER DRAWER (< lg) ───────────────────────────────── */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-[#021D3A]/45 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col justify-between z-10 p-4">
            <div className="space-y-4 overflow-y-auto scroll-thin">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <BrandLogo size={34} />
                  <div>
                    <p className="font-heading text-base font-extrabold text-[#041C3A]">InventIQ</p>
                    {user?.storeName && (
                      <p className="text-[11px] text-slate-500 truncate max-w-[140px]">
                        {user.storeName}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="p-2 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1">
                {MAIN_NAV.map((item) => {
                  const Icon = item.Icon;
                  const active = isPathActive(item);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        active ? 'bg-[#EEF5FF] text-[#007AFF] font-semibold' : 'text-slate-600'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-[18px] h-[18px]" />
                        {item.label}
                      </span>
                      {item.showCriticalBadge && criticalCount > 0 && (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#FEE2E2] text-[#B91C1C]">
                          {criticalCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1">
                {SUPPORT_NAV.map((item) => {
                  const Icon = item.Icon;
                  const active = isPathActive(item);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        active ? 'bg-[#EEF5FF] text-[#007AFF] font-semibold' : 'text-slate-600'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1">
              <Link
                to="/home"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-[#F5F7FA] hover:text-[#041C3A]"
              >
                <Home className="w-[18px] h-[18px] text-[#007AFF]" />
                <span>Home</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="w-[18px] h-[18px]" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ── FIXED THUMB-FRIENDLY 5-TAB MOBILE BOTTOM BAR (< lg) ───────────── */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-16 px-1"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {[
          { to: '/dashboard', label: 'Home', Icon: LayoutGrid, exact: true },
          { to: '/sales/quick-tap', altPaths: ['/sales-entry'], label: 'Quick-Tap', Icon: Zap, highlight: true },
          { to: '/bill-ocr', label: 'Scan Bill', Icon: ScanLine },
          { to: '/reorder', label: 'Reorder', Icon: ClipboardList, badge: criticalCount },
          { to: '/products', altPaths: ['/inventory'], label: 'Stock', Icon: Boxes },
        ].map((tab) => {
          const active = isPathActive(tab);
          const Icon = tab.Icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className="flex flex-col items-center justify-center gap-0.5 select-none"
            >
              <div
                className={`relative flex items-center justify-center rounded-xl transition ${
                  tab.highlight
                    ? 'w-10 h-7 bg-[#007AFF] text-white shadow-sm shadow-blue-500/25'
                    : active
                      ? 'w-10 h-7 bg-[#EEF5FF] text-[#007AFF]'
                      : 'w-10 h-7 text-slate-500'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                {tab.badge > 0 && (
                  <span className="absolute -top-1 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EF4444] text-white text-[9px] font-bold flex items-center justify-center">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] leading-tight truncate max-w-full ${
                  active ? 'font-bold text-[#007AFF]' : 'font-medium text-slate-500'
                }`}
              >
                {tab.label}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
