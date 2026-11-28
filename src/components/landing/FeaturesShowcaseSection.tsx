import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Bot,
  IndianRupee,
  Layers,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ModuleId } from '../../types/supplyChain';
import {
  computeDaysOfCover,
  computeForecast,
  computeStockStatus,
  computeSupplierOverallScore,
} from '../../utils/calculations';
import { formatINR } from '../../utils/formatters';
import {
  CHART_TOOLTIP_STYLE,
  StatusIndicator,
  stockStatusToTone,
} from '../ui/SharedUI';

interface FeaturesShowcaseSectionProps {
  onLaunchPlatform: (module?: ModuleId) => void;
}

type FeatureKey =
  | 'demand'
  | 'inventory'
  | 'suppliers'
  | 'shipments'
  | 'financial'
  | 'copilot';

interface FeatureMeta {
  key: FeatureKey;
  title: string;
  description: string;
  moduleId: ModuleId;
  icon: React.FC<{ className?: string }>;
  accentColor: string;
}

const FEATURES: FeatureMeta[] = [
  {
    key: 'demand',
    title: 'Predictive Demand Intelligence',
    description:
      'Anticipate demand fluctuations and identify potential stockouts before inventory runs out.',
    moduleId: 'forecasting',
    icon: TrendingUp,
    accentColor: '#A78BFA',
  },
  {
    key: 'inventory',
    title: 'Smart Inventory',
    description:
      'Monitor stock health, identify overstock, calculate inventory exposure, and optimize replenishment.',
    moduleId: 'stock-levels',
    icon: Layers,
    accentColor: '#2DD4BF',
  },
  {
    key: 'suppliers',
    title: 'Supplier Intelligence',
    description:
      'Compare suppliers based on pricing, reliability, quality, delivery times, and operational suitability.',
    moduleId: 'suppliers',
    icon: Users,
    accentColor: '#34D399',
  },
  {
    key: 'shipments',
    title: 'Shipment Risk Monitoring',
    description:
      'Identify shipment delays and evaluate their downstream impact on inventory and customer orders.',
    moduleId: 'shipments',
    icon: Truck,
    accentColor: '#F59E0B',
  },
  {
    key: 'financial',
    title: 'Financial Intelligence',
    description:
      'Discover working capital tied up in inventory, rising costs, margin risks, and slow-moving stock.',
    moduleId: 'financial-intelligence',
    icon: IndianRupee,
    accentColor: '#EC4899',
  },
  {
    key: 'copilot',
    title: 'AI Supply Chain Copilot',
    description:
      'Ask questions about your supply chain and receive context-aware insights and actionable recommendations.',
    moduleId: 'copilot',
    icon: Bot,
    accentColor: '#A78BFA',
  },
];

