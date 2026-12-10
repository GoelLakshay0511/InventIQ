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
  AlertTriangle,
  Archive,
  Coins,
  X,
  ShieldAlert,
  ShoppingCart,
  MessageCircle,
  Truck,
  ArrowRight,
  Clock,
  Wallet,
  Package,
} from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';

/* ── Urgency styles (module-level constants — stable references) ─────────── */
const urgencyStyles = {
  critical: { row: 'bg-red-50/60 border-red-200', bar: '#DC2626', tone: 'critical' },
  high: { row: 'bg-amber-50/60 border-amber-200', bar: '#D97706', tone: 'high' },
  medium: { row: 'bg-amber-50/30 border-amber-100', bar: '#F59E0B', tone: 'medium' },
  low: { row: 'bg-slate-50 border-slate-200', bar: '#10B981', tone: 'low' },
};

const urgencyWeight = { critical: 4, high: 3, medium: 2, low: 1 };

/* ── Skeleton loader — matches dashboard structure ───────────────────────── */
function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="skeleton h-7 w-40" />
          <div className="skeleton h-4 w-64" />
        </div>
        <div className="skeleton h-11 w-44 rounded-xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card space-y-4 p-4">
            <div className="skeleton h-9 w-9 rounded-lg" />
            <div className="space-y-2">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton h-7 w-16" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="card skeleton h-16" />)}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card skeleton h-72" />
        <div className="card skeleton h-72" />
      </div>
    </div>
  );
}

