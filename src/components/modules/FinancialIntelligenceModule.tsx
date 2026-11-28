import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, IndianRupee } from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import { computeStockStatus } from '../../utils/calculations';
import { formatINR } from '../../utils/formatters';
import { CHART_TOOLTIP_STYLE, GlassCard, GlowTone, SectionHeader } from '../ui/SharedUI';

export const FinancialIntelligenceModule: React.FC = () => {
  const { state, financialSummary, navigateTo } = useSupplyChain();

  // Monthly Revenue vs Procurement Cost Trend
  const revenueProcurementTrend = useMemo(() => {
    const revK = Math.round(financialSummary.monthlyRevenue / 1000);
    const cogsK = Math.round(financialSummary.monthlyCogs / 1000);
    const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
    const mults = [0.78, 0.84, 0.88, 0.92, 0.95, 1.0];
    return months.map((m, i) => ({
      month: m,
      Revenue: Math.round(revK * mults[i]),
      Procurement: Math.round(cogsK * (mults[i] * (0.96 + (i % 2) * 0.05))),
    }));
  }, [financialSummary]);

  // Inventory Value by Warehouse
  const warehouseValuation = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of state.products) {
      map.set(p.warehouse, (map.get(p.warehouse) ?? 0) + p.availableQty * p.unitCost);
    }
    return Array.from(map.entries()).map(([warehouse, value]) => ({
      warehouse: warehouse.replace(' Fulfillment', '').replace(' Tech Depot', ''),
      ValueInLakh: Number((value / 100000).toFixed(2)),
    }));
  }, [state.products]);

  // Supplier Spend
  const supplierSpend = useMemo(
    () =>
      state.suppliers
        .map((s) => ({
          name: s.name.split(' ')[0],
          SpendInLakh: Number((s.totalPurchaseValue / 100000).toFixed(2)),
        }))
        .sort((a, b) => b.SpendInLakh - a.SpendInLakh),
    [state.suppliers]
  );

  // Product Margin Comparison (top 8 by monthly profit)
  const marginData = useMemo(() => {
    return [...state.products]
      .map((p) => ({
        sku: p.sku,
        MarginPct: Number((((p.sellingPrice - p.unitCost) / p.sellingPrice) * 100).toFixed(1)),
        MonthlyProfitK: Math.round((p.avgDailyDemand * 30 * (p.sellingPrice - p.unitCost)) / 1000),
      }))
      .sort((a, b) => b.MonthlyProfitK - a.MonthlyProfitK)
      .slice(0, 8);
  }, [state.products]);

  // Category Financial Performance
  const categoryFinancials = useMemo(() => {
    const map = new Map<string, { revenue: number; cost: number; stockValue: number }>();
    for (const p of state.products) {
      const curr = map.get(p.category) ?? { revenue: 0, cost: 0, stockValue: 0 };
      curr.revenue += p.avgDailyDemand * 30 * p.sellingPrice;
      curr.cost += p.avgDailyDemand * 30 * p.unitCost;
      curr.stockValue += p.availableQty * p.unitCost;
      map.set(p.category, curr);
    }
    return Array.from(map.entries()).map(([category, v]) => ({
      category,
      RevenueK: Math.round(v.revenue / 1000),
      ProfitK: Math.round((v.revenue - v.cost) / 1000),
      StockK: Math.round(v.stockValue / 1000),
    }));
  }, [state.products]);

  const slowDeadProducts = useMemo(
    () =>
      state.products.filter((p) => {
        const st = computeStockStatus(p, state.settings);
        return st === 'Overstock' || st === 'Dead Stock';
      }),
    [state.products, state.settings]
  );

  const cards: Array<{ label: string; value: string; sub: string; glow: GlowTone }> = [
    { label: 'Total Inventory Investment', value: formatINR(financialSummary.totalInventoryValue, true), sub: 'At unit cost valuation', glow: 'violet' },
    { label: 'Est. Monthly Revenue', value: formatINR(financialSummary.monthlyRevenue, true), sub: `Gross margin ${financialSummary.grossMarginPct}%`, glow: 'teal' },
    { label: 'Est. Monthly Gross Profit', value: formatINR(financialSummary.grossProfit, true), sub: 'Derived from SKU velocity', glow: 'teal' },
    { label: 'Active PO Spend', value: formatINR(financialSummary.totalPoSpend, true), sub: `Freight: ${formatINR(financialSummary.logisticsExpenditure)}`, glow: 'violet' },
    { label: 'Working Capital Tied Up', value: formatINR(financialSummary.workingCapitalTiedUp, true), sub: 'Stock + committed POs', glow: 'amber' },
    { label: 'Slow-Moving + Dead Stock', value: formatINR(financialSummary.slowMovingValue + financialSummary.deadStockValue, true), sub: `Holding cost ${formatINR(financialSummary.monthlyHoldingCost)}/mo`, glow: 'magenta' },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Financial Intelligence"
        subtitle="Capital efficiency, margin analytics, procurement spend, and slow-moving inventory exposure calculated from live catalog data."
        actions={
          <button
            type="button"
            onClick={() => navigateTo('reports')}
            className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            Export Financial Report
          </button>
        }
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((c) => (
          <GlassCard key={c.label} glow={c.glow} interactive className="p-5">
            <div className="text-xs text-[#948FA6]">{c.label}</div>
            <div className="font-mono text-2xl font-bold text-white mt-1.5 tabular-nums">
              {c.value}
            </div>
            <div className="text-[11px] text-[#9CA3AF] mt-1">{c.sub}</div>
          </GlassCard>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard glow="teal" className="p-6">
          <h3 className="text-sm font-bold text-white mb-1">
            Revenue vs Procurement Cost Trend (₹K)
          </h3>
          <p className="text-[11px] text-[#948FA6] mb-4">6-month trailing run-rate comparison</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueProcurementTrend}>
                <defs>
                  <linearGradient id="finRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="finProcGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
                <Area
                  type="monotone"
                  dataKey="Revenue"
                  stroke="#2DD4BF"
                  strokeWidth={2.5}
                  fill="url(#finRevGrad)"
                  dot={{ r: 3, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="Procurement"
                  stroke="#8B5CF6"
                  strokeWidth={2.5}
                  fill="url(#finProcGrad)"
                  dot={{ r: 3, fill: '#FFFFFF', stroke: '#8B5CF6', strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: '#FFFFFF', stroke: '#8B5CF6', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard glow="violet" className="p-6">
          <h3 className="text-sm font-bold text-white mb-1">
            Supplier Expenditure Distribution (₹ Lakhs)
          </h3>
          <p className="text-[11px] text-[#948FA6] mb-4">Cumulative procurement value by vendor</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplierSpend}>
                <defs>
                  <linearGradient id="supSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A78BFA" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
                <Bar dataKey="SpendInLakh" name="Spend (₹L)" fill="url(#supSpendGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard glow="amber" className="p-6">
          <h3 className="text-sm font-bold text-white mb-1">
            Category Financial Performance (₹K)
          </h3>
          <p className="text-[11px] text-[#948FA6] mb-4">Monthly revenue, gross profit, and stock capital</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryFinancials}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="category" stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
                <Bar dataKey="RevenueK" name="Revenue (₹K)" fill="#8B5CF6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="ProfitK" name="Gross Profit (₹K)" fill="#2DD4BF" radius={[5, 5, 0, 0]} />
                <Bar dataKey="StockK" name="Inventory Cost (₹K)" fill="#F59E0B" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard glow="magenta" className="p-6">
          <h3 className="text-sm font-bold text-white mb-1">
            Top SKU Margin & Monthly Profit Contribution
          </h3>
          <p className="text-[11px] text-[#948FA6] mb-4">Margin % vs monthly gross profit (₹K)</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={marginData}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="sku" stroke="#948FA6" fontSize={10} axisLine={false} tickLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
                <Line
                  type="monotone"
                  dataKey="MarginPct"
                  name="Margin %"
                  stroke="#EC4899"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#EC4899', strokeWidth: 2 }}
                  activeDot={{ r: 5.5, fill: '#FFFFFF', stroke: '#EC4899', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="MonthlyProfitK"
                  name="Profit (₹K)"
                  stroke="#2DD4BF"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 2 }}
                  activeDot={{ r: 5.5, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Capital Inefficiency & Working Capital Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-5 p-6">
          <h3 className="text-sm font-bold text-white mb-3">
            Warehouse Capital Allocation (₹ Lakhs)
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={warehouseValuation} layout="vertical">
                <defs>
                  <linearGradient id="whCapGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#2DD4BF" />
                  </linearGradient>
                </defs>
                <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="warehouse" stroke="#9CA3AF" fontSize={11} width={110} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
                <Bar dataKey="ValueInLakh" name="Capital (₹L)" fill="url(#whCapGrad)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard glow="amber" className="lg:col-span-7 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Capital Efficiency Opportunities ({slowDeadProducts.length} SKUs)
            </h3>
            <span className="font-mono text-xs text-[#F59E0B] tabular-nums">
              {formatINR(financialSummary.slowMovingValue + financialSummary.deadStockValue)} locked
            </span>
          </div>
          <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
            {slowDeadProducts.map((p) => (
              <div key={p.id} className="p-3.5 flex items-center justify-between gap-3 text-xs hover:bg-white/[0.03] transition-colors">
                <div>
                  <div className="font-medium text-white">
                    {p.name} <span className="font-mono text-[#948FA6]">({p.sku})</span>
                  </div>
                  <div className="text-[11px] text-[#948FA6]">
                    {computeStockStatus(p, state.settings)} · {p.availableQty} units · {p.avgDailyDemand}/day demand
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-white tabular-nums">
                    {formatINR(p.availableQty * p.unitCost)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateTo('products', p.id)}
                    className="text-[#A78BFA] hover:text-white inline-flex items-center gap-1 transition-colors"
                  >
                    Review <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
