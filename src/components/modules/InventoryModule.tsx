import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type {
  Product,
  ProductCategory,
  StockMovementType,
  StockStatus,
  WarehouseName,
} from '../../types/supplyChain';
import { computeDaysOfCover, computeStockStatus } from '../../utils/calculations';
import { formatINR, formatNumber } from '../../utils/formatters';
import {
  EmptyState,
  ModalDrawer,
  SectionHeader,
  StatusIndicator,
  stockStatusToTone,
} from '../ui/SharedUI';

const CATEGORIES: ProductCategory[] = [
  'Electronics',
  'Accessories',
  'Components',
  'Networking',
  'Storage',
];

const WAREHOUSES: WarehouseName[] = [
  'Mumbai West Hub',
  'Bengaluru Tech Depot',
  'Delhi NCR Fulfillment',
];

const PAGE_SIZE = 10;

export const InventoryModule: React.FC<{
  mode: 'products' | 'stock-levels' | 'stock-movement';
}> = ({ mode }) => {
  const {
    state,
    focusedEntityId,
    clearFocusedEntity,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    navigateTo,
    createPurchaseOrder,
  } = useSupplyChain();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<'name' | 'stock' | 'demand' | 'value'>('stock');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [adjustModalProduct, setAdjustModalProduct] = useState<Product | null>(null);

  // Adjustment Form State
  const [adjType, setAdjType] = useState<StockMovementType>('Manual Increase');
  const [adjQty, setAdjQty] = useState<number>(10);
  const [adjReason, setAdjReason] = useState('');

  // Product Form State
  const [formState, setFormState] = useState({
    sku: '',
    name: '',
    description: '',
    category: 'Electronics' as ProductCategory,
    unit: 'Units',
    warehouse: 'Mumbai West Hub' as WarehouseName,
    availableQty: 50,
    reservedQty: 0,
    reorderPoint: 40,
    safetyStock: 20,
    unitCost: 1200,
    sellingPrice: 2199,
    supplierId: state.suppliers[0]?.id ?? 'SUP-01',
    avgDailyDemand: 5,
    leadTimeDays: 5,
  });

  useEffect(() => {
    if (focusedEntityId && (mode === 'products' || mode === 'stock-levels')) {
      const found = state.products.find((p) => p.id === focusedEntityId);
      if (found) {
        setSelectedProduct(found);
        clearFocusedEntity();
      }
    }
  }, [focusedEntityId, mode, state.products, clearFocusedEntity]);

  const enrichedProducts = useMemo(() => {
    return state.products.map((p) => ({
      product: p,
      status: computeStockStatus(p, state.settings),
      daysCover: computeDaysOfCover(p),
      inventoryValue: p.availableQty * p.unitCost,
      supplierName: state.suppliers.find((s) => s.id === p.supplierId)?.name ?? p.supplierId,
    }));
  }, [state.products, state.suppliers, state.settings]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedProducts
      .filter(({ product, status }) => {
        if (categoryFilter !== 'ALL' && product.category !== categoryFilter) return false;
        if (warehouseFilter !== 'ALL' && product.warehouse !== warehouseFilter) return false;
        if (statusFilter !== 'ALL' && status !== statusFilter) return false;
        if (q) {
          return (
            product.name.toLowerCase().includes(q) ||
            product.sku.toLowerCase().includes(q) ||
            product.id.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'name') cmp = a.product.name.localeCompare(b.product.name);
        else if (sortField === 'stock') cmp = a.product.availableQty - b.product.availableQty;
        else if (sortField === 'demand') cmp = a.product.avgDailyDemand - b.product.avgDailyDemand;
        else if (sortField === 'value') cmp = a.inventoryValue - b.inventoryValue;
        return sortAsc ? cmp : -cmp;
      });
  }, [enrichedProducts, search, categoryFilter, warehouseFilter, statusFilter, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, warehouseFilter, statusFilter]);

  const openNewProductModal = () => {
    setEditingProduct(null);
    setFormState({
      sku: `SKU-${Math.floor(1000 + Math.random() * 8999)}`,
      name: '',
      description: '',
      category: 'Electronics',
      unit: 'Units',
      warehouse: 'Mumbai West Hub',
      availableQty: 50,
      reservedQty: 0,
      reorderPoint: 40,
      safetyStock: 20,
      unitCost: 1200,
      sellingPrice: 2199,
      supplierId: state.suppliers[0]?.id ?? 'SUP-01',
      avgDailyDemand: 5,
      leadTimeDays: 5,
    });
    setProductFormOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProduct(p);
    setFormState({
      sku: p.sku,
      name: p.name,
      description: p.description,
      category: p.category,
      unit: p.unit,
      warehouse: p.warehouse,
      availableQty: p.availableQty,
      reservedQty: p.reservedQty,
      reorderPoint: p.reorderPoint,
      safetyStock: p.safetyStock,
      unitCost: p.unitCost,
      sellingPrice: p.sellingPrice,
      supplierId: p.supplierId,
      avgDailyDemand: p.avgDailyDemand,
      leadTimeDays: p.leadTimeDays,
    });
    setProductFormOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.sku.trim()) return;

    if (editingProduct) {
      updateProduct(editingProduct.id, { ...formState });
      if (selectedProduct?.id === editingProduct.id) {
        setSelectedProduct({ ...editingProduct, ...formState });
      }
    } else {
      const baseDemand = Math.max(1, Math.round(formState.avgDailyDemand));
      const history = Array.from({ length: 14 }, () => baseDemand);
      addProduct({
        ...formState,
        alternateSupplierIds: state.suppliers
          .filter((s) => s.id !== formState.supplierId)
          .slice(0, 2)
          .map((s) => s.id),
        demandHistory: history,
      });
    }
    setProductFormOpen(false);
  };

  const handleApplyAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalProduct || adjQty <= 0) return;

    const isSubtraction =
      adjType === 'Manual Decrease' ||
      adjType === 'Damaged Write-Off' ||
      adjType === 'Outbound Dispatch';

    const delta = isSubtraction ? -Math.abs(adjQty) : Math.abs(adjQty);
    adjustStock({
      productId: adjustModalProduct.id,
      type: adjType,
      quantityDelta: delta,
      reason: adjReason.trim() || `${adjType} recorded via Inventory Control`,
    });

    if (selectedProduct?.id === adjustModalProduct.id) {
      setSelectedProduct({
        ...adjustModalProduct,
        availableQty: Math.max(0, adjustModalProduct.availableQty + delta),
      });
    }
    setAdjustModalProduct(null);
    setAdjReason('');
    setAdjQty(10);
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortAsc((v) => !v);
    else {
      setSortField(field);
      setSortAsc(field === 'name');
    }
  };

  // STOCK MOVEMENT LEDGER VIEW
  if (mode === 'stock-movement') {
    const filteredMovements = state.stockMovements.filter((m) => {
      if (warehouseFilter !== 'ALL' && m.warehouse !== warehouseFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.productName.toLowerCase().includes(q) ||
          m.sku.toLowerCase().includes(q) ||
          m.reason.toLowerCase().includes(q) ||
          m.type.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-6">
        <SectionHeader
          title="Stock Movement Ledger"
          subtitle="Audit trail of inbound GRN receipts, outbound customer dispatches, damaged write-offs, returns, and manual adjustments."
          actions={
            <button
              type="button"
              onClick={() => {
                if (state.products[0]) {
                  setAdjustModalProduct(state.products[0]);
                }
              }}
              className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full whitespace-nowrap shrink-0"
            >
              Record Stock Adjustment
            </button>
          }
        />

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, product, reason..."
              className="w-full glass-surface rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
            />
          </div>
          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            aria-label="Filter by warehouse"
            className="glass-surface rounded-full px-4 py-2 text-xs text-white focus:outline-none focus:border-violet-400/60"
          >
            <option value="ALL" className="bg-[#120A20]">All Warehouses</option>
            {WAREHOUSES.map((w) => (
              <option key={w} value={w} className="bg-[#120A20]">{w}</option>
            ))}
          </select>
        </div>

        <div className="glass-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#948FA6]">
                  <th className="py-3 px-4 font-medium">Movement ID</th>
                  <th className="py-3 px-4 font-medium">Product</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Warehouse</th>
                  <th className="py-3 px-4 font-medium text-right">Delta</th>
                  <th className="py-3 px-4 font-medium text-right">Prev → New</th>
                  <th className="py-3 px-4 font-medium">Reason / Ref</th>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredMovements.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 px-4 font-mono text-[#9CA3AF]">{m.id}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{m.productName}</div>
                      <div className="font-mono text-[11px] text-[#948FA6]">{m.sku}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusIndicator
                        label={m.type}
                        tone={
                          m.quantityDelta > 0
                            ? 'healthy'
                            : m.type === 'Damaged Write-Off'
                            ? 'critical'
                            : 'warning'
                        }
                      />
                    </td>
                    <td className="py-3 px-4 text-[#9CA3AF]">{m.warehouse}</td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                        m.quantityDelta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                      }`}
                    >
                      {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#9CA3AF]">
                      {m.previousQty} → {m.newQty}
                    </td>
                    <td className="py-3 px-4 text-[#9CA3AF] max-w-xs truncate">
                      {m.reason}
                      {m.referenceId && (
                        <span className="ml-1.5 font-mono text-[11px] text-[#2DD4BF]">
                          ({m.referenceId})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#948FA6] whitespace-nowrap">
                      {m.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Adjustment Modal */}
        <ModalDrawer
          open={Boolean(adjustModalProduct)}
          onClose={() => setAdjustModalProduct(null)}
          title="Record Stock Adjustment"
          subtitle="Updates shared inventory balance and creates an immutable movement entry."
        >
          {adjustModalProduct && (
            <form onSubmit={handleApplyAdjustment} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#948FA6] mb-1.5">Target Product</label>
                <select
                  value={adjustModalProduct.id}
                  onChange={(e) => {
                    const found = state.products.find((p) => p.id === e.target.value);
                    if (found) setAdjustModalProduct(found);
                  }}
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
                >
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#120A20]">
                      {p.name} ({p.sku}) — Current: {p.availableQty}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#948FA6] mb-1.5">Adjustment Type</label>
                  <select
                    value={adjType}
                    onChange={(e) => setAdjType(e.target.value as StockMovementType)}
                    className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
                  >
                    <option value="Manual Increase" className="bg-[#120A20]">Manual Increase</option>
                    <option value="Manual Decrease" className="bg-[#120A20]">Manual Decrease</option>
                    <option value="Damaged Write-Off" className="bg-[#120A20]">Damaged Goods Write-Off</option>
                    <option value="Customer Return" className="bg-[#120A20]">Customer Returned Goods</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#948FA6] mb-1.5">Quantity ({adjustModalProduct.unit})</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={adjQty}
                    onChange={(e) => setAdjQty(Number(e.target.value))}
                    className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#948FA6] mb-1.5">Reason / Audit Note</label>
                <input
                  type="text"
                  required
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="e.g., Cycle count reconciliation or transit carton damage"
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalProduct(null)}
                  className="px-4 py-2 text-[#9CA3AF] hover:text-white hover:bg-white/[0.06] rounded-full transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 btn-primary-gradient font-medium rounded-full"
                >
                  Apply Adjustment
                </button>
              </div>
            </form>
          )}
        </ModalDrawer>
      </div>
    );
  }

  // STOCK LEVELS OR ALL PRODUCTS VIEW
  const statusCounts = useMemo(() => {
    const counts: Record<StockStatus, number> = {
      Healthy: 0,
      Watchlist: 0,
      Critical: 0,
      Overstock: 0,
      'Dead Stock': 0,
    };
    for (const item of enrichedProducts) {
      counts[item.status] += 1;
    }
    return counts;
  }, [enrichedProducts]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={mode === 'stock-levels' ? 'Stock Levels & Threshold Monitor' : 'Product Inventory Catalog'}
        subtitle={
          mode === 'stock-levels'
            ? 'Live warehouse coverage against reorder points, safety stock, and daily consumption velocity.'
            : 'Manage SKUs, stock balances, supplier assignments, pricing, and automated stock health status.'
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => navigateTo('forecasting')}
              className="px-3.5 py-2 text-xs font-medium glass-pill-bar hover:border-violet-400/40 text-white rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              Demand Forecast
            </button>
            <button
              type="button"
              onClick={openNewProductModal}
              className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          </>
        }
      />

      {/* Interactive Status Filter Strip */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-full glass-pill-bar w-fit">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap ${
            statusFilter === 'ALL'
              ? 'pill-tab-active text-white'
              : 'text-[#9CA3AF] hover:text-white'
          }`}
        >
          All ({enrichedProducts.length})
        </button>
        {(['Critical', 'Watchlist', 'Healthy', 'Overstock', 'Dead Stock'] as StockStatus[]).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap ${
                statusFilter === st
                  ? 'pill-tab-active text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {st} ({statusCounts[st]})
            </button>
          )
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-3.5 h-3.5 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or ID..."
            className="w-full glass-surface rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="glass-surface rounded-full px-4 py-2 text-xs text-white focus:outline-none focus:border-violet-400/60"
        >
          <option value="ALL" className="bg-[#120A20]">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="bg-[#120A20]">{c}</option>
          ))}
        </select>
        <select
          value={warehouseFilter}
          onChange={(e) => setWarehouseFilter(e.target.value)}
          aria-label="Filter by warehouse"
          className="glass-surface rounded-full px-4 py-2 text-xs text-white focus:outline-none focus:border-violet-400/60"
        >
          <option value="ALL" className="bg-[#120A20]">All Warehouses</option>
          {WAREHOUSES.map((w) => (
            <option key={w} value={w} className="bg-[#120A20]">{w}</option>
          ))}
        </select>
      </div>

      {/* Product Data Table */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          title="No matching products found"
          description="Try clearing your search or status filters, or add a new SKU to the catalog."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setCategoryFilter('ALL');
            setWarehouseFilter('ALL');
            setStatusFilter('ALL');
          }}
        />
      ) : (
        <div className="glass-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#948FA6]">
                  <th className="py-3 px-4 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Product <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 font-medium">SKU</th>
                  <th className="py-3 px-3 font-medium">Category</th>
                  <th className="py-3 px-3 font-medium text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('stock')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Stock (Avail / Res) <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 font-medium text-right">Reorder Pt</th>
                  <th className="py-3 px-3 font-medium text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('demand')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Daily Demand <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 font-medium">Supplier</th>
                  <th className="py-3 px-3 font-medium text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('value')}
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      Inv. Value <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {paginatedProducts.map(({ product, status, daysCover, inventoryValue, supplierName }) => (
                  <tr key={product.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="text-left font-medium text-white hover:text-[#A78BFA] transition-colors"
                      >
                        {product.name}
                      </button>
                      <div className="text-[11px] text-[#948FA6] mt-0.5">{product.warehouse}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#9CA3AF] whitespace-nowrap">
                      {product.sku}
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF] whitespace-nowrap">{product.category}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span className="text-white font-medium">{product.availableQty}</span>
                      <span className="text-[#948FA6]"> / {product.reservedQty}</span>
                      <div className="text-[10px] text-[#948FA6]">{daysCover}d cover</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                      {product.reorderPoint}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#9CA3AF]">
                      {product.avgDailyDemand.toFixed(1)}/d
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF] max-w-[160px] truncate">
                      {supplierName}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                      {formatINR(inventoryValue)}
                    </td>
                    <td className="py-3 px-3">
                      <StatusIndicator label={status} tone={stockStatusToTone(status)} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          title="View product details"
                          className="p-1.5 text-[#948FA6] hover:text-[#A78BFA] hover:bg-white/[0.06] rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdjustModalProduct(product)}
                          title="Adjust stock"
                          className="p-1.5 text-[#948FA6] hover:text-[#34D399] hover:bg-white/[0.06] rounded-lg transition-colors"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProductModal(product)}
                          title="Edit product"
                          className="p-1.5 text-[#948FA6] hover:text-[#F59E0B] hover:bg-white/[0.06] rounded-lg transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(product.id)}
                          title="Delete product"
                          className="p-1.5 text-[#948FA6] hover:text-[#F87171] hover:bg-white/[0.06] rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#948FA6]">
            <span className="font-mono tabular-nums">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredProducts.length)} of{' '}
              {filteredProducts.length} products
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 border border-white/[0.1] rounded-lg hover:bg-white/[0.06] text-white disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 font-mono tabular-nums text-white">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 border border-white/[0.1] rounded-lg hover:bg-white/[0.06] text-white disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail Drawer */}
      <ModalDrawer
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.name ?? ''}
        subtitle={selectedProduct ? `${selectedProduct.sku} · ${selectedProduct.id} · ${selectedProduct.warehouse}` : ''}
        wide
      >
        {selectedProduct && (() => {
          const liveProduct = state.products.find((p) => p.id === selectedProduct.id) ?? selectedProduct;
          const status = computeStockStatus(liveProduct, state.settings);
          const daysCover = computeDaysOfCover(liveProduct);
          const supplier = state.suppliers.find((s) => s.id === liveProduct.supplierId);
          const productMovements = state.stockMovements.filter((m) => m.productId === liveProduct.id);
          const marginPct = (
            ((liveProduct.sellingPrice - liveProduct.unitCost) / liveProduct.sellingPrice) *
            100
          ).toFixed(1);

          return (
            <div className="space-y-5 text-xs">
              <p className="text-[#9CA3AF] leading-relaxed">{liveProduct.description}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Available / Reserved</div>
                  <div className="font-mono text-base font-semibold text-white mt-1 tabular-nums">
                    {liveProduct.availableQty} / {liveProduct.reservedQty}
                  </div>
                </div>
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Reorder / Safety</div>
                  <div className="font-mono text-base font-semibold text-white mt-1 tabular-nums">
                    {liveProduct.reorderPoint} / {liveProduct.safetyStock}
                  </div>
                </div>
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Days Cover vs Lead</div>
                  <div className="font-mono text-base font-semibold text-white mt-1 tabular-nums">
                    {daysCover}d / {liveProduct.leadTimeDays}d
                  </div>
                </div>
                <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                  <div className="text-[#948FA6]">Cost / Sell ({marginPct}%)</div>
                  <div className="font-mono text-base font-semibold text-white mt-1 tabular-nums">
                    {formatINR(liveProduct.unitCost)} / {formatINR(liveProduct.sellingPrice)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-white/[0.08]">
                <div className="space-y-1">
                  <StatusIndicator label={`Status: ${status}`} tone={stockStatusToTone(status)} />
                  <div className="text-[#948FA6]">
                    Primary Supplier: <span className="text-white">{supplier?.name}</span> · Last updated {liveProduct.lastUpdated}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustModalProduct(liveProduct)}
                    className="px-3.5 py-2 glass-pill-bar hover:border-violet-400/40 text-white rounded-full transition-colors"
                  >
                    Adjust Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      createPurchaseOrder({
                        supplierId: liveProduct.supplierId,
                        warehouse: liveProduct.warehouse,
                        status: 'Draft',
                        expectedDeliveryDate: '2026-12-04',
                        items: [
                          {
                            productId: liveProduct.id,
                            sku: liveProduct.sku,
                            productName: liveProduct.name,
                            quantity: Math.max(50, liveProduct.reorderPoint),
                            receivedQuantity: 0,
                            unitCost: liveProduct.unitCost,
                          },
                        ],
                        shippingCost: 4200,
                        notes: `Replenishment draft from Product Detail (${liveProduct.sku}).`,
                      });
                      setSelectedProduct(null);
                      navigateTo('purchase-orders');
                    }}
                    className="px-4 py-2 btn-primary-gradient font-medium rounded-full"
                  >
                    Create Replenishment PO
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-white mb-2">Recent Stock History</h3>
                {productMovements.length === 0 ? (
                  <p className="text-[#948FA6]">No recent movement records logged for this SKU.</p>
                ) : (
                  <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-white/[0.02] rounded-xl overflow-hidden">
                    {productMovements.map((m) => (
                      <div key={m.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-white font-medium">{m.type}</div>
                          <div className="text-[11px] text-[#948FA6]">{m.reason}</div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className={m.quantityDelta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'}>
                            {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                          </div>
                          <div className="text-[10px] text-[#948FA6]">{m.timestamp}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </ModalDrawer>

      {/* Add / Edit Product Modal */}
      <ModalDrawer
        open={productFormOpen}
        onClose={() => setProductFormOpen(false)}
        title={editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add New Product'}
        subtitle="Changes immediately recalculate stock status, risk exposure, and financial valuations."
        wide
      >
        <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Product Name</label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">SKU</label>
              <input
                type="text"
                required
                value={formState.sku}
                onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#948FA6] mb-1.5">Description</label>
            <input
              type="text"
              value={formState.description}
              onChange={(e) => setFormState({ ...formState, description: e.target.value })}
              className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Category</label>
              <select
                value={formState.category}
                onChange={(e) => setFormState({ ...formState, category: e.target.value as ProductCategory })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-[#120A20]">{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Warehouse</label>
              <select
                value={formState.warehouse}
                onChange={(e) => setFormState({ ...formState, warehouse: e.target.value as WarehouseName })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                {WAREHOUSES.map((w) => (
                  <option key={w} value={w} className="bg-[#120A20]">{w}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Primary Supplier</label>
              <select
                value={formState.supplierId}
                onChange={(e) => setFormState({ ...formState, supplierId: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#120A20]">{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Available Qty</label>
              <input
                type="number"
                min={0}
                required
                value={formState.availableQty}
                onChange={(e) => setFormState({ ...formState, availableQty: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Reorder Point</label>
              <input
                type="number"
                min={0}
                required
                value={formState.reorderPoint}
                onChange={(e) => setFormState({ ...formState, reorderPoint: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Safety Stock</label>
              <input
                type="number"
                min={0}
                required
                value={formState.safetyStock}
                onChange={(e) => setFormState({ ...formState, safetyStock: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Daily Demand</label>
              <input
                type="number"
                min={0}
                step="0.1"
                required
                value={formState.avgDailyDemand}
                onChange={(e) => setFormState({ ...formState, avgDailyDemand: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Unit Cost (₹)</label>
              <input
                type="number"
                min={1}
                required
                value={formState.unitCost}
                onChange={(e) => setFormState({ ...formState, unitCost: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Selling Price (₹)</label>
              <input
                type="number"
                min={1}
                required
                value={formState.sellingPrice}
                onChange={(e) => setFormState({ ...formState, sellingPrice: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Lead Time (days)</label>
              <input
                type="number"
                min={1}
                required
                value={formState.leadTimeDays}
                onChange={(e) => setFormState({ ...formState, leadTimeDays: Number(e.target.value) })}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProductFormOpen(false)}
              className="px-4 py-2 text-[#9CA3AF] hover:text-white hover:bg-white/[0.06] rounded-full transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 btn-primary-gradient font-medium rounded-full"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </ModalDrawer>

      {/* Adjust Stock Modal */}
      <ModalDrawer
        open={Boolean(adjustModalProduct)}
        onClose={() => setAdjustModalProduct(null)}
        title={`Adjust Stock: ${adjustModalProduct?.name ?? ''}`}
        subtitle={adjustModalProduct ? `Current available: ${adjustModalProduct.availableQty} ${adjustModalProduct.unit}` : ''}
      >
        {adjustModalProduct && (
          <form onSubmit={handleApplyAdjustment} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#948FA6] mb-1.5">Adjustment Type</label>
                <select
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value as StockMovementType)}
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-400/60"
                >
                  <option value="Manual Increase" className="bg-[#120A20]">Manual Increase (+)</option>
                  <option value="Manual Decrease" className="bg-[#120A20]">Manual Decrease (-)</option>
                  <option value="Damaged Write-Off" className="bg-[#120A20]">Damaged Goods (-)</option>
                  <option value="Customer Return" className="bg-[#120A20]">Customer Return (+)</option>
                </select>
              </div>
              <div>
                <label className="block text-[#948FA6] mb-1.5">Quantity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={adjQty}
                  onChange={(e) => setAdjQty(Number(e.target.value))}
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-400/60"
                />
              </div>
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Reason / Audit Reference</label>
              <input
                type="text"
                required
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="e.g., Physical cycle count adjustment"
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3 py-2 text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustModalProduct(null)}
                className="px-4 py-2 text-[#9CA3AF] hover:text-white hover:bg-white/[0.06] rounded-full transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 btn-primary-gradient font-medium rounded-full"
              >
                Confirm Adjustment
              </button>
            </div>
          </form>
        )}
      </ModalDrawer>
    </div>
  );
};
