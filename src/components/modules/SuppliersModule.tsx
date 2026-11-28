import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Edit3,
  Plus,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ProductCategory, Supplier } from '../../types/supplyChain';
import {
  computeDaysOfCover,
  computeSupplierOverallScore,
} from '../../utils/calculations';
import { addDaysISO, formatINR } from '../../utils/formatters';
import { DEMO_TODAY } from '../../data/seedData';
import {
  ModalDrawer,
  SectionHeader,
  StatusIndicator,
} from '../ui/SharedUI';

const CATEGORIES: ProductCategory[] = [
  'Electronics',
  'Accessories',
  'Components',
  'Networking',
  'Storage',
];

export const SuppliersModule: React.FC = () => {
  const {
    state,
    focusedEntityId,
    clearFocusedEntity,
    addSupplier,
    updateSupplier,
    createPurchaseOrder,
    navigateTo,
  } = useSupplyChain();

  const [search, setSearch] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [compareProductId, setCompareProductId] = useState<string>(
    state.products[0]?.id ?? 'PRD-101'
  );
  const [compareQty, setCompareQty] = useState<number>(100);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const [formState, setFormState] = useState({
    name: '',
    contactName: '',
    email: '',
    phone: '',
    location: '',
    avgLeadTimeDays: 5,
    reliabilityScore: 90,
    qualityScore: 90,
    priceCompetitivenessScore: 85,
    capacityTier: 'Moderate' as Supplier['capacityTier'],
    paymentTerms: 'Net 30',
    priceMultiplier: 1.0,
  });

  useEffect(() => {
    if (focusedEntityId) {
      const found = state.suppliers.find((s) => s.id === focusedEntityId);
      if (found) {
        setSelectedSupplier(found);
        clearFocusedEntity();
      }
    }
  }, [focusedEntityId, state.suppliers, clearFocusedEntity]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.suppliers.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q) ||
        s.categories.some((c) => c.toLowerCase().includes(q))
    );
  }, [state.suppliers, search]);

  const compareProduct =
    state.products.find((p) => p.id === compareProductId) ?? state.products[0];

  const comparisonRows = useMemo(() => {
    if (!compareProduct) return [];
    const primarySup = state.suppliers.find((s) => s.id === compareProduct.supplierId);
    const baseMult = primarySup?.priceMultiplier ?? 1;
    const daysCover = computeDaysOfCover(compareProduct);
    const isUrgent = daysCover <= compareProduct.leadTimeDays + 2;

    const candidateSuppliers = state.suppliers.filter(
      (s) =>
        s.id === compareProduct.supplierId ||
        compareProduct.alternateSupplierIds.includes(s.id) ||
        s.categories.includes(compareProduct.category)
    );

    const rows = candidateSuppliers.map((sup) => {
      const unitPrice = Math.round(compareProduct.unitCost * (sup.priceMultiplier / baseMult));
      const totalProcurementCost = unitPrice * compareQty + (sup.avgLeadTimeDays <= 4 ? 5200 : 3800);
      const overallScore = computeSupplierOverallScore(sup);
      // Urgency-aware decision score: penalize slow/unreliable suppliers when cover is critical
      const urgencyAdjustedScore = isUrgent
        ? overallScore - sup.avgLeadTimeDays * 4 + (sup.reliabilityScore - 80) * 0.6
        : overallScore - (unitPrice / Math.max(1, compareProduct.unitCost)) * 10;

      return {
        supplier: sup,
        isPrimary: sup.id === compareProduct.supplierId,
        unitPrice,
        totalProcurementCost,
        overallScore,
        urgencyAdjustedScore,
        isUrgent,
      };
    });

    return rows.sort((a, b) => b.urgencyAdjustedScore - a.urgencyAdjustedScore);
  }, [compareProduct, compareQty, state.suppliers]);

  const openCreateSupplier = () => {
    setEditingSupplier(null);
    setFormState({
      name: '',
      contactName: '',
      email: '',
      phone: '',
      location: '',
      avgLeadTimeDays: 5,
      reliabilityScore: 90,
      qualityScore: 92,
      priceCompetitivenessScore: 84,
      capacityTier: 'Moderate',
      paymentTerms: 'Net 30',
      priceMultiplier: 1.0,
    });
    setFormOpen(true);
  };

  const openEditSupplier = (s: Supplier) => {
    setEditingSupplier(s);
    setFormState({
      name: s.name,
      contactName: s.contactName,
      email: s.email,
      phone: s.phone,
      location: s.location,
      avgLeadTimeDays: s.avgLeadTimeDays,
      reliabilityScore: s.reliabilityScore,
      qualityScore: s.qualityScore,
      priceCompetitivenessScore: s.priceCompetitivenessScore,
      capacityTier: s.capacityTier,
      paymentTerms: s.paymentTerms,
      priceMultiplier: s.priceMultiplier,
    });
    setFormOpen(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    if (editingSupplier) {
      updateSupplier(editingSupplier.id, formState);
    } else {
      addSupplier({
        ...formState,
        categories: [CATEGORIES[0], CATEGORIES[1]],
        totalPurchaseValue: 0,
        totalOrdersCount: 0,
        delayedOrdersCount: 0,
      });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Supplier Intelligence & Comparison"
        subtitle="Calculated vendor scorecards, delay tracking, and urgency-aware supplier selection."
        actions={
          <button
            type="button"
            onClick={openCreateSupplier}
            className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Supplier
          </button>
        }
      />

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="w-3.5 h-3.5 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search suppliers by name, city, category..."
          className="w-full glass-surface rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
        />
      </div>

      {/* Supplier Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredSuppliers.map((sup) => {
          const overall = computeSupplierOverallScore(sup);
          const delayRate =
            sup.totalOrdersCount > 0
              ? ((sup.delayedOrdersCount / sup.totalOrdersCount) * 100).toFixed(0)
              : '0';

          return (
            <div
              key={sup.id}
              style={{
                backgroundImage:
                  overall >= 88
                    ? 'radial-gradient(circle at 0% 0%, rgba(45, 212, 191, 0.16), transparent 55%)'
                    : overall < 75
                    ? 'radial-gradient(circle at 0% 0%, rgba(236, 72, 153, 0.18), transparent 55%)'
                    : 'radial-gradient(circle at 0% 0%, rgba(139, 92, 246, 0.16), transparent 55%)',
              }}
              className="glass-surface glass-surface-interactive rounded-2xl p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedSupplier(sup)}
                      className="text-sm font-semibold text-white hover:text-[#A78BFA] text-left transition-colors"
                    >
                      {sup.name}
                    </button>
                    <div className="text-[11px] text-[#948FA6] mt-0.5">
                      {sup.location} · {sup.paymentTerms}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div
                      className={`text-lg font-semibold tabular-nums ${
                        overall >= 88
                          ? 'text-[#34D399]'
                          : overall >= 76
                          ? 'text-[#2DD4BF]'
                          : 'text-[#F87171]'
                      }`}
                    >
                      {overall}
                    </div>
                    <div className="text-[10px] text-[#948FA6]">Score</div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 mt-4 pt-3 border-t border-white/[0.08] text-center font-mono text-xs tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#948FA6]">Reliab.</div>
                    <div className={sup.reliabilityScore < 75 ? 'text-[#F87171] font-semibold' : 'text-white'}>
                      {sup.reliabilityScore}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#948FA6]">Quality</div>
                    <div className="text-white">{sup.qualityScore}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#948FA6]">Lead</div>
                    <div className="text-white">{sup.avgLeadTimeDays}d</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#948FA6]">Price Idx</div>
                    <div className="text-white">{sup.priceCompetitivenessScore}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.08] text-xs">
                <div className="text-[#948FA6]">
                  <span className="font-mono text-white tabular-nums">{formatINR(sup.totalPurchaseValue, true)}</span>
                  <span className="mx-1.5 text-white/20">·</span>
                  <span className={Number(delayRate) > 20 ? 'text-[#F87171]' : 'text-[#948FA6]'}>
                    {sup.delayedOrdersCount} delays ({delayRate}%)
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditSupplier(sup)}
                    className="p-1.5 text-[#948FA6] hover:text-[#F59E0B] hover:bg-white/[0.06] rounded-lg transition-colors"
                    title="Edit supplier"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSupplier(sup)}
                    className="px-2.5 py-1 text-[11px] font-medium text-[#A78BFA] hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
                  >
                    Scorecard
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Multi-Supplier Comparison Matrix */}
      {compareProduct && (
        <section className="glass-surface rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <div>
              <h2 className="text-sm font-bold text-white">
                Urgency-Aware Supplier Comparison
              </h2>
              <p className="text-xs text-[#948FA6] mt-0.5">
                Evaluates total landed cost, lead time, reliability, and current SKU urgency before recommending a vendor.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={compareProductId}
                onChange={(e) => setCompareProductId(e.target.value)}
                aria-label="Select product to compare suppliers"
                className="bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-violet-400/60"
              >
                {state.products.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#120A20]">
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={10}
                step={10}
                value={compareQty}
                onChange={(e) => setCompareQty(Math.max(1, Number(e.target.value)))}
                aria-label="Order quantity for comparison"
                className="w-24 bg-white/[0.04] border border-white/[0.12] rounded-xl px-2.5 py-1.5 font-mono text-right text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          {comparisonRows[0] && (
            <div className="p-3.5 bg-violet-500/[0.08] border border-violet-400/30 rounded-xl flex items-start gap-2.5 text-xs">
              <Award className="w-4 h-4 text-[#A78BFA] shrink-0 mt-0.5" />
              <div className="text-[#9CA3AF]">
                <span className="font-semibold text-white">
                  Recommended: {comparisonRows[0].supplier.name}
                </span>{' '}
                — {comparisonRows[0].isUrgent
                  ? `Because ${compareProduct.name} has only ${computeDaysOfCover(compareProduct)} days of cover, speed (${comparisonRows[0].supplier.avgLeadTimeDays}d lead time) and reliability (${comparisonRows[0].supplier.reliabilityScore}%) outweigh lowest unit cost.`
                  : `Offers optimal balance of ${comparisonRows[0].overallScore}/100 scorecard and ${formatINR(comparisonRows[0].totalProcurementCost)} total procurement cost for ${compareQty} units.`}
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#948FA6]">
                  <th className="py-2.5 pr-4 font-medium">Supplier</th>
                  <th className="py-2.5 px-3 font-medium text-right">Unit Price</th>
                  <th className="py-2.5 px-3 font-medium text-right">Lead Time</th>
                  <th className="py-2.5 px-3 font-medium text-right">Reliability</th>
                  <th className="py-2.5 px-3 font-medium text-right">Quality</th>
                  <th className="py-2.5 px-3 font-medium">Capacity</th>
                  <th className="py-2.5 px-3 font-medium text-right">Est. Total Cost</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {comparisonRows.map((row, index) => (
                  <tr key={row.supplier.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-2.5 pr-4">
                      <div className="font-medium text-white">
                        {row.supplier.name}
                        {index === 0 && (
                          <span className="ml-2 text-[11px] text-[#34D399] font-normal">
                            · Best Fit
                          </span>
                        )}
                        {row.isPrimary && (
                          <span className="ml-2 text-[11px] text-[#2DD4BF] font-normal">
                            · Primary
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#948FA6]">{row.supplier.location}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white">
                      {formatINR(row.unitPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                      {row.supplier.avgLeadTimeDays}d
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <span className={row.supplier.reliabilityScore < 75 ? 'text-[#F87171]' : 'text-[#34D399]'}>
                        {row.supplier.reliabilityScore}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                      {row.supplier.qualityScore}%
                    </td>
                    <td className="py-2.5 px-3 text-[#9CA3AF]">{row.supplier.capacityTier}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-white">
                      {formatINR(row.totalProcurementCost)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          createPurchaseOrder({
                            supplierId: row.supplier.id,
                            warehouse: compareProduct.warehouse,
                            status: 'Submitted',
                            expectedDeliveryDate: addDaysISO(DEMO_TODAY, row.supplier.avgLeadTimeDays),
                            items: [
                              {
                                productId: compareProduct.id,
                                sku: compareProduct.sku,
                                productName: compareProduct.name,
                                quantity: compareQty,
                                receivedQuantity: 0,
                                unitCost: row.unitPrice,
                              },
                            ],
                            shippingCost: row.supplier.avgLeadTimeDays <= 4 ? 5200 : 3800,
                            notes: `Selected via Supplier Comparison (${compareProduct.sku}).`,
                          });
                          navigateTo('purchase-orders');
                        }}
                        className="px-3 py-1.5 text-[11px] font-medium bg-violet-500/20 hover:bg-violet-500/30 text-[#A78BFA] hover:text-white border border-violet-400/35 rounded-full inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        Order
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Supplier Detail Scorecard Drawer */}
      <ModalDrawer
        open={Boolean(selectedSupplier)}
        onClose={() => setSelectedSupplier(null)}
        title={selectedSupplier?.name ?? ''}
        subtitle={selectedSupplier ? `${selectedSupplier.id} · ${selectedSupplier.location}` : ''}
        wide
      >
        {selectedSupplier && (() => {
          const suppliedProducts = state.products.filter((p) => p.supplierId === selectedSupplier.id);
          const supplierPOs = state.purchaseOrders.filter((po) => po.supplierId === selectedSupplier.id);
          return (
            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Overall Score</div>
                  <div className="font-mono text-lg font-semibold text-[#2DD4BF] mt-0.5 tabular-nums">
                    {computeSupplierOverallScore(selectedSupplier)} / 100
                  </div>
                </div>
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Delivery Reliability</div>
                  <div className="font-mono text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {selectedSupplier.reliabilityScore}%
                  </div>
                </div>
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Delayed Orders</div>
                  <div className="font-mono text-lg font-semibold text-[#F87171] mt-0.5 tabular-nums">
                    {selectedSupplier.delayedOrdersCount} / {selectedSupplier.totalOrdersCount}
                  </div>
                </div>
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Total Spend</div>
                  <div className="font-mono text-lg font-semibold text-white mt-0.5 tabular-nums">
                    {formatINR(selectedSupplier.totalPurchaseValue, true)}
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl space-y-1.5">
                <div className="text-white font-medium">
                  Contact: {selectedSupplier.contactName} ({selectedSupplier.email} · {selectedSupplier.phone})
                </div>
                {selectedSupplier.lastDelayReason && (
                  <StatusIndicator label={`Delay history: ${selectedSupplier.lastDelayReason}`} tone="warning" />
                )}
              </div>

              <div>
                <h4 className="font-semibold text-white mb-2">
                  Primary Products Supplied ({suppliedProducts.length})
                </h4>
                <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
                  {suppliedProducts.map((p) => (
                    <div key={p.id} className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-white">{p.name} ({p.sku})</span>
                      <span className="font-mono text-[#948FA6]">{formatINR(p.unitCost)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-white mb-2">
                  Recent Purchase Orders ({supplierPOs.length})
                </h4>
                <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
                  {supplierPOs.map((po) => (
                    <div key={po.id} className="px-3.5 py-2.5 flex justify-between">
                      <span className="font-mono text-white">{po.id} · {po.orderDate}</span>
                      <span className="text-[#2DD4BF]">{po.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}
      </ModalDrawer>

      {/* Add / Edit Supplier Modal */}
      <ModalDrawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : 'Add Supplier'}
      >
        <form onSubmit={handleSaveSupplier} className="space-y-3 text-xs">
          <div>
            <label className="block text-[#948FA6] mb-1.5">Supplier Name</label>
            <input
              type="text"
              required
              value={formState.name}
              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
              className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Contact Person</label>
              <input
                type="text"
                required
                value={formState.contactName}
                onChange={(e) => setFormState({ ...formState, contactName: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Location</label>
              <input
                type="text"
                required
                value={formState.location}
                onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Email</label>
              <input
                type="email"
                required
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Phone</label>
              <input
                type="text"
                required
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Lead Time (d)</label>
              <input
                type="number"
                min={1}
                value={formState.avgLeadTimeDays}
                onChange={(e) => setFormState({ ...formState, avgLeadTimeDays: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Reliability (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={formState.reliabilityScore}
                onChange={(e) => setFormState({ ...formState, reliabilityScore: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Quality (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={formState.qualityScore}
                onChange={(e) => setFormState({ ...formState, qualityScore: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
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
              {editingSupplier ? 'Save Supplier' : 'Add Supplier'}
            </button>
          </div>
        </form>
      </ModalDrawer>
    </div>
  );
};
