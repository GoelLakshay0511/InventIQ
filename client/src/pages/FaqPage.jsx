import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import useAuthStore from '../store/authStore';
import PublicPageShell from '../components/shared/PublicPageShell';

const FAQS = [
  {
    q: 'How does InventIQ track daily cash sales without slowing down my counter?',
    a: 'Use our Top-25 Quick-Tap grid during the day, or switch to Closing Count before locking up — just enter remaining shelf quantities tonight and InventIQ calculates cash sales (Opening − Remaining) automatically.',
  },
  {
    q: 'Do my wholesale distributors need to install any app to receive orders?',
    a: 'No! InventIQ rounds suggested quantities into wholesale cartons and creates a clean, formatted WhatsApp message link (wa.me) that opens directly in your WhatsApp.',
  },
  {
    q: 'How does Wholesale Bill OCR track Batch Numbers, Expiry Dates, and price hikes?',
    a: 'Upload or snap a bill photo in Scan Bill. InventIQ parses item names and quantities, pre-fills Batch No. and Expiry inputs for FEFO tracking, and flags any item whose billed cost exceeds your catalog cost price.',
  },
  {
    q: 'How does the Supplier Reliability Scorecard adjust Safety Stock?',
    a: 'When deliveries arrive, tap Confirm Delivery to record days taken. InventIQ tracks rolling turnaround history — if a supplier averages longer than promised, safety stock buffers expand automatically so you reorder earlier.',
  },
  {
    q: 'What is Dead Stock (30d+) detection and how does it free up cash?',
    a: 'Products with positive shelf stock and zero recorded sales over 30+ days are flagged in Products and Reports with locked capital (₹) calculations and 1-click WhatsApp clearance deal text.',
  },
  {
    q: 'Can I import my existing sales history from Vyapar or Khatabook?',
    a: 'Yes! Open Daily Sales -> Import CSV, upload your .csv export, preview auto-matched products, and either load them into counters to review or deduct stock immediately.',
  },
  {
    q: 'Does InventIQ work smoothly on both Android smartphones and shop PCs?',
    a: 'Yes. Smartphones get a thumb-friendly 5-tab bottom navigation bar and stacked mobile cards, while desktop browsers show the collapsible sidebar and full multi-column tables.',
  },
];

export default function FaqPage() {
  const isLoggedIn = useAuthStore((s) => Boolean(s.accessToken));
  const [openIndex, setOpenIndex] = useState(0);

  const content = (
    <div className="space-y-6 max-w-3xl mx-auto">
      {isLoggedIn && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
            <HelpCircle size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#041C3A] font-heading">
              Frequently Asked Questions
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Tap any question below to view how InventIQ works in your shop
            </p>
          </div>
        </div>
      )}

      {/* Conversational Staggered Q&A Chat Layout */}
      <div className="space-y-4">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 mt-2.5 text-xs font-extrabold text-[#007AFF] w-7">
                  Q{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className={`flex-1 text-left px-4 sm:px-5 py-3.5 rounded-2xl border transition-all shadow-2xs ${
                    isOpen
                      ? 'bg-[#EEF5FF] border-[#007AFF] text-[#041C3A]'
                      : 'bg-white border-slate-100 hover:border-slate-200 text-[#041C3A]'
                  }`}
                >
                  <span className="text-sm font-bold leading-snug block">{item.q}</span>
                </button>
              </div>

              {isOpen && (
                <div className="flex items-start justify-end gap-2.5 pl-6 sm:pl-12">
                  <div className="bg-[#FAF8F4] border border-[#EFEAE0] rounded-2xl px-4 sm:px-5 py-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed shadow-2xs max-w-2xl">
                    {item.a}
                  </div>
                  <span className="shrink-0 mt-2.5 text-xs font-extrabold text-[#041C3A]">
                    Ans
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  if (isLoggedIn) return content;

  return (
    <PublicPageShell
      badge="Trending FAQs"
      title="Frequently Asked Questions"
      subtitle="Clear answers about Quick-Tap sales, Bill OCR, Supplier Scorecards, and mobile access."
      maxWidth="max-w-4xl"
    >
      {content}
    </PublicPageShell>
  );
}
