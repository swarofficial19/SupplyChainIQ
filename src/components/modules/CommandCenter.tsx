import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertOctagon,
  AlertTriangle,
  Bot,
  Boxes,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { AIBriefingResponse, ModuleId } from '../../types/supplyChain';
import {
  computeOrderRisk,
  computeStockStatus,
  computeSupplierOverallScore,
} from '../../utils/calculations';
import { formatINR, formatNumber } from '../../utils/formatters';
import {
  CHART_TOOLTIP_STYLE,
  GlassCard,
  GlassExpandButton,
  GlowTone,
  MiniSparkline,
  RadialScoreGauge,
  severityToTone,
  StatusIndicator,
} from '../ui/SharedUI';

const CATEGORY_COLORS = ['#8B5CF6', '#2DD4BF', '#EC4899', '#F59E0B', '#6366F1'];

export const CommandCenter: React.FC = () => {
  const {
    state,
    activeRisks,
    replenishmentRecommendations,
    financialSummary,
    navigateTo,
    createPurchaseOrder,
  } = useSupplyChain();

  const [briefing, setBriefing] = useState<AIBriefingResponse | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const criticalItems = state.products.filter(
      (p) => computeStockStatus(p, state.settings) === 'Critical'
    );
    const healthyItems = state.products.filter(
      (p) => computeStockStatus(p, state.settings) === 'Healthy'
    );
    const pendingPOs = state.purchaseOrders.filter((po) =>
      ['Draft', 'Submitted', 'Confirmed', 'Processing', 'Shipped', 'Partially Received'].includes(
        po.status
      )
    );
    const shipmentsInTransit = state.shipments.filter((s) =>
      ['Processing', 'Dispatched', 'In Transit', 'Delayed'].includes(s.status)
    );
    const orderAssessments = state.customerOrders.map((o) =>
      computeOrderRisk(o, state.products, state.shipments)
    );
    const atRiskOrders = orderAssessments.filter((a) => a.riskLevel !== 'Safe');
    const revenueAtRisk = atRiskOrders.reduce((s, a) => s + a.orderValue, 0);

    const avgSupplierScore = Math.round(
      state.suppliers.reduce((s, sup) => s + computeSupplierOverallScore(sup), 0) /
        Math.max(1, state.suppliers.length)
    );
    const stockReadinessPct = Math.round(
      ((state.products.length - criticalItems.length) / Math.max(1, state.products.length)) * 100
    );
    const slaHealthPct = Math.round(
      ((state.customerOrders.length - atRiskOrders.length) / Math.max(1, state.customerOrders.length)) *
        100
    );
    const logisticsOnTimePct = Math.round(
      ((state.shipments.length - state.shipments.filter((s) => s.status === 'Delayed').length) /
        Math.max(1, state.shipments.length)) *
        100
    );
    const compositeHealthScore = Math.round(
      avgSupplierScore * 0.3 +
        stockReadinessPct * 0.35 +
        slaHealthPct * 0.2 +
        logisticsOnTimePct * 0.15
    );

    return {
      totalInventoryValue: financialSummary.totalInventoryValue,
      activeProducts: state.products.length,
      healthyCount: healthyItems.length,
      activeSuppliers: state.suppliers.length,
      pendingPOsCount: pendingPOs.length,
      shipmentsInTransitCount: shipmentsInTransit.length,
      delayedShipmentsCount: state.shipments.filter((s) => s.status === 'Delayed').length,
      criticalItemsCount: criticalItems.length,
      ordersAtRiskCount: atRiskOrders.length,
      revenueAtRisk,
      avgSupplierScore,
      stockReadinessPct,
      slaHealthPct,
      logisticsOnTimePct,
      compositeHealthScore,
    };
  }, [state, financialSummary]);

  const salesVsPurchasesData = useMemo(() => {
    const days = ['D-13', 'D-11', 'D-9', 'D-7', 'D-5', 'D-3', 'Today'];
    return days.map((label, idx) => {
      const histIndex = Math.min(13, idx * 2 + 1);
      const dailySalesValue = state.products.reduce(
        (sum, p) => sum + (p.demandHistory[histIndex] ?? p.avgDailyDemand) * p.sellingPrice,
        0
      );
      const dailyPurchaseBaseline = state.products.reduce(
        (sum, p) =>
          sum +
          (p.demandHistory[histIndex] ?? p.avgDailyDemand) *
            p.unitCost *
            (0.85 + (idx % 3) * 0.14),
        0
      );
      return {
        period: label,
        Sales: Math.round(dailySalesValue / 1000),
        Purchases: Math.round(dailyPurchaseBaseline / 1000),
      };
    });
  }, [state.products]);

  const inventoryTrendData = useMemo(() => {
    const currentK = Math.round(financialSummary.totalInventoryValue / 1000);
    const factors = [0.91, 0.94, 0.96, 1.03, 0.99, 0.97, 1.0];
    const labels = ['W-6', 'W-5', 'W-4', 'W-3', 'W-2', 'Last Wk', 'Current'];
    return labels.map((label, idx) => ({
      week: label,
      ValueInK: Math.round(currentK * factors[idx]),
    }));
  }, [financialSummary.totalInventoryValue]);

  const categoryDistribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of state.products) {
      map.set(p.category, (map.get(p.category) ?? 0) + p.availableQty * p.unitCost);
    }
    return Array.from(map.entries()).map(([name, val]) => ({
      name,
      value: Math.round(val),
    }));
  }, [state.products]);

  const demandTrendData = useMemo(() => {
    const top4 = [...state.products]
      .sort((a, b) => b.avgDailyDemand - a.avgDailyDemand)
      .slice(1, 5);
    return Array.from({ length: 7 }, (_, i) => {
      const idx = i * 2 + 1;
      const point: Record<string, string | number> = { day: `D-${13 - idx}` };
      for (const p of top4) {
        point[p.sku] = p.demandHistory[idx] ?? 0;
      }
      return point;
    });
  }, [state.products]);

  const topDemandSkus = useMemo(
    () => [...state.products].sort((a, b) => b.avgDailyDemand - a.avgDailyDemand).slice(1, 5),
    [state.products]
  );

  const movementSummaryData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of state.stockMovements) {
      counts.set(m.type, (counts.get(m.type) ?? 0) + Math.abs(m.quantityDelta));
    }
    return Array.from(counts.entries()).map(([type, units]) => ({
      shortType: type.split(' ')[0],
      units,
    }));
  }, [state.stockMovements]);

  const supplierPerformanceData = useMemo(
    () =>
      state.suppliers.map((s) => ({
        name: s.name.split(' ')[0],
        Overall: computeSupplierOverallScore(s),
        Reliability: s.reliabilityScore,
        Quality: s.qualityScore,
      })),
    [state.suppliers]
  );

  const deterministicBriefing = useMemo(() => {
    const topCritical = state.products.find((p) => p.id === 'PRD-101') ?? state.products[0];
    const delayedShp = state.shipments.find((s) => s.status === 'Delayed');
    return {
      headline: `${metrics.criticalItemsCount} critical SKUs and ${metrics.ordersAtRiskCount} customer orders require attention (${formatINR(metrics.revenueAtRisk, true)} revenue exposure).`,
      criticalRisk: `${topCritical.name} (${topCritical.sku}) has ${topCritical.availableQty} ${topCritical.unit} left against ${topCritical.avgDailyDemand}/day demand (${(topCritical.availableQty / Math.max(0.1, topCritical.avgDailyDemand)).toFixed(1)}d cover vs ${topCritical.leadTimeDays}d lead time).`,
      logisticsNote: delayedShp
        ? `Simulated delay on ${delayedShp.id} (+${delayedShp.delayDays}d) is stalling ${delayedShp.items.map((i) => i.productName).join(' & ')}.`
        : 'All tracked inbound shipments are currently running within scheduled ETA.',
    };
  }, [state.products, state.shipments, metrics]);

  const generateLiveBriefing = async () => {
    setBriefingLoading(true);
    setBriefingError(null);
    try {
      const snapshot = {
        metrics,
        topCriticalProducts: state.products
          .filter((p) => computeStockStatus(p, state.settings) !== 'Healthy')
          .slice(0, 8)
          .map((p) => ({
            sku: p.sku,
            name: p.name,
            availableQty: p.availableQty,
            reservedQty: p.reservedQty,
            avgDailyDemand: p.avgDailyDemand,
            recent7dAvg: Number(
              (p.demandHistory.slice(7).reduce((a, b) => a + b, 0) / 7).toFixed(1)
            ),
            leadTimeDays: p.leadTimeDays,
            status: computeStockStatus(p, state.settings),
          })),
        delayedShipments: state.shipments.filter((s) => s.status === 'Delayed'),
        suppliers: state.suppliers.map((s) => ({
          name: s.name,
          reliabilityScore: s.reliabilityScore,
          avgLeadTimeDays: s.avgLeadTimeDays,
          delayedOrdersCount: s.delayedOrdersCount,
        })),
        financialSummary,
      };

      const res = await fetch('/api/ai/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setBriefing(data as AIBriefingResponse);
    } catch (err) {
      setBriefingError(err instanceof Error ? err.message : 'Unable to generate AI briefing.');
    } finally {
      setBriefingLoading(false);
    }
  };

  const primaryKpis: Array<{
    id: string;
    label: string;
    value: string;
    delta: string;
    positive: boolean;
    glow: GlowTone;
    sparkColor: string;
    sparkPoints: number[];
    icon: React.FC<{ className?: string }>;
    target: ModuleId;
  }> = [
    {
      id: 'inv-val',
      label: 'Total Inventory Value',
      value: formatINR(metrics.totalInventoryValue, true),
      delta: '+4.2%',
      positive: true,
      glow: 'teal',
      sparkColor: '#2DD4BF',
      sparkPoints: [18, 20, 19, 22, 23, 25],
      icon: IndianRupee,
      target: 'financial-intelligence',
    },
    {
      id: 'crit-stock',
      label: 'Critical Stock Items',
      value: formatNumber(metrics.criticalItemsCount),
      delta: `${replenishmentRecommendations.length} to reorder`,
      positive: metrics.criticalItemsCount === 0,
      glow: 'amber',
      sparkColor: '#F59E0B',
      sparkPoints: [2, 3, 2, 4, 4, Math.max(1, metrics.criticalItemsCount)],
      icon: Boxes,
      target: 'stock-levels',
    },
    {
      id: 'orders-risk',
      label: 'Orders At Risk',
      value: formatNumber(metrics.ordersAtRiskCount),
      delta: `${state.customerOrders.length} total`,
      positive: metrics.ordersAtRiskCount === 0,
      glow: 'violet',
      sparkColor: '#A78BFA',
      sparkPoints: [3, 4, 5, 4, 6, Math.max(1, metrics.ordersAtRiskCount)],
      icon: ShoppingCart,
      target: 'customer-orders',
    },
    {
      id: 'rev-risk',
      label: 'Revenue At Risk',
      value: formatINR(metrics.revenueAtRisk, true),
      delta: metrics.revenueAtRisk > 0 ? 'SLA Exposure' : 'Protected',
      positive: metrics.revenueAtRisk === 0,
      glow: 'magenta',
      sparkColor: '#EC4899',
      sparkPoints: [42, 48, 45, 56, 52, Math.max(10, Math.round(metrics.revenueAtRisk / 10000))],
      icon: AlertOctagon,
      target: 'risk-center',
    },
  ];

  const secondaryKpis: Array<{
    label: string;
    value: string;
    context: string;
    icon: React.FC<{ className?: string }>;
    target: ModuleId;
  }> = [
    {
      label: 'Active Products',
      value: formatNumber(metrics.activeProducts),
      context: 'Across 3 regional hubs',
      icon: Package,
      target: 'products',
    },
    {
      label: 'Active Suppliers',
      value: formatNumber(metrics.activeSuppliers),
      context: `Avg ${metrics.avgSupplierScore}/100 scorecard`,
      icon: Users,
      target: 'suppliers',
    },
    {
      label: 'Pending Purchase Orders',
      value: formatNumber(metrics.pendingPOsCount),
      context: `${formatINR(financialSummary.totalPoSpend, true)} pipeline`,
      icon: ClipboardList,
      target: 'purchase-orders',
    },
    {
      label: 'Shipments In Transit',
      value: formatNumber(metrics.shipmentsInTransitCount),
      context: `${metrics.delayedShipmentsCount} simulated delay`,
      icon: Truck,
      target: 'shipments',
    },
  ];

  const handleQuickReorder = (rec: (typeof replenishmentRecommendations)[number]) => {
    const product = state.products.find((p) => p.id === rec.productId);
    if (!product) return;
    createPurchaseOrder({
      supplierId: rec.preferredSupplierId,
      warehouse: product.warehouse,
      status: 'Draft',
      expectedDeliveryDate: rec.expectedDeliveryDate,
      items: [
        {
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          quantity: rec.recommendedQty,
          receivedQuantity: 0,
          unitCost: Math.round(rec.estimatedCost / Math.max(1, rec.recommendedQty)),
        },
      ],
      shippingCost: 4500,
      notes: `Generated from Command Center Smart Replenishment (${rec.urgency}).`,
    });
  };

  const bottomTools: Array<{
    title: string;
    description: string;
    glow: GlowTone;
    iconColor: string;
    icon: React.FC<{ className?: string }>;
    target: ModuleId;
  }> = [
    {
      title: 'Demand Forecasting',
      description: '7/30/90-day velocity modeling with depletion dates and PO generation.',
      glow: 'teal',
      iconColor: 'text-[#2DD4BF]',
      icon: TrendingUp,
      target: 'forecasting',
    },
    {
      title: 'Scenario Lab',
      description: 'Stress-test supplier delays, demand surges & cost shocks interactively.',
      glow: 'amber',
      iconColor: 'text-[#F59E0B]',
      icon: FlaskConical,
      target: 'scenario-lab',
    },
    {
      title: 'Supply Chain Copilot',
      description: 'Ask Gemini questions grounded directly in live inventory and order data.',
      glow: 'violet',
      iconColor: 'text-[#A78BFA]',
      icon: Bot,
      target: 'copilot',
    },
    {
      title: 'Operational Risk Center',
      description: 'Triage shortages, vendor delays & SLA exposure across all hubs.',
      glow: 'magenta',
      iconColor: 'text-[#EC4899]',
      icon: AlertTriangle,
      target: 'risk-center',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4-Column KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {primaryKpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <GlassCard
              key={kpi.id}
              glow={kpi.glow}
              interactive
              onClick={() => navigateTo(kpi.target)}
              className="p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <MiniSparkline
                  points={kpi.sparkPoints}
                  color={kpi.sparkColor}
                  idSuffix={kpi.id}
                />
              </div>

              <div>
                <div className="text-xs font-medium text-[#948FA6]">{kpi.label}</div>
                <div className="flex items-baseline justify-between gap-2 mt-1.5">
                  <span className="font-mono text-2xl font-bold text-white tabular-nums tracking-tight">
                    {kpi.value}
                  </span>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      kpi.positive ? 'text-[#34D399]' : 'text-[#F87171]'
                    }`}
                  >
                    {kpi.delta}
                  </span>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Secondary 4-Column Operational KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {secondaryKpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <GlassCard
              key={kpi.label}
              interactive
              onClick={() => navigateTo(kpi.target)}
              className="px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-[11px] text-[#948FA6] truncate">{kpi.label}</div>
                <div className="font-mono text-lg font-bold text-white mt-0.5 tabular-nums">
                  {kpi.value}
                </div>
                <div className="text-[11px] text-[#9CA3AF] truncate">{kpi.context}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-[#A78BFA]" />
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Main Analytics Section: Asymmetric ~65% / 35% 2-Column Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left (~65% / 8 cols): Glowing Neon Line Chart */}
        <GlassCard glow="teal" className="xl:col-span-8 p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Sales vs Procurement Velocity
              </h2>
              <p className="text-xs text-[#948FA6] mt-0.5">
                Daily revenue vs purchase run-rate across all regional hubs (₹ Thousands)
              </p>
            </div>
            <GlassExpandButton
              onClick={() => navigateTo('financial-intelligence')}
              label="Open Financial Intelligence"
            />
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesVsPurchasesData}>
                <defs>
                  <filter id="neonLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="period" stroke="#948FA6" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  cursor={{ stroke: 'rgba(139, 92, 246, 0.22)', strokeWidth: 32 }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#9CA3AF' }} />
                <Line
                  type="monotone"
                  dataKey="Sales"
                  stroke="#2DD4BF"
                  strokeWidth={2.8}
                  filter="url(#neonLineGlow)"
                  dot={{ r: 4, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="Purchases"
                  stroke="#A78BFA"
                  strokeWidth={2.5}
                  filter="url(#neonLineGlow)"
                  dot={{ r: 4, fill: '#FFFFFF', stroke: '#A78BFA', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#EC4899', strokeWidth: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Right (~35% / 4 cols): Segmented Multi-Color Radial Score Gauge */}
        <GlassCard glow="violet" className="xl:col-span-4 p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Supply Chain Resilience
              </h2>
              <p className="text-xs text-[#948FA6] mt-0.5">
                Composite operational readiness index
              </p>
            </div>
            <GlassExpandButton
              onClick={() => navigateTo('risk-center')}
              label="Open Risk Center"
            />
          </div>

          <RadialScoreGauge
            score={metrics.compositeHealthScore}
            label="Resilience Index / 100"
            legend={[
              { label: 'Stock Readiness', value: `${metrics.stockReadinessPct}%`, color: '#2DD4BF' },
              { label: 'Supplier Score', value: `${metrics.avgSupplierScore}%`, color: '#8B5CF6' },
              { label: 'Order SLA', value: `${metrics.slaHealthPct}%`, color: '#F59E0B' },
              { label: 'Logistics On-Time', value: `${metrics.logisticsOnTimePct}%`, color: '#EC4899' },
            ]}
          />
        </GlassCard>
      </div>

      {/* AI Daily Briefing + Priority Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <GlassCard glow="violet" className="xl:col-span-7 p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">AI Daily Intelligence Briefing</h2>
                  <span className="text-[11px] text-[#948FA6]">Powered by Gemini 4 Hydrogen</span>
                </div>
              </div>
              <button
                type="button"
                onClick={generateLiveBriefing}
                disabled={briefingLoading}
                className="px-3.5 py-1.5 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${briefingLoading ? 'animate-spin' : ''}`} />
                {briefingLoading
                  ? 'Analyzing live state...'
                  : briefing
                  ? 'Refresh AI Briefing'
                  : 'Generate AI Briefing'}
              </button>
            </div>

            {briefingError && (
              <div className="mt-3 p-3 bg-rose-500/10 border border-rose-400/30 rounded-xl text-xs text-[#F87171]">
                {briefingError}
              </div>
            )}

            {briefing ? (
              <div className="mt-4 space-y-3.5 text-xs">
                <p className="text-sm font-medium text-white leading-relaxed">
                  {briefing.headline}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 bg-white/[0.03] border border-white/[0.07] rounded-xl">
                    <div className="text-[11px] font-semibold text-[#F87171]">Most Critical Risk</div>
                    <p className="text-[#9CA3AF] mt-1 leading-relaxed">{briefing.criticalRisk}</p>
                  </div>
                  <div className="p-3.5 bg-white/[0.03] border border-white/[0.07] rounded-xl">
                    <div className="text-[11px] font-semibold text-[#2DD4BF]">Demand Velocity Shift</div>
                    <p className="text-[#9CA3AF] mt-1 leading-relaxed">{briefing.demandShift}</p>
                  </div>
                  <div className="p-3.5 bg-white/[0.03] border border-white/[0.07] rounded-xl">
                    <div className="text-[11px] font-semibold text-[#F59E0B]">Supplier & Logistics</div>
                    <p className="text-[#9CA3AF] mt-1 leading-relaxed">{briefing.supplierAndLogistics}</p>
                  </div>
                  <div className="p-3.5 bg-white/[0.03] border border-white/[0.07] rounded-xl">
                    <div className="text-[11px] font-semibold text-[#34D399]">Financial Efficiency</div>
                    <p className="text-[#9CA3AF] mt-1 leading-relaxed">{briefing.financialEfficiency}</p>
                  </div>
                </div>
                <div className="pt-1">
                  <div className="text-[11px] font-medium text-[#948FA6] mb-1.5">Recommended Priorities</div>
                  <ul className="space-y-1.5">
                    {briefing.priorities.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-white">
                        <span className="font-mono text-[#A78BFA] text-[11px] mt-0.5">0{i + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <p className="text-sm font-medium text-white leading-relaxed">
                  {deterministicBriefing.headline}
                </p>
                <div className="space-y-2 text-[#9CA3AF] leading-relaxed">
                  <p>{deterministicBriefing.criticalRisk}</p>
                  <p>{deterministicBriefing.logisticsNote}</p>
                </div>
                <div className="pt-2 text-[11px] text-[#948FA6]">
                  Showing calculated live telemetry summary. Click{' '}
                  <span className="text-[#A78BFA] font-medium">Generate AI Briefing</span> for full
                  Gemini-synthesized executive commentary.
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#948FA6]">
              {replenishmentRecommendations.length} replenishment recommendations ready
            </span>
            <button
              type="button"
              onClick={() => navigateTo('forecasting')}
              className="text-[#A78BFA] hover:text-white font-medium flex items-center gap-1 transition-colors"
            >
              Review forecasts & replenishment <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </GlassCard>

        {/* Priority Alerts */}
        <GlassCard glow="magenta" className="xl:col-span-5 p-6 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
              <h2 className="text-sm font-bold text-white">Priority Risk Alerts</h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('risk-center')}
              className="text-xs text-[#A78BFA] hover:text-white font-medium transition-colors"
            >
              View all ({activeRisks.length})
            </button>
          </div>

          <div className="divide-y divide-white/[0.06] mt-1 flex-1 overflow-y-auto max-h-[320px]">
            {activeRisks.slice(0, 6).map((risk) => (
              <button
                key={risk.id}
                type="button"
                onClick={() => navigateTo(risk.targetModule, risk.affectedEntityId)}
                className="w-full text-left py-3 hover:bg-white/[0.04] px-2.5 -mx-2.5 rounded-xl transition-colors flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px]">
                    <StatusIndicator label={risk.severity} tone={severityToTone(risk.severity)} />
                    <span className="text-white/20">·</span>
                    <span className="text-[#948FA6] truncate">{risk.type}</span>
                  </div>
                  <div className="text-xs font-medium text-white mt-1 truncate">
                    {risk.title}
                  </div>
                  <div className="text-[11px] text-[#948FA6] mt-0.5 line-clamp-1">
                    {risk.recommendedAction}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-xs text-white font-semibold tabular-nums">
                    {formatINR(risk.estimatedImpactInr, true)}
                  </div>
                  <div className="text-[10px] text-[#948FA6]">Exposure</div>
                </div>
              </button>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Smart Replenishment Action Strip */}
      {replenishmentRecommendations.length > 0 && (
        <GlassCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <div>
              <h2 className="text-sm font-bold text-white">Smart Replenishment Queue</h2>
              <p className="text-xs text-[#948FA6] mt-0.5">
                Calculated from available stock, reserved orders, incoming POs, and supplier lead times.
              </p>
            </div>
            <GlassExpandButton
              onClick={() => navigateTo('purchase-orders')}
              label="Manage Purchase Orders"
            />
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#948FA6]">
                  <th className="py-2.5 pr-4 font-medium">Product</th>
                  <th className="py-2.5 px-3 font-medium text-right">Available</th>
                  <th className="py-2.5 px-3 font-medium text-right">Cover</th>
                  <th className="py-2.5 px-3 font-medium">Recommended Supplier</th>
                  <th className="py-2.5 px-3 font-medium text-right">Order Qty</th>
                  <th className="py-2.5 px-3 font-medium text-right">Est. Cost</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {replenishmentRecommendations.slice(0, 4).map((rec) => (
                  <tr key={rec.productId} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">{rec.productName}</div>
                      <div className="font-mono text-[11px] text-[#948FA6]">
                        {rec.sku} · {rec.urgency}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                      {rec.availableQty}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        rec.daysOfCover <= 5
                          ? 'text-[#F87171] font-semibold'
                          : 'text-[#F59E0B]'
                      }`}
                    >
                      {rec.daysOfCover}d
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF]">{rec.preferredSupplierName}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#2DD4BF] font-semibold">
                      +{rec.recommendedQty}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                      {formatINR(rec.estimatedCost)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleQuickReorder(rec)}
                        className="px-3 py-1.5 text-[11px] font-medium bg-violet-500/20 hover:bg-violet-500/35 text-violet-200 border border-violet-400/35 rounded-lg transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        Draft PO
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Additional Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Inventory Value Trend</h3>
              <p className="text-[11px] text-[#948FA6]">Weekly valuation trajectory (₹ Thousands)</p>
            </div>
            <GlassExpandButton
              onClick={() => navigateTo('financial-intelligence')}
              label="View financial trends"
            />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={inventoryTrendData}>
                <defs>
                  <linearGradient id="invFillGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="week" stroke="#948FA6" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="ValueInK"
                  name="Inventory Value (₹K)"
                  stroke="#2DD4BF"
                  strokeWidth={2.5}
                  fill="url(#invFillGrad)"
                  dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Inventory Distribution by Category</h3>
              <p className="text-[11px] text-[#948FA6]">Capital allocation by product category (₹)</p>
            </div>
            <GlassExpandButton
              onClick={() => navigateTo('products')}
              label="Inspect product catalog"
            />
          </div>
          <div className="h-56 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke="rgba(8,4,16,0.6)"
                >
                  {categoryDistribution.map((_, idx) => (
                    <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(v: unknown) => formatINR(Number(v ?? 0))}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">SKU Demand Velocity Trend</h3>
              <p className="text-[11px] text-[#948FA6]">14-day unit movement across high-velocity SKUs</p>
            </div>
            <GlassExpandButton
              onClick={() => navigateTo('forecasting')}
              label="Open Demand Forecasting"
            />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={demandTrendData}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#948FA6" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {topDemandSkus.map((sku, idx) => (
                  <Line
                    key={sku.id}
                    type="monotone"
                    dataKey={sku.sku}
                    stroke={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                    strokeWidth={2.2}
                    dot={{ r: 2.5, fill: '#FFFFFF' }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Supplier Performance & Stock Movement</h3>
              <p className="text-[11px] text-[#948FA6]">Vendor scorecards (0–100) vs movement activity</p>
            </div>
            <GlassExpandButton
              onClick={() => navigateTo('suppliers')}
              label="Open Supplier Intelligence"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplierPerformanceData}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="Overall" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Reliability" fill="#2DD4BF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={movementSummaryData}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="shortType" stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="units" name="Units Moved" fill="#EC4899" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Bottom 4-Column Tool / Feature Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {bottomTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <GlassCard
              key={tool.title}
              glow={tool.glow}
              interactive
              onClick={() => navigateTo(tool.target)}
              className="p-5 flex flex-col justify-between gap-4 hover:-translate-y-1"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${tool.iconColor}`} />
                </div>
                <span className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#948FA6]">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-white">{tool.title}</h3>
                <p className="text-xs text-[#948FA6] mt-1 leading-relaxed">{tool.description}</p>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
};
