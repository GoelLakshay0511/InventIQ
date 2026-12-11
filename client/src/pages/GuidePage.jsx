import { Link } from 'react-router-dom';
import {
  BookOpen,
  Zap,
  ScanLine,
  MessageCircle,
  Truck,
  PackageX,
  Mic,
  FileSpreadsheet,
  ArrowRight,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import PublicPageShell from '../components/shared/PublicPageShell';

const GUIDE_STEPS = [
  {
    step: '01',
    title: '60-Second Daily Sales (Quick-Tap & Closing Count)',
    icon: Zap,
    route: '/sales/quick-tap',
    actionLabel: 'Open Quick-Tap',
    points: [
      'Use Quick-Tap for fast-moving daily staples — single taps increment units sold with FEFO batch deduction.',
      'Prefer counting shelves at closing time? Switch to Closing Count, type remaining shelf stock, and InventIQ auto-computes Sold = Opening − Remaining.',
      'Hold Voice Note to speak sales naturally in Hinglish or English (e.g. "10 milk 5 fortune oil 12 parle-g").',
    ],
  },
  {
    step: '02',
    title: 'Scan Wholesale Bills with OCR (Batches & Cost Hikes)',
    icon: ScanLine,
    route: '/bill-ocr',
    actionLabel: 'Open Bill OCR',
    points: [
      'Snap a distributor invoice photo or upload PNG/JPG/TXT bills inside Scan Bill.',
      'Review matched items, adjust Batch Number and Expiry Date for First-Expired-First-Out (FEFO) tracking.',
      'Watch the Rate-Hike Guard: if billed cost is higher than your old catalog cost, update your selling price in 1 click.',
    ],
  },
  {
    step: '03',
    title: '1-Click WhatsApp Carton Reorder & MOV Optimizer',
    icon: MessageCircle,
    route: '/reorder',
    actionLabel: 'Open Reorder List',
    points: [
      'Low and critical items are grouped by supplier with cartons rounded cleanly to wholesale pack sizes.',
      'Track the Minimum Order Value (MOV) progress bar and adjust carton steppers to qualify for free supplier delivery.',
      'Tap Send WhatsApp Order to open a formatted WhatsApp message ready to send to your distributor.',
    ],
  },
  {
    step: '04',
    title: 'Supplier Reliability Scorecard (Dynamic Lead Time)',
    icon: Truck,
    route: '/distributors',
    actionLabel: 'View Suppliers',
    points: [
      'Every time wholesale stock arrives, tap Confirm Delivery and enter the days taken.',
      'InventIQ keeps a rolling average of recent deliveries: consistently late wholesalers trigger earlier Safety Stock alerts automatically.',
    ],
  },
  {
    step: '05',
    title: 'Dead Stock & Near-Expiry Recovery',
    icon: PackageX,
    route: '/reports',
    actionLabel: 'Open Reports',
    points: [
      'Filter idle items with 0 sales in 30+ days from Products or Reports to free locked working capital.',
      'Copy pre-written WhatsApp clearance deals directly from Reports to move stagnant stock cleanly.',
    ],
  },
];

export default function GuidePage() {
  const isLoggedIn = useAuthStore((s) => Boolean(s.accessToken));

  const content = (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header banner inside authenticated workspace */}
      {isLoggedIn && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
            <BookOpen size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#041C3A] font-heading">
              InventIQ Shopkeeper User Guide
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Practical 5-step daily playbook for Indian kirana &amp; general store owners
            </p>
          </div>
        </div>
      )}

      {/* Playbook Cards */}
      <div className="space-y-4">
        {GUIDE_STEPS.map(({ step, title, icon: Icon, route, actionLabel, points }) => (
          <div
            key={step}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
          >
            <div className="flex items-start gap-3.5 flex-1">
              <div className="w-11 h-11 rounded-2xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
                <Icon size={20} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EEF5FF] text-[#007AFF]">
                    Step {step}
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-[#041C3A]">{title}</h2>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 list-disc pl-4">
                  {points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>

            {isLoggedIn && (
              <Link
                to={route}
                className="btn-outline text-xs px-3.5 py-2 shrink-0 self-start md:self-center"
              >
                {actionLabel} <ArrowRight size={14} />
              </Link>
            )}
          </div>
        ))}
      </div>

      {/* Warm Cream Tips Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#041C3A] font-bold text-sm">
            <Mic size={16} className="text-[#007AFF]" />
            <span>Voice Note Tip (Hinglish &amp; English)</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Tap <strong>Voice Note</strong> on the Daily Sales page and say items with quantities such as:{' '}
            <em>&ldquo;5 fortune oil 10 amul milk 12 parle g&rdquo;</em>. Matched items update your sales counters automatically.
          </p>
        </div>

        <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#041C3A] font-bold text-sm">
            <FileSpreadsheet size={16} className="text-[#007AFF]" />
            <span>Vyapar &amp; Khatabook CSV Sync</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Export daily itemized CSV reports from Vyapar or Khatabook and upload them in the <strong>Import CSV</strong> tab.
            You can preview matched SKUs before deducting stock.
          </p>
        </div>
      </div>
    </div>
  );

  if (isLoggedIn) return content;

  return (
    <PublicPageShell
      badge="User Guide"
      title="InventIQ Daily Store Playbook"
      subtitle="Learn how neighborhood kiranas save hours every week with Quick-Tap, Bill OCR, and 1-click WhatsApp restocking."
      maxWidth="max-w-5xl"
    >
      {content}
    </PublicPageShell>
  );
}
