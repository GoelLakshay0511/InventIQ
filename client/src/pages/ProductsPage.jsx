import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Plus,
  Minus,
  X,
  Star,
  Search,
  Camera,
  PackagePlus,
  Pencil,
  Trash2,
  AlertTriangle,
  LayoutList,
  LayoutGrid,
  Clock,
  Layers,
} from 'lucide-react';
import apiClient from '../api/client';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import InvoiceOcrModal from '../components/restock/InvoiceOcrModal';
import QuickRestockModal from '../components/restock/QuickRestockModal';

const CATEGORIES = [
  'Edible Oil',
  'Biscuits',
  'Dairy',
  'Snacks',
  'Beverages',
  'Flour & Grains',
  'Pulses',
  'Personal Care',
  'Household',
  'Tea & Coffee',
  'Other',
];

const emptyForm = {
  name: '',
  category: 'Edible Oil',
  brand: '',
  unit: 'piece',
  packSize: 1,
  currentStock: 0,
  batchNumber: '',
  expiryDate: '',
  reorderPoint: 5,
  costPrice: '',
  sellingPrice: '',
  isTopSeller: false,
  distributorId: '',
};

/** Compute earliest batch expiry status & batch count for a product */
function getProductExpiryMeta(product) {
  const batches = Array.isArray(product?.batches)
    ? product.batches.filter((b) => (b.quantity || 0) > 0)
    : [];
  if (batches.length === 0) return { batchCount: 0, soonestDaysLeft: null, status: null };

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  let soonestDaysLeft = null;
  for (const b of batches) {
    if (!b.expiryDate) continue;
    const exp = new Date(b.expiryDate);
    exp.setUTCHours(0, 0, 0, 0);
    const days = Math.ceil((exp.getTime() - today.getTime()) / 86400000);
    if (soonestDaysLeft === null || days < soonestDaysLeft) {
      soonestDaysLeft = days;
    }
  }

  let status = null;
  if (soonestDaysLeft !== null) {
    if (soonestDaysLeft < 0) status = 'expired';
    else if (soonestDaysLeft <= 7) status = 'critical';
    else if (soonestDaysLeft <= 30) status = 'warning';
  }

  return { batchCount: batches.length, soonestDaysLeft, status };
}

/** Sort batches in FEFO order (earliest expiry first, undated last) */
function sortBatchesFEFO(batches = []) {
  return [...batches]
    .filter((b) => (b.quantity || 0) > 0)
    .sort((a, b) => {
      if (a.expiryDate && b.expiryDate) {
        const diff = new Date(a.expiryDate) - new Date(b.expiryDate);
        if (diff !== 0) return diff;
      } else if (a.expiryDate && !b.expiryDate) return -1;
      else if (!a.expiryDate && b.expiryDate) return 1;
      return new Date(a.receivedAt || 0) - new Date(b.receivedAt || 0);
    });
}

