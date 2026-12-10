import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import apiClient from '../api/client';
import {
  RefreshCw,
  Package,
  AlertTriangle,
  TrendingUp,
  Archive,
  Coins,
  X,
  ShieldAlert,
  ShoppingCart,
  MessageCircle,
  Truck,
  ArrowRight,
  Clock,
} from 'lucide-react';

/* ── Urgency colour maps (module-level constants — stable references) ────── */
const urgencyColors = {
  critical: { bg: 'bg-red-50',    border: 'border-red-200',    badge: 'bg-red-100 text-red-700',       bar: '#ef4444', left: '#ef4444' },
  high:     { bg: 'bg-orange-50', border: 'border-orange-200', badge: 'bg-orange-100 text-orange-700',  bar: '#f97316', left: '#f97316' },
  medium:   { bg: 'bg-yellow-50', border: 'border-yellow-200', badge: 'bg-yellow-100 text-yellow-700',  bar: '#eab308', left: '#eab308' },
  low:      { bg: 'bg-[#EDF6F9]',  border: 'border-[#A4D2E0]',  badge: 'bg-[#D4EAF1] text-[#004F64]',    bar: '#147C9B', left: '#147C9B' },
};

/* ── Skeleton loader — matches dashboard structure ───────────────────────── */
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="space-y-2">
          <div className="skeleton h-7 w-32" />
          <div className="skeleton h-4 w-56" />
        </div>
        <div className="skeleton h-10 w-44 rounded-xl" />
      </div>
      {/* stat tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="card space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div className="skeleton w-9 h-9 rounded-xl" />
              <div className="skeleton h-4 w-2" />
            </div>
            <div className="space-y-2">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton h-7 w-16" />
              <div className="skeleton h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
      {/* quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[0, 1, 2].map(i => <div key={i} className="card skeleton h-16" />)}
      </div>
      {/* chart + alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card skeleton h-72" />
        <div className="card skeleton h-72" />
      </div>
    </div>
  );
}

/** 4-tile KPI card matching Crystal Teal hero + warm-light reference style */
function StatTile({ icon: Icon, label, value, delta, deltaPositive, dark, to }) {
  const bg     = dark ? '#00637C' : '#FFFFFF';
  const fg     = dark ? '#F3ECE9' : '#00637C';
  const sub    = dark ? '#B8DCE6' : '#8A7D78';
  const chipBg = dark ? 'rgba(255,255,255,0.14)' : '#EDF6F9';

  const content = (
    <div
      className="card-interactive rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer h-full"
      style={{ background: bg, border: dark ? '1px solid #004F64' : '1px solid #E4DAD5' }}
    >
      <div className="flex items-center justify-between">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: chipBg }}>
          <Icon size={17} style={{ color: fg }} />
        </div>
        <span style={{ color: sub }} aria-hidden="true">⋮</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold truncate" style={{ color: sub }}>{label}</p>
        <div className="flex items-baseline gap-2 mt-1 flex-wrap">
          <span className="text-xl sm:text-2xl font-black nums leading-tight" style={{ color: fg }}>{value}</span>
          <span
            className="text-[11px] sm:text-xs font-bold px-1.5 py-0.5 rounded-md nums shrink-0"
            style={{
              color: deltaPositive ? (dark ? '#86efac' : '#16a34a') : (dark ? '#fca5a5' : '#dc2626'),
              background: deltaPositive
                ? (dark ? 'rgba(134,239,172,0.18)' : 'rgba(22,163,74,0.12)')
                : (dark ? 'rgba(252,165,165,0.18)' : 'rgba(220,38,38,0.12)'),
            }}
          >
            {deltaPositive ? '↑' : '↓'} {delta}
          </span>
        </div>
        <p className="text-[11px] mt-0.5" style={{ color: sub }}>vs. last month</p>
      </div>
    </div>
  );
  return to ? <Link to={to} className="block h-full">{content}</Link> : content;
}

