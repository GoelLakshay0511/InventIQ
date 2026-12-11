import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { X, PackagePlus, ArrowRight } from 'lucide-react';
import apiClient from '../../api/client';

export default function QuickRestockModal({ product, onClose }) {
  const qc = useQueryClient();
  const [cartons, setCartons] = useState(1);
  const [batchNumber, setBatchNumber] = useState(
    () => `B-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`
  );
  const [expiryDate, setExpiryDate] = useState('');

  const packSize = product?.packSize || 1;
  const unitsToAdd = cartons * packSize;
  const newStock = (product?.currentStock || 0) + unitsToAdd;

  const restockMutation = useMutation({
    mutationFn: () =>
      apiClient.post(`/products/${product._id}/restock`, {
        quantity: unitsToAdd,
        batchNumber: batchNumber.trim() || undefined,
        expiryDate: expiryDate || null,
      }),
    onSuccess: () => {
      toast.success(`Restocked +${unitsToAdd} ${product.unit || 'units'} of ${product.name}!`);
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['expiry-alerts'] });
      qc.invalidateQueries({ queryKey: ['dead-stock'] });
      onClose();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to restock product.');
    },
  });

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#041C3A]/45 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center">
              <PackagePlus size={18} />
            </div>
            <div>
              <h3 className="font-bold text-[#041C3A] text-sm">Receive Delivery Stock</h3>
              <p className="text-[11px] text-slate-500">Log incoming cartons &amp; FEFO batch</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#041C3A] hover:bg-slate-100 transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Product Details */}
        <div className="bg-[#F5F7FA] rounded-xl p-3 border border-slate-100">
          <h4 className="font-bold text-[#041C3A] text-sm leading-snug">{product.name}</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Pack size: <strong className="text-[#041C3A]">{packSize} {product.unit || 'units'} per carton</strong>
          </p>
        </div>

        {/* Cartons selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#041C3A] block">
            Cartons Delivered by Supplier
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 5, 10].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCartons(c)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold transition-all ${
                  cartons === c
                    ? 'bg-[#007AFF] text-white border-[#007AFF] shadow-sm shadow-blue-500/20'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#93C5FD] hover:bg-[#F8FBFF]'
                }`}
              >
                {c} ctn
              </button>
            ))}
          </div>
        </div>

        {/* Stock change preview */}
        <div className="bg-[#F8FBFF] border border-[#DBEAFE] rounded-xl p-3 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-semibold tracking-wider">Incoming</span>
            <span className="font-bold text-[#007AFF] text-sm">+{unitsToAdd} {product.unit}</span>
          </div>
          <ArrowRight size={15} className="text-[#007AFF]" />
          <div className="text-right">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold tracking-wider">New Stock</span>
            <span className="font-extrabold text-[#041C3A] text-sm nums">
              {product.currentStock} → {newStock}
            </span>
          </div>
        </div>

        {/* Batch & Expiry (optional, for FEFO tracking) */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Batch #</label>
            <input
              type="text"
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
              placeholder="e.g. B-261208"
              className="input-field text-xs py-2"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Expiry Date</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="input-field text-xs py-2"
              title="Batch Expiry Date"
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="btn-outline flex-1 text-xs py-2.5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => restockMutation.mutate()}
            disabled={restockMutation.isPending}
            className="btn-primary flex-1 text-xs py-2.5 font-bold"
          >
            {restockMutation.isPending ? 'Updating…' : 'Add to Stock'}
          </button>
        </div>
      </div>
    </div>
  );
}
