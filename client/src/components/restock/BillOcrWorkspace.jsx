import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Camera,
  RefreshCw,
  Plus,
  Minus,
  TrendingUp,
  FileText,
} from 'lucide-react';
import apiClient from '../../api/client';

/**
 * Shared Bill OCR scanner, review table, FEFO batch editor, and Rate-Hike Guard.
 * Used both inside InvoiceOcrModal and on the full-page BillOcrPage.
 */
export default function BillOcrWorkspace({ onSuccess, onCancel, showCancelButton = false }) {
  const qc = useQueryClient();

  const [invoiceFile, setInvoiceFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [scannedData, setScannedData] = useState(null);
  const [editedItems, setEditedItems] = useState([]);
  const [showRawOcr, setShowRawOcr] = useState(false);
  const [sellingDrafts, setSellingDrafts] = useState({});
  const [updatedSellingIds, setUpdatedSellingIds] = useState({});

  const { data: catalogProducts = [] } = useQuery({
    queryKey: ['products-ocr-lookup'],
    queryFn: async () => {
      const res = await apiClient.get('/products', { params: { limit: 500 } });
      return res.data?.products || [];
    },
    staleTime: 60_000,
  });

  const productById = useMemo(() => {
    const map = {};
    for (const p of catalogProducts) {
      map[p._id] = p;
    }
    return map;
  }, [catalogProducts]);

  const scanMutation = useMutation({
    mutationFn: async (payload) => {
      if (payload.preset) {
        const res = await apiClient.post('/products/restock/ocr', { preset: payload.preset });
        return res.data?.data || res.data;
      }

      const formData = new FormData();
      formData.append('invoice', payload.file);
      const res = await apiClient.post('/products/restock/ocr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data?.data || res.data;
    },
    onSuccess: (data) => {
      setScannedData(data);
      const items = data.items || [];
      setEditedItems(items);
      setSellingDrafts({});
      setUpdatedSellingIds({});
      toast.success(`OCR Scan Complete: Detected ${items.length} product(s)!`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to scan invoice OCR.');
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/products/restock/confirm', payload),
    onSuccess: (res) => {
      const msg = res.data?.message || 'Successfully updated inventory stock!';
      toast.success(msg, { duration: 4000 });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['products-ocr-lookup'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['distributors'] });
      qc.invalidateQueries({ queryKey: ['expiry-alerts'] });
      qc.invalidateQueries({ queryKey: ['dead-stock'] });
      resetWorkspace();
      onSuccess?.(res.data);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to confirm restock.');
    },
  });

  const updateSellingPriceMutation = useMutation({
    mutationFn: ({ productId, sellingPrice }) =>
      apiClient.put(`/products/${productId}`, { sellingPrice }),
    onSuccess: (_res, vars) => {
      setUpdatedSellingIds((prev) => ({ ...prev, [vars.productId]: vars.sellingPrice }));
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-ocr-lookup'] });
      toast.success(`Selling price updated to ₹${vars.sellingPrice}`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update selling price.');
    },
  });

  const resetWorkspace = () => {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setInvoiceFile(null);
    setFilePreviewUrl(null);
    setScannedData(null);
    setEditedItems([]);
    setShowRawOcr(false);
    setSellingDrafts({});
    setUpdatedSellingIds({});
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInvoiceFile(file);

    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    if (file.type.startsWith('image/')) {
      setFilePreviewUrl(URL.createObjectURL(file));
    } else {
      setFilePreviewUrl(null);
    }

    scanMutation.mutate({ file });
    e.target.value = '';
  };

  const handlePresetSelect = (presetKey) => {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setInvoiceFile(null);
    setFilePreviewUrl(null);
    scanMutation.mutate({ preset: presetKey });
  };

  const updateItemQty = (index, delta) => {
    setEditedItems((prev) => {
      const copy = [...prev];
      const target = { ...copy[index] };
      const newQty = Math.max(1, (target.quantityReceived || 0) + delta);
      target.quantityReceived = newQty;
      target.newStock = target.currentStock + newQty;
      target.subtotal = newQty * (target.unitCost || 0);
      copy[index] = target;
      return copy;
    });
  };

  const updateItemField = (index, field, value) => {
    setEditedItems((prev) => {
      const copy = [...prev];
      const next = { ...copy[index], [field]: value };
      if (field === 'unitCost') {
        const numeric = Math.max(0, Number(value) || 0);
        next.unitCost = numeric;
        next.subtotal = (next.quantityReceived || 0) * numeric;
      }
      copy[index] = next;
      return copy;
    });
  };

  const handleConfirm = () => {
    if (!editedItems.length) {
      toast.error('No items to restock.');
      return;
    }
    confirmMutation.mutate({
      supplierName: scannedData?.supplierName,
      invoiceNumber: scannedData?.invoiceNumber,
      items: editedItems,
    });
  };

  const totalUnits = editedItems.reduce((sum, item) => sum + (item.quantityReceived || 0), 0);
  const totalAmount = editedItems.reduce((sum, item) => sum + (item.subtotal || 0), 0);

  const costHikes = useMemo(() => {
    return editedItems
      .map((item) => {
        const prod = productById[item.productId];
        if (!prod || !item.unitCost || !prod.costPrice) return null;
        if (item.unitCost <= prod.costPrice) return null;

        const diff = item.unitCost - prod.costPrice;
        const currentSell = updatedSellingIds[prod._id] ?? prod.sellingPrice;
        const oldMarginPct = prod.sellingPrice > 0
          ? Math.round(((prod.sellingPrice - prod.costPrice) / prod.sellingPrice) * 100)
          : 0;
        const newMarginPct = currentSell > 0
          ? Math.round(((currentSell - item.unitCost) / currentSell) * 100)
          : 0;
        const suggestedSell = Math.ceil(prod.sellingPrice + diff);

        return {
          productId: prod._id,
          productName: item.productName,
          oldCost: prod.costPrice,
          newCost: item.unitCost,
          diff,
          currentSell,
          oldMarginPct,
          newMarginPct,
          suggestedSell,
        };
      })
      .filter(Boolean);
  }, [editedItems, productById, updatedSellingIds]);

  return (
    <div className="space-y-4">
      {!scannedData && (
        <div className="space-y-4">
          {/* Upload / Camera Dropzone */}
          <div className="border-2 border-dashed border-[#93C5FD] rounded-2xl p-6 sm:p-8 text-center bg-[#F8FBFF] hover:bg-[#EEF5FF]/70 transition-colors">
            <input
              type="file"
              accept="image/*,.txt,.csv"
              id="invoice-photo-input"
              className="hidden"
              onChange={handleFileChange}
            />
            <input
              type="file"
              accept="image/*"
              capture="environment"
              id="invoice-camera-input"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="w-12 h-12 rounded-2xl bg-white border border-[#DBEAFE] text-[#007AFF] mx-auto flex items-center justify-center shadow-xs mb-3">
              {scanMutation.isPending ? (
                <RefreshCw size={22} className="animate-spin" />
              ) : (
                <Upload size={22} />
              )}
            </div>

            <p className="text-sm sm:text-base font-bold text-[#041C3A]">
              {scanMutation.isPending ? 'Reading Wholesale Bill with OCR…' : 'Upload or Snap Supplier Bill'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Extracts quantities, unit rates, Batch No., and Expiry Date from PNG, JPG, WEBP photos or TXT/CSV challans.
            </p>

            <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <label
                htmlFor="invoice-photo-input"
                className="btn-primary text-xs px-4 py-2.5 cursor-pointer w-full sm:w-auto"
              >
                <FileText size={15} /> Choose Bill File
              </label>
              <label
                htmlFor="invoice-camera-input"
                className="btn-outline text-xs px-4 py-2.5 cursor-pointer bg-white w-full sm:w-auto"
              >
                <Camera size={15} /> Take Camera Photo
              </label>
            </div>
          </div>

          {/* Instant Demo Presets */}
          <div className="bg-[#F5F7FA] rounded-2xl p-4 border border-slate-100 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#041C3A]">
              <FileText size={14} className="text-[#007AFF]" />
              <span>Instant Demo Bills (1-Click Test)</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handlePresetSelect('sharma')}
                disabled={scanMutation.isPending}
                className="btn-outline text-xs py-2 px-3 bg-white hover:bg-[#EEF5FF] border-slate-200 text-[#041C3A]"
              >
                Sharma Bros Bill (Oil, Parle-G, Maggi, Colgate)
              </button>
              <button
                type="button"
                onClick={() => handlePresetSelect('dairy')}
                disabled={scanMutation.isPending}
                className="btn-outline text-xs py-2 px-3 bg-white hover:bg-[#EEF5FF] border-slate-200 text-[#041C3A]"
              >
                Mumbai Dairy Bill (Milk, Butter, Curd, Frooti)
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 flex-wrap gap-2">
              <span className="text-[11px] text-slate-500 font-medium">
                Sample PNG bills you can download &amp; re-upload:
              </span>
              <div className="flex flex-wrap gap-2 items-center">
                <a
                  href="/demo-invoices/invoice_sharma_traders.png"
                  download="invoice_sharma_traders.png"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-[#007AFF] bg-[#EEF5FF] px-2.5 py-1 rounded-lg hover:bg-[#DBEAFE] transition font-semibold"
                >
                  Sharma Bros Bill.png
                </a>
                <a
                  href="/demo-invoices/invoice_mumbai_dairy.png"
                  download="invoice_mumbai_dairy.png"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-[#15803D] bg-[#DCFCE7] px-2.5 py-1 rounded-lg hover:brightness-95 transition font-semibold"
                >
                  Mumbai Dairy Bill.png
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scanned Review Stage */}
      {scannedData && (
        <div className="space-y-4">
          {/* Meta Header */}
          <div className="bg-[#EEF5FF] border border-[#DBEAFE] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              {filePreviewUrl && (
                <img
                  src={filePreviewUrl}
                  alt={invoiceFile?.name || 'Scanned bill preview'}
                  className="w-12 h-12 rounded-xl object-cover border border-[#93C5FD] shrink-0"
                />
              )}
              <div className="min-w-0">
                <span className="text-slate-500 block text-[11px]">Supplier / Distributor</span>
                <span className="font-bold text-[#041C3A] text-sm truncate block">
                  {scannedData.supplierName || 'Wholesale Supplier'}
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 block text-[11px]">Invoice #</span>
              <span className="font-semibold text-[#007AFF] bg-white px-2.5 py-1 rounded-lg border border-[#DBEAFE] inline-block mt-0.5">
                {scannedData.invoiceNumber || 'N/A'}
              </span>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              {scannedData.ocrEngine === 'tesseract.js' && (
                <span className="text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] px-2.5 py-1 rounded-full">
                  Tesseract OCR{scannedData.ocrConfidence ? ` (${scannedData.ocrConfidence}%)` : ''}
                </span>
              )}
              {scannedData.rawOcrText && (
                <button
                  type="button"
                  onClick={() => setShowRawOcr((v) => !v)}
                  className="text-xs text-slate-600 hover:text-[#041C3A] underline font-medium"
                >
                  {showRawOcr ? 'Hide OCR Text' : 'Raw OCR Text'}
                </button>
              )}
              <button
                type="button"
                onClick={resetWorkspace}
                className="text-xs text-[#007AFF] hover:underline flex items-center gap-1 font-semibold"
              >
                <RefreshCw size={12} /> Scan Another
              </button>
            </div>
          </div>

          {showRawOcr && scannedData.rawOcrText && (
            <pre className="bg-[#021D3A] text-slate-100 text-[11px] p-3.5 rounded-xl max-h-40 overflow-y-auto whitespace-pre-wrap font-mono">
              {scannedData.rawOcrText}
            </pre>
          )}

          {/* Margin Protector Banner when scanned cost > current catalog costPrice */}
          {costHikes.length > 0 && (
            <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#B91C1C]">
                <TrendingUp size={15} className="shrink-0" />
                <span>
                  Rate-Hike Guard: {costHikes.length} item(s) billed higher than your catalog cost price
                </span>
              </div>

              <div className="space-y-2">
                {costHikes.map((hike) => {
                  const draftVal = sellingDrafts[hike.productId] ?? hike.suggestedSell;
                  const alreadyUpdated = updatedSellingIds[hike.productId] !== undefined;
                  return (
                    <div
                      key={hike.productId}
                      className="bg-white rounded-xl border border-red-100 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#041C3A]">{hike.productName}</p>
                        <p className="text-[11px] text-slate-600">
                          Cost: <span className="line-through text-slate-400">₹{hike.oldCost}</span>{' '}
                          <strong className="text-[#B91C1C]">→ ₹{hike.newCost}</strong> (+₹{hike.diff.toFixed(0)})
                          {' · '}
                          Margin at ₹{hike.currentSell}:{' '}
                          <strong className={hike.newMarginPct < 8 ? 'text-[#B91C1C]' : 'text-[#041C3A]'}>
                            {hike.newMarginPct}%
                          </strong>{' '}
                          (was {hike.oldMarginPct}%)
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {alreadyUpdated ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] font-bold text-[11px]">
                            <CheckCircle2 size={12} /> Selling @ ₹{updatedSellingIds[hike.productId]}
                          </span>
                        ) : (
                          <>
                            <span className="text-[11px] text-slate-500">New MRP/Sell ₹</span>
                            <input
                              type="number"
                              min="1"
                              value={draftVal}
                              onChange={(e) =>
                                setSellingDrafts((prev) => ({
                                  ...prev,
                                  [hike.productId]: e.target.value,
                                }))
                              }
                              className="w-16 px-2 py-1 text-xs border border-slate-200 rounded-lg font-bold text-[#041C3A]"
                            />
                            <button
                              type="button"
                              disabled={updateSellingPriceMutation.isPending}
                              onClick={() =>
                                updateSellingPriceMutation.mutate({
                                  productId: hike.productId,
                                  sellingPrice: Math.max(1, Number(draftVal) || hike.suggestedSell),
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-[#007AFF] hover:bg-[#0062CC] text-white font-semibold text-[11px] transition-colors"
                            >
                              Update Price
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Editable Line Items */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
            <div className="bg-[#F5F7FA] px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-[#041C3A] flex justify-between items-center">
              <span>Detected Products ({editedItems.length})</span>
              <span className="nums">Est. Total: ₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>

            <div className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto scroll-thin">
              {editedItems.map((item, idx) => {
                const catalog = productById[item.productId];
                const isHiked =
                  catalog && item.unitCost > 0 && catalog.costPrice > 0 && item.unitCost > catalog.costPrice;

                return (
                  <div
                    key={`${item.productId || idx}-${idx}`}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FBFF]/60"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] shrink-0" title="Matched to catalog" />
                        <span className="font-bold text-[#041C3A] truncate">{item.productName}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D]">
                          Matched
                        </span>
                        {isHiked && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C]">
                            Rate ↑ vs ₹{catalog.costPrice}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span>Stock: {item.currentStock}</span>
                        <ArrowRight size={11} className="text-slate-400" />
                        <span className="font-bold text-[#15803D]">
                          {item.newStock} {item.unit}
                        </span>
                        <span>· Rate ₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={item.unitCost ?? 0}
                          onChange={(e) => updateItemField(idx, 'unitCost', e.target.value)}
                          className="w-16 text-[11px] px-1.5 py-0.5 border border-slate-200 rounded-md bg-slate-50 focus:bg-white font-semibold text-[#041C3A]"
                          title="Unit Cost"
                        />
                      </div>

                      {/* Batch # & Expiry Date */}
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={item.batchNumber || ''}
                          onChange={(e) => updateItemField(idx, 'batchNumber', e.target.value)}
                          placeholder="Batch #"
                          className="text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg w-28 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#007AFF]"
                          title="Batch Number"
                        />
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500 font-medium">Exp:</span>
                          <input
                            type="date"
                            value={item.expiryDate || ''}
                            onChange={(e) => updateItemField(idx, 'expiryDate', e.target.value)}
                            className="text-[11px] px-2 py-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#007AFF]"
                            title="Batch Expiry Date"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Quantity Stepper */}
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-1 sm:pt-0">
                      <span className="sm:hidden text-[11px] font-semibold text-slate-500">Qty Received</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, -1)}
                          className="h-9 w-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-[#041C3A]"
                          title="Decrease"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="font-extrabold text-sm w-9 text-center text-[#007AFF] nums">
                          {item.quantityReceived}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, 1)}
                          className="h-9 w-9 rounded-xl bg-[#EEF5FF] hover:bg-[#DBEAFE] flex items-center justify-center font-bold text-[#007AFF]"
                          title="Increase"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unmatched Warning */}
          {scannedData.unmatched && scannedData.unmatched.length > 0 && (
            <div className="p-3 bg-[#FEF3C7] border border-amber-200 rounded-xl text-xs text-[#B45309] flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {scannedData.unmatched.length} item(s) on the bill were skipped (not found in your catalog).
                </p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Add missing SKUs in Products first, or scan an item already in your catalog.
                </p>
              </div>
            </div>
          )}

          {/* Footer Summary & Action */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
            <div className="text-xs">
              <span className="font-bold text-[#041C3A] text-sm block nums">
                +{totalUnits} Total Units Incoming
              </span>
              <span className="text-slate-500">Across {editedItems.length} matched product(s)</span>
            </div>

            <div className="flex gap-2">
              {showCancelButton && (
                <button
                  type="button"
                  onClick={() => {
                    resetWorkspace();
                    onCancel?.();
                  }}
                  className="btn-outline text-xs py-2.5 px-4 flex-1 sm:flex-initial"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirm}
                disabled={confirmMutation.isPending || editedItems.length === 0}
                className="btn-primary text-xs py-2.5 px-5 font-bold flex-1 sm:flex-initial"
              >
                {confirmMutation.isPending ? 'Updating Stock…' : 'Confirm & Add Stock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
