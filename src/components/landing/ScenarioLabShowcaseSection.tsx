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
import { ArrowRight, FlaskConical, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ModuleId, ScenarioParams } from '../../types/supplyChain';
import { runScenarioSimulation } from '../../utils/calculations';
import { formatINR } from '../../utils/formatters';
import { CHART_TOOLTIP_STYLE, GlassCard } from '../ui/SharedUI';

interface ScenarioLabShowcaseSectionProps {
  onLaunchPlatform: (module?: ModuleId) => void;
}

const PRESETS: Array<{
  label: string;
  params: Partial<ScenarioParams>;
}> = [
  {
    label: '7-Day Supplier Delay',
    params: {
      presetName: 'Primary Supplier Delay',
      supplierDelayDays: 7,
      demandIncreasePct: 0,
      procurementCostIncreasePct: 0,
      shippingCostIncreasePct: 0,
      targetSupplierId: 'all',
    },
  },
  {
    label: '+35% Demand Surge',
    params: {
      presetName: 'Demand Surge',
      supplierDelayDays: 0,
      demandIncreasePct: 35,
      procurementCostIncreasePct: 0,
      shippingCostIncreasePct: 0,
      targetSupplierId: 'all',
    },
  },
  {
    label: 'Cost Inflation (+15%)',
    params: {
      presetName: 'Procurement Cost Shock',
      supplierDelayDays: 0,
      demandIncreasePct: 0,
      procurementCostIncreasePct: 15,
      shippingCostIncreasePct: 18,
      targetSupplierId: 'all',
    },
  },
  {
    label: 'Combined Disruption',
    params: {
      presetName: 'Combined Disruption',
      supplierDelayDays: 7,
      demandIncreasePct: 25,
      procurementCostIncreasePct: 12,
      shippingCostIncreasePct: 15,
      targetSupplierId: 'all',
    },
  },
];

