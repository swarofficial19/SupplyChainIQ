import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bot,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ScenarioParams } from '../../types/supplyChain';
import { runScenarioSimulation } from '../../utils/calculations';
import { addDaysISO, formatINR } from '../../utils/formatters';
import { DEMO_TODAY } from '../../data/seedData';
import {
  CHART_TOOLTIP_STYLE,
  GlassCard,
  SectionHeader,
  StatusIndicator,
} from '../ui/SharedUI';

const PRESETS: Array<{
  name: ScenarioParams['presetName'];
  params: Omit<ScenarioParams, 'presetName'>;
}> = [
  {
    name: 'Primary Supplier Delay',
    params: {
      supplierDelayDays: 5,
      demandIncreasePct: 0,
      procurementCostIncreasePct: 0,
      shippingCostIncreasePct: 0,
      targetSupplierId: 'SUP-01',
    },
  },
  {
    name: 'Demand Surge',
    params: {
      supplierDelayDays: 0,
      demandIncreasePct: 35,
      procurementCostIncreasePct: 0,
      shippingCostIncreasePct: 10,
      targetSupplierId: 'all',
    },
  },
  {
    name: 'Procurement Cost Shock',
    params: {
      supplierDelayDays: 2,
      demandIncreasePct: 0,
      procurementCostIncreasePct: 22,
      shippingCostIncreasePct: 5,
      targetSupplierId: 'all',
    },
  },
  {
    name: 'Logistics Cost Shock',
    params: {
      supplierDelayDays: 4,
      demandIncreasePct: 0,
      procurementCostIncreasePct: 0,
      shippingCostIncreasePct: 35,
      targetSupplierId: 'all',
    },
  },
  {
    name: 'Combined Disruption',
    params: {
      supplierDelayDays: 6,
      demandIncreasePct: 30,
      procurementCostIncreasePct: 18,
      shippingCostIncreasePct: 25,
      targetSupplierId: 'all',
    },
  },
];

