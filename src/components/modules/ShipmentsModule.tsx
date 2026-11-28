import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { Shipment, ShipmentStatus } from '../../types/supplyChain';
import { computeShipmentDelayImpact } from '../../utils/calculations';
import { formatDateShort, formatINR } from '../../utils/formatters';
import {
  ModalDrawer,
  SectionHeader,
  StatusIndicator,
} from '../ui/SharedUI';

const SHIPMENT_STATUSES: ShipmentStatus[] = [
  'Processing',
  'Dispatched',
  'In Transit',
  'Delayed',
  'Delivered',
];

function shipmentTone(
  status: ShipmentStatus
): 'healthy' | 'warning' | 'critical' | 'info' | 'neutral' {
  switch (status) {
    case 'Delivered':
      return 'healthy';
    case 'Delayed':
      return 'critical';
    case 'In Transit':
    case 'Dispatched':
      return 'info';
    default:
      return 'neutral';
  }
}

export const ShipmentsModule: React.FC = () => {
  const {
    state,
    focusedEntityId,
    clearFocusedEntity,
    updateShipmentStatus,
    navigateTo,
    createPurchaseOrder,
  } = useSupplyChain();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [aiMitigation, setAiMitigation] = useState<{
    impactSummary: string;
    customerRiskAnalysis: string;
    mitigationSteps: string[];
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (focusedEntityId) {
      const found = state.shipments.find((s) => s.id === focusedEntityId);
      if (found) {
        setSelectedShipment(found);
        clearFocusedEntity();
      }
    }
  }, [focusedEntityId, state.shipments, clearFocusedEntity]);

  const filteredShipments = useMemo(() => {
    return state.shipments.filter(
      (s) => statusFilter === 'ALL' || s.status === statusFilter
    );
  }, [state.shipments, statusFilter]);

  const activeDelayShipment = useMemo(() => {
    if (selectedShipment && selectedShipment.status === 'Delayed') {
      return state.shipments.find((s) => s.id === selectedShipment.id) ?? selectedShipment;
    }
    return state.shipments.find((s) => s.status === 'Delayed') ?? null;
  }, [selectedShipment, state.shipments]);

  const delayImpact = useMemo(() => {
    if (!activeDelayShipment) return null;
    return computeShipmentDelayImpact(activeDelayShipment, state);
  }, [activeDelayShipment, state]);

  const handleAnalyzeDelayAI = async () => {
    if (!delayImpact) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/delay-impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delayContext: {
            shipmentId: delayImpact.shipment.id,
            supplierName: delayImpact.supplier?.name,
            delayDays: delayImpact.shipment.delayDays,
            delayReason: delayImpact.shipment.delayReason,
            affectedProducts: delayImpact.affectedProducts.map((ap) => ({
              name: ap.product.name,
              sku: ap.product.sku,
              availableQty: ap.product.availableQty,
              daysOfCover: ap.daysOfCover,
              predictedStockoutDate: ap.predictedStockoutDate,
              alternateSuppliers: ap.alternateSuppliers.map((as) => ({
                id: as.id,
                name: as.name,
                leadTimeDays: as.avgLeadTimeDays,
                reliabilityScore: as.reliabilityScore,
              })),
            })),
            affectedOrdersCount: delayImpact.affectedOrders.length,
            totalRevenueExposureInr: delayImpact.totalRevenueExposure,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setAiMitigation(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate delay analysis.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Shipment Intelligence & Delay Impact"
        subtitle="Inbound carrier monitoring (simulated demo telemetry) with downstream order & stockout ripple analysis."
      />

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-full glass-pill-bar w-fit">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 ${
            statusFilter === 'ALL' ? 'pill-tab-active text-white' : 'text-[#9CA3AF] hover:text-white'
          }`}
        >
          All ({state.shipments.length})
        </button>
        {SHIPMENT_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 ${
              statusFilter === st ? 'pill-tab-active text-white' : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            {st} ({state.shipments.filter((s) => s.status === st).length})
          </button>
        ))}
      </div>

      {/* Shipment Table */}
      <div className="glass-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#948FA6]">
                <th className="py-3 px-4 font-medium">Shipment ID</th>
                <th className="py-3 px-3 font-medium">Linked PO / Supplier</th>
                <th className="py-3 px-3 font-medium">Carrier (Demo Sim)</th>
                <th className="py-3 px-3 font-medium">Route</th>
                <th className="py-3 px-3 font-medium">Expected ETA</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Simulation Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredShipments.map((shp) => {
                const sup = state.suppliers.find((s) => s.id === shp.supplierId);
                return (
                  <tr key={shp.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4 font-mono font-medium text-white">
                      <button
                        type="button"
                        onClick={() => setSelectedShipment(shp)}
                        className="hover:text-[#A78BFA]"
                      >
                        {shp.id}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => navigateTo('purchase-orders', shp.purchaseOrderId)}
                        className="font-mono text-[#2DD4BF] hover:underline"
                      >
                        {shp.purchaseOrderId}
                      </button>
                      <div className="text-[11px] text-[#948FA6]">{sup?.name}</div>
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF]">{shp.carrier}</td>
                    <td className="py-3 px-3 text-[#9CA3AF]">
                      {shp.origin} → {shp.destination}
                    </td>
                    <td className="py-3 px-3 font-mono text-white">
                      {formatDateShort(shp.expectedArrival)}
                      {shp.delayDays > 0 && (
                        <div className="text-[11px] text-[#F87171]">+{shp.delayDays}d delay</div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <StatusIndicator label={shp.status} tone={shipmentTone(shp.status)} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedShipment(shp)}
                          className="p-1.5 text-[#948FA6] hover:text-[#A78BFA] hover:bg-white/[0.06] rounded-lg"
                          title="View timeline & details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {shp.status !== 'Delivered' && shp.status !== 'Delayed' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateShipmentStatus(
                                shp.id,
                                'Delayed',
                                4,
                                'Simulated regional highway transit congestion'
                              )
                            }
                            className="px-2.5 py-1 text-[11px] bg-amber-500/15 hover:bg-amber-500/25 text-[#F59E0B] border border-amber-400/30 rounded-lg"
                          >
                            Sim Delay
                          </button>
                        )}
                        {shp.status !== 'Delivered' && (
                          <button
                            type="button"
                            onClick={() => updateShipmentStatus(shp.id, 'Delivered')}
                            className="px-2.5 py-1 text-[11px] bg-emerald-500/15 hover:bg-emerald-500/25 text-[#34D399] border border-emerald-400/30 rounded-lg"
                          >
                            Mark Delivered
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delay Impact Analysis Panel */}
      {delayImpact && (
        <section
          style={{
            backgroundImage:
              'radial-gradient(circle at 0% 0%, rgba(236, 72, 153, 0.2), transparent 55%)',
          }}
          className="glass-surface border border-rose-400/30 rounded-2xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#F87171]" />
              <div>
                <h2 className="text-sm font-bold text-white">
                  Delay Impact Analysis: {delayImpact.shipment.id} (+{delayImpact.shipment.delayDays} Days)
                </h2>
                <p className="text-xs text-[#948FA6]">
                  {delayImpact.shipment.delayReason} · Supplier: {delayImpact.supplier?.name} (Demo Simulation)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAnalyzeDelayAI}
              disabled={aiLoading}
              className="px-3.5 py-1.5 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Analyzing Impact...' : 'Generate AI Mitigation Plan'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
              <div className="text-[#948FA6]">Products Impacted</div>
              <div className="font-mono text-lg font-bold text-white mt-1 tabular-nums">
                {delayImpact.affectedProducts.length} SKUs
              </div>
            </div>
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
              <div className="text-[#948FA6]">Customer Orders Exposed</div>
              <div className="font-mono text-lg font-bold text-[#F59E0B] mt-1 tabular-nums">
                {delayImpact.affectedOrders.length} Orders
              </div>
            </div>
            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
              <div className="text-[#948FA6]">Total Revenue Exposure</div>
              <div className="font-mono text-lg font-bold text-[#F87171] mt-1 tabular-nums">
                {formatINR(delayImpact.totalRevenueExposure)}
              </div>
            </div>
          </div>

          {aiError && (
            <div className="p-3 bg-rose-950/30 border border-rose-500/30 rounded text-xs text-rose-300">
              {aiError}
            </div>
          )}

          {aiMitigation && (
            <div className="p-4 bg-violet-500/[0.08] border border-violet-400/30 rounded-xl space-y-2 text-xs">
              <div className="font-semibold text-[#A78BFA]">Gemini Delay Mitigation Analysis</div>
              <p className="text-white leading-relaxed">{aiMitigation.impactSummary}</p>
              <p className="text-[#9CA3AF] leading-relaxed">{aiMitigation.customerRiskAnalysis}</p>
              <ul className="space-y-1 pt-1">
                {aiMitigation.mitigationSteps.map((step, i) => (
                  <li key={i} className="text-[#2DD4BF] flex items-start gap-2">
                    <span className="font-mono">0{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <h3 className="font-semibold text-white">Affected Products & Alternate Sources</h3>
              <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
                {delayImpact.affectedProducts.map((ap) => (
                  <div key={ap.product.id} className="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-white">{ap.product.name}</div>
                      <div className="text-[11px] text-[#948FA6]">
                        {ap.product.availableQty} left ({ap.daysOfCover}d cover) · Stockout est.{' '}
                        <span className="font-mono text-[#F87171]">
                          {formatDateShort(ap.predictedStockoutDate)}
                        </span>
                      </div>
                    </div>
                    {ap.alternateSuppliers[0] && (
                      <button
                        type="button"
                        onClick={() => {
                          const alt = ap.alternateSuppliers[0];
                          createPurchaseOrder({
                            supplierId: alt.id,
                            warehouse: ap.product.warehouse,
                            status: 'Submitted',
                            expectedDeliveryDate: '2026-12-01',
                            items: [
                              {
                                productId: ap.product.id,
                                sku: ap.product.sku,
                                productName: ap.product.name,
                                quantity: Math.max(40, Math.round(ap.incomingQty * 0.5)),
                                receivedQuantity: 0,
                                unitCost: ap.product.unitCost,
                              },
                            ],
                            shippingCost: 4800,
                            notes: `Emergency alternate split PO for delayed ${delayImpact.shipment.id}.`,
                          });
                        }}
                        className="px-3 py-1.5 text-[11px] font-medium btn-primary-gradient rounded-full whitespace-nowrap shrink-0"
                      >
                        Split Order ({ap.alternateSuppliers[0].name.split(' ')[0]})
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-white">Affected Customer Orders</h3>
              <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
                {delayImpact.affectedOrders.map(({ order, orderValue }) => (
                  <div key={order.id} className="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => navigateTo('customer-orders', order.id)}
                        className="font-mono font-medium text-[#2DD4BF] hover:underline"
                      >
                        {order.id}
                      </button>
                      <span className="ml-2 text-white">{order.customerName}</span>
                      <div className="text-[11px] text-[#948FA6]">
                        Due {formatDateShort(order.requiredDeliveryDate)} · {order.priority} Priority
                      </div>
                    </div>
                    <div className="font-mono text-white tabular-nums">
                      {formatINR(orderValue)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Shipment Detail Drawer */}
      <ModalDrawer
        open={Boolean(selectedShipment)}
        onClose={() => setSelectedShipment(null)}
        title={`Shipment ${selectedShipment?.id ?? ''}`}
        subtitle={
          selectedShipment
            ? `${selectedShipment.carrier} · ${selectedShipment.origin} → ${selectedShipment.destination}`
            : ''
        }
        wide
      >
        {selectedShipment && (() => {
          const live =
            state.shipments.find((s) => s.id === selectedShipment.id) ?? selectedShipment;
          return (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-[#2DD4BF]" />
                  <div>
                    <div className="font-medium text-white">
                      PO: <span className="font-mono text-[#2DD4BF]">{live.purchaseOrderId}</span>
                    </div>
                    <div className="text-[#948FA6]">
                      Dispatched {live.dispatchDate} · Expected {live.expectedArrival}
                    </div>
                  </div>
                </div>
                <StatusIndicator label={live.status} tone={shipmentTone(live.status)} />
              </div>

              <div>
                <h4 className="font-semibold text-white mb-2">Simulated Transit Timeline</h4>
                <div className="space-y-3 pl-2 border-l border-white/[0.12]">
                  {live.timeline.map((ev, i) => (
                    <div key={i} className="pl-3 relative">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-white">
                          {ev.status} · {ev.location}
                        </span>
                        <span className="font-mono text-[11px] text-[#948FA6]">{ev.timestamp}</span>
                      </div>
                      <p className="text-[#9CA3AF] mt-0.5">{ev.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-white mb-2">Manifest Items</h4>
                <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
                  {live.items.map((item) => (
                    <div key={item.productId} className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-white">{item.productName}</span>
                      <span className="font-mono text-[#9CA3AF] tabular-nums">{item.quantity} units</span>
                    </div>
                  ))}
                </div>
              </div>

              {live.status !== 'Delivered' && (
                <div className="flex justify-end gap-2 pt-2">
                  {live.status !== 'Delayed' && (
                    <button
                      type="button"
                      onClick={() => updateShipmentStatus(live.id, 'Delayed', 4)}
                      className="px-3.5 py-2 bg-amber-500/15 hover:bg-amber-500/25 text-[#F59E0B] border border-amber-400/30 rounded-full flex items-center gap-1.5 transition-colors"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Simulate 4-Day Delay
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateShipmentStatus(live.id, 'Delivered')}
                    className="px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-[#34D399] border border-emerald-400/40 font-medium rounded-full flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Delivered & Stock In
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </ModalDrawer>
    </div>
  );
};