/** Reorder alert row for a single suggestion */
function ReorderAlertRow({ item, productMap }) {
  const style = urgencyStyles[item.urgency] ?? urgencyStyles.low;
  const pid = item.productId?._id || item.productId || item._id;
  const p = productMap[pid] || {};
  const reorderPt = item.reorderPoint ?? p.reorderPoint ?? 0;
  const name = item.productName || p.name || 'Kirana Item';
  const unit = item.unit || p.unit || 'units';

  return (
    <div className={`rounded-lg border border-l-4 p-3 ${style.row}`} style={{ borderLeftColor: style.bar }}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold text-slate-900" title={name}>
          {name}
        </span>
        <Badge tone={style.tone}>{item.urgency}</Badge>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
        <p className="nums min-w-0 truncate">
          Stock <strong className="text-slate-900">{item.currentStock}</strong> {unit}
          {' · '}Reorder at <strong className="text-slate-900">{reorderPt}</strong>
        </p>
        {item.suggestedOrderQty && (
          <span className="nums shrink-0 rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-bold text-emerald-700">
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
  const safeDistributors = Array.isArray(distributors) ? distributors : [];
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
  const criticalItems = safeSuggestions.filter((s) => s?.urgency === 'critical').length;
  const totalValue = Math.round(
    safeProducts.reduce((sum, p) => sum + (p?.currentStock || 0) * (p?.costPrice || p?.sellingPrice || 0), 0)
  );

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

  const trappedCapital = (safeDeadStock?.totalTrappedCapital || 0).toLocaleString('en-IN');

  return (
    <div className="space-y-6">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="fade-up fade-up-d0 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-bold text-slate-900 sm:text-xl">Store health</h2>
          <p className="mt-0.5 text-sm text-slate-500">What needs attention before your next delivery</p>
        </div>
        <button
          type="button"
          onClick={generateForecast}
          disabled={generatingForecast}
          className="btn-outline text-sm"
        >
          <RefreshCw size={16} className={generatingForecast ? 'animate-spin' : ''} aria-hidden="true" />
          <span className="hidden sm:inline">{generatingForecast ? 'Analyzing trends…' : 'Generate new forecast'}</span>
          <span className="sm:hidden">{generatingForecast ? 'Analyzing…' : 'New forecast'}</span>
        </button>
      </div>

      {/* ── KPI row ─────────────────────────────────────────────────────────── */}
      <div className="fade-up fade-up-d1 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={AlertTriangle}
          label="Critical stockouts"
          value={criticalItems}
          hint="Run out before next delivery"
          tone="critical"
          to="/reorder"
        />
        <StatCard
          icon={Wallet}
          label="Dead stock cash locked"
          value={`₹${trappedCapital}`}
          hint={`${safeDeadStock?.count || 0} slow-moving items`}
          tone="warning"
        />
        <StatCard
          icon={Archive}
          label="Inventory value"
          value={`₹${totalValue.toLocaleString('en-IN')}`}
          hint={`${safeProducts.length} products tracked`}
          to="/products"
        />
        <StatCard
          icon={Truck}
          label="Active suppliers"
          value={safeDistributors.length}
          hint="Delivery days & minimum orders"
          tone="success"
          to="/distributors"
        />
      </div>

      {/* ── Quick actions ───────────────────────────────────────────────────── */}
      <div className="fade-up fade-up-d2 grid grid-cols-1 gap-3 md:grid-cols-3">
        <Link to="/sales/quick-tap" className="card card-interactive group flex items-center justify-between gap-3 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
              <ShoppingCart size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900">Log daily sales</h3>
              <p className="mt-0.5 truncate text-xs text-slate-500">One-tap counters for top items</p>
            </div>
          </div>
          <ArrowRight size={16} className="shrink-0 text-slate-400 transition-colors group-hover:text-emerald-700" aria-hidden="true" />
        </Link>

        <Link to="/reorder" className="card card-interactive group flex items-center justify-between gap-3 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
              <MessageCircle size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900">WhatsApp purchase orders</h3>
              <p className="mt-0.5 truncate text-xs text-slate-500">Send carton-rounded orders to suppliers</p>
            </div>
          </div>
          <ArrowRight size={16} className="shrink-0 text-slate-400 transition-colors group-hover:text-emerald-700" aria-hidden="true" />
        </Link>

        <Link to="/distributors" className="card card-interactive group flex items-center justify-between gap-3 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
              <Truck size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900">Suppliers directory</h3>
              <p className="mt-0.5 truncate text-xs text-slate-500">Lead times and minimum orders</p>
            </div>
          </div>
          <ArrowRight size={16} className="shrink-0 text-slate-400 transition-colors group-hover:text-emerald-700" aria-hidden="true" />
        </Link>
      </div>

      {/* ── Dead stock alert ────────────────────────────────────────────────── */}
      {safeDeadStock?.totalTrappedCapital > 0 && (
        <div className="fade-up fade-up-d3 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <Coins size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="nums truncate text-sm font-bold text-amber-950">
                ₹{trappedCapital} dead stock
                <span className="ml-2 align-middle">
                  <Badge tone="medium">{safeDeadStock.count || 0} slow items</Badge>
                </span>
              </p>
              <p className="mt-0.5 hidden text-xs text-amber-800 sm:block">
                Items idle for 30+ days. Pause reorders on these to free up working capital.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowDeadStockModal(true)}
            className="btn-outline shrink-0 border-amber-300 px-3 text-xs text-amber-900 hover:bg-amber-100"
          >
            <span className="sm:hidden">View</span>
            <span className="hidden sm:inline">View breakdown</span>
          </button>
        </div>
      )}

      {/* ── Batch expiry alerts (FEFO) ──────────────────────────────────────── */}
      <section aria-labelledby="expiry-heading" className="card fade-up fade-up-d3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <Clock size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 id="expiry-heading" className="text-sm font-bold text-slate-900 sm:text-base">
                  Batch expiry alerts
                </h3>
                {expirySummary.expiredCount > 0 && <Badge tone="critical">{expirySummary.expiredCount} expired</Badge>}
                {expirySummary.criticalCount > 0 && <Badge tone="high">{expirySummary.criticalCount} expiring ≤7d</Badge>}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {expiryAlerts.length > 0
                  ? `₹${(expirySummary.totalAtRiskValue || 0).toLocaleString('en-IN')} at risk across ${expiryAlerts.length} batch(es). Earliest-expiring batches sell first (FEFO).`
                  : 'No batches expiring in the next 30 days. Add an expiry date when restocking to track batches.'}
              </p>
            </div>
          </div>
          <Link
            to={expiryAlerts.length > 0 ? '/products?filter=expiring' : '/products'}
            className="btn-outline shrink-0 px-3 text-xs"
          >
            {expiryAlerts.length > 0 ? 'Manage batches' : 'Go to inventory'}
          </Link>
        </div>

        {expiryAlerts.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {expiryAlerts.slice(0, 6).map((a) => {
              const tone = a.status === 'expired' ? 'critical' : a.status === 'critical' ? 'high' : 'medium';
              const label =
                a.daysLeft < 0
                  ? `Expired ${Math.abs(a.daysLeft)}d ago`
                  : a.daysLeft === 0
                    ? 'Expires today'
                    : `Exp in ${a.daysLeft}d`;
              return (
                <div
                  key={`${a.productId}-${a.batchId}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{a.productName}</p>
                    <p className="nums mt-0.5 truncate text-[11px] text-slate-500">
                      Batch <span className="font-semibold text-slate-700">{a.batchNumber}</span> · {a.quantity} {a.unit}
                    </p>
                  </div>
                  <Badge tone={tone} className="shrink-0">{label}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Chart + running-out feed ────────────────────────────────────────── */}
      <div className="fade-up fade-up-d4 grid grid-cols-1 gap-6 lg:grid-cols-2">

        <section aria-labelledby="urgency-chart-heading" className="card">
          <div className="mb-3">
            <h3 id="urgency-chart-heading" className="text-base font-bold text-slate-900">Top 5 items by urgency</h3>
            <p className="text-xs text-slate-500">Current stock against reorder point</p>
          </div>

          <div className="mb-4 flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-red-500" aria-hidden="true" />
              Current stock
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-200" aria-hidden="true" />
              Reorder point
            </span>
          </div>

          {chartData.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Package size={22} aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-slate-700">All products have healthy stock</p>
              <p className="mt-1 text-xs text-slate-500">Generate a new forecast to recalculate with the latest sales.</p>
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={4} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748B', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '12px',
                      boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
                      border: '1px solid #E2E8F0',
                      padding: '10px 14px',
                      fontFamily: 'Inter, sans-serif',
                    }}
                    cursor={{ fill: 'rgba(15,23,42,0.03)', radius: 6 }}
                    formatter={(val, name) => [val, name === 'stock' ? 'Current stock' : 'Reorder point']}
                  />
                  <Bar dataKey="stock" name="stock" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={urgencyStyles[entry.urgency]?.bar ?? '#64748B'} />
                    ))}
                  </Bar>
                  <Bar dataKey="reorderPoint" name="reorderPoint" fill="#E2E8F0" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section aria-labelledby="running-out-heading" className="card flex flex-col">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 id="running-out-heading" className="text-base font-bold text-slate-900">
              Running out before next delivery
              <span className="nums ml-2 text-xs font-normal text-slate-500">({safeSuggestions.length})</span>
            </h3>
            <Link to="/reorder" className="shrink-0 text-xs font-semibold text-emerald-700 hover:text-emerald-800">
              View reorder list
            </Link>
          </div>

          <div className="scroll-thin max-h-[260px] flex-1 space-y-2 overflow-y-auto pr-1">
            {safeSuggestions.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <p className="text-sm font-semibold text-slate-700">All stock levels are healthy</p>
                <p className="mt-1 text-xs text-slate-500">No products are at or below their reorder threshold.</p>
              </div>
            ) : (
              safeSuggestions.map((item, idx) => {
                const pid = item.productId?._id || item.productId || item._id || idx;
                return <ReorderAlertRow key={pid} item={item} productMap={productMap} />;
              })
            )}
          </div>

          {safeSuggestions.length > 0 && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <span className="truncate text-xs text-slate-500">
                {criticalItems > 0 ? (
                  <span className="nums font-semibold text-red-600">
                    {criticalItems} critical item{criticalItems !== 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="nums">{safeSuggestions.length} items to reorder</span>
                )}
              </span>
              <Link
                to="/reorder"
                className="btn-primary shrink-0 px-3 py-2 text-xs"
              >
                <span className="sm:hidden">Send POs</span>
                <span className="hidden sm:inline">Review &amp; send on WhatsApp</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* ── Dead stock breakdown modal ──────────────────────────────────────── */}
      {showDeadStockModal && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowDeadStockModal(false); }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dead-stock-title"
            className="scroll-thin max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                  <ShieldAlert size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 id="dead-stock-title" className="truncate text-base font-bold text-slate-900 sm:text-lg">Dead capital analysis</h3>
                  <p className="nums mt-0.5 truncate text-xs text-slate-500">
                    ₹{trappedCapital} locked in {safeDeadStock?.count || 0} slow-moving products
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDeadStockModal(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-4 sm:p-6">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      {['Product', 'Idle stock', 'Trapped cash', '30d sales', 'Recommended action'].map((h) => (
                        <th key={h} scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {safeDeadStock?.items?.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-sm text-slate-500">
                          No dead stock detected. All inventory items moved in the last 30 days.
                        </td>
                      </tr>
                    ) : (
                      safeDeadStock?.items?.map((item) => (
                        <tr key={item._id} className="hover:bg-amber-50/50">
                          <td className="px-3 py-3 text-xs font-semibold text-slate-900">
                            {item.name}
                            {item.brand && <span className="block text-[11px] font-normal text-slate-500">{item.brand}</span>}
                          </td>
                          <td className="nums px-3 py-3 text-xs font-medium text-slate-600">
                            {item.currentStock} {item.unit}
                          </td>
                          <td className="nums px-3 py-3 text-xs font-bold text-red-600">
                            ₹{item.trappedCash.toLocaleString('en-IN')}
                          </td>
                          <td className="nums px-3 py-3 text-xs font-medium text-slate-500">
                            {item.soldIn30d} units
                          </td>
                          <td className="px-3 py-3 text-xs font-medium text-amber-900">
                            {item.recommendation}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                <strong className="text-slate-900">Kirana insight:</strong> Instead of accepting distributor bulk schemes on slow items, move this ₹{trappedCapital} into fast-selling staples that sell out every 2–3 days.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={handleRefreshSales}
                disabled={refreshingSales}
                className="btn-outline px-3 text-xs"
                title="Generates 30 days of sample sales up to today so active products leave dead stock"
              >
                <RefreshCw size={14} className={refreshingSales ? 'animate-spin text-emerald-600' : 'text-slate-500'} aria-hidden="true" />
                {refreshingSales ? 'Syncing to today…' : 'Sync sales to today (dev)'}
              </button>
              <button type="button" onClick={() => setShowDeadStockModal(false)} className="btn-primary px-4 text-xs">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
