import { useState } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../shared/BrandLogo';
import { AnimatedNumber } from '../shared/MotionEffects';
import {
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  Clock,
  Coins,
  IndianRupee,
  LayoutGrid,
  Package,
  ScanLine,
  Settings,
  Truck,
  Zap,
} from 'lucide-react';

const PORTRAIT_THEMES = {
  m1: { bg: '#DBEAFE', hair: '#1E293B', skin: '#D99B78', shirt: '#007AFF', glasses: true, mustache: true },
  m2: { bg: '#E0F2FE', hair: '#111827', skin: '#DFAC88', shirt: '#0F172A', glasses: false, woman: true },
  m3: { bg: '#EFF6FF', hair: '#334155', skin: '#C68D67', shirt: '#0EA5E9', glasses: false, mustache: false },
};

export function AvatarPortrait({ variant = 'm1', className = 'w-7 h-7 rounded-full' }) {
  const t = PORTRAIT_THEMES[variant] || PORTRAIT_THEMES.m1;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" fill={t.bg} />
      <path d="M10 64 C10 47, 54 47, 54 64 Z" fill={t.shirt} />
      <rect x="26" y="38" width="12" height="12" rx="5" fill={t.skin} />
      {t.woman && <path d="M17 24 C17 11, 47 11, 47 24 L49 44 C45 48, 19 48, 15 44 Z" fill={t.hair} />}
      <circle cx="32" cy="27" r="13" fill={t.skin} />
      <path
        d={
          t.woman
            ? 'M19 26 C19 13, 45 13, 45 26 C41 20, 23 20, 19 26 Z'
            : 'M19 25 C19 12, 45 12, 45 25 C41 19, 34 18, 25 20 C22 21, 20 23, 19 25 Z'
        }
        fill={t.hair}
      />
      <circle cx="27" cy="27" r="1.5" fill="#0F172A" />
      <circle cx="37" cy="27" r="1.5" fill="#0F172A" />
      {t.glasses && (
        <g fill="none" stroke="#0F172A" strokeWidth="1.4">
          <rect x="22.5" y="23.5" width="8.5" height="6.5" rx="2" />
          <rect x="33" y="23.5" width="8.5" height="6.5" rx="2" />
          <line x1="31" y1="26.5" x2="33" y2="26.5" />
        </g>
      )}
      {t.mustache && (
        <path d="M27.5 32 Q32 30.5 36.5 32" stroke={t.hair} strokeWidth="2" strokeLinecap="round" fill="none" />
      )}
      <path d="M28.5 34 Q32 36 35.5 34" stroke="#7C2D12" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Section kicker pill badge */
export function SparklePill({ children }) {
  return (
    <span className="inline-flex items-center bg-white border border-[#93C5FD] rounded-full px-3.5 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#041C3A] shadow-2xs">
      {children}
    </span>
  );
}

/** Circular gauge / donut ring used in floating hero metric widgets */
export function DonutRing({ percent = 87, color = '#007AFF', trackColor = '#E2E8F0', size = 64 }) {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="-rotate-90 w-full h-full" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" stroke={trackColor} strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <span className="absolute text-xs font-extrabold text-[#041C3A]">{percent}%</span>
    </div>
  );
}

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', Icon: LayoutGrid, active: true },
  { label: 'Quick-Tap Sales', Icon: Zap },
  { label: 'Inventory & Stock', Icon: Boxes },
  { label: 'Bill OCR', Icon: ScanLine },
  { label: 'Reorder List', Icon: ClipboardList, badge: 4 },
  { label: 'Suppliers', Icon: Truck },
  { label: 'Reports', Icon: BarChart3 },
  { label: 'Settings', Icon: Settings },
];