export const ScenarioLabModule: React.FC = () => {
  const {
    state,
    scenarioParams,
    setScenarioParams,
    createPurchaseOrder,
    navigateTo,
    showToast,
  } = useSupplyChain();

  const simulation = useMemo(
    () => runScenarioSimulation(state, scenarioParams),
    [state, scenarioParams]
  );

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setScenarioParams({
      presetName: preset.name,
      ...preset.params,
    });
  };

  const handleExecuteMitigation = (
    action: (typeof simulation.mitigationActions)[number]
  ) => {
    if (action.actionType === 'create-po' && action.targetProductId && action.targetSupplierId) {
      const prod = state.products.find((p) => p.id === action.targetProductId);
      const sup = state.suppliers.find((s) => s.id === action.targetSupplierId);
      const affected = simulation.affectedProducts.find(
        (ap) => ap.productId === action.targetProductId
      );
      if (prod && sup) {
        createPurchaseOrder({
          supplierId: sup.id,
          warehouse: prod.warehouse,
          status: 'Submitted',
          expectedDeliveryDate: addDaysISO(DEMO_TODAY, sup.avgLeadTimeDays),
          items: [
            {
              productId: prod.id,
              sku: prod.sku,
              productName: prod.name,
              quantity: Math.max(40, affected?.shortageUnits ?? 60),
              receivedQuantity: 0,
              unitCost: Math.round(prod.unitCost * sup.priceMultiplier),
            },
          ],
          shippingCost: 5200,
          notes: `Scenario Lab Mitigation (${scenarioParams.presetName}).`,
        });
        return;
      }
    }
    showToast(`Mitigation queued: ${action.title}`);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Supply Chain Scenario Lab"
        subtitle="Interactive disruption stress-testing derived directly from live inventory, vendor lead times, and open customer orders."
        actions={
          <>
            <button
              type="button"
              onClick={() => applyPreset(PRESETS[0])}
              className="px-3.5 py-2 text-xs font-medium glass-pill-bar hover:border-violet-400/40 text-white rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#948FA6]" />
              Reset Default Scenario
            </button>
            <button
              type="button"
              onClick={() => navigateTo('copilot')}
              className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              Analyze in AI Copilot
            </button>
          </>
        }
      />

      {/* Preset Scenario Selector */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-full glass-pill-bar w-fit">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap ${
              scenarioParams.presetName === preset.name
                ? 'pill-tab-active text-white'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            {preset.name}
          </button>
        ))}
      </div>

      {/* Controls + Impact Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Simulation Controls */}
        <GlassCard glow="violet" className="xl:col-span-5 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center">
                <FlaskConical className="w-4 h-4 text-[#A78BFA]" />
              </div>
              <h2 className="text-sm font-bold text-white">Disruption Parameters</h2>
            </div>
            <span className="text-[11px] text-[#948FA6]">Simulated Impact Engine</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-[#9CA3AF] font-medium mb-1.5">
                Target Supplier Scope
              </label>
              <select
                value={scenarioParams.targetSupplierId}
                onChange={(e) =>
                  setScenarioParams((prev) => ({
                    ...prev,
                    presetName: 'Custom',
                    targetSupplierId: e.target.value,
                  }))
                }
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                <option value="all" className="bg-[#120A20]">All Suppliers (Network-Wide)</option>
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#120A20]">
                    {s.name} ({s.avgLeadTimeDays}d base lead)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="slider-delay" className="text-[#9CA3AF] font-medium">
                  Supplier Delay
                </label>
                <span className="font-mono text-[#2DD4BF] font-semibold tabular-nums">
                  +{scenarioParams.supplierDelayDays} days
                </span>
              </div>
              <input
                id="slider-delay"
                type="range"
                min={0}
                max={14}
                step={1}
                value={scenarioParams.supplierDelayDays}
                onChange={(e) =>
                  setScenarioParams((prev) => ({
                    ...prev,
                    presetName: 'Custom',
                    supplierDelayDays: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#2DD4BF] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#948FA6] font-mono">
                <span>0d</span>
                <span>7d</span>
                <span>14d</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="slider-demand" className="text-[#9CA3AF] font-medium">
                  Demand Increase
                </label>
                <span className="font-mono text-[#F59E0B] font-semibold tabular-nums">
                  +{scenarioParams.demandIncreasePct}%
                </span>
              </div>
              <input
                id="slider-demand"
                type="range"
                min={0}
                max={100}
                step={5}
                value={scenarioParams.demandIncreasePct}
                onChange={(e) =>
                  setScenarioParams((prev) => ({
                    ...prev,
                    presetName: 'Custom',
                    demandIncreasePct: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#F59E0B] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#948FA6] font-mono">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="slider-proc" className="text-[#9CA3AF] font-medium">
                  Procurement Cost Increase
                </label>
                <span className="font-mono text-[#EC4899] font-semibold tabular-nums">
                  +{scenarioParams.procurementCostIncreasePct}%
                </span>
              </div>
              <input
                id="slider-proc"
                type="range"
                min={0}
                max={50}
                step={2}
                value={scenarioParams.procurementCostIncreasePct}
                onChange={(e) =>
                  setScenarioParams((prev) => ({
                    ...prev,
                    presetName: 'Custom',
                    procurementCostIncreasePct: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#EC4899] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#948FA6] font-mono">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="slider-ship" className="text-[#9CA3AF] font-medium">
                  Shipping Cost Increase
                </label>
                <span className="font-mono text-[#A78BFA] font-semibold tabular-nums">
                  +{scenarioParams.shippingCostIncreasePct}%
                </span>
              </div>
              <input
                id="slider-ship"
                type="range"
                min={0}
                max={50}
                step={2}
                value={scenarioParams.shippingCostIncreasePct}
                onChange={(e) =>
                  setScenarioParams((prev) => ({
                    ...prev,
                    presetName: 'Custom',
                    shippingCostIncreasePct: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#8B5CF6] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#948FA6] font-mono">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Right: Current vs Simulated Impact */}
        <GlassCard glow="magenta" className="xl:col-span-7 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="text-sm font-bold text-white">
              Current vs Simulated Business Impact
            </h2>
            <StatusIndicator
              label={`Scenario: ${scenarioParams.presetName}`}
              tone={simulation.simulated.revenueExposureInr > 150000 ? 'critical' : 'warning'}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
              <div className="text-[#948FA6]">Products at Risk</div>
              <div className="font-mono text-xl font-bold text-[#F87171] mt-1 tabular-nums">
                {simulation.simulated.productsAtRiskCount}
              </div>
              <div className="text-[11px] text-[#948FA6] mt-0.5 font-mono">
                Baseline: {simulation.baseline.productsAtRiskCount}
              </div>
            </div>
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
              <div className="text-[#948FA6]">Orders Affected</div>
              <div className="font-mono text-xl font-bold text-[#F59E0B] mt-1 tabular-nums">
                {simulation.simulated.ordersAffectedCount}
              </div>
              <div className="text-[11px] text-[#948FA6] mt-0.5 font-mono">
                Baseline: {simulation.baseline.ordersAffectedCount}
              </div>
            </div>
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
              <div className="text-[#948FA6]">Revenue Exposure</div>
              <div className="font-mono text-xl font-bold text-[#EC4899] mt-1 tabular-nums">
                {formatINR(simulation.simulated.revenueExposureInr, true)}
              </div>
              <div className="text-[11px] text-[#948FA6] mt-0.5 font-mono">
                Baseline: {formatINR(simulation.baseline.revenueExposureInr, true)}
              </div>
            </div>
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
              <div className="text-[#948FA6]">Gross Margin Impact</div>
              <div className="font-mono text-xl font-bold text-white mt-1 tabular-nums">
                {simulation.simulated.grossMarginPct}%
              </div>
              <div className="text-[11px] text-[#948FA6] mt-0.5 font-mono">
                Baseline: {simulation.baseline.grossMarginPct}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
              <span className="text-[#948FA6]">Additional Procurement Cost</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                +{formatINR(simulation.simulated.additionalProcurementCostInr)}
              </span>
            </div>
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
              <span className="text-[#948FA6]">Logistics Cost Impact</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                +{formatINR(simulation.simulated.additionalLogisticsCostInr)}
              </span>
            </div>
          </div>

          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={simulation.comparisonChart}>
                <defs>
                  <linearGradient id="simBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EC4899" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="metric" stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
                <Bar dataKey="Current" fill="rgba(167, 139, 250, 0.25)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Simulated" fill="url(#simBarGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Mitigation Actions */}
      <GlassCard glow="teal" className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#34D399]" />
          <h2 className="text-sm font-bold text-white">
            Recommended Mitigation Actions
          </h2>
        </div>
        {simulation.mitigationActions.length === 0 ? (
          <p className="text-xs text-[#948FA6]">
            No disruption stress detected under current slider parameters.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {simulation.mitigationActions.map((act) => (
              <div
                key={act.id}
                className="p-4 bg-white/[0.03] border border-white/[0.08] hover:border-violet-400/35 rounded-xl flex flex-col justify-between space-y-3 text-xs transition-all duration-300"
              >
                <div>
                  <div className="font-semibold text-white">{act.title}</div>
                  <p className="text-[#948FA6] mt-1 leading-relaxed">{act.detail}</p>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.08]">
                  <span className="font-mono text-[#34D399] tabular-nums">
                    Protects {formatINR(act.estimatedSavingsInr, true)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleExecuteMitigation(act)}
                    className="px-3 py-1.5 btn-primary-gradient font-medium rounded-full inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    Execute
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Affected Products & Affected Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard className="p-6">
          <h3 className="text-sm font-bold text-white mb-3">
            Simulated Affected Products ({simulation.affectedProducts.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#948FA6]">
                  <th className="py-2 pr-3 font-medium">Product</th>
                  <th className="py-2 px-2 font-medium text-right">Cover (Now → Sim)</th>
                  <th className="py-2 px-2 font-medium text-right">Shortage</th>
                  <th className="py-2 pl-2 font-medium text-right">Rev. Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {simulation.affectedProducts.map((ap) => (
                  <tr key={ap.productId} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-white">{ap.name}</div>
                      <div className="text-[11px] text-[#948FA6]">
                        Alt: {ap.alternateSuppliers[0]?.name ?? 'None'}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#9CA3AF]">
                      {ap.currentCoverDays}d →{' '}
                      <span className="text-[#F87171]">{ap.simulatedCoverDays}d</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#F59E0B]">
                      -{ap.shortageUnits}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-white">
                      {formatINR(ap.revenueAtRiskInr, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <h3 className="text-sm font-bold text-white mb-3">
            Simulated Affected Customer Orders ({simulation.affectedOrders.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#948FA6]">
                  <th className="py-2 pr-3 font-medium">Order</th>
                  <th className="py-2 px-2 font-medium">Priority</th>
                  <th className="py-2 px-2 font-medium">Due Date</th>
                  <th className="py-2 pl-2 font-medium text-right">Exposure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {simulation.affectedOrders.map((ao) => (
                  <tr key={ao.orderId} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-white">
                        <span className="font-mono text-[#2DD4BF]">{ao.orderId}</span> · {ao.customerName}
                      </div>
                      <div className="text-[11px] text-[#948FA6] line-clamp-1">
                        {ao.impactReason}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-[#9CA3AF]">{ao.priority}</td>
                    <td className="py-2.5 px-2 font-mono text-[#9CA3AF]">{ao.dueDate}</td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[#F87171]">
                      {formatINR(ao.orderValueInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
