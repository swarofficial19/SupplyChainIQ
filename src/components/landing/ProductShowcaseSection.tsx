import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ModuleId } from '../../types/supplyChain';
import {
  computeDaysOfCover,
  computeOrderRisk,
  computeStockStatus,
  computeSupplierOverallScore,
} from '../../utils/calculations';
import { formatINR } from '../../utils/formatters';
import {
  CHART_TOOLTIP_STYLE,
  GlassCard,
  StatusIndicator,
  stockStatusToTone,
} from '../ui/SharedUI';

interface ProductShowcaseSectionProps {
  onLaunchPlatform: (module?: ModuleId) => void;
}

type PreviewTab = 'overview' | 'risks' | 'replenishment';

export const ProductShowcaseSection: React.FC<ProductShowcaseSectionProps> = ({
  onLaunchPlatform,
}) => {
  const {
    state,
    financialSummary,
    activeRisks,
    replenishmentRecommendations,
  } = useSupplyChain();

  const [activeTab, setActiveTab] = useState<PreviewTab>('overview');

  const stats = useMemo(() => {
    const criticalOrWatch = state.products.filter((p) => {
      const s = computeStockStatus(p, state.settings);
      return s === 'Critical' || s === 'Watchlist';
    });
    const atRiskOrders = state.customerOrders.filter(
      (o) => computeOrderRisk(o, state.products, state.shipments).riskLevel !== 'Safe'
    );
    const revenueExposure = atRiskOrders.reduce(
      (sum, o) => sum + o.items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
      0
    );

    const criticalCount = state.products.filter(
      (p) => computeStockStatus(p, state.settings) === 'Critical'
    ).length;
    const avgSup = Math.round(
      state.suppliers.reduce((s, sup) => s + computeSupplierOverallScore(sup), 0) /
        Math.max(1, state.suppliers.length)
    );
    const stockReadiness = Math.round(
      ((state.products.length - criticalCount) / Math.max(1, state.products.length)) * 100
    );
    const slaPct = Math.round(
      ((state.customerOrders.length - atRiskOrders.length) /
        Math.max(1, state.customerOrders.length)) *
        100
    );
    const transitPct = Math.round(
      ((state.shipments.length - state.shipments.filter((s) => s.status === 'Delayed').length) /
        Math.max(1, state.shipments.length)) *
        100
    );
    const healthScore = Math.round(
      avgSup * 0.3 + stockReadiness * 0.35 + slaPct * 0.2 + transitPct * 0.15
    );

    const coverChartData = state.products.slice(0, 6).map((p) => ({
      sku: p.sku.split('-')[0],
      CoverDays: computeDaysOfCover(p),
      LeadTime: p.leadTimeDays,
    }));

    return {
      inventoryValue: financialSummary.totalInventoryValue,
      atRiskProductsCount: criticalOrWatch.length,
      revenueExposure,
      healthScore,
      coverChartData,
    };
  }, [state, financialSummary]);

  return (
    <section id="platform" className="py-20 sm:py-24 px-5 sm:px-8">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <div className="text-xs font-medium tracking-wider text-[#2DD4BF] mb-2">
              Live Operational Workspace
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
              One unified command center for every supply chain decision.
            </h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div
              role="tablist"
              aria-label="Product showcase views"
              className="flex items-center gap-1 p-1 rounded-full glass-pill-bar"
            >
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'risks', label: 'AI Alerts' },
                  { id: 'replenishment', label: 'Replenishment' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-200 whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'pill-tab-active text-white'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onLaunchPlatform('command-center')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl btn-primary-gradient whitespace-nowrap shrink-0"
            >
              <span>Explore the Platform</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Showcase Frame */}
        <div className="glass-surface rounded-2xl border border-white/[0.1] overflow-hidden shadow-[0_24px_80px_-24px_rgba(139,92,246,0.35)]">
          {/* Showcase Top Strip */}
          <div className="px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <Boxes className="w-4 h-4 text-[#A78BFA]" />
              <span className="font-semibold text-white">
                {state.settings.companyName}
              </span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-[#948FA6]">Interactive Demo Snapshot</span>
            </div>
            <div className="text-xs text-[#948FA6] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-[#A78BFA]" />
              <span>Values calculated from local operational dataset</span>
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            {/* 4 Key Operational Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <GlassCard glow="violet" className="p-4">
                <div className="text-xs text-[#948FA6]">Inventory Value</div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                  {formatINR(stats.inventoryValue, true)}
                </div>
                <div className="text-[11px] text-[#34D399] mt-1">
                  3 regional warehouses
                </div>
              </GlassCard>

              <GlassCard glow="amber" className="p-4">
                <div className="text-xs text-[#948FA6]">Products at Risk</div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                  {String(stats.atRiskProductsCount).padStart(2, '0')}
                </div>
                <div className="text-[11px] text-[#F59E0B] mt-1">
                  Critical & watchlist SKUs
                </div>
              </GlassCard>

              <GlassCard glow="magenta" className="p-4">
                <div className="text-xs text-[#948FA6]">Revenue Exposure</div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                  {formatINR(stats.revenueExposure, true)}
                </div>
                <div className="text-[11px] text-[#F87171] mt-1">
                  B2B orders impacted
                </div>
              </GlassCard>

              <GlassCard glow="teal" className="p-4">
                <div className="text-xs text-[#948FA6]">Supply Chain Health</div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
                  {stats.healthScore}/100
                </div>
                <div className="text-[11px] text-[#2DD4BF] mt-1">
                  Weighted composite index
                </div>
              </GlassCard>
            </div>

            {/* Sample AI Alert Banner */}
            <div className="rounded-xl bg-amber-500/[0.08] border border-amber-400/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-[#F59E0B]">
                    AI Early Warning Alert
                  </div>
                  <p className="text-sm text-white mt-0.5">
                    &ldquo;Demand surge detected in Wireless Headphones. Current inventory may not cover supplier lead time.&rdquo;
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onLaunchPlatform('forecasting')}
                className="px-3.5 py-2 text-xs font-medium rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                Inspect Forecast
              </button>
            </div>

            {/* Dynamic Preview Tab Content */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 glass-surface rounded-xl p-4 border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Days of Inventory Cover vs. Supplier Lead Time
                      </h3>
                      <p className="text-xs text-[#948FA6]">
                        Identifies SKUs where depletion precedes replenishment arrival
                      </p>
                    </div>
                    <TrendingUp className="w-4 h-4 text-[#A78BFA]" />
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.coverChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis
                          dataKey="sku"
                          tick={{ fill: '#948FA6', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: '#948FA6', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                        <Bar dataKey="CoverDays" name="Cover (Days)" fill="#2DD4BF" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="LeadTime" name="Lead Time (Days)" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 glass-surface rounded-xl p-4 border border-white/[0.08] flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-3">
                      Priority Inventory Watchlist
                    </h3>
                    <div className="divide-y divide-white/[0.06]">
                      {state.products.slice(0, 4).map((p) => {
                        const status = computeStockStatus(p, state.settings);
                        const cover = computeDaysOfCover(p);
                        return (
                          <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-white truncate">
                                {p.name}
                              </div>
                              <div className="text-[11px] text-[#948FA6] font-mono tabular-nums">
                                {p.availableQty} {p.unit} · {cover}d cover
                              </div>
                            </div>
                            <StatusIndicator label={status} tone={stockStatusToTone(status)} />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLaunchPlatform('stock-levels')}
                    className="mt-4 w-full py-2 text-xs font-medium text-[#A78BFA] hover:text-white border border-white/[0.08] hover:border-violet-400/35 rounded-lg transition-colors"
                  >
                    View all {state.products.length} SKUs in Inventory
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'risks' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeRisks.slice(0, 4).map((risk) => (
                  <div
                    key={risk.id}
                    className="glass-surface rounded-xl p-4 border border-white/[0.08] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <StatusIndicator
                          label={`${risk.severity} · ${risk.type}`}
                          tone={
                            risk.severity === 'Critical'
                              ? 'critical'
                              : risk.severity === 'High'
                              ? 'warning'
                              : 'info'
                          }
                        />
                        <span className="font-mono text-xs text-white tabular-nums">
                          {formatINR(risk.estimatedImpactInr, true)}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-white">{risk.title}</h4>
                      <p className="text-xs text-[#948FA6] mt-1 line-clamp-2">
                        {risk.description}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#2DD4BF] truncate">{risk.recommendedAction}</span>
                      <button
                        type="button"
                        onClick={() => onLaunchPlatform(risk.targetModule)}
                        className="text-white hover:text-[#A78BFA] font-medium shrink-0"
                      >
                        Resolve →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'replenishment' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#948FA6]">
                      <th className="py-2.5 pr-4 font-medium">Product</th>
                      <th className="py-2.5 px-4 font-medium">Available / Cover</th>
                      <th className="py-2.5 px-4 font-medium">Recommended Qty</th>
                      <th className="py-2.5 px-4 font-medium">Preferred Supplier</th>
                      <th className="py-2.5 px-4 font-medium">Est. Cost</th>
                      <th className="py-2.5 pl-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {replenishmentRecommendations.slice(0, 4).map((rec) => (
                      <tr key={rec.productId} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4">
                          <div className="font-medium text-white">{rec.productName}</div>
                          <div className="text-[11px] text-[#948FA6] font-mono">{rec.sku}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-white">
                          {rec.availableQty} units ·{' '}
                          <span className={rec.daysOfCover <= 5 ? 'text-[#F87171]' : 'text-[#F59E0B]'}>
                            {rec.daysOfCover}d
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#2DD4BF] font-semibold">
                          +{rec.recommendedQty}
                        </td>
                        <td className="py-3 px-4 text-[#9CA3AF]">{rec.preferredSupplierName}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-white">
                          {formatINR(rec.estimatedCost)}
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <button
                            type="button"
                            onClick={() => onLaunchPlatform('purchase-orders')}
                            className="inline-flex items-center gap-1 text-[#A78BFA] hover:text-white font-medium whitespace-nowrap"
                          >
                            <ClipboardList className="w-3.5 h-3.5" />
                            <span>Create PO</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[#948FA6]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>Quantities automatically incorporate open purchase orders & lead times</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onLaunchPlatform('forecasting')}
                    className="text-[#A78BFA] hover:text-white font-medium"
                  >
                    Open Demand Forecasting →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
