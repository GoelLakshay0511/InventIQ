import PublicPageShell from '../components/shared/PublicPageShell';

export default function TermsPage() {
  return (
    <PublicPageShell
      badge="Platform Terms"
      title="Terms of Service"
      subtitle="Effective: 2026 · Guidelines for using the InventIQ Kirana Platform"
      maxWidth="max-w-4xl"
    >
      <div className="rounded-xl bg-[#FAF8F4] border border-slate-200 px-5 py-4 mb-8 text-sm text-slate-700">
        Please review these Terms of Service carefully before using the InventIQ application. By
        registering a store account, you agree to these operational guidelines.
      </div>

      <div className="space-y-8 text-sm sm:text-base text-slate-600 leading-relaxed">
        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">1. Service Scope</h2>
          <p>
            InventIQ provides neighborhood kirana retail stores with predictive demand forecasting,
            Quick-Tap and voice daily sales logging, wholesale bill OCR parsing, and WhatsApp order
            shortcuts.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">2. Account Responsibility</h2>
          <p>
            Store owners are responsible for safeguarding login credentials and verifying scanned
            invoice quantities, batch numbers, and expiry dates before confirming stock updates.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">3. Forecast &amp; Reorder Estimates</h2>
          <p>
            Reorder points, safety stock figures, and distributor scorecard averages are automated
            decision aids. Store managers retain sole discretion over supplier purchase commitments.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#041C3A] mb-2">4. Contact</h2>
          <p>
            For questions regarding these terms or project support, reach out to{' '}
            <strong>legal@inventiq.in</strong>.
          </p>
        </section>
      </div>
    </PublicPageShell>
  );
}
