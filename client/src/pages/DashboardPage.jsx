import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Coins,
  IndianRupee,
  MessageCircle,
  MoreVertical,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import apiClient from '../api/client';
import { AnimatedNumber } from '../components/shared/MotionEffects';

const STATUS_PILLS = {
  critical: { label: 'Critical', cls: 'bg-[#FEE2E2] text-[#B91C1C]' },
  high: { label: 'Low Stock', cls: 'bg-[#FEF3C7] text-[#B45309]' },
  ordered: { label: 'Ordered', cls: 'bg-[#E0F2FE] text-[#0369A1]' },
  medium: { label: 'Watch', cls: 'bg-[#FEF3C7] text-[#B45309]' },
  low: { label: 'Healthy', cls: 'bg-[#DCFCE7] text-[#15803D]' },
};

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-100 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="p-5 space-y-3">
            <div className="skeleton w-9 h-9 rounded-lg" />
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-7 w-28" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 skeleton h-72" />
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 skeleton h-72" />
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 p-5 skeleton h-64" />
    </div>
  );
}

/** Format compact rupees on chart axis */
function formatCompactInr(val) {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`;
  return `₹${val}`;
}

/** Find earliest active batch with an expiry date for display in alerts table */
function getBatchSummary(product) {
  const activeBatches = Array.isArray(product?.batches)
    ? product.batches.filter((b) => (b.quantity || 0) > 0)
    : [];
  if (activeBatches.length === 0) return { label: 'No batch', isUrgent: false };

  const dated = [...activeBatches]
    .filter((b) => b.expiryDate)
    .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
  const picked = dated[0] || activeBatches[0];

  if (!picked.expiryDate) {
    return { label: picked.batchNumber || 'Active Batch', isUrgent: false };
  }
  const exp = new Date(picked.expiryDate);
  const daysLeft = Math.ceil((exp.getTime() - Date.now()) / 86400000);
  const expText = exp.toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' });
  return {
    label: `${picked.batchNumber} • Exp ${expText}`,
    isUrgent: daysLeft <= 14,
  };
}

export default function DashboardPage() {
  const qc = useQueryClient();
  const [catRange, setCatRange] = useState('30d'); // '30d' | '7d'
  const [salesRange, setSalesRange] = useState('7d'); // '7d' | '30d'
  const [tableSearch, setTableSearch] = useState('');
  const [showDeadStockModal, setShowDeadStockModal] = useState(false);
  const [chartMenuOpen, setChartMenuOpen] = useState(false);
  const [generatingForecast, setGeneratingForecast] = useState(false);
  const [refreshingSales, setRefreshingSales] = useState(false);

  const thirtyDaysAgoIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    d.setUTCHours(0, 0, 0, 0);
    return d.toISOString();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowDeadStockModal(false);
        setChartMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── Data Queries (all real InventIQ API endpoints) ───────────────────── */
  const { data: suggestionDoc = null, isLoading: loadingSuggestions } = useQuery({
    queryKey: ['reorder-suggestions'],
    queryFn: async () => {
      const res = await apiClient.get('/reorder/suggestions');
      const payload = res.data?.data || res.data;
      return payload?.suggestion || null;
    },
  });

  const { data: products = [], isLoading: loadingProducts } = useQuery({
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
      const payload = res.data?.data || res.data;
      return payload || { totalTrappedCapital: 0, count: 0, items: [] };
    },
  });

  const { data: salesLogs = [] } = useQuery({
    queryKey: ['sales-history-30d'],
    queryFn: async () => {
      const res = await apiClient.get(
        `/sales/history?from=${encodeURIComponent(thirtyDaysAgoIso)}&limit=1000`
      );
      const payload = res.data?.data || res.data;
      return Array.isArray(payload?.logs) ? payload.logs : [];
    },
  });

  const safeProducts = Array.isArray(products) ? products : [];
  const safeDistributors = Array.isArray(distributors) ? distributors : [];
  const safeSales = Array.isArray(salesLogs) ? salesLogs : [];
  const safeSuggestions = Array.isArray(suggestionDoc?.items) ? suggestionDoc.items : [];
  const safeDeadStock =
    deadStockData && typeof deadStockData === 'object'
      ? deadStockData
      : { totalTrappedCapital: 0, count: 0, items: [] };

  const productMap = useMemo(() => {
    const map = {};
    for (const p of safeProducts) {
      if (p?._id) map[p._id.toString()] = p;
    }
    return map;
  }, [safeProducts]);

  const distributorMap = useMemo(() => {
    const map = {};
    for (const d of safeDistributors) {
      if (d?._id) map[d._id.toString()] = d;
    }
    return map;
  }, [safeDistributors]);

  /* ── Derived Metrics for Row 1 KPI Strip ──────────────────────────────── */
  const { monthlySalesValue, salesTrendPct } = useMemo(() => {
    const now = Date.now();
    const mid = now - 15 * 86400000;
    let totalRev = 0;
    let recent15 = 0;
    let prior15 = 0;

    for (const log of safeSales) {
      const pid = log?.productId?._id || log?.productId;
      const p = pid ? productMap[pid.toString()] : null;
      const unitPrice = p?.sellingPrice || p?.costPrice || 0;
      const qty = Number(log?.quantitySold || 0);
      const rev = qty * unitPrice;
      totalRev += rev;

      const ts = log?.date ? new Date(log.date).getTime() : 0;
      if (ts >= mid) recent15 += rev;
      else prior15 += rev;
    }

    const trend = prior15 > 0 ? Math.round(((recent15 - prior15) / prior15) * 100) : 0;
    return { monthlySalesValue: Math.round(totalRev), salesTrendPct: trend };
  }, [safeSales, productMap]);

  const itemsNearStockout = useMemo(() => {
    const criticalAndLow = safeSuggestions.length;
    if (criticalAndLow > 0) return criticalAndLow;
    return safeProducts.filter((p) => (p?.currentStock || 0) <= (p?.reorderPoint || 0)).length;
  }, [safeSuggestions, safeProducts]);

  const { avgLeadTime, avgOnTimeRate } = useMemo(() => {
    if (safeDistributors.length === 0) return { avgLeadTime: '2.0', avgOnTimeRate: 100 };
    const totalLead = safeDistributors.reduce(
      (sum, d) => sum + (d?.effectiveLeadTime || d?.deliveryDays || 2),
      0
    );
    const totalRate = safeDistributors.reduce((sum, d) => sum + (d?.onTimeRate ?? 100), 0);
    return {
      avgLeadTime: (totalLead / safeDistributors.length).toFixed(1),
      avgOnTimeRate: Math.round(totalRate / safeDistributors.length),
    };
  }, [safeDistributors]);

  /* ── Derived Data for Row 2 Left: Top Selling Categories ──────────────── */
  const categoryBarData = useMemo(() => {
    const cutoff = Date.now() - (catRange === '7d' ? 7 : 30) * 86400000;
    const catTotals = {};
    let hasSalesData = false;

    for (const log of safeSales) {
      const ts = log?.date ? new Date(log.date).getTime() : 0;
      if (ts < cutoff) continue;
      const pid = log?.productId?._id || log?.productId;
      const p = pid ? productMap[pid.toString()] : null;
      const category = p?.category || log?.productId?.category || 'General';
      const unitVal = p?.sellingPrice || p?.costPrice || 1;
      catTotals[category] = (catTotals[category] || 0) + Number(log?.quantitySold || 0) * unitVal;
      hasSalesData = true;
    }

    if (!hasSalesData) {
      for (const p of safeProducts) {
        const category = p?.category || 'General';
        const val = (p?.currentStock || 0) * (p?.sellingPrice || p?.costPrice || 1);
        catTotals[category] = (catTotals[category] || 0) + val;
      }
    }

    return Object.entries(catTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({
        name: name.length > 16 ? `${name.slice(0, 15)}…` : name,
        fullName: name,
        value: Math.round(value),
      }));
  }, [safeSales, safeProducts, productMap, catRange]);

  /* ── Derived Data for Row 2 Right: Daily Sales Area Chart ─────────────── */
  const { dailySeries, periodRevenueTotal } = useMemo(() => {
    const daysCount = salesRange === '30d' ? 30 : 7;
    const byDay = {};
    const orderedKeys = [];
    const today = new Date();

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      orderedKeys.push(iso);
      byDay[iso] = {
        key: iso,
        label:
          salesRange === '7d'
            ? d.toLocaleDateString('en-IN', { weekday: 'short' })
            : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        sales: 0,
        units: 0,
      };
    }

    let sumRev = 0;
    for (const log of safeSales) {
      if (!log?.date) continue;
      const iso = new Date(log.date).toISOString().split('T')[0];
      if (!byDay[iso]) continue;
      const pid = log?.productId?._id || log?.productId;
      const p = pid ? productMap[pid.toString()] : null;
      const price = p?.sellingPrice || p?.costPrice || 0;
      const qty = Number(log?.quantitySold || 0);
      const rev = Math.round(qty * price);
      byDay[iso].sales += rev;
      byDay[iso].units += qty;
      sumRev += rev;
    }

    return {
      dailySeries: orderedKeys.map((k) => byDay[k]),
      periodRevenueTotal: sumRev,
    };
  }, [safeSales, productMap, salesRange]);

  /* ── Derived Data for Row 3: Priority Reorder & Stock Alerts ──────────── */
  const priorityRows = useMemo(() => {
    const whatsappMap = suggestionDoc?.whatsappMessages || {};
    const distOrders = suggestionDoc?.distributorOrders || {};
    const urgencyWeight = { critical: 4, high: 3, medium: 2, low: 1 };

    const sourceList =
      safeSuggestions.length > 0
        ? safeSuggestions
        : safeProducts
            .filter((p) => (p?.currentStock || 0) <= (p?.reorderPoint || 0) * 1.2)
            .slice(0, 8)
            .map((p) => ({
              productId: p._id,
              productName: p.name,
              currentStock: p.currentStock,
              reorderPoint: p.reorderPoint,
              suggestedOrderQty: Math.max(p.packSize || 1, (p.reorderPoint || 5) * 2),
              suggestedCartons: 1,
              unit: p.unit,
              costPrice: p.costPrice,
              distributorId: p.distributorId?._id || p.distributorId,
              distributorName: p.distributorId?.name,
              urgency: p.currentStock <= (p.reorderPoint || 0) ? 'high' : 'low',
            }));

    const rows = sourceList
      .map((item) => {
        const pid = (item?.productId?._id || item?.productId || item?._id || '').toString();
        const product = productMap[pid] || {};
        const distId = (
          item?.distributorId?._id ||
          item?.distributorId ||
          product?.distributorId?._id ||
          product?.distributorId ||
          ''
        ).toString();
        const distributor = distributorMap[distId] || {};
        const orderInfo = distOrders[distId];
        const statusKey = orderInfo?.status === 'ordered' ? 'ordered' : item?.urgency || 'low';
        const batchSummary = getBatchSummary(product);
        const orderQty = Number(item?.suggestedOrderQty || item?.suggestedQty || product?.packSize || 1);
        const estCost = Math.round(orderQty * (item?.costPrice || product?.costPrice || 0));
        const cartons =
          item?.suggestedCartons || Math.max(1, Math.ceil(orderQty / (product?.packSize || 1)));

        return {
          id: pid || item.productName,
          name: item?.productName || product?.name || 'Kirana SKU',
          unit: item?.unit || product?.unit || 'pcs',
          supplier:
            item?.distributorName ||
            distributor?.name ||
            product?.distributorId?.name ||
            'Unassigned Supplier',
          distributorId: distId || 'general',
          whatsappLink: whatsappMap[distId]?.link || null,
          batchLabel: batchSummary.label,
          batchUrgent: batchSummary.isUrgent,
          stockLeft: item?.currentStock ?? product?.currentStock ?? 0,
          daysCoverage:
            item?.avgDailySales > 0
              ? `${(item.currentStock / item.avgDailySales).toFixed(1)}d left`
              : `ROP ${item?.reorderPoint ?? product?.reorderPoint ?? 0}`,
          suggestedText: `${cartons} ctn (${orderQty} ${item?.unit || product?.unit || 'pcs'})`,
          estCost,
          statusKey,
          urgencyScore: urgencyWeight[item?.urgency] ?? 0,
        };
      })
      .sort((a, b) => b.urgencyScore - a.urgencyScore);

    const q = tableSearch.trim().toLowerCase();
    if (!q) return rows.slice(0, 6);
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.supplier.toLowerCase().includes(q) ||
        r.batchLabel.toLowerCase().includes(q)
    );
  }, [safeSuggestions, safeProducts, productMap, distributorMap, suggestionDoc, tableSearch]);

  /* ── Mutations ────────────────────────────────────────────────────────── */
  const generateForecast = async () => {
    setGeneratingForecast(true);
    setChartMenuOpen(false);
    try {
      const res = await apiClient.post('/reorder/generate');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['reorder-suggestions'] }),
        qc.invalidateQueries({ queryKey: ['products'] }),
        qc.invalidateQueries({ queryKey: ['dead-stock'] }),
      ]);
      toast.success(res.data?.message || 'Forecast updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to run forecast.');
    } finally {
      setGeneratingForecast(false);
    }
  };

  const handleRefreshSales = async () => {
    setRefreshingSales(true);
    setChartMenuOpen(false);
    try {
      await apiClient.post('/sales/refresh-demo');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['dead-stock'] }),
        qc.invalidateQueries({ queryKey: ['products'] }),
        qc.invalidateQueries({ queryKey: ['reorder-suggestions'] }),
        qc.invalidateQueries({ queryKey: ['sales-history-30d'] }),
      ]);
      toast.success('30 days of sales history synced up to today!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to sync sales');
    } finally {
      setRefreshingSales(false);
    }
  };

  const quickWhatsApp = useMutation({
    mutationFn: (distributorId) => apiClient.post('/reorder/whatsapp', { distributorId }),
    onSuccess: (res) => {
      const payload = res.data?.data || res.data;
      const link = payload?.link || Object.values(payload?.links || {})[0]?.link;
      if (link) {
        window.open(link, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('No supplier WhatsApp number linked yet.');
      }
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Unable to draft WhatsApp link.'),
  });

  if (loadingSuggestions || loadingProducts) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      {/* ── ROW 1: 2x2 MOBILE KPI CARDS + UNIFIED 4-COL DESKTOP STRIP ───── */}
      <div className="grid grid-cols-2 gap-3 lg:gap-0 lg:grid-cols-4 lg:bg-white lg:rounded-2xl lg:border lg:border-slate-100 lg:shadow-xs lg:divide-x lg:divide-slate-100 fade-up fade-up-d0">
        {/* KPI 1: Monthly Sales */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-3.5 sm:p-4 lg:rounded-none lg:border-0 lg:shadow-none lg:bg-transparent lg:p-5 flex flex-col justify-between gap-2.5 lg:gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl lg:rounded-lg border border-blue-100 lg:border-slate-100 bg-[#EEF5FF] lg:bg-slate-50 flex items-center justify-center text-[#007AFF] lg:text-[#041C3A] shrink-0">
              <IndianRupee className="w-4 h-4" />
            </div>
            <button
              type="button"
              onClick={generateForecast}
              disabled={generatingForecast}
              title="Run Fresh Forecast"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#007AFF] hover:bg-[#EEF5FF]/60 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 lg:w-4 lg:h-4 ${generatingForecast ? 'animate-spin text-[#007AFF]' : ''}`} />
            </button>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] lg:text-xs font-medium text-[#64748B] truncate">Monthly Sales (30d)</p>
            <div className="flex flex-col lg:flex-row lg:items-center gap-1.5 lg:gap-2 mt-1">
              <span className="font-heading text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041C3A] nums leading-tight">
                <AnimatedNumber value={monthlySalesValue} prefix="₹" duration={850} />
              </span>
              <span
                className={`w-fit inline-flex items-center gap-0.5 text-[10px] lg:text-[11px] font-bold px-2 py-0.5 rounded-full nums ${
                  salesTrendPct >= 0
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-[#FEE2E2] text-[#B91C1C]'
                }`}
              >
                {salesTrendPct >= 0 ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : (
                  <ArrowDownRight className="w-3 h-3" />
                )}
                {Math.abs(salesTrendPct)}%
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: Items Near Stockout */}
        <Link
          to="/reorder"
          className="bg-white rounded-2xl border border-slate-100 shadow-xs p-3.5 sm:p-4 lg:rounded-none lg:border-0 lg:shadow-none lg:bg-transparent lg:p-5 flex flex-col justify-between gap-2.5 lg:gap-3 hover:bg-slate-50/60 transition"
        >
          <div
            className={`w-8 h-8 lg:w-9 lg:h-9 rounded-xl lg:rounded-lg border flex items-center justify-center shrink-0 ${
              itemsNearStockout > 0
                ? 'border-red-100 bg-[#FEE2E2] text-[#B91C1C] lg:border-slate-100 lg:bg-slate-50 lg:text-[#041C3A]'
                : 'border-green-100 bg-[#DCFCE7] text-[#15803D] lg:border-slate-100 lg:bg-slate-50 lg:text-[#041C3A]'
            }`}
          >
            <Package className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] lg:text-xs font-medium text-[#64748B] truncate">Near Stockout</p>
            <div className="flex flex-col lg:flex-row lg:items-center gap-1.5 lg:gap-2 mt-1">
              <span className="font-heading text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041C3A] nums leading-tight">
                <AnimatedNumber value={itemsNearStockout} suffix=" SKUs" duration={700} />
              </span>
              <span
                className={`w-fit inline-flex items-center gap-1.5 text-[10px] lg:text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  itemsNearStockout > 0
                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                    : 'bg-[#DCFCE7] text-[#15803D]'
                }`}
              >
                {itemsNearStockout > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] iq-beacon-ring text-[#EF4444]" />
                )}
                {itemsNearStockout > 0 ? 'Action Needed' : 'Healthy'}
              </span>
            </div>
          </div>
        </Link>

        {/* KPI 3: Dead Stock Value */}
        <button
          type="button"
          onClick={() => setShowDeadStockModal(true)}
          className="bg-white rounded-2xl border border-slate-100 shadow-xs p-3.5 sm:p-4 lg:rounded-none lg:border-0 lg:shadow-none lg:bg-transparent lg:p-5 flex flex-col justify-between gap-2.5 lg:gap-3 text-left hover:bg-slate-50/60 transition cursor-pointer"
        >
          <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl lg:rounded-lg border border-amber-100 lg:border-slate-100 bg-[#FEF3C7] lg:bg-slate-50 flex items-center justify-center text-[#B45309] lg:text-[#041C3A] shrink-0">
            <Coins className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] lg:text-xs font-medium text-[#64748B] truncate">Dead Stock Value</p>
            <div className="flex flex-col lg:flex-row lg:items-center gap-1.5 lg:gap-2 mt-1">
              <span className="font-heading text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041C3A] nums leading-tight">
                <AnimatedNumber value={safeDeadStock.totalTrappedCapital || 0} prefix="₹" duration={850} />
              </span>
              <span
                className={`w-fit text-[10px] lg:text-[11px] font-bold px-2 py-0.5 rounded-full nums ${
                  (safeDeadStock.count || 0) > 0
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#DCFCE7] text-[#15803D]'
                }`}
              >
                {safeDeadStock.count || 0} idle SKUs
              </span>
            </div>
          </div>
        </button>

        {/* KPI 4: Avg Supplier Lead Time */}
        <Link
          to="/distributors"
          className="bg-white rounded-2xl border border-slate-100 shadow-xs p-3.5 sm:p-4 lg:rounded-none lg:border-0 lg:shadow-none lg:bg-transparent lg:p-5 flex flex-col justify-between gap-2.5 lg:gap-3 hover:bg-slate-50/60 transition"
        >
          <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl lg:rounded-lg border border-green-100 lg:border-slate-100 bg-[#DCFCE7] lg:bg-slate-50 flex items-center justify-center text-[#15803D] lg:text-[#041C3A] shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] lg:text-xs font-medium text-[#64748B] truncate">Supplier Lead Time</p>
            <div className="flex flex-col lg:flex-row lg:items-center gap-1.5 lg:gap-2 mt-1">
              <span className="font-heading text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041C3A] nums leading-tight">
                <AnimatedNumber value={Number(avgLeadTime) || 0} decimals={1} suffix=" Days" duration={750} />
              </span>
              <span className="w-fit inline-flex items-center gap-0.5 text-[10px] lg:text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] nums">
                <ArrowUpRight className="w-3 h-3" />
                {avgOnTimeRate}% On-Time
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* ── ROW 2: TWO SIDE-BY-SIDE RECHARTS CARDS ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 fade-up fade-up-d1">
        {/* Left Card: Top Selling Categories (Horizontal Bars) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-heading text-base font-bold text-[#041C3A]">
                Top Selling Categories
              </h2>
              <p className="text-[11px] text-[#64748B]">By sales value across kirana aisles</p>
            </div>
            <select
              value={catRange}
              onChange={(e) => setCatRange(e.target.value)}
              aria-label="Category timeframe"
              className="text-xs font-semibold text-[#041C3A] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-[#007AFF] cursor-pointer"
            >
              <option value="30d">This Month</option>
              <option value="7d">This Week</option>
            </select>
          </div>

          {categoryBarData.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#64748B]">
              Add products or log Quick-Tap sales to visualize top categories.
            </div>
          ) : (
            <div className="h-[235px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBarData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 0, bottom: 0 }}
                  barSize={14}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={formatCompactInr}
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={106}
                    tick={{ fontSize: 11, fill: '#475569', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Volume']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 10px 25px rgba(4,28,58,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 7, 7, 0]}>
                    {categoryBarData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={idx % 2 === 0 ? '#007AFF' : '#BFDBFE'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Right Card: Daily Sales Overview (Smooth Recharts AreaChart) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-100 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
            <div>
              <h2 className="font-heading text-base font-bold text-[#041C3A]">
                Daily Sales Overview
              </h2>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="font-heading text-lg font-extrabold text-[#041C3A] nums">
                  ₹{periodRevenueTotal.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] font-bold text-[#15803D] bg-[#DCFCE7] px-2 py-0.5 rounded-full">
                  {salesTrendPct >= 0 ? `↑ ${salesTrendPct}%` : `↓ ${Math.abs(salesTrendPct)}%`} vs prior
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 relative">
              <select
                value={salesRange}
                onChange={(e) => setSalesRange(e.target.value)}
                aria-label="Sales chart timeframe"
                className="text-xs font-semibold text-[#041C3A] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-[#007AFF] cursor-pointer"
              >
                <option value="7d">Weekly</option>
                <option value="30d">30 Days</option>
              </select>

              <button
                type="button"
                onClick={() => setChartMenuOpen((v) => !v)}
                aria-label="Chart options"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {chartMenuOpen && (
                <div className="absolute right-0 top-10 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-30">
                  <button
                    type="button"
                    onClick={generateForecast}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#041C3A] hover:bg-[#F5F7FA] cursor-pointer"
                  >
                    Run Demand Forecast
                  </button>
                  <button
                    type="button"
                    onClick={handleRefreshSales}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#041C3A] hover:bg-[#F5F7FA] cursor-pointer"
                  >
                    Sync Demo Sales to Today
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="h-[225px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="inventiqSalesArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007AFF" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#007AFF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                {/* Subtle alternating column bands matching reference */}
                {dailySeries.map((pt, i) =>
                  i % 2 === 1 ? (
                    <ReferenceArea
                      key={pt.key}
                      x1={pt.label}
                      x2={pt.label}
                      fill="#F8FAFC"
                      fillOpacity={0.85}
                    />
                  ) : null
                )}
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  tickFormatter={formatCompactInr}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ stroke: '#94A3B8', strokeDasharray: '4 4' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <div className="bg-white rounded-xl border border-slate-100 shadow-lg px-3.5 py-2.5 text-xs">
                        <p className="font-bold text-[#041C3A] mb-1">{label}</p>
                        <p className="text-[#007AFF] font-bold">
                          Sales: ₹{Number(row.sales).toLocaleString('en-IN')}
                        </p>
                        <p className="text-[#64748B] mt-0.5">{row.units} units sold</p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#007AFF"
                  strokeWidth={2.5}
                  fill="url(#inventiqSalesArea)"
                  activeDot={{ r: 5, fill: '#007AFF', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── ROW 3: PRIORITY REORDER & STOCK ALERTS ────────────────────────── */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs space-y-4 fade-up fade-up-d2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-base font-bold text-[#041C3A]">
              Priority Reorder &amp; Stock Alerts
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Generated from 28-day Weighted Moving Average and batch expiry tracking
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter SKU or supplier..."
                className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] pl-8 pr-3 py-1.5 text-xs text-[#111827] placeholder-[#64748B] focus:bg-white focus:border-[#007AFF] outline-none"
              />
            </div>

            <Link
              to="/reorder"
              className="btn-outline text-xs py-1.5 px-3.5 min-h-[34px] shrink-0"
            >
              See All
            </Link>
          </div>
        </div>

        {priorityRows.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#64748B]">
            No urgent reorder alerts right now. Run a forecast or add low-stock items to review suggestions here.
          </div>
        ) : (
          <>
            {/* Desktop Data Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                    <th className="py-3 pr-4">Product &amp; Pack</th>
                    <th className="py-3 px-3">Supplier</th>
                    <th className="py-3 px-3">Batch / Exp.</th>
                    <th className="py-3 px-3">Stock Left</th>
                    <th className="py-3 px-3">Suggested Order</th>
                    <th className="py-3 px-3">Est. Cost</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {priorityRows.map((row) => {
                    const pill = STATUS_PILLS[row.statusKey] || STATUS_PILLS.low;
                    return (
                      <tr key={row.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3.5 pr-4 font-bold text-[#041C3A] max-w-[200px] truncate">
                          {row.name}
                        </td>
                        <td className="py-3.5 px-3 text-[#475569] max-w-[160px] truncate">
                          {row.supplier}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-medium ${
                              row.batchUrgent ? 'text-[#B91C1C] font-bold' : 'text-[#64748B]'
                            }`}
                          >
                            {row.batchLabel}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap text-[#041C3A] font-semibold nums">
                          {row.stockLeft} {row.unit}{' '}
                          <span className="text-[#64748B] font-normal">({row.daysCoverage})</span>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-semibold text-[#041C3A] nums">
                          {row.suggestedText}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-bold text-[#041C3A] nums">
                          {row.estCost > 0 ? `₹${row.estCost.toLocaleString('en-IN')}` : '—'}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${pill.cls}`}>
                            {pill.label}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              if (row.whatsappLink) {
                                window.open(row.whatsappLink, '_blank', 'noopener,noreferrer');
                              } else {
                                quickWhatsApp.mutate(row.distributorId);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF5FF] hover:bg-[#DCEBFF] text-[#007AFF] font-bold text-[11px] transition cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards (< md, zero horizontal scroll) */}
            <div className="md:hidden space-y-3">
              {priorityRows.map((row) => {
                const pill = STATUS_PILLS[row.statusKey] || STATUS_PILLS.low;
                return (
                  <div
                    key={row.id}
                    className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#041C3A] truncate">{row.name}</p>
                        <p className="text-xs text-[#64748B] truncate">{row.supplier}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${pill.cls}`}>
                        {pill.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-white rounded-lg p-2.5 border border-slate-100">
                      <div>
                        <span className="text-[10px] text-[#64748B] block">Stock Left</span>
                        <span className="font-bold text-[#041C3A] nums">
                          {row.stockLeft} {row.unit}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#64748B] block">Suggested Order</span>
                        <span className="font-bold text-[#007AFF] nums">{row.suggestedText}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#64748B] block">Batch / Exp.</span>
                        <span
                          className={`text-[11px] font-semibold ${
                            row.batchUrgent ? 'text-[#B91C1C]' : 'text-[#041C3A]'
                          }`}
                        >
                          {row.batchLabel}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#64748B] block">Est. Cost</span>
                        <span className="font-bold text-[#041C3A] nums">
                          {row.estCost > 0 ? `₹${row.estCost.toLocaleString('en-IN')}` : '—'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (row.whatsappLink) {
                          window.open(row.whatsappLink, '_blank', 'noopener,noreferrer');
                        } else {
                          quickWhatsApp.mutate(row.distributorId);
                        }
                      }}
                      className="w-full min-h-[44px] rounded-xl bg-[#007AFF] hover:bg-[#0062CC] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Send Order on WhatsApp</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ── Dead Stock Breakdown Modal ─────────────────────────────────────── */}
      {showDeadStockModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDeadStockModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021D3A]/45 backdrop-blur-xs"
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto border border-slate-100">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-heading font-bold text-[#041C3A] text-base truncate">
                    Dead Stock Breakdown
                  </h3>
                  <p className="text-xs text-[#64748B] truncate">
                    ₹{(safeDeadStock.totalTrappedCapital || 0).toLocaleString('en-IN')} trapped across{' '}
                    {safeDeadStock.count || 0} slow items (30+ days)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDeadStockModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {safeDeadStock.items?.length === 0 ? (
                <p className="text-center py-8 text-sm text-[#64748B]">
                  No dead stock detected! All items moved steadily in the last 30 days.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {safeDeadStock.items.map((item) => (
                    <div
                      key={item._id}
                      className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#041C3A] truncate">{item.name}</p>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {item.currentStock} {item.unit} idle · {item.soldIn30d} sold in 30d ·{' '}
                          {item.recommendation}
                        </p>
                      </div>
                      <span className="shrink-0 font-extrabold text-sm text-[#B91C1C] nums">
                        ₹{item.trappedCash.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl bg-[#FAF8F4] border border-slate-200/70 p-3.5 text-xs text-[#4B5563]">
                Redirect idle stock cash into fast-moving staples instead of accepting bulk
                distributor schemes on slow items.
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap bg-slate-50">
              <button
                type="button"
                onClick={handleRefreshSales}
                disabled={refreshingSales}
                className="btn-outline text-xs py-2 px-3 min-h-[36px]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingSales ? 'animate-spin' : ''}`} />
                {refreshingSales ? 'Syncing…' : 'Sync Sales to Today'}
              </button>
              <button
                type="button"
                onClick={() => setShowDeadStockModal(false)}
                className="btn-primary text-xs py-2 px-4 min-h-[36px]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
