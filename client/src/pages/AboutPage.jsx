import { Link } from 'react-router-dom';
import { Cpu, Lightbulb, Target } from 'lucide-react';
import PublicPageShell from '../components/shared/PublicPageShell';

const CARDS = [
  {
    icon: Target,
    tint: 'bg-[#EFF6FF] text-[#007AFF]',
    title: 'Our Mission',
    body: 'To eliminate stockouts and dead capital for neighborhood kirana store owners through simple, zero-friction daily tap-ins and automated restock suggestions.',
  },
  {
    icon: Lightbulb,
    tint: 'bg-sky-50 text-sky-600',
    title: 'The Kirana Workflow',
    body: 'Kirana shopkeepers work 14+ hours a day without time for complex ERP forms. InventIQ works in under 60 seconds with Top-25 +/- Quick-Tap buttons, Hinglish voice, and CSV import.',
  },
  {
    icon: Cpu,
    tint: 'bg-indigo-50 text-indigo-600',
    title: 'Forecasting & OCR',
    body: 'Weighted Moving Averages across 28-day history, weekend and salary-week multipliers, dynamic distributor lead times, and Tesseract Invoice OCR with FEFO batch expiry sync.',
  },
];

export default function AboutPage() {
  return (
    <PublicPageShell
      badge="Empowering Neighborhood Kiranas"
      title="About InventIQ"
      subtitle="Smart Kirana inventory forecasting designed to bridge retail shopkeeper intuition with practical replenishment automation."
      maxWidth="max-w-5xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {CARDS.map(({ icon: Icon, tint, title, body }) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${tint}`}>
              <Icon className="w-5 h-5" />
            </div>
            <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">{title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-200 pt-10 space-y-5">
        <h2 className="font-heading text-2xl font-extrabold text-[#041C3A]">
          Built for Web &amp; Mobile Installability
        </h2>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          InventIQ combines a responsive React web app, installable PWA caching, and Android
          Capacitor support with direct WhatsApp distributor deep links (`wa.me`).
        </p>

        <div className="rounded-2xl bg-[#F2F7FF] border border-blue-100 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-bold text-base text-[#041C3A]">Ready to organize your store stock?</p>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Set up your store profile and distributor list in minutes.
            </p>
          </div>
          <Link
            to="/register"
            className="bg-[#007AFF] hover:bg-[#0062CC] text-white text-sm font-bold px-5 py-2.5 rounded-lg shadow-sm shadow-blue-500/20 transition shrink-0"
          >
            Create Store Account &rarr;
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
