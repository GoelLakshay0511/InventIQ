import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  RefreshCw,
  Truck,
  Settings,
  LogOut,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import apiClient from '../api/client';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/sales/quick-tap', label: 'Daily Sales', Icon: ShoppingCart },
  { to: '/products', label: 'Products', Icon: Package },
  { to: '/reorder', label: 'Reorder', Icon: RefreshCw },
  { to: '/distributors', label: 'Suppliers', Icon: Truck },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 py-2.5 px-3 rounded-xl text-sm font-medium transition-all duration-150 ${
    isActive
      ? 'bg-white text-[#00637C] font-semibold shadow-sm'
      : 'text-[#CCE4EC] hover:bg-white/10'
  }`;

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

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
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden" style={{ backgroundColor: '#F3ECE9' }}>

      {/* ── Desktop sidebar ────────────────────────────────────────── */}
      <aside
        className="hidden md:flex flex-col w-64 fixed inset-y-0 left-0 z-30"
        style={{ backgroundColor: '#00637C' }}
      >
        <Link
          to="/landing"
          className="block px-5 py-5 hover:bg-white/5 transition-colors"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}
        >
          <h1 className="text-xl font-bold tracking-tight" style={{ color: '#F3ECE9' }}>
            InventIQ 📦
          </h1>
          {user?.storeName && (
            <p className="text-xs mt-0.5 truncate font-medium" style={{ color: '#B8DCE6' }}>{user.storeName}</p>
          )}
        </Link>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scroll-thin">
          {navItems.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={linkClass} end={to === '/dashboard'}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pb-5 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer"
            style={{ color: '#CCE4EC', minHeight: '44px' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(236,103,69,0.14)'; e.currentTarget.style.color = '#EC6745'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#CCE4EC'; }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ── Main content area ───────────────────────────────────────── */}
      <main className="flex-1 md:ml-64 pb-32 md:pb-8 w-full max-w-full overflow-x-hidden" style={{ backgroundColor: '#F3ECE9' }}>

        <header
          className="md:hidden sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between"
          style={{ borderBottom: '1px solid rgba(0,99,124,0.12)', backgroundColor: 'rgba(243,236,233,0.95)', backdropFilter: 'blur(10px)' }}
        >
          <Link to="/landing" className="flex items-center gap-2">
            <span className="text-xl">📦</span>
            <div>
              <h1 className="text-base font-bold leading-tight" style={{ color: '#00637C' }}>InventIQ</h1>
              {user?.storeName && (
                <span className="text-[11px] block truncate max-w-[130px]" style={{ color: '#8A7D78' }}>
                  {user.storeName}
                </span>
              )}
            </div>
          </Link>

          <div className="flex items-center gap-1">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `p-2 rounded-lg transition-colors ${
                  isActive ? 'bg-[#EDF6F9] text-[#00637C]' : 'text-[#8A7D78] hover:bg-[#EDF6F9]'
                }`
              }
              aria-label="Settings"
            >
              <Settings size={20} />
            </NavLink>

            <button
              onClick={handleLogout}
              className="p-2 rounded-lg transition-colors"
              style={{ color: '#A79C97' }}
              aria-label="Logout"
            >
              <LogOut size={19} />
            </button>
          </div>
        </header>

        <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto w-full">
          <Outlet />
        </div>
      </main>

      {/* ── Mobile bottom nav ────────────────────────────────────────── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 w-full z-50 backdrop-blur-md flex items-center justify-around px-1 pt-1.5 pb-2.5 sm:pb-3"
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, width: '100%', zIndex: 50,
          paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
          backgroundColor: 'rgba(243,236,233,0.97)',
          borderTop: '1px solid rgba(0,99,124,0.12)',
          boxShadow: '0 -4px 20px rgba(0,99,124,0.08)',
        }}
      >
        {navItems.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            className="flex-1 flex flex-col items-center justify-center py-1 transition-colors outline-none focus:outline-none focus-visible:outline-none active:bg-transparent select-none"
            style={({ isActive }) => ({ color: isActive ? '#00637C' : '#A79C97' })}
          >
            {({ isActive }) => (
              <>
                <div
                  className="p-1 rounded-xl transition-all"
                  style={{ background: isActive ? '#EDF6F9' : 'transparent' }}
                >
                  <Icon size={19} className="shrink-0" />
                </div>
                <span className="text-[10px] leading-tight mt-0.5 tracking-tight text-center truncate max-w-full" style={{ fontWeight: isActive ? 700 : 500 }}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
