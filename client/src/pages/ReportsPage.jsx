import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Clock,
  Copy,
  Check,
  PackageX,
  Truck,
  ClipboardList,
  ArrowRight,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import toast from 'react-hot-toast';
import apiClient from '../api/client';
import LoadingSpinner from '../components/shared/LoadingSpinner';

export default function ReportsPage() {
  const [rangeDays, setRangeDays] = useState(14);
  const [copiedId, setCopiedId] = useState(null);

  const fromISO = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }, []);

  const { data: salesRes, isLoading: loadingSales } = useQuery({
    queryKey: ['reports-sales-30d'],
    queryFn: async () => {
      const res = await apiClient.get('/sales/history', { params: { from: fromISO, limit: 1500 } });
      return res.data?.data || res.data || { logs: [] };
    },
    staleTime: 60_000,
  });

  const { data: productsRes } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await apiClient.get('/products');
      const payload = res.data?.data || res.data;
      return payload?.products || (Array.isArray(payload) ? payload : []);
    },
    staleTime: 60_000,
  });

  const { data: deadStockRes, isLoading: loadingDead } = useQuery({
    queryKey: ['dead-stock'],
    queryFn: async () => {
      const res = await apiClient.get('/products/dead-stock');
      return res.data?.data || res.data || { items: [], totalTrappedCapital: 0, count: 0 };
    },
    staleTime: 60_000,
  });

  const { data: expiryRes } = useQuery({
    queryKey: ['expiry-alerts'],
    queryFn: async () => {
      const res = await apiClient.get('/products/expiry-alerts', { params: { days: 30 } });
      return res.data?.data || res.data || { alerts: [], summary: {} };
    },
    staleTime: 60_000,
  });

  const { data: distributorsRes } = useQuery({
    queryKey: ['distributors'],
    queryFn: async () => {
      const res = await apiClient.get('/distributors');
      const payload = res.data?.data || res.data;
      return payload?.distributors || (Array.isArray(payload) ? payload : []);
    },
    staleTime: 60_000,
  });

  const { data: reorderHistoryRes } = useQuery({
    queryKey: ['reorder-history'],
    queryFn: async () => {
      const res = await apiClient.get('/reorder/history');
      return res.data?.data || res.data || { suggestions: [] };
    },
    staleTime: 60_000,
  });

  const logs = Array.isArray(salesRes?.logs) ? salesRes.logs : [];
  const productsList = Array.isArray(productsRes) ? productsRes : [];
  const deadItems = Array.isArray(deadStockRes?.items) ? deadStockRes.items : [];
  const totalTrapped = deadStockRes?.totalTrappedCapital || 0;
  const expiryAlerts = Array.isArray(expiryRes?.alerts) ? expiryRes.alerts : [];
  const distributors = Array.isArray(distributorsRes) ? distributorsRes : [];
  const reorderHistory = Array.isArray(reorderHistoryRes?.suggestions) ? reorderHistoryRes.suggestions : [];

  const priceMap = useMemo(() => {
    const map = {};
    for (const p of productsList) {
      if (p?._id) map[p._id.toString()] = p.sellingPrice || p.costPrice || 0;
    }
    return map;
  }, [productsList]);

  // Build daily sales series
  const salesTrendData = useMemo(() => {
    const map = {};
    const now = new Date();
    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      map[key] = {
        dateKey: key,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        revenue: 0,
        units: 0,
      };
    }

    for (const log of logs) {
      const key = new Date(log.date || log.createdAt).toISOString().split('T')[0];
      if (!map[key]) continue;
      const qty = Number(log.quantitySold || 0);
      const pid = (log.productId?._id || log.productId || '').toString();
      const unitPrice = log.productId?.sellingPrice ?? priceMap[pid] ?? 0;
      const rev = Number(log.totalRevenue || qty * unitPrice);
      map[key].units += qty;
      map[key].revenue += rev;
    }

    return Object.values(map);
  }, [logs, priceMap, rangeDays]);

  const totalRangeRevenue = salesTrendData.reduce((s, d) => s + d.revenue, 0);
  const totalRangeUnits = salesTrendData.reduce((s, d) => s + d.units, 0);

  // Build supplier lead time comparison data
  const supplierChartData = useMemo(() => {
    return distributors.slice(0, 6).map((d) => ({
      name: d.name.length > 14 ? `${d.name.slice(0, 12)}..` : d.name,
      promised: d.deliveryDays || 2,
      actual: d.effectiveLeadTime || d.deliveryDays || 2,
      onTimeRate: d.onTimeRate ?? 100,
    }));
  }, [distributors]);

  const handleCopyDeal = async (item) => {
    const discounted = item.sellingPrice ? Math.max(1, Math.round(item.sellingPrice * 0.85)) : null;
    const promoText = [
      `Special Store Clearance Offer!`,
      `${item.name}${item.brand ? ` (${item.brand})` : ''}`,
      discounted
        ? `Special Offer Price: Rs.${discounted} (15% OFF) while stocks last!`
        : `Flat 15% OFF on counter pickup today!`,
      `Reply on WhatsApp to reserve yours.`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(promoText);
      setCopiedId(item._id);
      toast.success(`Copied WhatsApp deal for ${item.name}`);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      toast.error('Unable to copy automatically.');
    }
  };

  if (loadingSales && loadingDead) return <LoadingSpinner size="lg" />;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
            <BarChart3 size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#041C3A] font-heading">
              Store Reports &amp; Cash Recovery
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Live sales performance, idle dead stock clearance, expiry exposure, and distributor turnaround
            </p>
          </div>
        </div>

        <Link to="/reorder" className="btn-primary text-xs px-4 py-2.5 self-start sm:self-center shrink-0">
          Open Reorder List <ArrowRight size={14} />
        </Link>
      </div>

      {/* Top 4 Metric Strip */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        <div className="p-5">
          <span className="text-xs font-medium text-slate-500">{rangeDays}-Day Recorded Sales</span>
          <div className="text-2xl font-bold text-[#041C3A] mt-1 nums">
            ₹{Math.round(totalRangeRevenue).toLocaleString('en-IN')}
          </div>
          <span className="inline-block mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF5FF] text-[#007AFF] nums">
            {totalRangeUnits} units sold
          </span>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-slate-500">Dead Stock Locked Capital</span>
          <div className="text-2xl font-bold text-[#041C3A] mt-1 nums">
            ₹{Math.round(totalTrapped).toLocaleString('en-IN')}
          </div>
          <span
            className={`inline-block mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
              deadItems.length > 0 ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#DCFCE7] text-[#15803D]'
            }`}
          >
            {deadItems.length} idle 30d+ SKUs
          </span>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-slate-500">Near-Expiry Exposure (≤30d)</span>
          <div className="text-2xl font-bold text-[#041C3A] mt-1 nums">
            {expiryAlerts.length} Batches
          </div>
          <span
            className={`inline-block mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
              expiryAlerts.length > 0 ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#DCFCE7] text-[#15803D]'
            }`}
          >
            {expiryRes?.summary?.expiredCount || 0} expired · FEFO active
          </span>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-slate-500">Reorder Snapshots Saved</span>
          <div className="text-2xl font-bold text-[#041C3A] mt-1 nums">
            {reorderHistory.length} Lists
          </div>
          <span className="inline-block mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D]">
            {distributors.length} suppliers tracked
          </span>
        </div>
      </div>

      {/* Charts Row: Sales Trend & Supplier Lead Time */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sales Revenue Trend */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#041C3A]">Daily Revenue Trend</h2>
              <p className="text-xs text-slate-500">Logged across Quick-Tap, Voice &amp; CSV imports</p>
            </div>
            <div className="inline-flex bg-[#F5F7FA] p-1 rounded-xl border border-slate-100 text-xs font-semibold">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setRangeDays(d)}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    rangeDays === d ? 'bg-white text-[#007AFF] shadow-2xs font-bold' : 'text-slate-500'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrendData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="repBlueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007AFF" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#007AFF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(1)}k` : `₹${v}`)}
                />
                <Tooltip
                  formatter={(v) => [`₹${Math.round(v).toLocaleString('en-IN')}`, 'Sales']}
                  contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#007AFF"
                  strokeWidth={2.5}
                  fill="url(#repBlueGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Promised vs Actual Lead Time Bar Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#041C3A]">Supplier Lead Time (Days)</h2>
              <p className="text-xs text-slate-500">Promised SLA vs. Actual rolling turnaround</p>
            </div>
            <Link to="/distributors" className="text-xs font-semibold text-[#007AFF] hover:underline">
              Scorecards
            </Link>
          </div>

          {supplierChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Add suppliers to view lead time comparisons.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={supplierChartData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="promised" name="Promised Days" fill="#BFDBFE" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="actual" name="Actual Days" fill="#007AFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Dead Stock Clearance Section */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center shrink-0">
              <PackageX size={18} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#041C3A]">
                Dead Stock Clearance Opportunities ({deadItems.length})
              </h2>
              <p className="text-xs text-slate-500">
                Items with 0 sales in 30+ days locking ₹{Math.round(totalTrapped).toLocaleString('en-IN')} in working capital
              </p>
            </div>
          </div>

          <Link to="/products?filter=dead-stock" className="btn-outline text-xs px-3 py-2 self-start sm:self-auto">
            Filter in Inventory
          </Link>
        </div>

        {deadItems.length === 0 ? (
          <div className="rounded-xl bg-[#DCFCE7]/50 border border-green-200 p-4 text-xs text-[#15803D] font-semibold">
            Great news! No idle 30+ day dead stock items detected right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {deadItems.slice(0, 6).map((item) => (
              <div
                key={item._id}
                className="rounded-2xl border border-slate-100 bg-[#F5F7FA] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-[#041C3A] text-sm leading-snug">{item.name}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] text-[10px] font-bold shrink-0 nums">
                      ₹{Math.round(item.trappedCash || 0).toLocaleString('en-IN')} locked
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Stock: <strong className="text-[#041C3A] nums">{item.currentStock} {item.unit || 'units'}</strong>
                    {item.distributorName ? ` · Supplier: ${item.distributorName}` : ''}
                  </p>
                  {item.recommendation && (
                    <p className="text-[11px] text-slate-600 bg-white rounded-xl p-2 border border-slate-100">
                      {item.recommendation}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyDeal(item)}
                  className="btn-outline bg-white text-xs py-2 w-full"
                >
                  {copiedId === item._id ? (
                    <>
                      <Check size={14} className="text-[#15803D]" /> Copied Offer Text!
                    </>
                  ) : (
                    <>
                      <Copy size={14} className="text-[#007AFF]" /> Copy WhatsApp Discount Deal
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom 2-Col Grid: Near-Expiry Batches & Reorder History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Near Expiry Alerts */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-[#B45309]" />
              <h2 className="text-sm sm:text-base font-bold text-[#041C3A]">
                At-Risk Expiry Batches ({expiryAlerts.length})
              </h2>
            </div>
            <Link to="/products?filter=expiring" className="text-xs font-semibold text-[#007AFF] hover:underline">
              Manage Batches
            </Link>
          </div>

          {expiryAlerts.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No batches expiring within 30 days.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {expiryAlerts.slice(0, 6).map((a, idx) => (
                <div key={`${a.productId || idx}-${a.batchNumber || idx}`} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-[#041C3A] truncate">{a.productName}</p>
                    <p className="text-[11px] text-slate-500">
                      Batch {a.batchNumber || 'N/A'} · Qty: {a.quantity} {a.unit || ''}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      (a.daysLeft ?? 0) <= 0
                        ? 'bg-[#FEE2E2] text-[#B91C1C]'
                        : 'bg-[#FEF3C7] text-[#B45309]'
                    }`}
                  >
                    {(a.daysLeft ?? 0) < 0 ? `Expired ${Math.abs(a.daysLeft)}d ago` : `${a.daysLeft}d left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Past Reorder Snapshots */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList size={18} className="text-[#007AFF]" />
              <h2 className="text-sm sm:text-base font-bold text-[#041C3A]">
                Recent Reorder History
              </h2>
            </div>
            <Link to="/reorder" className="text-xs font-semibold text-[#007AFF] hover:underline">
              Open Reorder
            </Link>
          </div>

          {reorderHistory.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No reorder history recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {reorderHistory.slice(0, 6).map((snap, idx) => (
                <div key={snap._id || idx} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#041C3A]">
                      {new Date(snap.createdAt || Date.now()).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {snap.items?.length || snap.totalProducts || 0} flagged SKU(s)
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EEF5FF] text-[#007AFF] font-semibold text-[11px]">
                    Generated
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Warm Cream Advisory Strip */}
      <div className="rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          <AlertTriangle size={17} className="text-[#B45309] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#041C3A]">Keep Daily Cash Logging Consistent</p>
            <p className="text-slate-600 mt-0.5">
              InventIQ&apos;s Weighted Moving Average demand forecast sharpens automatically as you log Quick-Tap or Closing Shelf Counts daily.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link to="/sales/quick-tap" className="btn-outline bg-white text-xs py-2 px-3">
            Log Today&apos;s Sales
          </Link>
          <Link to="/distributors" className="btn-outline bg-white text-xs py-2 px-3 flex items-center gap-1">
            <Truck size={13} /> Suppliers
          </Link>
          <Link to="/reorder" className="btn-primary text-xs py-2 px-3 flex items-center gap-1">
            <MessageCircle size={13} /> Reorder
          </Link>
        </div>
      </div>
    </div>
  );
}
