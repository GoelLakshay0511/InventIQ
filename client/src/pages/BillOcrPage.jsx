import { Link } from 'react-router-dom';
import { ScanLine, ShieldCheck, CalendarClock, TrendingUp, ArrowRight } from 'lucide-react';
import BillOcrWorkspace from '../components/restock/BillOcrWorkspace';

export default function BillOcrPage() {
  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
            <ScanLine size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#041C3A] font-heading">
              Wholesale Bill OCR &amp; Margin Protector
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Snap a supplier bill or upload a challan to update stock, track FEFO expiry batches, and detect cost hikes.
            </p>
          </div>
        </div>

        <Link
          to="/products"
          className="btn-outline text-xs px-3.5 py-2 self-start sm:self-center shrink-0"
        >
          View Stock Ledger <ArrowRight size={14} />
        </Link>
      </div>

      {/* Main Scanner + Helper Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-6">
          <BillOcrWorkspace />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3.5">
            <h2 className="text-sm font-bold text-[#041C3A]">How Bill OCR Protects Your Shop</h2>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
                <CalendarClock size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-[#041C3A]">Batch No. &amp; Expiry Tracking</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Automatically assigns each delivery to an FEFO batch so older stock sells first and near-expiry alerts trigger early.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center shrink-0">
                <TrendingUp size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-[#041C3A]">Rate-Hike Margin Guard</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Flags any item whose billed cost exceeds your catalog cost price so you can adjust selling rates immediately.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                <ShieldCheck size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-[#041C3A]">Supplier Delivery Scorecard</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Confirming matched distributor bills records real delivery turnaround and updates safety stock buffers automatically.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 space-y-2">
            <p className="text-xs font-bold text-[#041C3A]">Photo Scanning Tips</p>
            <ul className="text-[11px] text-slate-600 space-y-1.5 list-disc pl-4">
              <li>Place the printed bill flat in good light without shadows.</li>
              <li>Ensure product names, quantities, and rates are crisp and upright.</li>
              <li>You can tweak Batch #, Expiry Date, Cost, and Qty before confirming.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
