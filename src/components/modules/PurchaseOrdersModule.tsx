import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type {
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseOrderStatus,
  WarehouseName,
} from '../../types/supplyChain';
import { addDaysISO, formatINR } from '../../utils/formatters';
import { DEMO_TODAY } from '../../data/seedData';
import {
  EmptyState,
  ModalDrawer,
  SectionHeader,
  StatusIndicator,
} from '../ui/SharedUI';

const PO_STATUSES: PurchaseOrderStatus[] = [
  'Draft',
  'Submitted',
  'Confirmed',
  'Processing',
  'Shipped',
  'Partially Received',
  'Received',
  'Cancelled',
];

const WAREHOUSES: WarehouseName[] = [
  'Mumbai West Hub',
  'Bengaluru Tech Depot',
  'Delhi NCR Fulfillment',
];

function poStatusToTone(
  status: PurchaseOrderStatus
): 'healthy' | 'warning' | 'critical' | 'info' | 'neutral' {
  switch (status) {
    case 'Received':
      return 'healthy';
    case 'Shipped':
    case 'Confirmed':
      return 'info';
    case 'Partially Received':
    case 'Processing':
    case 'Submitted':
      return 'warning';
    case 'Cancelled':
      return 'critical';
    default:
      return 'neutral';
  }
}

