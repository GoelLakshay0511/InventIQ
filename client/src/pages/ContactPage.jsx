import { useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, Mail, MapPin } from 'lucide-react';
import PublicPageShell from '../components/shared/PublicPageShell';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', storeName: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      toast.success('Thank you! Your message has been received.');
      setForm({ name: '', email: '', phone: '', storeName: '', message: '' });
    }, 500);
  };

  return (
    <PublicPageShell
      badge="We'd Love to Hear From You"
      title="Contact Us"
      subtitle="Have questions about store setup, WhatsApp carton ordering, or our forecasting engine? Reach out anytime."
      maxWidth="max-w-5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <h2 className="font-heading text-xl font-bold text-[#041C3A]">Send a Message</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-6">
            Fill out this form and we will follow up promptly.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#041C3A] mb-1.5">Your Name *</label>
              <input
                required
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Ramesh Kumar"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-base sm:text-sm text-[#041C3A] focus:bg-white focus:border-[#007AFF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#041C3A] mb-1.5">Phone Number *</label>
                <input
                  required
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-base sm:text-sm text-[#041C3A] focus:bg-white focus:border-[#007AFF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#041C3A] mb-1.5">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="ramesh@kirana.in"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-base sm:text-sm text-[#041C3A] focus:bg-white focus:border-[#007AFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#041C3A] mb-1.5">Kirana Store Name</label>
              <input
                type="text"
                name="storeName"
                value={form.storeName}
                onChange={handleChange}
                placeholder="e.g. Om Sai Super Market"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-base sm:text-sm text-[#041C3A] focus:bg-white focus:border-[#007AFF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#041C3A] mb-1.5">Your Message *</label>
              <textarea
                required
                rows={4}
                name="message"
                value={form.message}
                onChange={handleChange}
                placeholder="How can we help your store?"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-base sm:text-sm text-[#041C3A] focus:bg-white focus:border-[#007AFF] focus:outline-none resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#007AFF] hover:bg-[#0062CC] text-white font-bold text-sm py-3 shadow-md shadow-blue-500/20 transition cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <h3 className="font-heading text-lg font-bold text-[#041C3A]">Contact Details</h3>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#007AFF] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#041C3A]">Email</p>
                <p className="text-xs sm:text-sm text-slate-600">support@inventiq.in</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#007AFF] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#041C3A]">Project Context</p>
                <p className="text-xs sm:text-sm text-slate-600">Kirana Retail &amp; Inventory Engineering</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#007AFF] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#041C3A]">Nightly Forecast Cron</p>
                <p className="text-xs sm:text-sm text-slate-600">Runs 11:00 PM IST automatically</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F2F7FF] border border-blue-100 p-6 space-y-3">
            <h3 className="font-heading text-base font-bold text-[#041C3A]">Quick Answers</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              <strong className="text-[#041C3A]">Does WhatsApp ordering need a paid API?</strong>
              <br />
              No—InventIQ generates standard `wa.me` deep links straight from your device.
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              <strong className="text-[#041C3A]">Can I import Khatabook or Vyapar exports?</strong>
              <br />
              Yes—upload weekly CSV exports on the Quick-Tap page to sync product sales logs.
            </p>
          </div>
        </div>
      </div>
    </PublicPageShell>
  );
}