export const ScenarioLabShowcaseSection: React.FC<ScenarioLabShowcaseSectionProps> = ({
  onLaunchPlatform,
}) => {
  const { state, setScenarioParams } = useSupplyChain();

  const [localParams, setLocalParams] = useState<ScenarioParams>({
    presetName: 'Primary Supplier Delay',
    supplierDelayDays: 7,
    demandIncreasePct: 0,
    procurementCostIncreasePct: 0,
    shippingCostIncreasePct: 0,
    targetSupplierId: 'all',
  });

  const simulation = useMemo(
    () => runScenarioSimulation(state, localParams),
    [state, localParams]
  );

  const alternateSupplierCount = useMemo(() => {
    const uniqueIds = new Set<string>();
    for (const prod of simulation.affectedProducts) {
      for (const alt of prod.alternateSuppliers) {
        uniqueIds.add(alt.id);
      }
    }
    return Math.max(uniqueIds.size, state.suppliers.filter((s) => s.reliabilityScore >= 88).length);
  }, [simulation.affectedProducts, state.suppliers]);

  const handleOpenInScenarioLab = () => {
    setScenarioParams(localParams);
    onLaunchPlatform('scenario-lab');
  };

  return (
    <section id="scenario-lab" className="py-20 sm:py-28 px-5 sm:px-8 border-t border-white/[0.06]">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Narrative & Stress-Test Scope */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#2DD4BF] mb-2.5">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Signature Capability · Scenario Lab</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                What if your supplier was delayed by 7 days?
              </h2>
              <p className="text-base text-[#A78BFA] font-medium mt-3">
                Don&apos;t wait for disruptions to happen. Simulate them.
              </p>
              <p className="text-sm text-[#9CA3AF] mt-3 leading-relaxed">
                Stress-test your inventory buffers, active customer SLAs, and operating margins against real-world shocks before committing capital or vendor contracts.
              </p>
            </div>

            <div className="border-t border-white/[0.08] pt-5 space-y-2.5 text-sm text-[#E5E7EB]">
              <div className="text-xs font-medium text-[#948FA6] mb-2">
                Supported Disruption Vectors
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {[
                  'Supplier lead-time delays',
                  'Sudden demand surges',
                  'Procurement cost increases',
                  'Shipping & freight inflation',
                  'Combined multi-factor disruptions',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-xs sm:text-sm text-[#9CA3AF]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleOpenInScenarioLab}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl btn-primary-gradient whitespace-nowrap"
              >
                <span>Explore Scenario Lab</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Interactive Live Simulation Console */}
          <div className="lg:col-span-7 glass-surface rounded-2xl border border-white/[0.12] p-5 sm:p-6 space-y-6 shadow-[0_24px_80px_-24px_rgba(45,212,191,0.22)]">
            {/* Presets Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <SlidersHorizontal className="w-4 h-4 text-[#A78BFA]" />
                <span>Interactive Disruption Simulator</span>
              </div>
              <div className="text-[11px] text-[#948FA6] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Simulated output from demo dataset</span>
              </div>
            </div>

            {/* Preset Buttons */}
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => {
                const isActive =
                  localParams.supplierDelayDays === preset.params.supplierDelayDays &&
                  localParams.demandIncreasePct === preset.params.demandIncreasePct &&
                  localParams.procurementCostIncreasePct ===
                    preset.params.procurementCostIncreasePct;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setLocalParams((prev) => ({
                        ...prev,
                        ...preset.params,
                      }))
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
                      isActive
                        ? 'pill-tab-active text-white'
                        : 'bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Functional Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="sim-delay-slider" className="text-[#9CA3AF]">
                    Supplier Delay
                  </label>
                  <span className="font-mono font-semibold text-[#F59E0B] tabular-nums">
                    +{localParams.supplierDelayDays} days
                  </span>
                </div>
                <input
                  id="sim-delay-slider"
                  type="range"
                  min={0}
                  max={14}
                  step={1}
                  value={localParams.supplierDelayDays}
                  onChange={(e) =>
                    setLocalParams((prev) => ({
                      ...prev,
                      presetName: 'Custom',
                      supplierDelayDays: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#F59E0B] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="sim-demand-slider" className="text-[#9CA3AF]">
                    Demand Surge
                  </label>
                  <span className="font-mono font-semibold text-[#2DD4BF] tabular-nums">
                    +{localParams.demandIncreasePct}%
                  </span>
                </div>
                <input
                  id="sim-demand-slider"
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  value={localParams.demandIncreasePct}
                  onChange={(e) =>
                    setLocalParams((prev) => ({
                      ...prev,
                      presetName: 'Custom',
                      demandIncreasePct: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#2DD4BF] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="sim-cost-slider" className="text-[#9CA3AF]">
                    Cost Inflation
                  </label>
                  <span className="font-mono font-semibold text-[#EC4899] tabular-nums">
                    +{localParams.procurementCostIncreasePct}%
                  </span>
                </div>
                <input
                  id="sim-cost-slider"
                  type="range"
                  min={0}
                  max={40}
                  step={5}
                  value={localParams.procurementCostIncreasePct}
                  onChange={(e) =>
                    setLocalParams((prev) => ({
                      ...prev,
                      presetName: 'Custom',
                      procurementCostIncreasePct: Number(e.target.value),
                      shippingCostIncreasePct: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#EC4899] cursor-pointer"
                />
              </div>
            </div>

            {/* Calculated Impact Output Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <GlassCard glow="amber" className="p-3.5">
                <div className="text-[11px] text-[#948FA6]">Products at Risk</div>
                <div className="font-mono text-2xl font-bold text-white mt-1 tabular-nums">
                  {simulation.simulated.productsAtRiskCount}
                </div>
              </GlassCard>

              <GlassCard glow="violet" className="p-3.5">
                <div className="text-[11px] text-[#948FA6]">Orders Affected</div>
                <div className="font-mono text-2xl font-bold text-white mt-1 tabular-nums">
                  {simulation.simulated.ordersAffectedCount}
                </div>
              </GlassCard>

              <GlassCard glow="magenta" className="p-3.5">
                <div className="text-[11px] text-[#948FA6]">Revenue Exposure</div>
                <div className="font-mono text-xl sm:text-2xl font-bold text-[#F87171] mt-1 tabular-nums">
                  {formatINR(simulation.simulated.revenueExposureInr)}
                </div>
              </GlassCard>

              <GlassCard glow="teal" className="p-3.5">
                <div className="text-[11px] text-[#948FA6]">Alternative Suppliers</div>
                <div className="font-mono text-2xl font-bold text-[#34D399] mt-1 tabular-nums">
                  {alternateSupplierCount}
                </div>
              </GlassCard>
            </div>

            {/* Baseline vs Simulated Comparison Chart */}
            <div className="p-4 rounded-xl bg-white/[0.025] border border-white/[0.07]">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-medium text-white">Baseline vs. Simulated Impact</span>
                <span className="font-mono text-[#948FA6] tabular-nums">
                  Projected Margin: {simulation.simulated.grossMarginPct}%
                </span>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={simulation.comparisonChart}
                    margin={{ top: 6, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis
                      dataKey="metric"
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
                    <Bar dataKey="Current" fill="#2DD4BF" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="Simulated" fill="#EC4899" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
