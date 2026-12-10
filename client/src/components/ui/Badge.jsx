const toneClasses = {
  critical: 'bg-red-50 text-red-700 ring-red-200',
  high: 'bg-amber-50 text-amber-800 ring-amber-200',
  medium: 'bg-amber-50/60 text-amber-700 ring-amber-100',
  low: 'bg-slate-100 text-slate-700 ring-slate-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200',
};

/**
 * Badge — compact status label.
 *
 * Props:
 *   tone?: 'critical' | 'high' | 'medium' | 'low' | 'success' | 'neutral'
 */
export default function Badge({ tone = 'neutral', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset nums ${toneClasses[tone] ?? toneClasses.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
