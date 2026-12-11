import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  LayoutGrid,
  MapPin,
  MessageCircle,
  ReceiptText,
  ScanLine,
  Truck,
  Zap,
} from 'lucide-react';
import BrandLogo from '../shared/BrandLogo';

const MINI_SIDEBAR = [
  { label: 'Dashboard', Icon: LayoutGrid, active: true },
  { label: 'Quick-Tap Sales', Icon: Zap },
  { label: 'Inventory', Icon: Boxes },
  { label: 'Bill OCR', Icon: ScanLine },
  { label: 'Reorder List', Icon: ClipboardList, badge: 4 },
  { label: 'Suppliers', Icon: Truck },
];

const MINI_CATEGORIES = [
  { label: 'Oils', pct: 88, primary: true },
  { label: 'Atta', pct: 68, primary: false },
  { label: 'Snacks', pct: 50, primary: true },
];

/**
 * Right-column visual showcase (55% width on desktop).
 * Pure React + Tailwind interactive Laptop Mockup replicating InventIQ's real D-inventy dashboard.
 */
export default function AuthShowcasePanel() {
  return (
    <div className="hidden lg:flex w-[55%] relative flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EBF4FF] via-[#DCEBFF] to-[#CFE4FF] px-10 xl:px-14 py-10 select-none">
      {/* Decorative soft clouds + city/store skyline + dashed blue route & location pin */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(0,122,255,0.14) 0%, transparent 70%)' }}
        />

        <div className="absolute top-12 left-16 w-28 h-8 rounded-full bg-white/70 blur-[1px]" />
        <div className="absolute top-9 left-24 w-16 h-10 rounded-full bg-white/75" />
        <div className="absolute top-20 right-36 w-32 h-8 rounded-full bg-white/65 blur-[1px]" />
        <div className="absolute top-16 right-44 w-16 h-10 rounded-full bg-white/70" />

        <svg
          viewBox="0 0 800 180"
          preserveAspectRatio="none"
          className="absolute bottom-24 inset-x-0 w-full h-44 text-[#93C5FD]/25"
        >
          <path
            d="M0 180 L0 110 L42 110 L42 75 L96 75 L96 125 L130 125 L130 58 L190 58 L190 120 L240 120 L240 90 L300 90 L300 45 L365 45 L365 112 L420 112 L420 82 L495 82 L495 130 L550 130 L550 62 L615 62 L615 104 L680 104 L680 72 L750 72 L750 118 L800 118 L800 180 Z"
            fill="currentColor"
          />
        </svg>

        <svg viewBox="0 0 280 150" className="absolute top-10 right-10 w-64 h-36">
          <path
            d="M12 128 Q85 45 148 92 T240 34"
            fill="none"
            stroke="#007AFF"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            className="iq-flow-dash"
          />
        </svg>
        <div className="iq-beacon-ring absolute top-12 right-12 w-10 h-10 rounded-full bg-[#007AFF] text-white shadow-lg shadow-blue-500/30 flex items-center justify-center">
          <MapPin className="w-5 h-5" />
        </div>
      </div>

      {/* Top mini brand pill */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-sm border border-white text-xs font-bold text-[#041C3A] shadow-xs">
          Live Store Forecasting &amp; FEFO OCR
        </span>
      </div>

      {/* Centerpiece: Dark-Bezel Laptop Mockup displaying Real D-inventy Dashboard + 3 Floating Badges */}
      <div className="relative z-10 my-auto py-8">
        <div className="relative max-w-[545px] mx-auto">
          <div className="bg-[#0B1729] rounded-t-2xl p-2.5 sm:p-3 shadow-2xl border border-[#1E3A5F]/60">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-600 mx-auto mb-2" />

            {/* Screen Viewport — Real D-inventy Dashboard Shell */}
            <div className="bg-[#F5F7FA] rounded-xl overflow-hidden grid grid-cols-[126px_1fr] min-h-[300px] border border-slate-200/70">
              {/* Crisp White Left Sidebar */}
              <div className="bg-white border-r border-slate-100 p-2.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 pb-2.5 mb-2 border-b border-slate-100">
                    <BrandLogo size={20} />
                    <span className="text-[11px] font-extrabold text-[#041C3A] tracking-tight">InventIQ</span>
                  </div>
                  <div className="space-y-0.5">
                    {MINI_SIDEBAR.map(({ label, Icon, active, badge }) => (
                      <div
                        key={label}
                        className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg text-[9.5px] font-medium ${
                          active ? 'bg-[#EEF5FF] text-[#007AFF] font-semibold' : 'text-slate-600'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Icon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{label}</span>
                        </span>
                        {badge && (
                          <span className="px-1 py-0.2 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-[8px] font-bold">
                            {badge}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg bg-[#F5F7FA] p-1.5 text-[8.5px] text-slate-500 border border-slate-100">
                  28-Day WMA Active
                </div>
              </div>

              {/* Right Dashboard Content Area */}
              <div className="min-w-0 flex flex-col">
                {/* Mini Topbar */}
                <div className="bg-white border-b border-slate-100 px-3 py-2 flex items-center justify-between">
                  <span className="text-[10.5px] font-bold text-[#041C3A]">Dashboard</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full border border-slate-200 flex items-center justify-center text-slate-500">
                      <Bell className="w-2.5 h-2.5" />
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#EEF5FF] text-[#007AFF] text-[8.5px] font-bold">
                      Om Sai Kirana
                    </span>
                  </div>
                </div>

                <div className="p-2.5 space-y-2.5">
                  {/* Row 1: Unified 4-KPI Strip */}
                  <div className="bg-white rounded-xl border border-slate-100 grid grid-cols-4 divide-x divide-slate-100">
                    <div className="p-2">
                      <p className="text-[8px] text-slate-500 truncate">Monthly Sales</p>
                      <p className="text-[10.5px] font-extrabold text-[#041C3A] mt-0.5">₹91,233</p>
                      <span className="inline-block mt-0.5 text-[7.5px] font-bold px-1 py-0.2 rounded-full bg-[#DCFCE7] text-[#15803D]">
                        ↑ 16%
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="text-[8px] text-slate-500 truncate">Near Stockout</p>
                      <p className="text-[10.5px] font-extrabold text-[#041C3A] mt-0.5">4 SKUs</p>
                      <span className="inline-block mt-0.5 text-[7.5px] font-bold px-1 py-0.2 rounded-full bg-[#FEE2E2] text-[#B91C1C]">
                        Action
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="text-[8px] text-slate-500 truncate">Dead Stock</p>
                      <p className="text-[10.5px] font-extrabold text-[#041C3A] mt-0.5">₹5,040</p>
                      <span className="inline-block mt-0.5 text-[7.5px] font-bold px-1 py-0.2 rounded-full bg-[#FEF3C7] text-[#B45309]">
                        2 idle
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="text-[8px] text-slate-500 truncate">Lead Time</p>
                      <p className="text-[10.5px] font-extrabold text-[#041C3A] mt-0.5">2.2 Days</p>
                      <span className="inline-block mt-0.5 text-[7.5px] font-bold px-1 py-0.2 rounded-full bg-[#DCFCE7] text-[#15803D]">
                        92%
                      </span>
                    </div>
                  </div>

                  {/* Row 2: Top Categories + Smooth Daily Sales Area Curve */}
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-5 bg-white rounded-xl border border-slate-100 p-2">
                      <p className="text-[8.5px] font-bold text-[#041C3A] mb-2">Top Categories</p>
                      <div className="space-y-1.5">
                        {MINI_CATEGORIES.map((c) => (
                          <div key={c.label} className="space-y-0.5">
                            <span className="text-[8px] text-slate-500 block">{c.label}</span>
                            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${c.primary ? 'bg-[#007AFF]' : 'bg-[#BFDBFE]'}`}
                                style={{ width: `${c.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="col-span-7 bg-white rounded-xl border border-slate-100 p-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="inline-flex items-center gap-1 text-[8.5px] font-bold text-[#041C3A]">
                          <BarChart3 className="w-2.5 h-2.5 text-[#007AFF]" /> Daily Sales
                        </span>
                        <span className="text-[8px] font-bold text-[#15803D]">₹38.4k ↑ 16%</span>
                      </div>
                      <svg viewBox="0 0 220 68" className="w-full h-16" aria-hidden="true">
                        <defs>
                          <linearGradient id="authAreaFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#007AFF" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#007AFF" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <rect x="4" y="4" width="28" height="58" rx="3" fill="#F8FAFC" />
                        <rect x="66" y="4" width="28" height="58" rx="3" fill="#F8FAFC" />
                        <rect x="128" y="4" width="28" height="58" rx="3" fill="#F8FAFC" />
                        <rect x="188" y="4" width="28" height="58" rx="3" fill="#F8FAFC" />
                        <path
                          d="M6 52 C32 45, 50 25, 78 36 C108 46, 125 18, 154 26 C180 34, 198 14, 214 18 L214 62 L6 62 Z"
                          fill="url(#authAreaFill)"
                          className="iq-fade-area"
                        />
                        <path
                          d="M6 52 C32 45, 50 25, 78 36 C108 46, 125 18, 154 26 C180 34, 198 14, 214 18"
                          fill="none"
                          stroke="#007AFF"
                          strokeWidth="2"
                          strokeLinecap="round"
                          className="iq-draw-line"
                        />
                        <circle cx="154" cy="26" r="5.5" fill="#007AFF" fillOpacity="0.22" className="animate-pulse" />
                        <circle cx="154" cy="26" r="3" fill="#007AFF" stroke="#FFFFFF" strokeWidth="1.5" />
                      </svg>
                    </div>
                  </div>

                  {/* Row 3: Priority Reorder Alerts mini rows */}
                  <div className="bg-white rounded-xl border border-slate-100 px-2.5 py-2 space-y-1 text-[8.5px]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#041C3A]">Priority Reorders</span>
                      <span className="text-[#007AFF] font-semibold">See All</span>
                    </div>
                    <div className="flex items-center justify-between pt-0.5 border-t border-slate-50">
                      <span className="font-semibold text-[#041C3A]">Fortune Oil 1L · 4 btls left</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-[#FEE2E2] text-[#B91C1C] font-bold">Critical</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Laptop Metallic Chin / Base */}
          <div className="relative h-3.5 bg-gradient-to-b from-[#D5E1EE] to-[#94A3B8] rounded-b-xl -mx-4 shadow-lg flex items-start justify-center">
            <div className="w-16 h-1.5 bg-[#64748B]/50 rounded-b-md" />
          </div>

          {/* Floating Badge 1 (Top-Left): Bill OCR Verified with Laser Scan Beam */}
          <div className="iq-float-slow overflow-hidden absolute -top-6 -left-5 xl:-left-10 bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-slate-100 p-3 max-w-[235px]">
            <div
              aria-hidden="true"
              className="iq-scan-beam pointer-events-none absolute inset-x-0 top-1 h-0.5 bg-gradient-to-r from-transparent via-[#007AFF]/70 to-transparent"
            />
            <div className="relative z-10 flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#007AFF] text-white flex items-center justify-center shrink-0">
                <ReceiptText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold text-[#007AFF] uppercase tracking-wider">
                  Bill OCR Verified
                </p>
                <p className="text-[11px] font-bold text-[#041C3A] mt-0.5 truncate">
                  Fortune Oil 1L · ₹122/pc
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  Batch FO2611A • Exp 11/27
                </p>
              </div>
            </div>
          </div>

          {/* Floating Badge 2 (Bottom-Left): 1-Click WhatsApp Order Ready */}
          <div className="iq-float-alt absolute -bottom-5 -left-4 xl:-left-9 bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-slate-100 px-3.5 py-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0">
              <MessageCircle className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold text-[#041C3A]">
                1-Click WhatsApp Order Ready
              </p>
              <p className="text-[10px] text-slate-500">
                2 Cartons Parle-G &rarr; Sharma Wholesalers
              </p>
            </div>
          </div>

          {/* Floating Badge 3 (Bottom-Right): Safety Stock Alert */}
          <div className="iq-float-delayed absolute -bottom-7 -right-3 xl:-right-7 bg-[#021D3A] text-white rounded-xl shadow-xl border border-white/10 px-3.5 py-2.5 flex items-center gap-2.5">
            <div className="iq-beacon-ring text-amber-300 w-7 h-7 rounded-lg bg-amber-400/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-sky-300">Safety Stock Alert</p>
              <p className="text-[11px] font-semibold text-white">
                Atta 5kg runs out in 1.8 days
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Caption Strip */}
      <div className="relative z-10 text-center">
        <p className="text-xs font-semibold text-[#041C3A]/80 bg-white/60 backdrop-blur-xs inline-block px-4 py-1.5 rounded-full border border-white/80">
          From 60-second evening sales to 1-click WhatsApp restocking.
        </p>
      </div>
    </div>
  );
}