/** Reorder alert card for a single suggestion */
function ReorderAlertCard({ item, productMap }) {
  const c = urgencyColors[item.urgency] ?? urgencyColors.low;
  const pid = item.productId?._id || item.productId || item._id;
  const p = productMap[pid] || {};
  const reorderPt = item.reorderPoint ?? p.reorderPoint ?? 0;
  const name = item.productName || p.name || 'Kirana Item';
  const unit = item.unit || p.unit || 'units';

  return (
    <div
      className={`rounded-xl border border-l-4 p-3 ${c.bg} ${c.border} transition-all duration-150 hover:shadow-sm`}
      style={{ borderLeftColor: c.left }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-gray-800 text-sm truncate" title={name}>
          {name}
        </span>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 ${c.badge}`}>
          {item.urgency}
        </span>
      </div>
      <div className="flex items-center justify-between mt-1.5 text-xs text-gray-500">
        <p>
          Stock: <strong className="text-gray-800 nums">{item.currentStock}</strong> {unit}
          {' · '}Reorder at: <strong className="text-gray-800 nums">{reorderPt}</strong>
        </p>
        {item.suggestedOrderQty && (
          <span className="text-[11px] font-bold text-primary-700 bg-white/80 px-2 py-0.5 rounded-lg border border-primary-200 nums shrink-0 ml-2">
            Order +{item.suggestedOrderQty}
          </span>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const qc = useQueryClient();
  const [generatingForecast, setGeneratingForecast] = useState(false);
  const [refreshingSales, setRefreshingSales] = useState(false);
  const [showDeadStockModal, setShowDeadStockModal] = useState(false);

  const handleRefreshSales = async () => {
    setRefreshingSales(true);
    try {
      await apiClient.post('/sales/refresh-demo');
      qc.invalidateQueries({ queryKey: ['dead-stock'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
      qc.invalidateQueries({ queryKey: ['sales-daily'] });
      toast.success('30 days of sales history refreshed up to today! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to refresh demo sales');
    } finally {
      setRefreshingSales(false);
    }
  };

  /* ── Close modal on Escape key ─────────────────────────────────────────── */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowDeadStockModal(false);
    };
    if (showDeadStockModal) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showDeadStockModal]);

  /* ── Data fetching ──────────────────────────────────────────────────────── */
  const { data: suggestions = [], isLoading: loadingSuggestions } = useQuery({
    queryKey: ['reorder-suggestions'],
    queryFn: async () => {
      const res = await apiClient.get('/reorder/suggestions');
      const payload = res.data?.data || res.data;
      return payload?.suggestion?.items || payload?.items || [];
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

  const { data: deadStockData } = useQuery({
    queryKey: ['dead-stock'],
    queryFn: async () => {
      const res = await apiClient.get('/products/dead-stock');
      const payload = res.data?.data || res.data;
      return payload || { totalTrappedCapital: 0, count: 0, items: [] };
    },
  });

  const { data: expiryData } = useQuery({
    queryKey: ['expiry-alerts'],
    queryFn: async () => {
      const res = await apiClient.get('/products/expiry-alerts?days=30');
      const payload = res.data?.data || res.data;
      return payload || { summary: { totalAlerts: 0 }, alerts: [] };
    },
  });

  const expiryAlerts = Array.isArray(expiryData?.alerts) ? expiryData.alerts : [];
  const expirySummary = expiryData?.summary || { totalAlerts: 0, expiredCount: 0, criticalCount: 0, warningCount: 0, totalAtRiskValue: 0 };

  /* ── Defensive fallbacks ────────────────────────────────────────────────── */
  const safeSuggestions = Array.isArray(suggestions) ? suggestions : [];
  const safeProducts = Array.isArray(products) ? products : [];
  const safeDeadStock = deadStockData && typeof deadStockData === 'object'
    ? deadStockData
    : { totalTrappedCapital: 0, count: 0, items: [] };

  /* ── Product Lookup Map ─────────────────────────────────────────────────── */
  const productMap = useMemo(() => {
    const map = {};
    for (const p of safeProducts) {
      if (p?._id) map[p._id.toString()] = p;
    }
    return map;
  }, [safeProducts]);

  /* ── Derived stats ──────────────────────────────────────────────────────── */
  const totalProducts = safeProducts.length;
  const inStockCount = safeProducts.filter((p) => (p?.currentStock || 0) > (p?.reorderPoint || 0)).length;
  const criticalItems = safeSuggestions.filter((s) => s?.urgency === 'critical').length;
  const lowStockCount = safeProducts.filter((p) => (p?.currentStock || 0) <= (p?.reorderPoint || 0)).length;
  const totalValue = Math.round(
    safeProducts.reduce((sum, p) => sum + (p?.currentStock || 0) * (p?.costPrice || p?.sellingPrice || 0), 0)
  );

  const urgencyWeight = { critical: 4, high: 3, medium: 2, low: 1 };
  const chartData = useMemo(() => {
    return [...safeSuggestions]
      .sort((a, b) => (urgencyWeight[b?.urgency] ?? 0) - (urgencyWeight[a?.urgency] ?? 0))
      .slice(0, 5)
      .map((s) => {
        const pid = s?.productId?._id || s?.productId || s?._id;
        const p = (pid && productMap[pid.toString()]) || {};
        const name = s?.productName || p.name || 'Item';
        const reorderPt = s?.reorderPoint ?? p.reorderPoint ?? 0;
        return {
          name: name.length > 11 ? name.slice(0, 11) + '…' : name,
          fullName: name,
          stock: s?.currentStock ?? p.currentStock ?? 0,
          reorderPoint: reorderPt,
          urgency: s?.urgency || 'low',
        };
      });
  }, [safeSuggestions, productMap]);

  /* ── Generate forecast ──────────────────────────────────────────────────── */
  const generateForecast = async () => {
    setGeneratingForecast(true);
    try {
      const res = await apiClient.post('/reorder/generate');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['reorder-suggestions'] }),
        qc.invalidateQueries({ queryKey: ['products'] }),
        qc.invalidateQueries({ queryKey: ['dead-stock'] }),
      ]);
      const msg = res.data?.message || 'Forecast generated successfully!';
      toast.success(msg);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate forecast. Try again.');
    } finally {
      setGeneratingForecast(false);
    }
  };

  const isLoading = loadingSuggestions || loadingProducts;
  if (isLoading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-2.5 fade-up fade-up-d0">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#00637C]">Dashboard</h2>
          <p className="text-xs sm:text-sm text-[#8A7D78] mt-0.5 font-normal">Real-time inventory intelligence for your store</p>
        </div>
        <button
          onClick={generateForecast}
          disabled={generatingForecast}
          className="btn-primary text-xs sm:text-sm py-2 px-3 sm:py-2.5 sm:px-4 font-semibold"
        >
          <RefreshCw size={15} className={generatingForecast ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">{generatingForecast ? 'Analyzing Trends…' : 'Generate New Forecast'}</span>
          <span className="sm:hidden">{generatingForecast ? 'Analyzing…' : 'New Forecast'}</span>
        </button>
      </div>

      {/* ── Stats row (4-tile reference layout) ─────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 fade-up fade-up-d1">
        <StatTile icon={Package} label="Total Products" value={totalProducts} delta="+12" deltaPositive dark to="/products" />
        <StatTile icon={Archive} label="In Stock" value={inStockCount} delta="+8" deltaPositive to="/products" />
        <StatTile icon={AlertTriangle} label="Low Stock" value={criticalItems || lowStockCount} delta="-5" deltaPositive={false} to="/reorder" />
        <StatTile icon={Coins} label="Total Inventory Value" value={`₹${totalValue.toLocaleString('en-IN')}`} delta="+7%" deltaPositive dark to="/products" />
      </div>

      {/* ── Quick Store Operations Hub ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3 fade-up fade-up-d3">

        <Link
          to="/sales/quick-tap"
          className="card card-interactive p-3 sm:p-3.5 flex items-center justify-between group"
          style={{ borderColor: '#E4DAD5' }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 sm:p-2.5 bg-[#EDF6F9] text-[#00637C] rounded-xl group-hover:bg-[#00637C] group-hover:text-white transition-all duration-150 shrink-0">
              <ShoppingCart size={18} />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#00637C] leading-tight">Log Daily Sales</h4>
              <p className="text-[10px] sm:text-[11px] text-[#8A7D78] mt-0.5">1-Tap Counter &amp; Voice Input</p>
            </div>
          </div>
          <span className="text-[#8A7D78] group-hover:text-[#00637C] text-xs font-semibold flex items-center gap-1 transition-colors duration-150 shrink-0">
            Open <span className="arrow-slide"><ArrowRight size={13} /></span>
          </span>
        </Link>

        <Link
          to="/reorder"
          className="card card-interactive p-3 sm:p-3.5 flex items-center justify-between group"
          style={{ borderColor: '#E4DAD5' }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 sm:p-2.5 bg-[#EDF6F9] text-[#00637C] rounded-xl group-hover:bg-[#00637C] group-hover:text-white transition-all duration-150 shrink-0">
              <MessageCircle size={18} />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#00637C] leading-tight">WhatsApp POs</h4>
              <p className="text-[10px] sm:text-[11px] text-[#8A7D78] mt-0.5">1-Tap purchase orders to suppliers</p>
            </div>
          </div>
          <span className="text-[#8A7D78] group-hover:text-[#00637C] text-xs font-semibold flex items-center gap-1 transition-colors duration-150 shrink-0">
            Send <span className="arrow-slide"><ArrowRight size={13} /></span>
          </span>
        </Link>

        <Link
          to="/distributors"
          className="card card-interactive p-3 sm:p-3.5 flex items-center justify-between group"
          style={{ borderColor: '#E4DAD5' }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 sm:p-2.5 bg-[#EDF6F9] text-[#00637C] rounded-xl group-hover:bg-[#00637C] group-hover:text-white transition-all duration-150 shrink-0">
              <Truck size={18} />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#00637C] leading-tight">Suppliers Directory</h4>
              <p className="text-[10px] sm:text-[11px] text-[#8A7D78] mt-0.5">Delivery days &amp; minimum orders</p>
            </div>
          </div>
          <span className="text-[#8A7D78] group-hover:text-[#00637C] text-xs font-semibold flex items-center gap-1 transition-colors duration-150 shrink-0">
            View <span className="arrow-slide"><ArrowRight size={13} /></span>
          </span>
        </Link>
      </div>

      {/* ── Trapped Working Capital Alert Banner (Compact & tailored for mobile) ─ */}
      {safeDeadStock?.totalTrappedCapital > 0 && (
        <div
          className="rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 fade-up fade-up-d4 transition-all"
          style={{
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            border: '1px solid #fde68a',
            boxShadow: '0 2px 10px rgba(217,119,6,0.08)',
          }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="p-2 sm:p-2.5 rounded-xl shrink-0" style={{ background: '#fde68a', color: '#92400e' }}>
              <Coins size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold text-amber-950 text-sm sm:text-base nums leading-tight truncate">
                  ₹{(safeDeadStock.totalTrappedCapital || 0).toLocaleString('en-IN')} Dead Stock
                </span>
                <span
                  className="text-[10px] font-bold px-1.5 py-0.2 rounded-full shrink-0"
                  style={{ background: '#fcd34d', color: '#78350f' }}
                >
                  {safeDeadStock.count || 0} slow items
                </span>
              </div>
              <p className="text-[11px] text-amber-800/90 truncate mt-0.5 hidden sm:block">
                Items sitting idle for 30+ days. Stop reordering to free up working capital.
              </p>
              <p className="text-[10px] text-amber-800/90 truncate mt-0.5 sm:hidden">
                Tap to see slow-moving capital breakdown
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDeadStockModal(true)}
            className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-xs font-bold shrink-0 border transition-all active:scale-95 whitespace-nowrap"
            style={{ background: '#ffffff', borderColor: '#d97706', color: '#92400e' }}
          >
            <span className="sm:hidden">View →</span>
            <span className="hidden sm:inline">View Breakdown →</span>
          </button>
        </div>
      )}

      {/* ── Batch-Wise Expiry Alerts (FEFO) ───────────────────────────────────── */}
      <div className="card border border-rose-200/80 bg-gradient-to-br from-rose-50/60 to-white space-y-3 fade-up fade-up-d4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-100 text-rose-700 shrink-0">
              <Clock size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-tight">
                  Batch Expiry Alerts (FEFO)
                </h3>
                {expirySummary.expiredCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white">
                    {expirySummary.expiredCount} Expired
                  </span>
                )}
                {expirySummary.criticalCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">
                    {expirySummary.criticalCount} Expiring ≤7d
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                {expiryAlerts.length > 0
                  ? `₹${(expirySummary.totalAtRiskValue || 0).toLocaleString('en-IN')} stock at risk across ${expiryAlerts.length} batch(es). Earliest-expiring batches sell first automatically.`
                  : 'No batches expiring in the next 30 days. Restock via Invoice OCR or Quick Restock with an expiry date to track FEFO batches.'}
              </p>
            </div>
          </div>
          <Link
            to={expiryAlerts.length > 0 ? '/products?filter=expiring' : '/products'}
            className="text-xs font-bold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-colors shrink-0"
          >
            {expiryAlerts.length > 0 ? 'Manage Batches →' : 'Go to Products →'}
          </Link>
        </div>

        {expiryAlerts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {expiryAlerts.slice(0, 6).map((a) => {
              const badgeStyle =
                a.status === 'expired'
                  ? 'bg-red-100 text-red-700 border-red-200'
                  : a.status === 'critical'
                    ? 'bg-orange-100 text-orange-800 border-orange-200'
                    : 'bg-amber-100 text-amber-800 border-amber-200';
              const label =
                a.daysLeft < 0
                  ? `Expired ${Math.abs(a.daysLeft)}d ago`
                  : a.daysLeft === 0
                    ? 'Expires today'
                    : `Exp in ${a.daysLeft}d`;
              return (
                <div
                  key={`${a.productId}-${a.batchId}`}
                  className="bg-white rounded-xl border border-gray-200/80 p-3 flex items-center justify-between gap-2 shadow-2xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-gray-800 text-xs truncate">{a.productName}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                      Batch <span className="font-semibold text-gray-700">{a.batchNumber}</span> · {a.quantity} {a.unit}
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badgeStyle}`}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Chart + Alert cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 fade-up fade-up-d5">

        {/* Bar chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-bold text-gray-900 text-base leading-tight">Top 5 Items by Urgency</h3>
              <span className="text-xs text-gray-400 font-medium">Stock vs Reorder Threshold</span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#f97316' }}></span>
              Current Stock
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#e2e8f0' }}></span>
              Reorder Point
            </span>
          </div>

          {chartData.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-3xl mb-2">📦</p>
              <p className="text-sm font-semibold text-gray-500">All products have healthy stock!</p>
              <p className="text-xs text-gray-400 mt-1">Click "Generate New Forecast" to recalculate with latest sales.</p>
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={4} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '12px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                      border: '1px solid #f1f5f9',
                      padding: '10px 14px',
                      fontFamily: 'Inter, sans-serif',
                    }}
                    cursor={{ fill: 'rgba(0,0,0,0.03)', radius: 6 }}
                    formatter={(val, name) => [val, name === 'stock' ? 'Current Stock' : 'Reorder Point']}
                  />
                  <Bar dataKey="stock" name="stock" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={urgencyColors[entry.urgency]?.bar ?? '#6b7280'} />
                    ))}
                  </Bar>
                  <Bar dataKey="reorderPoint" name="reorderPoint" fill="#e2e8f0" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Reorder Alerts panel */}
        <div className="card flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-gray-900 text-base">
              Reorder Alerts
              <span className="ml-2 text-xs text-gray-400 font-normal nums">
                ({safeSuggestions.length} items)
              </span>
            </h3>
            <Link
              to="/reorder"
              className="text-xs text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-1 transition-colors"
            >
              Go to Reorders →
            </Link>
          </div>

          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1 scroll-thin flex-1">
            {safeSuggestions.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-2xl mb-1">🎉</p>
                <p className="text-sm font-semibold text-gray-600">All stock levels are healthy</p>
                <p className="text-xs text-gray-400 mt-1">No products currently at or below reorder threshold.</p>
              </div>
            ) : (
              safeSuggestions.map((item, idx) => {
                const pid = item.productId?._id || item.productId || item._id || idx;
                return <ReorderAlertCard key={pid} item={item} productMap={productMap} />;
              })
            )}
          </div>

          {safeSuggestions.length > 0 && (
            <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-between gap-2">
              <span className="text-xs text-gray-500 truncate">
                {criticalItems > 0 ? (
                  <span className="text-red-600 font-semibold nums">
                    {criticalItems} critical item{criticalItems !== 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="nums">{safeSuggestions.length} items to reorder</span>
                )}
              </span>
              <Link
                to="/reorder"
                className="text-xs bg-primary-50 text-primary-700 hover:bg-primary-100 font-semibold px-2.5 py-1.5 sm:px-3 rounded-lg border border-primary-200 transition-colors shrink-0"
              >
                <span className="sm:hidden">Send POs →</span>
                <span className="hidden sm:inline">Review &amp; Send WhatsApp Order →</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* ── Dead Stock Breakdown Modal ───────────────────────────────────────── */}
      {showDeadStockModal && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowDeadStockModal(false); }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
        >
          <div
            className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto scroll-thin"
            style={{ borderRadius: '20px', boxShadow: '0 24px 64px rgba(0,0,0,0.20)' }}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4" style={{ borderBottom: '1px solid #f1f5f9' }}>
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="p-2 rounded-xl shrink-0" style={{ background: '#fde68a', color: '#92400e' }}>
                  <ShieldAlert size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-gray-900 text-base sm:text-lg leading-tight truncate">Dead Capital Analysis</h3>
                  <p className="text-[11px] sm:text-xs text-gray-400 mt-0.5 truncate">
                    ₹{(safeDeadStock?.totalTrappedCapital || 0).toLocaleString('en-IN')} locked in {safeDeadStock?.count || 0} slow-moving products
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDeadStockModal(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors shrink-0 ml-2"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-4 sm:p-6 space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead style={{ background: '#F8F5F3', borderBottom: '1px solid #E4DAD5' }}>
                    <tr>
                      {['Product', 'Idle Stock', 'Trapped Cash', '30d Sales', 'Actionable AI Advice'].map(h => (
                        <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody style={{ borderTop: '1px solid #E4DAD5' }}>
                    {safeDeadStock?.items?.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-8 text-gray-400 text-sm">
                          No dead stock detected! All inventory items have healthy movement in the last 30 days.
                        </td>
                      </tr>
                    ) : (
                      safeDeadStock?.items?.map((item) => (
                        <tr
                          key={item._id}
                          className="transition-colors"
                          style={{ borderBottom: '1px solid #F1ECE9' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#fffbeb'}
                          onMouseLeave={e => e.currentTarget.style.background = ''}
                        >
                          <td className="px-3 py-3 font-semibold text-gray-800 text-xs">
                            {item.name}
                            {item.brand && <span className="block text-[11px] text-gray-400 font-normal">{item.brand}</span>}
                          </td>
                          <td className="px-3 py-3 text-gray-600 font-medium text-xs nums">
                            {item.currentStock} {item.unit}
                          </td>
                          <td className="px-3 py-3 font-bold text-red-600 text-xs nums">
                            ₹{item.trappedCash.toLocaleString('en-IN')}
                          </td>
                          <td className="px-3 py-3 text-gray-500 font-medium text-xs nums">
                            {item.soldIn30d} units
                          </td>
                          <td className="px-3 py-3 text-amber-800 font-medium text-xs">
                            {item.recommendation}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-3.5 rounded-xl text-xs text-gray-600 border border-[#E4DAD5]" style={{ background: '#F8F5F3' }}>
                💡 <strong>Kirana Insight:</strong> Instead of accepting distributor bulk schemes on slow items, redirect this ₹{(safeDeadStock?.totalTrappedCapital || 0).toLocaleString('en-IN')} to order high-demand items (e.g. Fortune Oil, Parle-G, Milk) that sell out every 2–3 days.
              </div>
            </div>

            {/* Modal footer */}
            <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap" style={{ borderTop: '1px solid #f1f5f9', background: '#fafbfc', borderRadius: '0 0 20px 20px' }}>
              <button
                type="button"
                onClick={handleRefreshSales}
                disabled={refreshingSales}
                className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 flex items-center gap-1.5 transition-all disabled:opacity-60"
                title="Generates 30 days of realistic sales up to today so active products leave dead stock"
              >
                <RefreshCw size={13} className={refreshingSales ? 'animate-spin text-primary-600' : 'text-gray-400'} />
                {refreshingSales ? 'Syncing to Today…' : '🔄 Sync Sales to Today (Dev)'}
              </button>
              <button onClick={() => setShowDeadStockModal(false)} className="btn-primary text-xs py-2 px-4">
                Close &amp; Return
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
