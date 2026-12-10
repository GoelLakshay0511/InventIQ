import { Link } from 'react-router-dom';

const iconTones = {
  neutral: 'bg-slate-100 text-slate-600',
  critical: 'bg-red-50 text-red-600',
  warning: 'bg-amber-50 text-amber-700',
  success: 'bg-emerald-50 text-emerald-700',
};

/**
 * StatCard — KPI tile with an icon, value, and optional link.
 *
 * Props:
 *   icon: lucide icon component
 *   label: string
 *   value: string | number
 *   hint?: string — short supporting line under the value
 *   tone?: 'neutral' | 'critical' | 'warning' | 'success'
 *   to?: string — makes the whole card a router link
 */
export default function StatCard({ icon: Icon, label, value, hint, tone = 'neutral', to }) {
  const content = (
    <div className="card card-interactive flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconTones[tone] ?? iconTones.neutral}`}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="nums mt-1 text-2xl font-bold leading-tight text-slate-900">{value}</p>
        {hint && <p className="mt-0.5 truncate text-[11px] text-slate-500">{hint}</p>}
      </div>
    </div>
  );

  return to ? (
    <Link to={to} className="block h-full rounded-xl">
      {content}
    </Link>
  ) : (
    content
  );
}
