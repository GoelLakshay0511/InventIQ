import { Link } from 'react-router-dom';
import {
  Headphones,
  Mail,
  Phone,
  BookOpen,
  HelpCircle,
  Settings,
  ScanLine,
  Mic,
  MessageCircle,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import PublicPageShell from '../components/shared/PublicPageShell';

export default function HelpCenterPage() {
  const isLoggedIn = useAuthStore((s) => Boolean(s.accessToken));

  const content = (
    <div className="space-y-6 max-w-5xl mx-auto">
      {isLoggedIn && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
            <Headphones size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#041C3A] font-heading">
              Help Center &amp; Shop Support
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Troubleshooting tips, voice &amp; OCR setup, and direct support contacts
            </p>
          </div>
        </div>
      )}

      {/* Quick Action Resource Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link
          to="/guide"
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:border-[#007AFF] transition-all space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center">
            <BookOpen size={19} />
          </div>
          <h2 className="font-bold text-[#041C3A] text-sm">Step-by-Step User Guide</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Walk through daily Quick-Tap logging, Bill OCR scanning, and WhatsApp carton reorders.
          </p>
        </Link>

        <Link
          to="/faq"
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:border-[#007AFF] transition-all space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center">
            <HelpCircle size={19} />
          </div>
          <h2 className="font-bold text-[#041C3A] text-sm">Browse FAQs</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Answers on FEFO expiry alerts, Dead Stock formulas, CSV uploads, and safety stock buffers.
          </p>
        </Link>

        <Link
          to={isLoggedIn ? '/settings' : '/contact'}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:border-[#007AFF] transition-all space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center">
            {isLoggedIn ? <Settings size={19} /> : <Mail size={19} />}
          </div>
          <h2 className="font-bold text-[#041C3A] text-sm">
            {isLoggedIn ? 'Settings & Diagnostics' : 'Send Support Message'}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {isLoggedIn
              ? 'Update password, configure lead time/safety stock buffers, or refresh app cache.'
              : 'Write directly to the InventIQ team for store onboarding or technical questions.'}
          </p>
        </Link>
      </div>

      {/* Troubleshooting Warm Cream Cards */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <h2 className="font-bold text-[#041C3A] text-sm sm:text-base">Common Troubleshooting Tips</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
          <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-[#041C3A]">
              <Mic size={15} className="text-[#007AFF]" />
              <span>Voice Note Not Hearing?</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Allow microphone access when prompted by your browser or Android app. Speak clearly with numbers before product names.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-[#041C3A]">
              <ScanLine size={15} className="text-[#007AFF]" />
              <span>Bill OCR Skipping Items?</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Ensure the product exists in your Products catalog first, hold the camera steady over well-lit printed bills, or test with the demo bills.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-[#041C3A]">
              <MessageCircle size={15} className="text-[#007AFF]" />
              <span>WhatsApp Order Issue?</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Verify your distributor&apos;s 10-digit Indian mobile number in Suppliers so `wa.me` links open cleanly on mobile &amp; WhatsApp Web.
            </p>
          </div>
        </div>
      </div>

      {/* Contact Strip */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-bold text-[#041C3A] text-sm sm:text-base">Need Direct Assistance?</h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Mail size={14} className="text-[#007AFF]" /> support@inventiq.in
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone size={14} className="text-[#007AFF]" /> Mon–Sat · 9 AM to 7 PM IST
            </span>
          </div>
        </div>

        <Link to="/contact" className="btn-primary text-xs px-4 py-2.5 self-start sm:self-center shrink-0">
          Contact Support Team
        </Link>
      </div>
    </div>
  );

  if (isLoggedIn) return content;

  return (
    <PublicPageShell
      badge="Help Center"
      title="How Can We Help Your Kirana?"
      subtitle="Guides, troubleshooting checklists, and direct support for InventIQ shopkeepers."
      maxWidth="max-w-5xl"
    >
      {content}
    </PublicPageShell>
  );
}
