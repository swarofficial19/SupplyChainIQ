import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Eye,
  Plus,
  Search,
  Split,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type {
  CustomerOrder,
  CustomerOrderItem,
  CustomerOrderStatus,
  OrderPriority,
} from '../../types/supplyChain';
import { computeOrderRisk } from '../../utils/calculations';
import { addDaysISO, formatDateShort, formatINR } from '../../utils/formatters';
import { DEMO_TODAY } from '../../data/seedData';
import {
  EmptyState,
  ModalDrawer,
  SectionHeader,
  StatusIndicator,
} from '../ui/SharedUI';

const ORDER_STATUSES: CustomerOrderStatus[] = [
  'New',
  'Processing',
  'Ready for Dispatch',
  'Shipped',
  'Delivered',
  'Delayed',
  'Cancelled',
];

function orderStatusTone(
  status: CustomerOrderStatus
): 'healthy' | 'warning' | 'critical' | 'info' | 'neutral' {
  switch (status) {
    case 'Delivered':
    case 'Ready for Dispatch':
      return 'healthy';
    case 'Delayed':
    case 'Cancelled':
      return 'critical';
    case 'Shipped':
    case 'Processing':
      return 'info';
    default:
      return 'neutral';
  }
}

export const CustomerOrdersModule: React.FC = () => {
  const {
    state,
    focusedEntityId,
    clearFocusedEntity,
    createCustomerOrder,
    updateCustomerOrder,
    updateCustomerOrderStatus,
    showToast,
  } = useSupplyChain();

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'Safe' | 'At Risk' | 'Critical'>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // New Order Form
  const [customerName, setCustomerName] = useState('');
  const [customerCity, setCustomerCity] = useState('Mumbai');
  const [priority, setPriority] = useState<OrderPriority>('High');
  const [requiredDeliveryDate, setRequiredDeliveryDate] = useState(addDaysISO(DEMO_TODAY, 4));
  const [orderItems, setOrderItems] = useState<CustomerOrderItem[]>([]);

  useEffect(() => {
    if (focusedEntityId) {
      const found = state.customerOrders.find((o) => o.id === focusedEntityId);
      if (found) {
        setSelectedOrder(found);
        clearFocusedEntity();
      }
    }
  }, [focusedEntityId, state.customerOrders, clearFocusedEntity]);

  const enrichedOrders = useMemo(() => {
    return state.customerOrders.map((order) => ({
      order,
      assessment: computeOrderRisk(order, state.products, state.shipments),
    }));
  }, [state.customerOrders, state.products, state.shipments]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedOrders.filter(({ order, assessment }) => {
      if (riskFilter !== 'ALL' && assessment.riskLevel !== riskFilter) return false;
      if (q) {
        return (
          order.id.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.customerCity.toLowerCase().includes(q) ||
          order.items.some((i) => i.productName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [enrichedOrders, riskFilter, search]);

  const openNewOrder = () => {
    const prod = state.products[0];
    setCustomerName('');
    setCustomerCity('Mumbai');
    setPriority('High');
    setRequiredDeliveryDate(addDaysISO(DEMO_TODAY, 4));
    setOrderItems(
      prod
        ? [
            {
              productId: prod.id,
              productName: prod.name,
              quantity: 10,
              unitPrice: prod.sellingPrice,
            },
          ]
        : []
    );
    setCreateOpen(true);
  };

  const handleSaveOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || orderItems.length === 0) return;
    createCustomerOrder({
      customerName: customerName.trim(),
      customerCity,
      priority,
      status: 'New',
      requiredDeliveryDate,
      items: orderItems,
    });
    setCreateOpen(false);
  };

  const riskCounts = useMemo(() => {
    return {
      Critical: enrichedOrders.filter((e) => e.assessment.riskLevel === 'Critical').length,
      'At Risk': enrichedOrders.filter((e) => e.assessment.riskLevel === 'At Risk').length,
      Safe: enrichedOrders.filter((e) => e.assessment.riskLevel === 'Safe').length,
    };
  }, [enrichedOrders]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Customer Order Intelligence"
        subtitle="Real-time fulfillment risk detection cross-referencing available stock, reservations, and inbound delays."
        actions={
          <button
            type="button"
            onClick={openNewOrder}
            className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Customer Order
          </button>
        }
      />

      {/* Risk Filter Segmented Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-full glass-pill-bar">
          {(['ALL', 'Critical', 'At Risk', 'Safe'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setRiskFilter(lvl)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap ${
                riskFilter === lvl
                  ? 'pill-tab-active text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {lvl === 'ALL' ? `All Orders (${enrichedOrders.length})` : `${lvl} (${riskCounts[lvl]})`}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, city..."
            className="w-full glass-surface rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
          />
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState
          title="No customer orders match your filters"
          description="Try resetting the risk filter or create a new customer order."
          actionLabel="Show All Orders"
          onAction={() => {
            setRiskFilter('ALL');
            setSearch('');
          }}
        />
      ) : (
        <div className="glass-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#948FA6]">
                  <th className="py-3 px-4 font-medium">Order ID</th>
                  <th className="py-3 px-3 font-medium">Customer</th>
                  <th className="py-3 px-3 font-medium">Line Items</th>
                  <th className="py-3 px-3 font-medium text-right">Order Value</th>
                  <th className="py-3 px-3 font-medium">Due Date</th>
                  <th className="py-3 px-3 font-medium">Priority</th>
                  <th className="py-3 px-3 font-medium">Fulfillment</th>
                  <th className="py-3 px-3 font-medium">Risk Signal</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredOrders.map(({ order, assessment }) => (
                  <tr key={order.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-white">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="hover:text-[#A78BFA] transition-colors"
                      >
                        {order.id}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-white">{order.customerName}</div>
                      <div className="text-[11px] text-[#948FA6]">{order.customerCity}</div>
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF] max-w-[210px] truncate">
                      {order.items.map((i) => `${i.productName} (${i.quantity})`).join(', ')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                      {formatINR(assessment.orderValue)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#9CA3AF]">
                      {formatDateShort(order.requiredDeliveryDate)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`font-medium ${
                          order.priority === 'Critical'
                            ? 'text-[#F87171]'
                            : order.priority === 'High'
                            ? 'text-[#F59E0B]'
                            : 'text-[#9CA3AF]'
                        }`}
                      >
                        {order.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <StatusIndicator label={order.status} tone={orderStatusTone(order.status)} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusIndicator
                        label={assessment.riskLevel}
                        tone={
                          assessment.riskLevel === 'Critical'
                            ? 'critical'
                            : assessment.riskLevel === 'At Risk'
                            ? 'warning'
                            : 'healthy'
                        }
                      />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 text-[#948FA6] hover:text-[#A78BFA] hover:bg-white/[0.06] rounded-lg transition-colors"
                          title="View order risk & mitigation"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {order.priority !== 'Critical' &&
                          !['Delivered', 'Cancelled', 'Shipped'].includes(order.status) && (
                            <button
                              type="button"
                              onClick={() => updateCustomerOrder(order.id, { priority: 'Critical' })}
                              className="p-1.5 text-[#948FA6] hover:text-[#F59E0B] hover:bg-white/[0.06] rounded-lg transition-colors"
                              title="Escalate to Critical priority"
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail & Mitigation Drawer */}
      <ModalDrawer
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.id ?? ''} — ${selectedOrder?.customerName ?? ''}`}
        subtitle={
          selectedOrder
            ? `${selectedOrder.customerCity} · Ordered ${selectedOrder.orderDate} · Due ${selectedOrder.requiredDeliveryDate}`
            : ''
        }
        wide
      >
        {selectedOrder && (() => {
          const live =
            state.customerOrders.find((o) => o.id === selectedOrder.id) ?? selectedOrder;
          const assessment = computeOrderRisk(live, state.products, state.shipments);
          return (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                <div className="space-y-1">
                  <StatusIndicator
                    label={`Risk Level: ${assessment.riskLevel}`}
                    tone={
                      assessment.riskLevel === 'Critical'
                        ? 'critical'
                        : assessment.riskLevel === 'At Risk'
                        ? 'warning'
                        : 'healthy'
                    }
                  />
                  <div className="text-[#9CA3AF]">{assessment.reason}</div>
                </div>
                <select
                  value={live.status}
                  onChange={(e) =>
                    updateCustomerOrderStatus(live.id, e.target.value as CustomerOrderStatus)
                  }
                  className="bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-violet-400/60"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st} className="bg-[#120A20]">{st}</option>
                  ))}
                </select>
              </div>

              <div className="p-4 bg-violet-500/[0.08] border border-violet-400/30 rounded-xl space-y-2.5">
                <div className="font-semibold text-[#A78BFA]">Recommended Fulfillment Action</div>
                <p className="text-[#9CA3AF]">{assessment.recommendation}</p>
                {assessment.riskLevel !== 'Safe' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        updateCustomerOrder(live.id, {
                          status: 'Ready for Dispatch',
                          notes: 'Split fulfillment approved: dispatching available stock first.',
                        });
                        showToast(`Split fulfillment triggered for ${live.id}`);
                      }}
                      className="px-3.5 py-1.5 btn-primary-gradient font-medium rounded-full inline-flex items-center gap-1.5"
                    >
                      <Split className="w-3.5 h-3.5" />
                      Approve Split Fulfillment
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateCustomerOrder(live.id, {
                          requiredDeliveryDate: addDaysISO(live.requiredDeliveryDate, 3),
                          notes: 'Adjusted customer delivery ETA by +3 days.',
                        });
                      }}
                      className="px-3.5 py-1.5 glass-pill-bar hover:border-violet-400/40 text-white rounded-full transition-colors"
                    >
                      Adjust Delivery Date (+3d)
                    </button>
                  </div>
                )}
              </div>

              <div className="border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-white/[0.03] text-[#948FA6] border-b border-white/[0.08]">
                      <th className="py-2.5 px-3 font-medium">Product</th>
                      <th className="py-2.5 px-3 text-right font-medium">Qty</th>
                      <th className="py-2.5 px-3 text-right font-medium">Stock Available</th>
                      <th className="py-2.5 px-3 text-right font-medium">Line Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {live.items.map((item) => {
                      const p = state.products.find((pr) => pr.id === item.productId);
                      return (
                        <tr key={item.productId}>
                          <td className="py-2.5 px-3 text-white font-medium">{item.productName}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">{item.quantity}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                            {p?.availableQty ?? 0}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white">
                            {formatINR(item.quantity * item.unitPrice)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </ModalDrawer>

      {/* Create Customer Order Modal */}
      <ModalDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Customer Order"
        subtitle="Automatically reserves inventory and evaluates fulfillment risk."
      >
        <form onSubmit={handleSaveOrder} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Customer / Account Name</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Croma Retail West"
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">City</label>
              <input
                type="text"
                required
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as OrderPriority)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                <option value="Critical" className="bg-[#120A20]">Critical</option>
                <option value="High" className="bg-[#120A20]">High</option>
                <option value="Standard" className="bg-[#120A20]">Standard</option>
              </select>
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Required Delivery Date</label>
              <input
                type="date"
                value={requiredDeliveryDate}
                onChange={(e) => setRequiredDeliveryDate(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-white font-medium">Products</label>
              <button
                type="button"
                onClick={() => {
                  const p = state.products[1] ?? state.products[0];
                  if (p)
                    setOrderItems((prev) => [
                      ...prev,
                      {
                        productId: p.id,
                        productName: p.name,
                        quantity: 10,
                        unitPrice: p.sellingPrice,
                      },
                    ]);
                }}
                className="text-[#A78BFA] hover:text-white transition-colors"
              >
                + Add Product
              </button>
            </div>
            {orderItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <select
                  value={item.productId}
                  onChange={(e) => {
                    const p = state.products.find((pr) => pr.id === e.target.value);
                    if (!p) return;
                    setOrderItems((prev) =>
                      prev.map((li, i) =>
                        i === idx
                          ? {
                              productId: p.id,
                              productName: p.name,
                              quantity: li.quantity,
                              unitPrice: p.sellingPrice,
                            }
                          : li
                      )
                    );
                  }}
                  className="col-span-8 bg-white/[0.04] border border-white/[0.12] rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-violet-400/60"
                >
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#120A20]">
                      {p.name} (Avail: {p.availableQty})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) =>
                    setOrderItems((prev) =>
                      prev.map((li, i) =>
                        i === idx ? { ...li, quantity: Math.max(1, Number(e.target.value)) } : li
                      )
                    )
                  }
                  className="col-span-4 bg-white/[0.04] border border-white/[0.12] rounded-xl px-2.5 py-2 font-mono text-right text-white focus:outline-none focus:border-violet-400/60"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-[#9CA3AF] hover:text-white hover:bg-white/[0.06] rounded-full transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 btn-primary-gradient font-medium rounded-full"
            >
              Create Order
            </button>
          </div>
        </form>
      </ModalDrawer>
    </div>
  );
};
