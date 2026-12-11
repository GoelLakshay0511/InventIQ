import { X, Camera } from 'lucide-react';
import BillOcrWorkspace from './BillOcrWorkspace';

export default function InvoiceOcrModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#041C3A]/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
              <Camera size={20} />
            </div>
            <div>
              <h3 className="font-bold text-[#041C3A] text-base sm:text-lg leading-tight">
                Wholesale Bill OCR Scanner
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Scan distributor bills to extract Batch #, Expiry Date, and catch wholesale rate hikes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#041C3A] hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <BillOcrWorkspace
          showCancelButton
          onCancel={onClose}
          onSuccess={onClose}
        />
      </div>
    </div>
  );
}