/** Simple modal backdrop wrapper */
function Modal({ onClose, title, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h3 className="font-semibold text-gray-800 text-base sm:text-lg">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X size={20} />
          </button>
        </div>
        <div className="px-4 sm:px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showModal, setShowModal] = useState(false);
  const [showOcrModal, setShowOcrModal] = useState(false);
  const [restockProduct, setRestockProduct] = useState(null);
  const [batchesProduct, setBatchesProduct] = useState(null);
  const [openingBatchNo, setOpeningBatchNo] = useState('ORIG-01');
  const [openingExpiry, setOpeningExpiry] = useState('');
  const [editModalProduct, setEditModalProduct] = useState(null);
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);

  // Search & Filter states
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [topSellersOnly, setTopSellersOnly] = useState(false);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [deadStockOnly, setDeadStockOnly] = useState(false);
  const [viewMode, setViewMode] = useState('compact'); // 'compact' or 'cards'

  // Automatically open modal or apply URL filters (?action=add, ?filter=expiring|dead-stock|low-stock, ?q=...)
  useEffect(() => {
    const q = searchParams.get('q');
    const action = searchParams.get('action');
    const isNew = searchParams.get('new');
    const filter = searchParams.get('filter');

    if (q) {
      setSearch(q);
      setSearchParams({}, { replace: true });
    } else if (action === 'add' || isNew === '1') {
      setShowModal(true);
      setSearchParams({}, { replace: true });
    } else if (filter === 'expiring') {
      setExpiringOnly(true);
      setLowStockOnly(false);
      setTopSellersOnly(false);
      setDeadStockOnly(false);
      setSearchParams({}, { replace: true });
    } else if (filter === 'dead-stock') {
      setDeadStockOnly(true);
      setExpiringOnly(false);
      setLowStockOnly(false);
      setTopSellersOnly(false);
      setSearchParams({}, { replace: true });
    } else if (filter === 'low-stock') {
      setLowStockOnly(true);
      setDeadStockOnly(false);
      setExpiringOnly(false);
      setTopSellersOnly(false);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  /* ── Fetch products & distributors ─────────────────────────────────────── */
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await apiClient.get('/products');
      const payload = res.data?.data || res.data;
      return payload?.products || (Array.isArray(payload) ? payload : []);
    },
  });

  const { data: distributors = [] } = useQuery({
    queryKey: ['distributors'],
    queryFn: async () => {
      const res = await apiClient.get('/distributors');
      const payload = res.data?.data || res.data;
      return payload?.distributors || (Array.isArray(payload) ? payload : []);
    },
  });

  const { data: deadStockData } = useQuery({
    queryKey: ['dead-stock'],
    queryFn: async () => {
      const res = await apiClient.get('/products/dead-stock');
      return res.data?.data || res.data || { items: [], count: 0 };
    },
    staleTime: 60_000,
  });

  const safeProducts = Array.isArray(products) ? products : [];
  const safeDistributors = Array.isArray(distributors) ? distributors : [];
  const deadStockItems = Array.isArray(deadStockData?.items) ? deadStockData.items : [];
  const deadStockIds = new Set(deadStockItems.map((i) => i._id));
  const deadStockCount = deadStockData?.count ?? deadStockIds.size;

  /* ── Add product mutation ───────────────────────────────────────────────── */
  const addProduct = useMutation({
    mutationFn: (payload) => apiClient.post('/products', payload),
    onSuccess: () => {
      toast.success('Product added successfully!');
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['dead-stock'] });
      setShowModal(false);
      setForm(emptyForm);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add product. Please check details.'),
  });

  /* ── Update product mutation ────────────────────────────────────────────── */
  const updateProduct = useMutation({
    mutationFn: ({ id, payload }) => apiClient.put(`/products/${id}`, payload),
    onSuccess: () => {
      toast.success('Product updated successfully!');
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['dead-stock'] });
      setEditModalProduct(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update product.'),
  });

  /* ── Delete product mutation ────────────────────────────────────────────── */
  const deleteProduct = useMutation({
    mutationFn: (id) => apiClient.delete(`/products/${id}`),
    onSuccess: () => {
      toast.success('Product deleted successfully!');
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['dead-stock'] });
      qc.invalidateQueries({ queryKey: ['expiry-alerts'] });
      setDeleteConfirmProduct(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete product.'),
  });

  /* ── Quick In-line Stock Adjust (1-Tap for Shopkeepers) ─────────────────── */
  const quickStockAdjust = useMutation({
    mutationFn: ({ id, delta, currentStock }) => {
      const newStock = Math.max(0, currentStock + delta);
      return apiClient.put(`/products/${id}`, { currentStock: newStock });
    },
    onSuccess: (res, vars) => {
      const finalStock = Math.max(0, vars.currentStock + vars.delta);
      toast.success(`Stock updated: ${finalStock} units`, { duration: 1200 });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products-all'] });
      qc.invalidateQueries({ queryKey: ['top-sellers'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update stock.'),
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const openEditModal = (p) => {
    setEditForm({
      name: p.name || '',
      category: p.category || 'Other',
      brand: p.brand || '',
      unit: p.unit || 'piece',
      packSize: p.packSize ?? 1,
      currentStock: p.currentStock ?? 0,
      reorderPoint: p.reorderPoint ?? 5,
      costPrice: p.costPrice !== undefined && p.costPrice !== null ? p.costPrice : '',
      sellingPrice: p.sellingPrice !== undefined && p.sellingPrice !== null ? p.sellingPrice : '',
      distributorId: p.distributorId?._id || p.distributorId || '',
      isTopSeller: Boolean(p.isTopSeller),
    });
    setEditModalProduct(p);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) {
      toast.error('Product name is required');
      return;
    }

    if (!form.distributorId || form.distributorId.trim() === '') {
      toast.error('Distributor is required. Please select a distributor/supplier.');
      return;
    }

    // Prevent duplicate product names UNDER THE SAME DISTRIBUTOR
    const formDistId = form.distributorId.trim().toString();
    const isDuplicate = safeProducts.some((p) => {
      const pDistId = (p.distributorId?._id || p.distributorId || '').toString();
      return (
        pDistId === formDistId &&
        p.name?.trim().toLowerCase() === cleanName.toLowerCase()
      );
    });
    if (isDuplicate) {
      toast.error(`"${cleanName}" already exists under this distributor!`);
      return;
    }

    const payload = {
      name: cleanName,
      category: form.category || 'Other',
      brand: form.brand?.trim() || '',
      unit: form.unit || 'piece',
      packSize: Math.max(1, Number(form.packSize) || 1),
      currentStock: Math.max(0, Number(form.currentStock) || 0),
      reorderPoint: Math.max(0, Number(form.reorderPoint) || 0),
      distributorId: form.distributorId.trim(),
      isTopSeller: Boolean(form.isTopSeller),
    };

    if (form.costPrice !== '' && !isNaN(Number(form.costPrice))) {
      payload.costPrice = Math.max(0, Number(form.costPrice));
    }
    if (form.sellingPrice !== '' && !isNaN(Number(form.sellingPrice))) {
      payload.sellingPrice = Math.max(0, Number(form.sellingPrice));
    }
    if (form.batchNumber?.trim()) {
      payload.batchNumber = form.batchNumber.trim();
    }
    if (form.expiryDate) {
      payload.expiryDate = form.expiryDate;
    }

    addProduct.mutate(payload);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    const cleanName = editForm.name.trim();
    if (!cleanName) {
      toast.error('Product name is required');
      return;
    }

    if (!editForm.distributorId || editForm.distributorId.trim() === '') {
      toast.error('Distributor is required. Please select a distributor/supplier.');
      return;
    }

    // Prevent duplicate product names UNDER THE SAME DISTRIBUTOR when renaming
    const editDistId = editForm.distributorId.trim().toString();
    const isDuplicate = safeProducts.some((p) => {
      const pDistId = (p.distributorId?._id || p.distributorId || '').toString();
      return (
        p._id !== editModalProduct._id &&
        pDistId === editDistId &&
        p.name?.trim().toLowerCase() === cleanName.toLowerCase()
      );
    });
    if (isDuplicate) {
      toast.error(`"${cleanName}" already exists under this distributor!`);
      return;
    }

    const payload = {
      name: cleanName,
      category: editForm.category || 'Other',
      brand: editForm.brand?.trim() || '',
      unit: editForm.unit || 'piece',
      packSize: Math.max(1, Number(editForm.packSize) || 1),
      currentStock: Math.max(0, Number(editForm.currentStock) || 0),
      reorderPoint: Math.max(0, Number(editForm.reorderPoint) || 0),
      distributorId: editForm.distributorId.trim(),
      isTopSeller: Boolean(editForm.isTopSeller),
    };

    if (editForm.costPrice !== '' && !isNaN(Number(editForm.costPrice))) {
      payload.costPrice = Math.max(0, Number(editForm.costPrice));
    }
    if (editForm.sellingPrice !== '' && !isNaN(Number(editForm.sellingPrice))) {
      payload.sellingPrice = Math.max(0, Number(editForm.sellingPrice));
    }

    updateProduct.mutate({ id: editModalProduct._id, payload });
  };

  // Calculate counts for 1-tap quick filters
  const lowStockCount = safeProducts.filter((p) => p.currentStock <= p.reorderPoint).length;
  const topSellersCount = safeProducts.filter((p) => p.isTopSeller).length;
  const expiringCount = safeProducts.filter((p) => {
    const meta = getProductExpiryMeta(p);
    return meta.soonestDaysLeft !== null && meta.soonestDaysLeft <= 30;
  }).length;

  // Discard expired/damaged batch mutation
  const discardBatchMutation = useMutation({
    mutationFn: ({ productId, batchId }) => apiClient.delete(`/products/${productId}/batches/${batchId}`),
    onSuccess: (res) => {
      toast.success('Batch discarded and stock updated');
      const updated = res.data?.data?.product;
      if (updated) setBatchesProduct(updated);
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['expiry-alerts'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to discard batch'),
  });

  // Assign batch & expiry to original unbatched stock
  const assignOpeningBatchMutation = useMutation({
    mutationFn: ({ productId, batchNumber, expiryDate }) =>
      apiClient.post(`/products/${productId}/batches/opening`, { batchNumber, expiryDate }),
    onSuccess: (res) => {
      toast.success('Batch & expiry assigned to original stock!');
      const updated = res.data?.data?.product;
      if (updated) setBatchesProduct(updated);
      setOpeningExpiry('');
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['expiry-alerts'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to assign batch'),
  });

  // Filtered products list
  const filteredProducts = safeProducts.filter((p) => {
    const term = search.toLowerCase().trim();
    const matchesSearch =
      !term ||
      p.name?.toLowerCase().includes(term) ||
      p.brand?.toLowerCase().includes(term) ||
      p.category?.toLowerCase().includes(term);

    const matchesCategory =
      selectedCategory === 'ALL' || p.category === selectedCategory;

    const matchesTopSeller = !topSellersOnly || p.isTopSeller;
    const matchesLowStock = !lowStockOnly || p.currentStock <= p.reorderPoint;
    const matchesExpiring = !expiringOnly || (() => {
      const meta = getProductExpiryMeta(p);
      return meta.soonestDaysLeft !== null && meta.soonestDaysLeft <= 30;
    })();
    const matchesDeadStock = !deadStockOnly || deadStockIds.has(p._id);

    return matchesSearch && matchesCategory && matchesTopSeller && matchesLowStock && matchesExpiring && matchesDeadStock;
  });

  // Extract available distinct categories from current catalog
  const availableCategories = Array.from(
    new Set([...CATEGORIES, ...safeProducts.map((p) => p.category).filter(Boolean)])
  );

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <div className="space-y-4 md:space-y-5">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-2.5 fade-up fade-up-d0">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-[#041C3A] tracking-tight font-heading">
            Inventory &amp; Stock
          </h2>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5 font-medium">
            {filteredProducts.length} of {safeProducts.length} products · batches, expiry &amp; margins
          </p>
        </div>
        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowOcrModal(true)}
            className="btn-outline flex items-center gap-1.5 text-xs py-2 px-3 font-semibold bg-white rounded-xl"
            title="Scan wholesale supplier bill or delivery challan via OCR"
          >
            <Camera size={15} className="text-[#007AFF]" />
            <span className="hidden sm:inline">Scan Bill</span>
            <span className="sm:hidden">Scan</span>
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary flex items-center gap-1.5 text-xs py-2 px-3.5 font-semibold rounded-xl"
          >
            <Plus size={15} />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* ── Desktop KPI Summary Strip (Web View) ────────────────────────────── */}
      <div className="hidden md:grid grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total SKUs</p>
            <p className="text-2xl font-black text-[#041C3A] mt-0.5 nums">{safeProducts.length}</p>
          </div>
          <span className="text-xs font-semibold text-[#007AFF] bg-[#EEF5FF] px-2.5 py-1 rounded-lg">Catalog</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Units</p>
            <p className="text-2xl font-black text-[#041C3A] mt-0.5 nums">
              {safeProducts.reduce((s, p) => s + (p.currentStock || 0), 0).toLocaleString('en-IN')}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#15803D] bg-[#DCFCE7] px-2.5 py-1 rounded-lg">In Stock</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setLowStockOnly((v) => !v);
            setExpiringOnly(false);
            setTopSellersOnly(false);
            setDeadStockOnly(false);
          }}
          className={`text-left rounded-2xl border p-4 shadow-sm flex items-center justify-between transition-all ${
            lowStockOnly ? 'bg-[#FEF3C7]/40 border-[#F59E0B] ring-2 ring-amber-200' : 'bg-white border-slate-100 hover:border-amber-200'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Low Stock</p>
            <p className={`text-2xl font-black mt-0.5 nums ${lowStockCount > 0 ? 'text-[#B45309]' : 'text-[#041C3A]'}`}>
              {lowStockCount}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#B45309] bg-[#FEF3C7] px-2.5 py-1 rounded-lg">Reorder</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setExpiringOnly((v) => !v);
            setLowStockOnly(false);
            setTopSellersOnly(false);
            setDeadStockOnly(false);
          }}
          className={`text-left rounded-2xl border p-4 shadow-sm flex items-center justify-between transition-all ${
            expiringOnly ? 'bg-[#FEE2E2]/40 border-red-300 ring-2 ring-red-200' : 'bg-white border-slate-100 hover:border-red-200'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Expiring ≤30d</p>
            <p className={`text-2xl font-black mt-0.5 nums ${expiringCount > 0 ? 'text-[#B91C1C]' : 'text-[#041C3A]'}`}>
              {expiringCount}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#B91C1C] bg-[#FEE2E2] px-2.5 py-1 rounded-lg">FEFO</span>
        </button>
      </div>

      {/* ── Search Bar & 1-Tap Shopkeeper Quick Action Filters ───────────────── */}
      <div className="card p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          {/* Search input */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 100+ products, brands..."
              className="w-full pl-9 pr-8 py-2 text-xs md:text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 bg-gray-50/70"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs p-1"
              >
                ✕
              </button>
            )}
          </div>

          {/* Category Dropdown Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs border border-gray-200 rounded-xl px-2.5 py-2 bg-gray-50/70 focus:outline-none focus:ring-2 focus:ring-primary-500 font-medium text-gray-700 max-w-[120px] truncate shrink-0 cursor-pointer"
          >
            <option value="ALL">All Categories</option>
            {availableCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Mobile Speed View Switcher (Compact Speed List vs Detailed Cards) */}
          <div className="flex md:hidden items-center bg-gray-100 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('compact')}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'compact' ? 'bg-white text-primary-600 shadow-2xs font-bold' : 'text-gray-400'
              }`}
              title="Compact Speed List (Manage 100+ items fast)"
            >
              <LayoutList size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'cards' ? 'bg-white text-primary-600 shadow-2xs font-bold' : 'text-gray-400'
              }`}
              title="Detailed Cards"
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>

        {/* 1-Tap Quick Action Filter Chips (Clean scroll with no ugly scrollbar) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setLowStockOnly(false);
              setTopSellersOnly(false);
              setExpiringOnly(false);
              setDeadStockOnly(false);
              setSelectedCategory('ALL');
            }}
            className={`text-xs px-3 py-1.5 rounded-xl font-bold shrink-0 border transition-all ${
              !lowStockOnly && !topSellersOnly && !expiringOnly && !deadStockOnly && selectedCategory === 'ALL'
                ? 'bg-[#041C3A] text-white border-[#041C3A]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All ({safeProducts.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setExpiringOnly(!expiringOnly);
              if (!expiringOnly) {
                setLowStockOnly(false);
                setTopSellersOnly(false);
                setDeadStockOnly(false);
              }
            }}
            className={`text-xs px-3 py-1.5 rounded-xl font-bold shrink-0 border flex items-center gap-1 transition-all ${
              expiringOnly
                ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-xs'
                : expiringCount > 0
                ? 'bg-[#FEE2E2] text-[#B91C1C] border-red-200 hover:brightness-95'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            <Clock size={12} className={expiringOnly ? 'text-white' : 'text-[#B91C1C]'} />
            <span>Near Expiry ({expiringCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLowStockOnly(!lowStockOnly);
              if (!lowStockOnly) {
                setTopSellersOnly(false);
                setExpiringOnly(false);
                setDeadStockOnly(false);
              }
            }}
            className={`text-xs px-3 py-1.5 rounded-xl font-bold shrink-0 border flex items-center gap-1 transition-all ${
              lowStockOnly
                ? 'bg-[#B45309] text-white border-[#B45309] shadow-xs'
                : lowStockCount > 0
                ? 'bg-[#FEF3C7] text-[#B45309] border-amber-200 hover:brightness-95'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            <AlertTriangle size={12} className={lowStockOnly ? 'text-white' : 'text-[#B45309]'} />
            <span>Low Stock ({lowStockCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDeadStockOnly(!deadStockOnly);
              if (!deadStockOnly) {
                setLowStockOnly(false);
                setExpiringOnly(false);
                setTopSellersOnly(false);
              }
            }}
            className={`text-xs px-3 py-1.5 rounded-xl font-bold shrink-0 border flex items-center gap-1 transition-all ${
              deadStockOnly
                ? 'bg-[#007AFF] text-white border-[#007AFF] shadow-xs'
                : deadStockCount > 0
                ? 'bg-[#EEF5FF] text-[#007AFF] border-[#DBEAFE] hover:bg-[#DBEAFE]'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            <Layers size={12} className={deadStockOnly ? 'text-white' : 'text-[#007AFF]'} />
            <span>Dead Stock 30d+ ({deadStockCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTopSellersOnly(!topSellersOnly);
              if (!topSellersOnly) {
                setLowStockOnly(false);
                setExpiringOnly(false);
                setDeadStockOnly(false);
              }
            }}
            className={`text-xs px-3 py-1.5 rounded-xl font-bold shrink-0 border flex items-center gap-1 transition-all ${
              topSellersOnly
                ? 'bg-[#041C3A] text-white border-[#041C3A] shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Star size={12} className={topSellersOnly ? 'fill-white text-white' : 'text-amber-500'} />
            <span>Top Sellers ({topSellersCount})</span>
          </button>

          <div className="h-4 w-px bg-gray-200 shrink-0 mx-0.5" />

          {availableCategories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCategory(selectedCategory === c ? 'ALL' : c)}
              className={`text-xs px-2.5 py-1 rounded-xl font-semibold shrink-0 border transition-all ${
                selectedCategory === c
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* ── Product List (Mobile Views + Desktop Table) ────────────────────── */}
      {filteredProducts.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">🔍</p>
          <p className="font-semibold text-gray-600 text-sm">No products match your search.</p>
          <p className="text-xs text-gray-400 mt-1">Try clearing your filters or search terms.</p>
          {(search || selectedCategory !== 'ALL' || topSellersOnly || lowStockOnly || expiringOnly || deadStockOnly) && (
            <button
              onClick={() => {
                setSearch('');
                setSelectedCategory('ALL');
                setTopSellersOnly(false);
                setLowStockOnly(false);
                setExpiringOnly(false);
                setDeadStockOnly(false);
              }}
              className="btn-outline text-xs mt-4 py-1.5 px-3"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* ── Mobile View: Compact Speed Mode (Responsive, never cut off) ───── */}
          {viewMode === 'compact' ? (
            <div className="md:hidden space-y-2.5">
              {filteredProducts.map((p) => {
                const isLow = p.currentStock <= p.reorderPoint;
                return (
                  <div
                    key={p._id}
                    className="p-3 bg-white rounded-2xl border border-gray-200/90 shadow-2xs space-y-2.5 transition-all"
                  >
                    {/* Top Row: Name, Category, Price & Stock Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 cursor-pointer" onClick={() => openEditModal(p)}>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-gray-900 text-sm leading-tight">
                            {p.name}
                          </span>
                          {p.isTopSeller && (
                            <span className="text-[9px] bg-yellow-100 text-yellow-800 px-1.5 py-0.2 rounded font-extrabold flex items-center gap-0.5 shrink-0">
                              <Star size={9} fill="currentColor" /> Top
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-1 flex-wrap">
                          <span className="bg-gray-100 text-gray-600 px-1.5 py-0.2 rounded text-[10px] font-medium">
                            {p.category}
                          </span>
                          {p.brand && <span className="text-gray-400 text-[10px]">• {p.brand}</span>}
                          <span className="text-gray-400 text-[10px]">• Min: {p.reorderPoint}</span>
                        </div>
                      </div>

                      {/* Price, Cost & Margin Badge on Right */}
                      <div className="text-right shrink-0">
                        {p.sellingPrice ? (
                          <div className="font-black text-[#041C3A] text-sm nums">₹{p.sellingPrice}</div>
                        ) : null}
                        {p.costPrice > 0 && p.sellingPrice > 0 && (
                          <div className="text-[10px] text-slate-500 nums">
                            Cost ₹{p.costPrice} ·{' '}
                            <span className="font-bold text-[#15803D]">
                              {Math.round(((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100)}%M
                            </span>
                          </div>
                        )}
                        <div className={`text-[10px] font-bold mt-0.5 ${isLow ? 'text-[#B91C1C]' : 'text-[#15803D]'}`}>
                          {isLow ? 'Low Stock' : 'In Stock'}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Row: Tactile Stepper on Left, Action Buttons on Right */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                      {/* Left: Quick In-line Stock Stepper */}
                      <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-xl border border-gray-200/70 shrink-0">
                        <button
                          type="button"
                          onClick={() => quickStockAdjust.mutate({ id: p._id, delta: -1, currentStock: p.currentStock })}
                          disabled={p.currentStock <= 0 || quickStockAdjust.isPending}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 active:scale-95 disabled:opacity-30 shadow-2xs transition"
                          title="Decrease stock (-1)"
                        >
                          <Minus size={12} />
                        </button>

                        <div className="px-2 text-center min-w-[40px]">
                          <div className={`text-xs font-black leading-none ${isLow ? 'text-red-600' : 'text-gray-900'}`}>
                            {p.currentStock}
                          </div>
                          <div className="text-[9px] text-gray-400 leading-none mt-0.5 truncate">{p.unit || 'units'}</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => quickStockAdjust.mutate({ id: p._id, delta: 1, currentStock: p.currentStock })}
                          disabled={quickStockAdjust.isPending}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 active:scale-95 shadow-2xs font-bold transition"
                          title="Increase stock (+1)"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      {/* Right: Quick Restock, Batches & Edit Action Buttons */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(() => {
                          const expMeta = getProductExpiryMeta(p);
                          const badgeClass =
                            expMeta.status === 'expired'
                              ? 'bg-red-100 text-red-700 border-red-200'
                              : expMeta.status === 'critical'
                              ? 'bg-orange-100 text-orange-800 border-orange-200'
                              : expMeta.status === 'warning'
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-gray-100 text-gray-700 border-gray-200';
                          const text =
                            expMeta.soonestDaysLeft !== null && expMeta.soonestDaysLeft <= 30
                              ? expMeta.soonestDaysLeft < 0
                                ? 'Expired'
                                : `Exp ${expMeta.soonestDaysLeft}d`
                              : expMeta.batchCount > 0
                              ? `${expMeta.batchCount}B`
                              : 'Batches';
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                setOpeningBatchNo('ORIG-01');
                                setOpeningExpiry('');
                                setBatchesProduct(p);
                              }}
                              className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 ${badgeClass}`}
                              title="View Batches & FEFO Order"
                            >
                              <Layers size={12} />
                              <span>{text}</span>
                            </button>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => setRestockProduct(p)}
                          className="px-2.5 py-1.5 rounded-xl bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 font-bold text-xs flex items-center gap-1 transition shadow-2xs"
                          title="Restock delivery"
                        >
                          <PackagePlus size={14} />
                          <span>Restock</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="p-1.5 rounded-xl text-gray-500 hover:text-primary-600 hover:bg-gray-100 border border-gray-200 transition"
                          title="Edit product"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmProduct(p)}
                          className="p-1.5 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 border border-gray-200 transition"
                          title="Delete product"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ── Mobile View: Detailed Cards Mode ──────────────────────────── */
            <div className="md:hidden space-y-3">
              {filteredProducts.map((p) => {
                const isLow = p.currentStock <= p.reorderPoint;
                return (
                  <div key={p._id} className="card p-3.5 space-y-3">
                    {/* Top row: Name & Top Seller badge & Price */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-gray-900 text-sm leading-snug">{p.name}</h4>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {p.brand && <span className="text-xs text-gray-400 font-medium">{p.brand}</span>}
                          {p.brand && <span className="text-gray-300 text-xs">•</span>}
                          <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md font-medium text-[11px]">
                            {p.category}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {p.sellingPrice ? (
                          <div className="font-bold text-gray-900 text-sm">₹{p.sellingPrice}</div>
                        ) : null}
                        {p.isTopSeller && (
                          <span className="inline-flex items-center gap-1 text-[10px] bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full font-bold mt-1">
                            <Star size={10} fill="currentColor" /> Top
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stock & Reorder info with In-line Stepper */}
                    <div className="grid grid-cols-2 gap-2 bg-gray-50/80 p-2.5 rounded-xl text-xs border border-gray-100">
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Current Stock</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`font-black text-sm block ${isLow ? 'text-red-500' : 'text-gray-900'}`}>
                            {p.currentStock} {p.unit || 'units'}
                          </span>
                          {/* In-line Quick Stock Adjust buttons */}
                          <div className="inline-flex items-center gap-1 bg-white p-0.5 rounded-lg border border-gray-200">
                            <button
                              type="button"
                              onClick={() => quickStockAdjust.mutate({ id: p._id, delta: -1, currentStock: p.currentStock })}
                              disabled={p.currentStock <= 0 || quickStockAdjust.isPending}
                              className="w-5 h-5 flex items-center justify-center rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30"
                              title="-1"
                            >
                              <Minus size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => quickStockAdjust.mutate({ id: p._id, delta: 1, currentStock: p.currentStock })}
                              disabled={quickStockAdjust.isPending}
                              className="w-5 h-5 flex items-center justify-center rounded text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold"
                              title="+1"
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Reorder Point</span>
                        <span className="font-bold text-sm text-gray-700 mt-1 block">
                          {p.reorderPoint} {p.unit || 'units'}
                        </span>
                      </div>
                    </div>

                    {/* Distributor & Action bar */}
                    <div className="flex items-center justify-between pt-1 border-t border-gray-100 gap-2 flex-wrap">
                      <span className="text-[11px] text-gray-400 truncate max-w-[120px]">
                        {p.distributorId?.name ? `📦 ${p.distributorId.name}` : '—'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setOpeningBatchNo('ORIG-01');
                            setOpeningExpiry('');
                            setBatchesProduct(p);
                          }}
                          className="text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200 px-2 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors"
                          title="View Batches & FEFO Order"
                        >
                          <Layers size={12} />
                          <span>{Array.isArray(p.batches) && p.batches.length > 0 ? `${p.batches.length}B` : 'Batches'}</span>
                        </button>
                        <button
                          onClick={() => setRestockProduct(p)}
                          className="text-xs bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors"
                          title="Quick restock"
                        >
                          <PackagePlus size={13} />
                          + Restock
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg border border-gray-200 transition-colors"
                          aria-label="Edit product"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmProduct(p)}
                          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg border border-gray-200 transition-colors"
                          aria-label="Delete product"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Desktop Table (Simple, Shopkeeper-Friendly Web View) ─────────── */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-[#F5F7FA] border-b border-slate-200/80">
                <tr>
                  {['Product', 'Stock', 'Expiry / Batches', 'Cost & Selling', 'Margin', 'Actions'].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isLow = p.currentStock <= p.reorderPoint;
                  const expMeta = getProductExpiryMeta(p);
                  const sortedBatches = sortBatchesFEFO(p.batches);
                  const soonestBatch = sortedBatches[0];
                  const hasPrices = p.sellingPrice > 0 && p.costPrice > 0;
                  const marginRs = hasPrices ? p.sellingPrice - p.costPrice : null;
                  const marginPct = hasPrices ? Math.round((marginRs / p.sellingPrice) * 100) : null;

                  const isUrgentExp = expMeta.soonestDaysLeft !== null && expMeta.soonestDaysLeft <= 30;
                  const expBadgeClass =
                    expMeta.status === 'expired'
                      ? 'bg-[#FEE2E2] text-[#B91C1C] border-red-200'
                      : expMeta.status === 'critical'
                      ? 'bg-[#FEF3C7] text-[#B45309] border-amber-200'
                      : expMeta.status === 'warning'
                      ? 'bg-[#FEF3C7] text-[#B45309] border-amber-200'
                      : 'bg-[#F5F7FA] text-slate-600 border-slate-200';

                  const expText = isUrgentExp
                    ? expMeta.soonestDaysLeft < 0
                      ? `Expired ${Math.abs(expMeta.soonestDaysLeft)}d ago`
                      : expMeta.soonestDaysLeft === 0
                      ? 'Expires today'
                      : `Exp in ${expMeta.soonestDaysLeft}d`
                    : soonestBatch?.expiryDate
                    ? new Date(soonestBatch.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })
                    : 'Set Expiry';

                  return (
                    <tr key={p._id} className="hover:bg-[#F8FBFF]/60 transition-colors">
                      {/* Product + Category */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[#041C3A]">{p.name}</span>
                          {p.isTopSeller && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] bg-[#FEF3C7] text-[#B45309] px-1.5 py-0.5 rounded-full font-bold">
                              <Star size={9} fill="currentColor" /> Top
                            </span>
                          )}
                          {deadStockIds.has(p._id) && (
                            <span className="inline-flex items-center text-[10px] bg-[#EEF5FF] text-[#007AFF] px-1.5 py-0.5 rounded-full font-bold">
                              30d+ Idle
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-400">{p.category || 'Other'}</span>
                      </td>

                      {/* Stock */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold nums ${isLow ? 'text-[#B91C1C]' : 'text-[#041C3A]'}`}>
                            {p.currentStock} {p.unit || ''}
                          </span>
                          {isLow && (
                            <span className="text-[10px] font-bold bg-[#FEE2E2] text-[#B91C1C] px-1.5 py-0.5 rounded-full">
                              Low
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Expiry / Batches (1 clean clickable pill) */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setOpeningBatchNo('ORIG-01');
                            setOpeningExpiry('');
                            setBatchesProduct(p);
                          }}
                          className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${expBadgeClass} hover:opacity-80 transition`}
                          title="View batches & expiry order"
                        >
                          <Clock size={12} />
                          <span>{expText}</span>
                          {expMeta.batchCount > 1 && (
                            <span className="text-[10px] opacity-75">({expMeta.batchCount})</span>
                          )}
                        </button>
                      </td>

                      {/* Cost & Selling */}
                      <td className="px-4 py-3 nums whitespace-nowrap">
                        <div className="font-bold text-[#041C3A]">
                          {p.sellingPrice ? `₹${p.sellingPrice}` : '—'}
                        </div>
                        {p.costPrice > 0 && (
                          <div className="text-[11px] text-slate-400">Cost ₹{p.costPrice}</div>
                        )}
                      </td>

                      {/* Margin */}
                      <td className="px-4 py-3 whitespace-nowrap nums">
                        {marginPct !== null ? (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                              marginPct >= 15
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : marginPct >= 8
                                ? 'bg-[#EEF5FF] text-[#007AFF]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                            }`}
                          >
                            {marginPct}% (+₹{marginRs.toFixed(0)})
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setRestockProduct(p)}
                            className="text-xs bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition-colors"
                          >
                            <PackagePlus size={13} />
                            Restock
                          </button>
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors border border-gray-200"
                            title="Edit product"
                            aria-label="Edit product"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmProduct(p)}
                            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-gray-200"
                            title="Delete product"
                            aria-label="Delete product"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── Add Product Modal ─────────────────────────────────────────────── */}
      {showModal && (
        <Modal title="Add New Product" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Product Name *</label>
                <input
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="e.g. Tata Salt 1kg"
                />
              </div>
              <div>
                <label className="label-sm">Brand</label>
                <input
                  name="brand"
                  value={form.brand}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="e.g. Tata"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Category</label>
                <select name="category" value={form.category} onChange={handleChange} className="input-field">
                  {availableCategories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-sm">Unit</label>
                <select name="unit" value={form.unit} onChange={handleChange} className="input-field">
                  {['piece', 'bottle', 'pack', 'pouch', 'bag', 'bar', 'cup', 'kg', 'litre', 'dozen'].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label-sm">Current Stock</label>
                <input
                  name="currentStock"
                  type="number"
                  min="0"
                  value={form.currentStock}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-sm">Reorder Point</label>
                <input
                  name="reorderPoint"
                  type="number"
                  min="0"
                  value={form.reorderPoint}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-sm">Wholesale Pack Size</label>
                <input
                  name="packSize"
                  type="number"
                  min="1"
                  value={form.packSize}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Initial Batch # (Optional)</label>
                <input
                  name="batchNumber"
                  value={form.batchNumber}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="e.g. ORIG-01"
                />
              </div>
              <div>
                <label className="label-sm">Initial Expiry Date</label>
                <input
                  name="expiryDate"
                  type="date"
                  value={form.expiryDate}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Cost Price (₹)</label>
                <input
                  name="costPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.costPrice}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="label-sm">Selling Price (₹)</label>
                <input
                  name="sellingPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label-sm">Distributor / Supplier *</label>
                {safeDistributors.length === 0 && (
                  <span className="text-xs text-red-500 font-medium">⚠️ No suppliers found. Add one in Suppliers.</span>
                )}
              </div>
              <select
                name="distributorId"
                required
                value={form.distributorId}
                onChange={handleChange}
                className="input-field"
              >
                <option value="" disabled>— Select Distributor / Supplier * —</option>
                {safeDistributors.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.phone})
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="isTopSeller"
                checked={form.isTopSeller}
                onChange={handleChange}
                className="w-4 h-4 accent-primary-600"
              />
              <span className="text-sm font-medium text-gray-700">Mark as Top Seller (featured in Daily Sales)</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="btn-outline flex-1">
                Cancel
              </button>
              <button type="submit" disabled={addProduct.isPending} className="btn-primary flex-1">
                {addProduct.isPending ? 'Saving…' : 'Add Product'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Edit Product Modal ────────────────────────────────────────────── */}
      {editModalProduct && (
        <Modal title={`Edit Product: ${editModalProduct.name}`} onClose={() => setEditModalProduct(null)}>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Product Name *</label>
                <input
                  name="name"
                  required
                  value={editForm.name}
                  onChange={handleEditChange}
                  className="input-field"
                  placeholder="e.g. Tata Salt 1kg"
                />
              </div>
              <div>
                <label className="label-sm">Brand</label>
                <input
                  name="brand"
                  value={editForm.brand}
                  onChange={handleEditChange}
                  className="input-field"
                  placeholder="e.g. Tata"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Category</label>
                <select name="category" value={editForm.category} onChange={handleEditChange} className="input-field">
                  {availableCategories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-sm">Unit</label>
                <input
                  name="unit"
                  value={editForm.unit}
                  onChange={handleEditChange}
                  className="input-field"
                  placeholder="e.g. piece, kg, litre"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label-sm">Pack Size</label>
                <input
                  name="packSize"
                  type="number"
                  min="1"
                  value={editForm.packSize}
                  onChange={handleEditChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-sm">Current Stock</label>
                <input
                  name="currentStock"
                  type="number"
                  min="0"
                  value={editForm.currentStock}
                  onChange={handleEditChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-sm">Reorder At</label>
                <input
                  name="reorderPoint"
                  type="number"
                  min="0"
                  value={editForm.reorderPoint}
                  onChange={handleEditChange}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-sm">Cost Price (₹)</label>
                <input
                  name="costPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.costPrice}
                  onChange={handleEditChange}
                  className="input-field"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="label-sm">Selling Price (₹)</label>
                <input
                  name="sellingPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.sellingPrice}
                  onChange={handleEditChange}
                  className="input-field"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label-sm">Distributor / Supplier *</label>
                {safeDistributors.length === 0 && (
                  <span className="text-xs text-red-500 font-medium">⚠️ No suppliers found</span>
                )}
              </div>
              <select
                name="distributorId"
                required
                value={editForm.distributorId}
                onChange={handleEditChange}
                className="input-field"
              >
                <option value="" disabled>— Select Distributor / Supplier * —</option>
                {safeDistributors.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.phone})
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="isTopSeller"
                checked={editForm.isTopSeller}
                onChange={handleEditChange}
                className="w-4 h-4 accent-primary-600"
              />
              <span className="text-sm font-medium text-gray-700">Mark as Top Seller (featured in Daily Sales)</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEditModalProduct(null)} className="btn-outline flex-1">
                Cancel
              </button>
              <button type="submit" disabled={updateProduct.isPending} className="btn-primary flex-1">
                {updateProduct.isPending ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Delete Product Confirmation Modal ───────────────────────────────── */}
      {deleteConfirmProduct && (
        <Modal title="Delete Product" onClose={() => setDeleteConfirmProduct(null)}>
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3.5 bg-red-50 rounded-xl border border-red-100 text-red-800">
              <Trash2 size={22} className="text-red-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">Confirm Product Deletion</p>
                <p className="mt-1 text-xs text-red-700 leading-relaxed">
                  Are you sure you want to delete <strong className="font-bold underline text-red-900">{deleteConfirmProduct.name}</strong>?
                  This product will be removed from your catalog and daily operations.
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmProduct(null)}
                className="btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteProduct.mutate(deleteConfirmProduct._id)}
                disabled={deleteProduct.isPending}
                className="btn-primary flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                {deleteProduct.isPending ? 'Deleting…' : 'Delete Product'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Wholesale Invoice Scanner (OCR) Modal ───────────────────────────── */}
      <InvoiceOcrModal
        isOpen={showOcrModal}
        onClose={() => setShowOcrModal(false)}
      />

      {/* ── Quick Restock Modal ─────────────────────────────────────────────── */}
      <QuickRestockModal
        product={restockProduct}
        onClose={() => setRestockProduct(null)}
      />

      {/* ── Batches & FEFO Order Modal ──────────────────────────────────────── */}
      {batchesProduct && (
        <Modal
          title={`Batches (FEFO Order) — ${batchesProduct.name}`}
          onClose={() => setBatchesProduct(null)}
        >
          <div className="space-y-3">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-900">
              <strong>How FEFO works:</strong> When you log a sale, stock is automatically deducted from the{' '}
              <strong>earliest-expiring batch first</strong> so old/expiring stock sells before fresh stock.
            </div>

            {(() => {
              const sorted = sortBatchesFEFO(batchesProduct.batches);
              const batchSum = (batchesProduct.batches || []).reduce((s, b) => s + (b.quantity || 0), 0);
              const unbatchedQty = Math.max(0, (batchesProduct.currentStock || 0) - batchSum);

              return (
                <>
                  {unbatchedQty > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-900">
                          Original Unbatched Stock: {unbatchedQty} {batchesProduct.unit || 'units'}
                        </span>
                        <span className="text-[11px] text-amber-700">No expiry set yet</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={openingBatchNo}
                          onChange={(e) => setOpeningBatchNo(e.target.value)}
                          placeholder="Batch #"
                          className="text-xs px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white w-28"
                        />
                        <input
                          type="date"
                          value={openingExpiry}
                          onChange={(e) => setOpeningExpiry(e.target.value)}
                          className="text-xs px-2.5 py-1.5 border border-amber-200 rounded-lg bg-white flex-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            assignOpeningBatchMutation.mutate({
                              productId: batchesProduct._id,
                              batchNumber: openingBatchNo,
                              expiryDate: openingExpiry || null,
                            })
                          }
                          disabled={assignOpeningBatchMutation.isPending}
                          className="btn-primary text-xs py-1.5 px-3 font-semibold"
                        >
                          {assignOpeningBatchMutation.isPending ? 'Saving…' : 'Save Batch & Exp'}
                        </button>
                      </div>
                    </div>
                  )}

                  {sorted.length === 0 && unbatchedQty === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-6">
                      No active stock in batches. Restock with an expiry date to start batch tracking.
                    </p>
                  ) : sorted.length > 0 ? (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                      {sorted.map((b, idx) => {
                        const expDate = b.expiryDate ? new Date(b.expiryDate) : null;
                        const daysLeft = expDate
                          ? Math.ceil((expDate.setUTCHours(0, 0, 0, 0) - new Date().setUTCHours(0, 0, 0, 0)) / 86400000)
                          : null;
                        const isExpired = daysLeft !== null && daysLeft < 0;
                        return (
                          <div key={b._id || idx} className="p-3 flex items-center justify-between gap-2 text-xs bg-white">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-gray-900">{b.batchNumber || 'BATCH'}</span>
                                {idx === 0 && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                    Sells First
                                  </span>
                                )}
                                {isExpired && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                    Expired
                                  </span>
                                )}
                              </div>
                              <p className="text-gray-500 text-[11px]">
                                Qty: <strong className="text-gray-800">{b.quantity} {batchesProduct.unit || 'units'}</strong>
                                {' · '}
                                Expiry:{' '}
                                <strong className={isExpired ? 'text-red-600' : 'text-gray-800'}>
                                  {b.expiryDate ? new Date(b.expiryDate).toLocaleDateString('en-IN') : 'No expiry'}
                                </strong>
                                {daysLeft !== null && (
                                  <span className="ml-1 text-gray-400">
                                    ({daysLeft < 0 ? `${Math.abs(daysLeft)}d ago` : `${daysLeft}d left`})
                                  </span>
                                )}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => discardBatchMutation.mutate({ productId: batchesProduct._id, batchId: b._id })}
                              disabled={discardBatchMutation.isPending}
                              className="text-[11px] font-semibold text-red-600 hover:bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg shrink-0"
                              title="Write off / discard this batch"
                            >
                              Discard
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </>
              );
            })()}
          </div>
        </Modal>
      )}

      <style>{`
        .label-sm { display:block; font-size:.75rem; font-weight:600; color:#041C3A; margin-bottom:.25rem; }
        .input-field { width:100%; border:1px solid #E2E8F0; border-radius:.625rem; padding:.5rem .75rem; font-size:.875rem; outline:none; }
        .input-field:focus { outline:none; border-color:#007AFF; box-shadow:0 0 0 3px rgba(0,122,255,0.14); }
      `}</style>
    </div>
  );
}