const TOP_CATEGORIES = [
  { name: 'Edible Oils', value: '₹38.4k', pct: 92, primary: true },
  { name: 'Atta & Grains', value: '₹28.9k', pct: 72, primary: false },
  { name: 'Biscuits', value: '₹19.2k', pct: 52, primary: true },
  { name: 'Dairy', value: '₹14.1k', pct: 39, primary: false },
  { name: 'Detergents', value: '₹9.8k', pct: 28, primary: true },
];

const PREVIEW_ALERTS = [
  {
    sku: 'Aashirvaad Atta 5kg',
    supplier: 'Gupta Traders',
    stock: '4 pcs (0.8d)',
    order: '2 ctn (20 pcs)',
    status: 'Critical',
    pill: 'bg-[#FEE2E2] text-[#B91C1C]',
  },
  {
    sku: 'Fortune Soyabean Oil 1L',
    supplier: 'Sharma Bros',
    stock: '8 btls (1.4d)',
    order: '3 ctn (36 btls)',
    status: 'Low Stock',
    pill: 'bg-[#FEF3C7] text-[#B45309]',
  },
  {
    sku: 'Parle-G Gold 100g',
    supplier: 'Sharma Bros',
    stock: '14 pks (2.1d)',
    order: '2 ctn (48 pks)',
    status: 'Ordered',
    pill: 'bg-[#E0F2FE] text-[#0369A1]',
  },
];

const DASHBOARD_KPIS = [
  {
    label: 'Monthly Sales (30d)',
    value: '₹91,233',
    badge: '↑ 16%',
    badgeClass: 'bg-[#DCFCE7] text-[#15803D]',
    chipClass: 'bg-[#EEF5FF] text-[#007AFF]',
    Icon: IndianRupee,
  },
  {
    label: 'Near Stockout',
    value: '4 SKUs',
    badge: 'Action Needed',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C]',
    chipClass: 'bg-[#FEE2E2] text-[#B91C1C]',
    Icon: Package,
  },
  {
    label: 'Dead Stock Value',
    value: '₹5,040',
    badge: '2 idle SKUs',
    badgeClass: 'bg-[#FEF3C7] text-[#B45309]',
    chipClass: 'bg-[#FEF3C7] text-[#B45309]',
    Icon: Coins,
  },
  {
    label: 'Supplier Lead Time',
    value: '2.2 Days',
    badge: '92% On-Time',
    badgeClass: 'bg-[#DCFCE7] text-[#15803D]',
    chipClass: 'bg-[#DCFCE7] text-[#15803D]',
    Icon: Clock,
  },
];

