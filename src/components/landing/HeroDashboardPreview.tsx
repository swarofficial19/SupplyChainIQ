import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowUpRight, Boxes, ShieldAlert, TrendingUp } from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ModuleId } from '../../types/supplyChain';
import {
  computeOrderRisk,
  computeStockStatus,
  computeSupplierOverallScore,
} from '../../utils/calculations';
import { formatINR } from '../../utils/formatters';
import {
  CHART_TOOLTIP_STYLE,
  GlassCard,
  MiniSparkline,
  RadialScoreGauge,
  StatusIndicator,
} from '../ui/SharedUI';

interface HeroDashboardPreviewProps {
  onLaunchPlatform: (module?: ModuleId) => void;
}

export const HeroDashboardPreview: React.FC<HeroDashboardPreviewProps> = ({
  onLaunchPlatform,
}) => {
  const { state, financialSummary, activeRisks } = useSupplyChain();

  const snapshot = useMemo(() => {
    const criticalCount = state.products.filter(
      (p) => computeStockStatus(p, state.settings) === 'Critical'
    ).length;

    const atRiskOrders = state.customerOrders.filter(
      (o) => computeOrderRisk(o, state.products, state.shipments).riskLevel !== 'Safe'
    );
    const revenueExposure = atRiskOrders.reduce(
      (sum, o) => sum + o.items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
      0
    );

    const avgSupplierScore = Math.round(
      state.suppliers.reduce((s, sup) => s + computeSupplierOverallScore(sup), 0) /
        Math.max(1, state.suppliers.length)
    );
    const stockReadinessPct = Math.round(
      ((state.products.length - criticalCount) / Math.max(1, state.products.length)) * 100
    );
    const slaHealthPct = Math.round(
      ((state.customerOrders.length - atRiskOrders.length) /
        Math.max(1, state.customerOrders.length)) *
        100
    );
    const logisticsOnTimePct = Math.round(
      ((state.shipments.length - state.shipments.filter((s) => s.status === 'Delayed').length) /
        Math.max(1, state.shipments.length)) *
        100
    );
    const healthScore = Math.round(
      avgSupplierScore * 0.3 +
        stockReadinessPct * 0.35 +
        slaHealthPct * 0.2 +
        logisticsOnTimePct * 0.15
    );

    const topProduct = state.products.find((p) => p.id === 'PRD-101') ?? state.products[0];
    const forecastSeries = topProduct.demandHistory.slice(7).map((val, idx) => ({
      day: idx === 6 ? 'Today' : `D-${6 - idx}`,
      Demand: val,
      Baseline: Math.round(topProduct.avgDailyDemand),
    }));

    const topSuppliers = [...state.suppliers]
      .sort((a, b) => computeSupplierOverallScore(b) - computeSupplierOverallScore(a))
      .slice(0, 3);

    const topRisk = activeRisks[0];

    return {
      inventoryValue: financialSummary.totalInventoryValue,
      criticalCount,
      revenueExposure,
      healthScore,
      avgSupplierScore,
      stockReadinessPct,
      slaHealthPct,
      logisticsOnTimePct,
      forecastSeries,
      topProduct,
      topSuppliers,
      topRisk,
    };
  }, [state, financialSummary, activeRisks]);

  return (
    <div className="relative">
      {/* Subtle architectural outer frame matching the app */}
      <div className="glass-surface rounded-2xl p-4 sm:p-5 border border-white/[0.1] shadow-[0_28px_70px_-20px_rgba(88,28,135,0.45)]">
        {/* Miniature Workspace Chrome Bar */}
        <div className="flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 min-w-0">
            <Boxes className="w-4 h-4 text-[#A78BFA] shrink-0" />
            <span className="text-xs font-semibold text-white truncate">
              Command Center Preview
            </span>
            <span className="hidden sm:inline text-[11px] text-[#948FA6]">
              · Demo dataset
            </span>
          </div>
          <button
            type="button"
            onClick={() => onLaunchPlatform('command-center')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A78BFA] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open live workspace</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3 Compact KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <GlassCard glow="violet" className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] text-[#948FA6]">Inventory Value</span>
              <MiniSparkline points={[11.2, 11.6, 12.1, 11.9, 12.8]} color="#A78BFA" idSuffix="hero-inv" />
            </div>
            <div className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
              {formatINR(snapshot.inventoryValue, true)}
            </div>
            <div className="text-[11px] text-[#34D399] mt-0.5">{state.products.length} active SKUs</div>
          </GlassCard>

          <GlassCard glow="amber" className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] text-[#948FA6]">Critical Stock</span>
              <MiniSparkline points={[2, 3, 2, 4, snapshot.criticalCount]} color="#F59E0B" idSuffix="hero-crit" />
            </div>
            <div className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
              {String(snapshot.criticalCount).padStart(2, '0')} SKUs
            </div>
            <div className="text-[11px] text-[#F59E0B] mt-0.5">Below safety cover</div>
          </GlassCard>

          <GlassCard glow="magenta" className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] text-[#948FA6]">Revenue Exposure</span>
              <MiniSparkline points={[48, 56, 63, 74, 82]} color="#EC4899" idSuffix="hero-rev" />
            </div>
            <div className="mt-1.5 font-mono text-lg font-bold text-white tabular-nums">
              {formatINR(snapshot.revenueExposure, true)}
            </div>
            <div className="text-[11px] text-[#F87171] mt-0.5">Orders at SLA risk</div>
          </GlassCard>
        </div>

        {/* Middle Row: Demand Curve + Health Gauge */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-4">
          <div className="md:col-span-7 glass-surface rounded-2xl p-3.5 border border-white/[0.08]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <div className="text-xs font-semibold text-white">
                  7-Day Demand Trajectory
                </div>
                <div className="text-[11px] text-[#948FA6] truncate">
                  {snapshot.topProduct.name}
                </div>
              </div>
              <StatusIndicator label="+28% velocity" tone="ai" />
            </div>
            <div className="h-[148px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={snapshot.forecastSeries} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="heroDemandFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: '#948FA6', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#948FA6', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Area
                    type="monotone"
                    dataKey="Demand"
                    stroke="#A78BFA"
                    strokeWidth={2.2}
                    fill="url(#heroDemandFill)"
                    dot={{ r: 3, fill: '#FFFFFF', stroke: '#A78BFA', strokeWidth: 1.5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="md:col-span-5 glass-surface rounded-2xl p-3.5 border border-white/[0.08] flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-white">Supply Health</span>
              <TrendingUp className="w-3.5 h-3.5 text-[#2DD4BF]" />
            </div>
            <RadialScoreGauge
              score={snapshot.healthScore}
              label="Composite Score"
              legend={[
                { label: 'Stock', value: `${snapshot.stockReadinessPct}%`, color: '#2DD4BF' },
                { label: 'Suppliers', value: `${snapshot.avgSupplierScore}%`, color: '#A78BFA' },
                { label: 'SLA', value: `${snapshot.slaHealthPct}%`, color: '#F59E0B' },
                { label: 'Transit', value: `${snapshot.logisticsOnTimePct}%`, color: '#EC4899' },
              ]}
            />
          </div>
        </div>

        {/* Bottom Row: AI Alert + Compact Supplier Strip */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <button
            type="button"
            onClick={() => onLaunchPlatform('risk-center')}
            className="md:col-span-7 glass-surface glass-surface-interactive rounded-xl p-3 border border-white/[0.08] text-left flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-[#F59E0B]">
                <span>AI Risk Detection</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="text-[#948FA6] font-normal">Actionable</span>
              </div>
              <p className="text-xs text-white/90 mt-1 line-clamp-2">
                {snapshot.topRisk
                  ? snapshot.topRisk.title + ' — ' + snapshot.topRisk.recommendedAction
                  : 'Demand surge detected in Wireless ANC Headphones Pro. Current inventory may not cover supplier lead time.'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onLaunchPlatform('suppliers')}
            className="md:col-span-5 glass-surface glass-surface-interactive rounded-xl p-3 border border-white/[0.08] text-left"
          >
            <div className="flex items-center justify-between text-[11px] text-[#948FA6] mb-1.5">
              <span>Top Supplier Reliability</span>
              <ShieldAlert className="w-3.5 h-3.5 text-[#2DD4BF]" />
            </div>
            <div className="space-y-1">
              {snapshot.topSuppliers.map((sup) => (
                <div key={sup.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-white/90 truncate">{sup.name.split(' ')[0]}</span>
                  <span className="font-mono text-[#34D399] tabular-nums shrink-0">
                    {sup.reliabilityScore}%
                  </span>
                </div>
              ))}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
