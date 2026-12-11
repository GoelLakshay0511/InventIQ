import PublicPageShell from '../components/shared/PublicPageShell';

export default function PrivacyPage() {
  return (
    <PublicPageShell
      badge="Privacy & Security"
      title="Privacy Policy"
      subtitle="Last Updated: 2026 · Committed to protecting kirana store data privacy"
      maxWidth="max-w-4xl"
    >
      <div className="rounded-xl bg-[#F2F7FF] border border-blue-100 px-5 py-4 mb-8 text-sm text-[#041C3A]">
        <strong>Summary:</strong> InventIQ does not sell, lease, or distribute your store inventory
        or sales records to third parties. Your data is used solely for inventory forecasting, batch
        expiry tracking, and supplier reorder preparation.
      </div>

      <div className="space-y-8 text-sm sm:text-base text-slate-600 leading-relaxed">
        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">1. Information We Collect</h2>
          <p className="mb-2">When you register and use InventIQ, we store only what your store workflow requires:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Store Account Data:</strong> Owner name, store name, mobile number, pincode, email address, and bcrypt-hashed password.</li>
            <li><strong>Inventory &amp; Batches:</strong> Product names, categories, carton pack sizes, lead times, batch numbers, and expiry dates.</li>
            <li><strong>Daily Sales Logs:</strong> Units sold logged via Quick-Tap, voice entry, or CSV import.</li>
            <li><strong>Distributor Directory:</strong> Supplier names, phone numbers, delivery turnaround logs, and minimum order values.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">2. How Data Is Processed</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Demand Forecasting:</strong> Weighted Moving Average forecasts and safety stock buffers computed across your store&apos;s own sales logs.</li>
            <li><strong>WhatsApp Order Formatting:</strong> Generating pre-filled `wa.me` links directly in the browser or app without sharing your database externally.</li>
            <li><strong>Session Authentication:</strong> Stateless JWT access tokens paired with HTTP-only refresh cookies.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">3. Security &amp; Storage</h2>
          <p>
            Passwords are salted and hashed with bcrypt, OTP codes are SHA-256 hashed with short expiration TTLs, and records persist in MongoDB scoped strictly by user ID.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">4. Support Inquiries</h2>
          <p>
            You retain full ownership of your catalog and sales records. Contact <strong>privacy@inventiq.in</strong> for data export or account assistance.
          </p>
        </section>
      </div>
    </PublicPageShell>
  );
}
