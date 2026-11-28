import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ShoppingBag, Sparkles } from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import { computeForecast } from '../../utils/calculations';
import { addDaysISO, formatDateShort, formatINR } from '../../utils/formatters';
import { DEMO_TODAY } from '../../data/seedData';
import {
  CHART_TOOLTIP_STYLE,
  GlassCard,
  SectionHeader,
  StatusIndicator,
  stockStatusToTone,
} from '../ui/SharedUI';

export const DemandForecastingModule: React.FC = () => {
  const {
    state,
    focusedEntityId,
    clearFocusedEntity,
    replenishmentRecommendations,
    createPurchaseOrder,
    navigateTo,
  } = useSupplyChain();

  const [horizonDays, setHorizonDays] = useState<7 | 30 | 90>(30);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    state.products[0]?.id ?? 'PRD-101'
  );
  const [customQtys, setCustomQtys] = useState<Record<string, number>>({});
  const [customSuppliers, setCustomSuppliers] = useState<Record<string, string>>({});
  const [aiExplain, setAiExplain] = useState<{
    summary: string;
    leadTimeAssessment: string;
    recommendedAction: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (focusedEntityId) {
      const found = state.products.find((p) => p.id === focusedEntityId);
      if (found) {
        setSelectedProductId(found.id);
        clearFocusedEntity();
      }
    }
  }, [focusedEntityId, state.products, clearFocusedEntity]);

  const forecasts = useMemo(
    () =>
      state.products.map((p) =>
        computeForecast(p, horizonDays, state.purchaseOrders, state.settings)
      ),
    [state.products, horizonDays, state.purchaseOrders, state.settings]
  );

  const selectedForecast = useMemo(
    () => forecasts.find((f) => f.product.id === selectedProductId) ?? forecasts[0],
    [forecasts, selectedProductId]
  );

  const handleExplainForecast = async () => {
    if (!selectedForecast) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/forecast-explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          horizonDays,
          productForecast: {
            sku: selectedForecast.product.sku,
            name: selectedForecast.product.name,
            availableQty: selectedForecast.product.availableQty,
            reservedQty: selectedForecast.product.reservedQty,
            recentDailyVelocity: selectedForecast.recentDailyVelocity,
            growthRatePct: selectedForecast.growthRatePct,
            predictedDemandUnits: selectedForecast.predictedDemandUnits,
            incomingSupplyUnits: selectedForecast.incomingSupplyUnits,
            daysOfCover: selectedForecast.daysOfCover,
            estimatedDepletionDate: selectedForecast.estimatedDepletionDate,
            leadTimeDays: selectedForecast.product.leadTimeDays,
            leadTimeGapDays: selectedForecast.leadTimeGapDays,
            stockoutProbabilityPct: selectedForecast.stockoutProbabilityPct,
            recommendedOrderQty: selectedForecast.recommendedOrderQty,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setAiExplain(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate explanation.');
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    setAiExplain(null);
    setAiError(null);
  }, [selectedProductId, horizonDays]);

  const handleGenerateReplenishmentPO = (rec: (typeof replenishmentRecommendations)[number]) => {
    const qty = customQtys[rec.productId] ?? rec.recommendedQty;
    const supId = customSuppliers[rec.productId] ?? rec.preferredSupplierId;
    const product = state.products.find((p) => p.id === rec.productId);
    const sup = state.suppliers.find((s) => s.id === supId);
    if (!product || !sup) return;

    createPurchaseOrder({
      supplierId: sup.id,
      warehouse: product.warehouse,
      status: 'Submitted',
      expectedDeliveryDate: addDaysISO(DEMO_TODAY, sup.avgLeadTimeDays),
      items: [
        {
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          quantity: qty,
          receivedQuantity: 0,
          unitCost: Math.round(product.unitCost * sup.priceMultiplier),
        },
      ],
      shippingCost: 4800,
      notes: `Smart Replenishment PO (${horizonDays}d forecast review).`,
    });
    navigateTo('purchase-orders');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Demand Forecasting & Smart Replenishment"
        subtitle="Statistical velocity forecasting (moving average + damped trend) paired with lead-time gap detection."
        actions={
          <div className="flex items-center gap-1 p-1 rounded-full glass-pill-bar">
            {([7, 30, 90] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizonDays(h)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap ${
                  horizonDays === h
                    ? 'pill-tab-active text-white'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                {h} Days
              </button>
            ))}
          </div>
        }
      />

      {/* Selected Product Forecast Visualization & AI Interpretation */}
      {selectedForecast && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <GlassCard glow="teal" className="xl:col-span-8 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <select
                    value={selectedForecast.product.id}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    aria-label="Select product for forecast"
                    className="bg-[#0B0614]/80 border border-white/[0.12] rounded-xl px-3.5 py-2 text-sm font-semibold text-white focus:outline-none focus:border-violet-400/60"
                  >
                    {forecasts.map((f) => (
                      <option key={f.product.id} value={f.product.id} className="bg-[#120A20]">
                        {f.product.name} ({f.product.sku})
                      </option>
                    ))}
                  </select>
                  <StatusIndicator
                    label={selectedForecast.status}
                    tone={stockStatusToTone(selectedForecast.status)}
                  />
                </div>
                <p className="text-xs text-[#948FA6] mt-2">
                  Statistical forecast · Teal = Historical units/day · Violet dashed = Predicted demand & confidence band
                </p>
              </div>
              <div className="text-right font-mono text-xs tabular-nums">
                <div className="text-[#948FA6]">Stockout Probability</div>
                <div
                  className={`text-xl font-bold ${
                    selectedForecast.stockoutProbabilityPct >= 65
                      ? 'text-[#F87171]'
                      : selectedForecast.stockoutProbabilityPct >= 35
                      ? 'text-[#F59E0B]'
                      : 'text-[#34D399]'
                  }`}
                >
                  {selectedForecast.stockoutProbabilityPct}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-64">
                <div className="text-[11px] font-medium text-[#948FA6] mb-2">
                  Historical vs Forecast Daily Demand (Units/Day)
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={selectedForecast.series}>
                    <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="dayLabel" stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Area
                      type="monotone"
                      dataKey="forecastUpper"
                      name="Upper Band"
                      stroke="none"
                      fill="#8B5CF6"
                      fillOpacity={0.18}
                    />
                    <Line
                      type="monotone"
                      dataKey="historicalDemand"
                      name="Historical"
                      stroke="#2DD4BF"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: '#FFFFFF', stroke: '#2DD4BF', strokeWidth: 1.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="forecastDemand"
                      name="Statistical Forecast"
                      stroke="#A78BFA"
                      strokeDasharray="5 4"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="h-64">
                <div className="text-[11px] font-medium text-[#948FA6] mb-2">
                  Projected Inventory Depletion Curve (Units)
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={selectedForecast.series}>
                    <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="dayLabel" stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#948FA6" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Line
                      type="monotone"
                      dataKey="projectedInventory"
                      name="Projected Stock"
                      stroke={selectedForecast.daysOfCover <= selectedForecast.product.leadTimeDays ? '#EC4899' : '#34D399'}
                      strokeWidth={2.5}
                      dot={{ r: 2.5, fill: '#FFFFFF' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </GlassCard>

          {/* Forecast KPI Summary + Gemini Explanation */}
          <GlassCard glow="violet" className="xl:col-span-4 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <h3 className="text-sm font-bold text-white">Forecast Diagnostics</h3>
                <button
                  type="button"
                  onClick={handleExplainForecast}
                  disabled={aiLoading}
                  className="px-3 py-1.5 text-[11px] font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Analyzing...' : 'Explain with AI'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6] text-[11px]">Predicted ({horizonDays}d)</div>
                  <div className="font-mono text-sm font-bold text-white mt-0.5 tabular-nums">
                    {selectedForecast.predictedDemandUnits} units
                  </div>
                </div>
                <div className="p-3 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6] text-[11px]">7d Velocity Growth</div>
                  <div
                    className={`font-mono text-sm font-bold mt-0.5 tabular-nums ${
                      selectedForecast.growthRatePct >= 15
                        ? 'text-[#F59E0B]'
                        : selectedForecast.growthRatePct < 0
                        ? 'text-[#948FA6]'
                        : 'text-[#34D399]'
                    }`}
                  >
                    {selectedForecast.growthRatePct >= 0 ? `+${selectedForecast.growthRatePct}%` : `${selectedForecast.growthRatePct}%`}
                  </div>
                </div>
                <div className="p-3 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6] text-[11px]">Est. Depletion Date</div>
                  <div className="font-mono text-sm font-bold text-white mt-0.5">
                    {selectedForecast.estimatedDepletionDate
                      ? formatDateShort(selectedForecast.estimatedDepletionDate)
                      : 'N/A'}
                  </div>
                </div>
                <div className="p-3 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6] text-[11px]">Replenishment Gap</div>
                  <div
                    className={`font-mono text-sm font-bold mt-0.5 tabular-nums ${
                      selectedForecast.leadTimeGapDays > 0 ? 'text-[#F87171]' : 'text-[#34D399]'
                    }`}
                  >
                    {selectedForecast.leadTimeGapDays > 0
                      ? `${selectedForecast.leadTimeGapDays}d gap`
                      : 'Covered'}
                  </div>
                </div>
              </div>

              {aiError && (
                <div className="p-3 bg-rose-500/10 border border-rose-400/30 rounded-xl text-xs text-[#F87171]">
                  {aiError}
                </div>
              )}

              {aiExplain ? (
                <div className="p-3.5 bg-violet-500/[0.08] border border-violet-400/30 rounded-xl space-y-2 text-xs">
                  <div className="text-[#A78BFA] font-semibold">Gemini Forecast Interpretation</div>
                  <p className="text-[#9CA3AF] leading-relaxed">{aiExplain.summary}</p>
                  <p className="text-[#948FA6] leading-relaxed">{aiExplain.leadTimeAssessment}</p>
                  <p className="text-[#2DD4BF] font-medium">{aiExplain.recommendedAction}</p>
                </div>
              ) : (
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl text-xs text-[#9CA3AF] leading-relaxed">
                  {selectedForecast.leadTimeGapDays > 0
                    ? `${selectedForecast.product.name} velocity is ${selectedForecast.recentDailyVelocity}/day (${selectedForecast.growthRatePct >= 0 ? `+${selectedForecast.growthRatePct}%` : `${selectedForecast.growthRatePct}%`}). Inventory covers ${selectedForecast.daysOfCover} days vs ${selectedForecast.product.leadTimeDays}-day supplier lead time, creating a ${selectedForecast.leadTimeGapDays}-day replenishment gap.`
                    : `${selectedForecast.product.name} has ${selectedForecast.daysOfCover} days of cover with ${selectedForecast.incomingSupplyUnits} incoming units on open POs.`}
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      )}

      {/* Smart Replenishment Recommendations Engine */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div>
            <h2 className="text-sm font-bold text-white">
              Smart Replenishment Recommendations ({replenishmentRecommendations.length})
            </h2>
            <p className="text-xs text-[#948FA6] mt-0.5">
              Adjust recommended quantities or switch suppliers before converting directly into a Purchase Order.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[#948FA6]">
                <th className="py-2.5 pr-4 font-medium">Product</th>
                <th className="py-2.5 px-3 font-medium text-right">On Hand / Incoming</th>
                <th className="py-2.5 px-3 font-medium text-right">Cover vs Lead</th>
                <th className="py-2.5 px-3 font-medium">Supplier Selection</th>
                <th className="py-2.5 px-3 font-medium text-right">Order Qty</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. Cost</th>
                <th className="py-2.5 pl-3 font-medium text-right">Convert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {replenishmentRecommendations.map((rec) => {
                const product = state.products.find((p) => p.id === rec.productId);
                const selectedSupId = customSuppliers[rec.productId] ?? rec.preferredSupplierId;
                const selectedSup = state.suppliers.find((s) => s.id === selectedSupId);
                const qty = customQtys[rec.productId] ?? rec.recommendedQty;
                const unitCost = product && selectedSup ? Math.round(product.unitCost * selectedSup.priceMultiplier) : 0;

                return (
                  <tr key={rec.productId} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => setSelectedProductId(rec.productId)}
                        className="font-medium text-white hover:text-[#A78BFA] text-left"
                      >
                        {rec.productName}
                      </button>
                      <div className="text-[11px] text-[#948FA6] mt-0.5">{rec.riskNote}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                      {rec.availableQty} <span className="text-[#2DD4BF]">(+{rec.incomingQty})</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span className={rec.daysOfCover <= rec.leadTimeDays ? 'text-[#F87171] font-semibold' : 'text-[#F59E0B]'}>
                        {rec.daysOfCover}d
                      </span>{' '}
                      / {selectedSup?.avgLeadTimeDays ?? rec.leadTimeDays}d
                    </td>
                    <td className="py-3 px-3">
                      <select
                        value={selectedSupId}
                        onChange={(e) =>
                          setCustomSuppliers((prev) => ({ ...prev, [rec.productId]: e.target.value }))
                        }
                        className="bg-[#0B0614]/80 border border-white/[0.12] rounded-lg px-2.5 py-1.5 text-xs text-white max-w-[200px]"
                      >
                        {state.suppliers.map((s) => (
                          <option key={s.id} value={s.id} className="bg-[#120A20]">
                            {s.name} ({s.avgLeadTimeDays}d · {s.reliabilityScore}%)
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={5}
                        value={qty}
                        onChange={(e) =>
                          setCustomQtys((prev) => ({
                            ...prev,
                            [rec.productId]: Math.max(1, Number(e.target.value)),
                          }))
                        }
                        className="w-20 bg-[#0B0614]/80 border border-white/[0.12] rounded-lg px-2 py-1 text-right font-mono text-white"
                      />
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                      {formatINR(qty * unitCost)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleGenerateReplenishmentPO(rec)}
                        className="px-3 py-1.5 text-[11px] font-medium btn-primary-gradient rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        Generate PO
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
};