export const FeaturesShowcaseSection: React.FC<FeaturesShowcaseSectionProps> = ({
  onLaunchPlatform,
}) => {
  const { state, financialSummary } = useSupplyChain();
  const [selectedKey, setSelectedKey] = useState<FeatureKey>('demand');

  const activeFeature = FEATURES.find((f) => f.key === selectedKey) ?? FEATURES[0];

  const demoData = useMemo(() => {
    const heroSku = state.products.find((p) => p.id === 'PRD-101') ?? state.products[0];
    const forecast = computeForecast(heroSku, 30, state.purchaseOrders, state.settings);

    const stockDistribution = state.products.slice(0, 5).map((p) => ({
      product: p.name.split(' ').slice(0, 2).join(' '),
      status: computeStockStatus(p, state.settings),
      coverDays: computeDaysOfCover(p),
      leadTime: p.leadTimeDays,
      qty: p.availableQty,
    }));

    const supplierRows = [...state.suppliers]
      .map((s) => ({
        id: s.id,
        name: s.name,
        overall: computeSupplierOverallScore(s),
        reliability: s.reliabilityScore,
        leadTime: s.avgLeadTimeDays,
        priceIndex: s.priceCompetitivenessScore,
      }))
      .sort((a, b) => b.overall - a.overall)
      .slice(0, 4);

    const delayedShipment =
      state.shipments.find((s) => s.status === 'Delayed') ?? state.shipments[0];

    const capitalBreakdown = [
      {
        label: 'Active Working Capital',
        value: financialSummary.workingCapitalTiedUp,
        color: '#8B5CF6',
      },
      {
        label: 'Overstock Exposure',
        value: financialSummary.slowMovingValue,
        color: '#2DD4BF',
      },
      {
        label: 'Dead Stock Capital',
        value: financialSummary.deadStockValue,
        color: '#F87171',
      },
      {
        label: 'Annual Holding Cost',
        value: financialSummary.annualHoldingCost,
        color: '#F59E0B',
      },
    ];

    return {
      heroSku,
      forecast,
      stockDistribution,
      supplierRows,
      delayedShipment,
      capitalBreakdown,
    };
  }, [state, financialSummary]);

  return (
    <section id="features" className="py-20 sm:py-24 px-5 sm:px-8 border-t border-white/[0.06]">
      <div className="max-w-[1200px] mx-auto">
        <div className="max-w-2xl mb-12">
          <div className="text-xs font-medium tracking-wider text-[#A78BFA] mb-2">
            Core Platform Capabilities
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Connected intelligence across every operational workflow.
          </h2>
          <p className="text-sm sm:text-base text-[#9CA3AF] mt-3 leading-relaxed">
            Select any capability below to inspect how inventory, procurement, logistics, and AI analytics work together on shared operational data.
          </p>
        </div>

        {/* Asymmetric 2-Column Feature Workbench (No repetitive 6-card grid) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: 6 Interactive Capability Selectors */}
          <div className="lg:col-span-5 flex flex-col divide-y divide-white/[0.06] glass-surface rounded-2xl border border-white/[0.08] overflow-hidden">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              const isSelected = feat.key === selectedKey;
              return (
                <button
                  key={feat.key}
                  type="button"
                  onClick={() => setSelectedKey(feat.key)}
                  className={`w-full text-left px-5 py-4 transition-colors duration-200 flex items-start gap-3.5 ${
                    isSelected
                      ? 'bg-violet-500/[0.12]'
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                      isSelected
                        ? 'bg-violet-500/20 border-violet-400/40 text-white'
                        : 'bg-white/[0.04] border-white/[0.08] text-[#948FA6]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          isSelected ? 'text-white' : 'text-[#E5E7EB]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}. {feat.title}
                      </span>
                    </div>
                    <p className="text-xs text-[#948FA6] mt-1 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Live Visual Demonstration Panel */}
          <div className="lg:col-span-7 glass-surface rounded-2xl border border-white/[0.1] p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/[0.08]">
                <div>
                  <div className="text-[11px] font-medium text-[#A78BFA]">
                    Live Module Demonstration · Demo Data
                  </div>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {activeFeature.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform(activeFeature.moduleId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white/[0.06] hover:bg-violet-500/25 border border-white/[0.1] hover:border-violet-400/40 text-white transition-all whitespace-nowrap shrink-0"
                >
                  <span>Open in Platform</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {selectedKey === 'demand' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                      <div className="text-[11px] text-[#948FA6]">7-Day Velocity</div>
                      <div className="font-mono text-lg font-bold text-white mt-1 tabular-nums">
                        {demoData.forecast.recentDailyVelocity}/day
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                      <div className="text-[11px] text-[#948FA6]">Stock Cover</div>
                      <div className="font-mono text-lg font-bold text-[#F59E0B] mt-1 tabular-nums">
                        {demoData.forecast.daysOfCover} days
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                      <div className="text-[11px] text-[#948FA6]">Recommended Order</div>
                      <div className="font-mono text-lg font-bold text-[#2DD4BF] mt-1 tabular-nums">
                        +{demoData.forecast.recommendedOrderQty} units
                      </div>
                    </div>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={demoData.forecast.series}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="featForecastGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis
                          dataKey="dayLabel"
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
                        <Area
                          type="monotone"
                          dataKey="historicalDemand"
                          name="Historical Demand"
                          stroke="#A78BFA"
                          strokeWidth={2}
                          fill="none"
                          connectNulls
                        />
                        <Area
                          type="monotone"
                          dataKey="forecastDemand"
                          name="Projected Demand"
                          stroke="#2DD4BF"
                          strokeWidth={2.2}
                          fill="url(#featForecastGrad)"
                          connectNulls
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {selectedKey === 'inventory' && (
                <div className="space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-[#948FA6]">
                          <th className="py-2 pr-3 font-medium">SKU</th>
                          <th className="py-2 px-3 font-medium">On Hand</th>
                          <th className="py-2 px-3 font-medium">Cover vs. Lead</th>
                          <th className="py-2 pl-3 font-medium text-right">Health</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {demoData.stockDistribution.map((row) => (
                          <tr key={row.product}>
                            <td className="py-3 pr-3 font-medium text-white">{row.product}</td>
                            <td className="py-3 px-3 font-mono tabular-nums text-[#9CA3AF]">
                              {row.qty} units
                            </td>
                            <td className="py-3 px-3 font-mono tabular-nums text-white">
                              {row.coverDays}d / {row.leadTime}d
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <StatusIndicator
                                label={row.status}
                                tone={stockStatusToTone(row.status)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {selectedKey === 'suppliers' && (
                <div className="space-y-4">
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={demoData.supplierRows}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tickFormatter={(v: string) => v.split(' ')[0]}
                          tick={{ fill: '#948FA6', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fill: '#948FA6', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                        <Bar dataKey="overall" name="Overall Score" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="reliability" name="Reliability %" fill="#34D399" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {demoData.supplierRows.slice(0, 2).map((sup) => (
                      <div
                        key={sup.id}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                      >
                        <div className="font-semibold text-white truncate">{sup.name}</div>
                        <div className="text-[#948FA6] font-mono mt-1 tabular-nums">
                          {sup.leadTime}d avg lead · {sup.reliability}% on-time
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedKey === 'shipments' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-semibold text-white">
                        {demoData.delayedShipment.id} · {demoData.delayedShipment.carrier}
                      </span>
                      <StatusIndicator
                        label={
                          demoData.delayedShipment.status === 'Delayed'
                            ? `Delayed +${demoData.delayedShipment.delayDays}d`
                            : demoData.delayedShipment.status
                        }
                        tone={demoData.delayedShipment.status === 'Delayed' ? 'critical' : 'info'}
                      />
                    </div>
                    <div className="text-xs text-[#948FA6]">
                      Route: {demoData.delayedShipment.origin} → {demoData.delayedShipment.destination}
                    </div>
                    {demoData.delayedShipment.delayReason && (
                      <div className="text-xs text-[#F59E0B] mt-2">
                        Root cause: {demoData.delayedShipment.delayReason}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {demoData.delayedShipment.timeline.map((evt, idx) => (
                      <div
                        key={`${evt.timestamp}-${idx}`}
                        className="flex items-start justify-between gap-4 py-2 border-b border-white/[0.06] last:border-0 text-xs"
                      >
                        <div>
                          <div className="font-medium text-white">
                            {evt.status} · {evt.location}
                          </div>
                          <div className="text-[#948FA6] mt-0.5">{evt.detail}</div>
                        </div>
                        <span className="font-mono text-[11px] text-[#948FA6] shrink-0">
                          {evt.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedKey === 'financial' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {demoData.capitalBreakdown.map((item) => (
                      <div
                        key={item.label}
                        className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                      >
                        <div className="text-xs text-[#948FA6]">{item.label}</div>
                        <div className="font-mono text-xl font-bold text-white mt-1 tabular-nums">
                          {formatINR(item.value, true)}
                        </div>
                        <div
                          className="h-1 rounded-full mt-3"
                          style={{ backgroundColor: item.color, opacity: 0.75 }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.07] flex items-center justify-between text-xs">
                    <span className="text-[#9CA3AF]">Projected 30-Day Gross Margin</span>
                    <span className="font-mono font-bold text-[#34D399] tabular-nums">
                      {financialSummary.grossMarginPct}% ({formatINR(financialSummary.grossProfit, true)})
                    </span>
                  </div>
                </div>
              )}

              {selectedKey === 'copilot' && (
                <div className="space-y-3.5">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] px-4 py-2.5 rounded-2xl pill-tab-active text-xs text-white">
                      Which SKUs face stockout risk in the next 7 days and which alternate supplier should we trigger?
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/[0.035] border border-white/[0.09] space-y-3 text-xs">
                    <div>
                      <div className="font-semibold text-[#A78BFA]">Operational Summary</div>
                      <p className="text-[#E5E7EB] mt-1 leading-relaxed">
                        {demoData.heroSku.name} ({demoData.heroSku.sku}) has {demoData.heroSku.availableQty} units on hand against {demoData.heroSku.avgDailyDemand}/day velocity, leaving {demoData.forecast.daysOfCover} days of cover.
                      </p>
                    </div>
                    <div>
                      <div className="font-semibold text-[#2DD4BF]">Recommended Action</div>
                      <p className="text-[#9CA3AF] mt-1 leading-relaxed">
                        Split urgent replenishment to Apex MicroTech Distributors (3-day lead time, 91% reliability) for {demoData.forecast.recommendedOrderQty} units to protect pending B2B SLAs.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3 text-xs text-[#948FA6]">
              <span>Module: {activeFeature.title}</span>
              <span className="font-mono">Shared operational state</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