/** Clean interactive visual replica matching InventIQ's actual D-inventy dashboard */
export function HeroDashboardMockup() {
  const [selectedSide, setSelectedSide] = useState('Dashboard');

  return (
    <div className="bg-white rounded-2xl shadow-2xl border-2 sm:border-4 border-white/80 overflow-hidden text-left">
      <div className="grid grid-cols-1 md:grid-cols-[190px_1fr] bg-[#F5F7FA]">
        {/* Crisp White Left Sidebar (Matches AppLayout.jsx) */}
        <aside className="hidden md:flex flex-col justify-between bg-white border-r border-slate-100 p-3">
          <div>
            <div className="flex items-center gap-2 px-2 pb-3 mb-2 border-b border-slate-100">
              <BrandLogo size={26} />
              <span className="text-xs font-extrabold text-[#041C3A] tracking-tight">InventIQ</span>
            </div>
            <div className="space-y-0.5">
              {SIDEBAR_ITEMS.map(({ label, Icon, badge }) => {
                const isActive = selectedSide === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSelectedSide(label)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[11px] font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-[#EEF5FF] text-[#007AFF] font-semibold'
                        : 'text-slate-600 hover:bg-[#F5F7FA] hover:text-[#041C3A]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge && (
                      <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-full bg-[#FEE2E2] text-[#B91C1C]">
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 px-2 text-[10px] text-slate-400">
            FEFO + 28d WMA Sync
          </div>
        </aside>

        {/* Right Workspace Column */}
        <div className="min-w-0 flex flex-col">
          {/* Top Sticky App Bar Replica */}
          <div className="bg-white border-b border-slate-100 px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#041C3A] leading-tight">{selectedSide}</p>
              <p className="text-[10px] text-slate-400 md:hidden">Om Sai Kirana</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#F5F7FA] border border-slate-200/70 px-3 py-1 text-[10px] text-slate-400">
                <span>Search SKUs, bills, suppliers...</span>
              </div>
              <div className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 relative">
                <Bell className="w-3.5 h-3.5" />
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#EF4444] text-white text-[8px] font-bold flex items-center justify-center">
                  4
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 pl-1 pr-2 py-0.5">
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#021D3A] to-[#007AFF] text-white text-[9px] font-bold flex items-center justify-center">
                  OS
                </span>
                <span className="hidden sm:inline text-[10px] font-bold text-[#041C3A]">Om Sai Kirana</span>
              </div>
            </div>
          </div>

          {/* Dashboard Rows */}
          <div className="p-3 sm:p-4 space-y-3">
            {/* Row 1: 2x2 on Mobile, 4-Col Unified Strip on md+ */}
            <div className="grid grid-cols-2 gap-2.5 md:gap-0 md:grid-cols-4 md:bg-white md:rounded-xl md:border md:border-slate-100 md:divide-x md:divide-slate-100">
              {DASHBOARD_KPIS.map(({ label, value, badge, badgeClass, chipClass, Icon }) => (
                <div
                  key={label}
                  className="bg-white rounded-xl border border-slate-100 p-2.5 sm:p-3 md:rounded-none md:border-0 md:bg-transparent space-y-1.5"
                >
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${chipClass}`}>
                    <Icon className="w-3 h-3" />
                  </div>
                  <div>
                    <p className="text-[10px] text-[#64748B] truncate">{label}</p>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5">
                      <span className="text-xs sm:text-sm font-extrabold text-[#041C3A] nums">{value}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${badgeClass}`}>
                        {badge}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Row 2: Two Side-by-Side Analytics Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Top Selling Categories Horizontal Bars (hidden on narrow mobile to keep hero tight, shown sm+) */}
              <div className="hidden sm:block lg:col-span-5 bg-white rounded-xl p-3.5 border border-slate-100">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-bold text-[#041C3A]">Top Selling Categories</span>
                  <span className="text-[9px] font-semibold text-slate-500 border border-slate-200 rounded-md px-2 py-0.5">
                    This Month
                  </span>
                </div>
                <div className="space-y-2">
                  {TOP_CATEGORIES.map((cat) => (
                    <div key={cat.name} className="grid grid-cols-[72px_1fr_36px] items-center gap-2 text-[10px]">
                      <span className="text-slate-600 truncate">{cat.name}</span>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cat.primary ? 'bg-[#007AFF]' : 'bg-[#BFDBFE]'}`}
                          style={{ width: `${cat.pct}%` }}
                        />
                      </div>
                      <span className="font-bold text-[#041C3A] text-right nums">{cat.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daily Sales Overview Smooth Area Chart */}
              <div className="lg:col-span-7 bg-white rounded-xl p-3 sm:p-3.5 border border-slate-100">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <BarChart3 className="w-3.5 h-3.5 text-[#007AFF]" />
                      <span className="text-[11px] font-bold text-[#041C3A]">Daily Sales Overview</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-xs font-extrabold text-[#041C3A] nums">
                        <AnimatedNumber value={38420} prefix="₹" duration={1050} />
                      </span>
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-[#DCFCE7] text-[#15803D]">
                        ↑ 16%
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold text-slate-500 border border-slate-200 rounded-md px-2 py-0.5">
                    Weekly
                  </span>
                </div>

                {/* Smooth Electric Blue Area Curve with vertical band stripes */}
                <div className="relative mt-1">
                  <svg viewBox="0 0 420 96" className="w-full h-20 sm:h-28" aria-hidden="true">
                    <defs>
                      <linearGradient id="heroAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#007AFF" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#007AFF" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    {/* Subtle alternating vertical column bands matching D-inventy chart */}
                    <rect x="0" y="6" width="52" height="72" rx="4" fill="#F8FAFC" />
                    <rect x="118" y="6" width="52" height="72" rx="4" fill="#F8FAFC" />
                    <rect x="236" y="6" width="52" height="72" rx="4" fill="#F8FAFC" />
                    <rect x="354" y="6" width="52" height="72" rx="4" fill="#F8FAFC" />

                    <path
                      d="M8 72 C52 64, 78 36, 128 52 C175 66, 205 28, 255 38 C302 48, 336 18, 412 24 L412 80 L8 80 Z"
                      fill="url(#heroAreaFill)"
                      className="iq-fade-area"
                    />
                    <path
                      d="M8 72 C52 64, 78 36, 128 52 C175 66, 205 28, 255 38 C302 48, 336 18, 412 24"
                      fill="none"
                      stroke="#007AFF"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className="iq-draw-line"
                    />
                    <line x1="255" y1="14" x2="255" y2="80" stroke="#93C5FD" strokeDasharray="3 3" strokeWidth="1.2" />
                    <circle cx="255" cy="38" r="7" fill="#007AFF" fillOpacity="0.2" className="animate-pulse" />
                    <circle cx="255" cy="38" r="4" fill="#007AFF" stroke="#FFFFFF" strokeWidth="2" />
                  </svg>
                  <div className="flex justify-between px-2 text-[9px] text-slate-400">
                    <span>Sat</span>
                    <span>Sun</span>
                    <span>Mon</span>
                    <span>Tue</span>
                    <span>Wed</span>
                    <span>Thu</span>
                    <span>Fri</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 3: Priority Reorder & Stock Alerts (shown sm+ so mobile hero fits cleanly) */}
            <div className="hidden sm:block bg-white rounded-xl p-3.5 border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#041C3A]">Priority Reorder &amp; Stock Alerts</span>
                <span className="text-[10px] font-semibold text-[#007AFF]">See All →</span>
              </div>
              <div className="divide-y divide-slate-50">
                {PREVIEW_ALERTS.map((row) => (
                  <div
                    key={row.sku}
                    className="py-1.5 grid grid-cols-[1.4fr_1fr_0.9fr_1fr_auto] items-center gap-2 text-[10.5px]"
                  >
                    <span className="font-semibold text-[#041C3A] truncate">{row.sku}</span>
                    <span className="text-slate-500 truncate">{row.supplier}</span>
                    <span className="text-slate-600 nums">{row.stock}</span>
                    <span className="font-bold text-[#041C3A] nums">{row.order}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold text-center ${row.pill}`}>
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Dynamic UI preview inside Section 5 (#FAF8F4 Main Features showcase) */
export function FeaturePreviewPanel({ tab }) {
  return (
    <div
      key={tab.id}
      className="iq-panel-enter bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3.5 sm:space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div>
          <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-[#007AFF]">
            {tab.badge}
          </span>
          <h3 className="text-sm sm:text-base font-extrabold text-[#041C3A] mt-0.5">{tab.title}</h3>
        </div>
        <Link
          to="/dashboard"
          className="text-xs font-bold text-[#007AFF] hover:underline"
        >
          Open App →
        </Link>
      </div>

      {/* Show active tab description cleanly on < lg mobile since pill tabs are single-line */}
      <p className="lg:hidden text-xs text-[#4B5563] leading-relaxed">{tab.description}</p>

      {/* 4 Tinted KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {tab.kpis.map((kpi, idx) => {
          const tints = [
            'bg-[#EFF6FF] border-[#BFDBFE]/60',
            'bg-[#F0FDF4] border-[#BBF7D0]/60',
            'bg-[#FFF7ED] border-[#FED7AA]/60',
            'bg-[#FAF5FF] border-[#E9D5FF]/60',
          ];
          return (
            <div key={kpi.label} className={`rounded-xl p-2.5 sm:p-3 border ${tints[idx % tints.length]}`}>
              <p className="text-[10px] font-semibold text-[#4B5563] truncate">{kpi.label}</p>
              <p className="text-sm sm:text-base font-extrabold text-[#041C3A] mt-0.5">{kpi.value}</p>
              <p className="text-[9.5px] sm:text-[10px] text-[#64748B] mt-0.5 truncate">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Smooth Electric Blue Area Curve Graphic */}
      <div className="rounded-xl bg-[#F5F7FA] border border-slate-100 p-3 sm:p-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] sm:text-xs font-bold text-[#041C3A]">Store Trajectory &amp; Buffer Health</span>
          <span className="text-[10px] sm:text-[11px] font-semibold text-[#007AFF]">Updated Live</span>
        </div>
        <svg viewBox="0 0 460 100" className="w-full h-20 sm:h-28" aria-hidden="true">
          <defs>
            <linearGradient id="featBlueArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#007AFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#007AFF" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path
            d="M0 78 C65 70, 110 40, 170 48 C235 56, 280 24, 345 30 C395 34, 425 16, 460 10 L460 100 L0 100 Z"
            fill="url(#featBlueArea)"
            className="iq-fade-area"
          />
          <path
            d="M0 78 C65 70, 110 40, 170 48 C235 56, 280 24, 345 30 C395 34, 425 16, 460 10"
            fill="none"
            stroke="#007AFF"
            strokeWidth="3"
            strokeLinecap="round"
            className="iq-draw-line"
          />
          <circle cx="170" cy="48" r="4" fill="#FFFFFF" stroke="#007AFF" strokeWidth="2.5" />
          <circle cx="345" cy="30" r="4" fill="#FFFFFF" stroke="#007AFF" strokeWidth="2.5" />
          <circle cx="456" cy="11" r="7" fill="#007AFF" fillOpacity="0.22" className="animate-pulse" />
          <circle cx="456" cy="11" r="4" fill="#007AFF" />
        </svg>
      </div>

      {/* Action / Status Rows */}
      <div className="space-y-2">
        {tab.rows.map((row) => (
          <div
            key={row.name}
            className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-100 px-3 py-2 bg-white"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#041C3A] truncate">{row.name}</p>
              <p className="text-[10.5px] sm:text-[11px] text-[#64748B] truncate">{row.metric}</p>
            </div>
            <span className="shrink-0 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#007AFF]">
              {row.tag}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Stepped pixel-grid + giant INVENTIQ watermark layer for Deep Navy footer (hidden on compact mobile) */
export function FooterWatermark() {
  return (
    <div
      className="hidden sm:block pointer-events-none select-none absolute inset-x-0 bottom-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="text-center font-black uppercase tracking-tighter text-[17vw] leading-[0.8] text-white/[0.06] translate-y-2">
        INVENTIQ
      </div>
      <svg
        viewBox="0 0 1200 64"
        preserveAspectRatio="none"
        className="w-full h-10 sm:h-14 opacity-25"
      >
        <g fill="#0A3A6E">
          <rect x="0" y="32" width="60" height="32" />
          <rect x="60" y="16" width="60" height="48" />
          <rect x="180" y="32" width="60" height="32" />
          <rect x="300" y="24" width="60" height="40" />
          <rect x="420" y="40" width="60" height="24" />
          <rect x="540" y="16" width="60" height="48" />
          <rect x="660" y="32" width="60" height="32" />
          <rect x="780" y="20" width="60" height="44" />
          <rect x="900" y="36" width="60" height="28" />
          <rect x="1020" y="12" width="60" height="52" />
          <rect x="1140" y="28" width="60" height="36" />
        </g>
      </svg>
    </div>
  );
}