export const PurchaseOrdersModule: React.FC = () => {
  const {
    state,
    focusedEntityId,
    clearFocusedEntity,
    createPurchaseOrder,
    updatePurchaseOrder,
    updatePurchaseOrderStatus,
    receivePurchaseOrder,
  } = useSupplyChain();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPO, setEditingPO] = useState<PurchaseOrder | null>(null);

  // PO Form State
  const [supplierId, setSupplierId] = useState(state.suppliers[0]?.id ?? 'SUP-01');
  const [warehouse, setWarehouse] = useState<WarehouseName>('Mumbai West Hub');
  const [poStatus, setPoStatus] = useState<PurchaseOrderStatus>('Draft');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(addDaysISO(DEMO_TODAY, 5));
  const [shippingCost, setShippingCost] = useState(4500);
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState<PurchaseOrderItem[]>([]);

  useEffect(() => {
    if (focusedEntityId) {
      const found = state.purchaseOrders.find((p) => p.id === focusedEntityId);
      if (found) {
        setSelectedPO(found);
        clearFocusedEntity();
      }
    }
  }, [focusedEntityId, state.purchaseOrders, clearFocusedEntity]);

  const filteredPOs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.purchaseOrders.filter((po) => {
      if (statusFilter !== 'ALL' && po.status !== statusFilter) return false;
      if (q) {
        const supName = state.suppliers.find((s) => s.id === po.supplierId)?.name ?? '';
        return (
          po.id.toLowerCase().includes(q) ||
          supName.toLowerCase().includes(q) ||
          po.items.some((i) => i.productName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [state.purchaseOrders, state.suppliers, statusFilter, search]);

  const openCreateModal = () => {
    setEditingPO(null);
    const firstSup = state.suppliers[0];
    const firstProd = state.products[0];
    setSupplierId(firstSup?.id ?? 'SUP-01');
    setWarehouse('Mumbai West Hub');
    setPoStatus('Submitted');
    setExpectedDeliveryDate(addDaysISO(DEMO_TODAY, firstSup?.avgLeadTimeDays ?? 5));
    setShippingCost(4500);
    setNotes('');
    setLineItems(
      firstProd
        ? [
            {
              productId: firstProd.id,
              sku: firstProd.sku,
              productName: firstProd.name,
              quantity: 50,
              receivedQuantity: 0,
              unitCost: firstProd.unitCost,
            },
          ]
        : []
    );
    setFormOpen(true);
  };

  const openEditModal = (po: PurchaseOrder) => {
    setEditingPO(po);
    setSupplierId(po.supplierId);
    setWarehouse(po.warehouse);
    setPoStatus(po.status);
    setExpectedDeliveryDate(po.expectedDeliveryDate);
    setShippingCost(po.shippingCost);
    setNotes(po.notes ?? '');
    setLineItems(po.items.map((i) => ({ ...i })));
    setFormOpen(true);
  };

  const handleAddLineItem = () => {
    const usedIds = new Set(lineItems.map((l) => l.productId));
    const candidate = state.products.find((p) => !usedIds.has(p.id)) ?? state.products[0];
    if (!candidate) return;
    setLineItems((prev) => [
      ...prev,
      {
        productId: candidate.id,
        sku: candidate.sku,
        productName: candidate.name,
        quantity: 40,
        receivedQuantity: 0,
        unitCost: candidate.unitCost,
      },
    ]);
  };

  const handleSavePO = (e: React.FormEvent) => {
    e.preventDefault();
    if (lineItems.length === 0) return;
    if (editingPO) {
      updatePurchaseOrder(editingPO.id, {
        supplierId,
        warehouse,
        status: poStatus,
        expectedDeliveryDate,
        shippingCost,
        notes,
        items: lineItems,
      });
    } else {
      createPurchaseOrder({
        supplierId,
        warehouse,
        status: poStatus,
        expectedDeliveryDate,
        shippingCost,
        notes,
        items: lineItems,
      });
    }
    setFormOpen(false);
  };

  const draftSubtotal = lineItems.reduce((s, i) => s + i.quantity * i.unitCost, 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Purchase Order Management"
        subtitle="Create, review, and receive supplier purchase orders. Inventory updates strictly upon goods receipt."
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Purchase Order
          </button>
        }
      />

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PO ID, supplier, or SKU..."
            className="w-full glass-surface rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by PO status"
          className="glass-surface rounded-full px-4 py-2 text-xs text-white focus:outline-none focus:border-violet-400/60"
        >
          <option value="ALL" className="bg-[#120A20]">All Statuses</option>
          {PO_STATUSES.map((s) => (
            <option key={s} value={s} className="bg-[#120A20]">{s}</option>
          ))}
        </select>
      </div>

      {filteredPOs.length === 0 ? (
        <EmptyState
          title="No purchase orders match filters"
          description="Create a new supplier purchase order or reset your search filters."
          actionLabel="Create Purchase Order"
          onAction={openCreateModal}
        />
      ) : (
        <div className="glass-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#948FA6]">
                  <th className="py-3 px-4 font-medium">PO Number</th>
                  <th className="py-3 px-3 font-medium">Supplier</th>
                  <th className="py-3 px-3 font-medium">Destination</th>
                  <th className="py-3 px-3 font-medium">Items</th>
                  <th className="py-3 px-3 font-medium">Expected Delivery</th>
                  <th className="py-3 px-3 font-medium text-right">Total Value</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredPOs.map((po) => {
                  const sup = state.suppliers.find((s) => s.id === po.supplierId);
                  const total =
                    po.items.reduce((s, i) => s + i.quantity * i.unitCost, 0) + po.shippingCost;
                  const canReceive = !['Received', 'Cancelled', 'Draft'].includes(po.status);

                  return (
                    <tr key={po.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-white">
                        <button
                          type="button"
                          onClick={() => setSelectedPO(po)}
                          className="hover:text-[#A78BFA] transition-colors"
                        >
                          {po.id}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-white">{sup?.name ?? po.supplierId}</td>
                      <td className="py-3 px-3 text-[#948FA6]">{po.warehouse}</td>
                      <td className="py-3 px-3 text-[#9CA3AF] max-w-[200px] truncate">
                        {po.items.map((i) => `${i.productName} (${i.quantity})`).join(', ')}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#9CA3AF]">
                        {po.expectedDeliveryDate}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                        {formatINR(total)}
                      </td>
                      <td className="py-3 px-3">
                        <StatusIndicator label={po.status} tone={poStatusToTone(po.status)} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedPO(po)}
                            title="View PO Details"
                            className="p-1.5 text-[#948FA6] hover:text-[#A78BFA] hover:bg-white/[0.06] rounded-lg transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {po.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => openEditModal(po)}
                              title="Edit Draft PO"
                              className="p-1.5 text-[#948FA6] hover:text-[#F59E0B] hover:bg-white/[0.06] rounded-lg transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canReceive && (
                            <button
                              type="button"
                              onClick={() => receivePurchaseOrder(po.id)}
                              className="px-2.5 py-1 text-[11px] font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-[#34D399] border border-emerald-400/30 rounded-lg inline-flex items-center gap-1 transition-colors"
                            >
                              <CheckCircle className="w-3 h-3" />
                              Receive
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
      )}

      {/* PO Detail Drawer */}
      <ModalDrawer
        open={Boolean(selectedPO)}
        onClose={() => setSelectedPO(null)}
        title={`Purchase Order ${selectedPO?.id ?? ''}`}
        subtitle={selectedPO ? `Ordered ${selectedPO.orderDate} · Destination: ${selectedPO.warehouse}` : ''}
        wide
      >
        {selectedPO && (() => {
          const livePO = state.purchaseOrders.find((p) => p.id === selectedPO.id) ?? selectedPO;
          const sup = state.suppliers.find((s) => s.id === livePO.supplierId);
          const subtotal = livePO.items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
          return (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                <div>
                  <div className="text-[#948FA6]">Supplier</div>
                  <div className="text-sm font-semibold text-white">{sup?.name}</div>
                  <div className="text-[#948FA6] mt-0.5">{sup?.location} · {sup?.paymentTerms}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={livePO.status}
                    disabled={livePO.status === 'Received'}
                    onChange={(e) =>
                      updatePurchaseOrderStatus(livePO.id, e.target.value as PurchaseOrderStatus)
                    }
                    className="bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-400/60"
                  >
                    {PO_STATUSES.map((st) => (
                      <option key={st} value={st} className="bg-[#120A20]">{st}</option>
                    ))}
                  </select>
                  {livePO.status !== 'Received' && livePO.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => receivePurchaseOrder(livePO.id)}
                      className="px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-[#34D399] border border-emerald-400/40 font-medium rounded-full whitespace-nowrap transition-colors"
                    >
                      Receive Goods into Stock
                    </button>
                  )}
                </div>
              </div>

              <div className="border border-white/[0.08] rounded-xl overflow-hidden bg-white/[0.02]">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-white/[0.03] text-[#948FA6] border-b border-white/[0.08]">
                      <th className="py-2.5 px-3 font-medium">Product</th>
                      <th className="py-2.5 px-3 text-right font-medium">Ordered</th>
                      <th className="py-2.5 px-3 text-right font-medium">Received</th>
                      <th className="py-2.5 px-3 text-right font-medium">Unit Cost</th>
                      <th className="py-2.5 px-3 text-right font-medium">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {livePO.items.map((item) => (
                      <tr key={item.productId}>
                        <td className="py-2.5 px-3">
                          <div className="text-white font-medium">{item.productName}</div>
                          <div className="font-mono text-[11px] text-[#948FA6]">{item.sku}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#34D399]">
                          {item.receivedQuantity}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                          {formatINR(item.unitCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white">
                          {formatINR(item.quantity * item.unitCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col items-end space-y-1 font-mono tabular-nums text-xs">
                <div className="text-[#948FA6]">Subtotal: {formatINR(subtotal)}</div>
                <div className="text-[#948FA6]">Freight / Shipping: {formatINR(livePO.shippingCost)}</div>
                <div className="text-sm font-semibold text-white pt-1.5 border-t border-white/[0.08]">
                  Total PO Amount: {formatINR(subtotal + livePO.shippingCost)}
                </div>
              </div>

              {livePO.notes && (
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl text-[#9CA3AF]">
                  <span className="text-[#948FA6]">Notes: </span>{livePO.notes}
                </div>
              )}
            </div>
          );
        })()}
      </ModalDrawer>

      {/* Create / Edit PO Modal */}
      <ModalDrawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingPO ? `Edit Draft ${editingPO.id}` : 'Create Purchase Order'}
        subtitle="Creating a PO updates pending procurement pipeline; inventory increases only upon receipt."
        wide
      >
        <form onSubmit={handleSavePO} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Supplier</label>
              <select
                value={supplierId}
                onChange={(e) => {
                  const sup = state.suppliers.find((s) => s.id === e.target.value);
                  setSupplierId(e.target.value);
                  if (sup) setExpectedDeliveryDate(addDaysISO(DEMO_TODAY, sup.avgLeadTimeDays));
                }}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#120A20]">
                    {s.name} ({s.avgLeadTimeDays}d)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Receiving Warehouse</label>
              <select
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value as WarehouseName)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                {WAREHOUSES.map((w) => (
                  <option key={w} value={w} className="bg-[#120A20]">{w}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Initial Status</label>
              <select
                value={poStatus}
                onChange={(e) => setPoStatus(e.target.value as PurchaseOrderStatus)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                <option value="Draft" className="bg-[#120A20]">Draft</option>
                <option value="Submitted" className="bg-[#120A20]">Submitted</option>
                <option value="Confirmed" className="bg-[#120A20]">Confirmed</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-white font-medium">Order Line Items</label>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="text-[#A78BFA] hover:text-white font-medium inline-flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line Item
              </button>
            </div>
            <div className="space-y-2">
              {lineItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white/[0.03] p-2.5 rounded-xl border border-white/[0.08]">
                  <select
                    value={item.productId}
                    onChange={(e) => {
                      const prod = state.products.find((p) => p.id === e.target.value);
                      if (!prod) return;
                      setLineItems((prev) =>
                        prev.map((li, i) =>
                          i === idx
                            ? {
                                ...li,
                                productId: prod.id,
                                sku: prod.sku,
                                productName: prod.name,
                                unitCost: prod.unitCost,
                              }
                            : li
                        )
                      );
                    }}
                    className="col-span-6 bg-white/[0.04] border border-white/[0.12] rounded-lg px-2.5 py-1.5 text-white"
                  >
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#120A20]">
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((li, i) =>
                          i === idx ? { ...li, quantity: Math.max(1, Number(e.target.value)) } : li
                        )
                      )
                    }
                    className="col-span-2 bg-white/[0.04] border border-white/[0.12] rounded-lg px-2.5 py-1.5 text-right font-mono text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={item.unitCost}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((li, i) =>
                          i === idx ? { ...li, unitCost: Math.max(1, Number(e.target.value)) } : li
                        )
                      )
                    }
                    className="col-span-3 bg-white/[0.04] border border-white/[0.12] rounded-lg px-2.5 py-1.5 text-right font-mono text-white"
                  />
                  <button
                    type="button"
                    disabled={lineItems.length <= 1}
                    onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex justify-center text-[#948FA6] hover:text-[#F87171] disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Expected Delivery Date</label>
              <input
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Estimated Freight Cost (₹)</label>
              <input
                type="number"
                min={0}
                value={shippingCost}
                onChange={(e) => setShippingCost(Number(e.target.value))}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#948FA6] mb-1.5">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional delivery or payment instructions"
              className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
            <div className="font-mono text-[#9CA3AF] tabular-nums">
              Order Total: <span className="font-semibold text-[#2DD4BF]">{formatINR(draftSubtotal + shippingCost)}</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 text-[#9CA3AF] hover:text-white hover:bg-white/[0.06] rounded-full transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 btn-primary-gradient font-medium rounded-full"
              >
                {editingPO ? 'Update PO' : 'Save Purchase Order'}
              </button>
            </div>
          </div>
        </form>
      </ModalDrawer>
    </div>
  );
};
