import React, { useMemo, useState } from 'react';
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
import { Download } from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import {
  computeDaysOfCover,
  computeOrderRisk,
  computeStockStatus,
  computeSupplierOverallScore,
} from '../../utils/calculations';
import { downloadCSV, formatINR } from '../../utils/formatters';
import { CHART_TOOLTIP_STYLE, GlassCard, SectionHeader } from '../ui/SharedUI';

type ReportCategory =
  | 'Inventory Performance'
  | 'Supplier Performance'
  | 'Procurement Performance'
  | 'Order Fulfillment'
  | 'Financial Performance'
  | 'Risk Performance';

const REPORT_CATEGORIES: ReportCategory[] = [
  'Inventory Performance',
  'Supplier Performance',
  'Procurement Performance',
  'Order Fulfillment',
  'Financial Performance',
  'Risk Performance',
];

interface ReportResult {
  headers: string[];
  rows: Array<Array<string | number>>;
  chart: Array<Record<string, string | number>>;
  bar1: { key: string; name: string; color: string };
  bar2: { key: string; name: string; color: string };
  kpis: Array<{ label: string; val: string }>;
}

export const ReportsModule: React.FC = () => {
  const { state, activeRisks, financialSummary, showToast } = useSupplyChain();
  const [category, setCategory] = useState<ReportCategory>('Inventory Performance');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');

  const scaleFactor = dateRange === '7d' ? 0.25 : dateRange === '30d' ? 1 : 3;

  const reportData = useMemo<ReportResult>(() => {
    switch (category) {
      case 'Inventory Performance': {
        const rows = state.products.map((p) => [
          p.sku,
          p.name,
          p.category,
          p.availableQty,
          p.reservedQty,
          computeDaysOfCover(p),
          computeStockStatus(p, state.settings),
          Math.round(p.availableQty * p.unitCost),
        ]);
        const chart = ['Electronics', 'Accessories', 'Components', 'Networking', 'Storage'].map((cat) => {
          const items = state.products.filter((p) => p.category === cat);
          return {
            name: cat,
            Units: items.reduce((s, i) => s + i.availableQty, 0),
            ValueK: Math.round(items.reduce((s, i) => s + i.availableQty * i.unitCost, 0) / 1000),
          };
        });
        return {
          headers: ['SKU', 'Product', 'Category', 'Available', 'Reserved', 'Cover (d)', 'Status', 'Stock Value (INR)'],
          rows,
          chart,
          bar1: { key: 'ValueK', name: 'Inventory Value (₹K)', color: '#8B5CF6' },
          bar2: { key: 'Units', name: 'Units On Hand', color: '#2DD4BF' },
          kpis: [
            { label: 'Total SKUs Tracked', val: String(state.products.length) },
            { label: 'Critical SKUs', val: String(state.products.filter((p) => computeStockStatus(p, state.settings) === 'Critical').length) },
            { label: 'Total Stock Value', val: formatINR(financialSummary.totalInventoryValue, true) },
          ],
        };
      }

      case 'Supplier Performance': {
        const rows = state.suppliers.map((s) => [
          s.id,
          s.name,
          s.location,
          computeSupplierOverallScore(s),
          `${s.reliabilityScore}%`,
          `${s.qualityScore}%`,
          `${s.avgLeadTimeDays}d`,
          s.delayedOrdersCount,
        ]);
        const chart = state.suppliers.map((s) => ({
          name: s.name.split(' ')[0],
          Score: computeSupplierOverallScore(s),
          Reliability: s.reliabilityScore,
        }));
        return {
          headers: ['ID', 'Supplier', 'Location', 'Overall Score', 'Reliability', 'Quality', 'Lead Time', 'Delays'],
          rows,
          chart,
          bar1: { key: 'Score', name: 'Overall Score', color: '#2DD4BF' },
          bar2: { key: 'Reliability', name: 'Reliability %', color: '#8B5CF6' },
          kpis: [
            { label: 'Active Vendors', val: String(state.suppliers.length) },
            { label: 'Top Score', val: `${Math.max(...state.suppliers.map(computeSupplierOverallScore))}/100` },
            { label: 'Total Delays Recorded', val: String(state.suppliers.reduce((s, v) => s + v.delayedOrdersCount, 0)) },
          ],
        };
      }

      case 'Procurement Performance': {
        const rows = state.purchaseOrders.map((po) => {
          const val = po.items.reduce((s, i) => s + i.quantity * i.unitCost, 0) + po.shippingCost;
          return [
            po.id,
            state.suppliers.find((s) => s.id === po.supplierId)?.name ?? po.supplierId,
            po.warehouse,
            po.status,
            po.orderDate,
            po.expectedDeliveryDate,
            Math.round(val),
          ];
        });
        const chart = state.purchaseOrders.map((po) => ({
          name: po.id.replace('PO-2026-', '#'),
          ValueK: Math.round((po.items.reduce((s, i) => s + i.quantity * i.unitCost, 0) + po.shippingCost) / 1000),
          FreightK: Math.round(po.shippingCost / 1000),
        }));
        return {
          headers: ['PO ID', 'Supplier', 'Warehouse', 'Status', 'Order Date', 'Expected', 'Total (INR)'],
          rows,
          chart,
          bar1: { key: 'ValueK', name: 'PO Value (₹K)', color: '#8B5CF6' },
          bar2: { key: 'FreightK', name: 'Freight (₹K)', color: '#F59E0B' },
          kpis: [
            { label: 'Total POs', val: String(state.purchaseOrders.length) },
            { label: 'Total Spend', val: formatINR(financialSummary.totalPoSpend, true) },
            { label: 'Logistics Cost', val: formatINR(financialSummary.logisticsExpenditure) },
          ],
        };
      }

      case 'Order Fulfillment': {
        const rows = state.customerOrders.map((o) => {
          const risk = computeOrderRisk(o, state.products, state.shipments);
          return [
            o.id,
            o.customerName,
            o.customerCity,
            o.priority,
            o.status,
            risk.riskLevel,
            Math.round(risk.orderValue),
          ];
        });
        const chart = ['Safe', 'At Risk', 'Critical'].map((lvl) => {
          const matching = state.customerOrders.filter(
            (o) => computeOrderRisk(o, state.products, state.shipments).riskLevel === lvl
          );
          return {
            name: lvl,
            Orders: matching.length,
            ValueK: Math.round(
              matching.reduce(
                (s, o) => s + o.items.reduce((a, i) => a + i.quantity * i.unitPrice, 0),
                0
              ) / 1000
            ),
          };
        });
        return {
          headers: ['Order ID', 'Customer', 'City', 'Priority', 'Status', 'Risk Signal', 'Value (INR)'],
          rows,
          chart,
          bar1: { key: 'ValueK', name: 'Order Value (₹K)', color: '#8B5CF6' },
          bar2: { key: 'Orders', name: 'Order Count', color: '#EC4899' },
          kpis: [
            { label: 'Total Orders', val: String(state.customerOrders.length) },
            { label: 'Delivered / Shipped', val: String(state.customerOrders.filter((o) => o.status === 'Delivered' || o.status === 'Shipped').length) },
            { label: 'Orders At Risk', val: String(state.customerOrders.filter((o) => computeOrderRisk(o, state.products, state.shipments).riskLevel !== 'Safe').length) },
          ],
        };
      }

      case 'Financial Performance': {
        const rows = state.products.map((p) => [
          p.sku,
          p.name,
          Math.round(p.avgDailyDemand * 30 * scaleFactor * p.sellingPrice),
          Math.round(p.avgDailyDemand * 30 * scaleFactor * p.unitCost),
          `${(((p.sellingPrice - p.unitCost) / p.sellingPrice) * 100).toFixed(1)}%`,
          Math.round(p.availableQty * p.unitCost),
        ]);
        const chart = ['Electronics', 'Accessories', 'Components', 'Networking', 'Storage'].map((cat) => {
          const items = state.products.filter((p) => p.category === cat);
          const rev = items.reduce((s, p) => s + p.avgDailyDemand * 30 * scaleFactor * p.sellingPrice, 0);
          const cogs = items.reduce((s, p) => s + p.avgDailyDemand * 30 * scaleFactor * p.unitCost, 0);
          return {
            name: cat,
            RevenueK: Math.round(rev / 1000),
            ProfitK: Math.round((rev - cogs) / 1000),
          };
        });
        return {
          headers: ['SKU', 'Product', `Est. Revenue (${dateRange})`, `Est. COGS (${dateRange})`, 'Gross Margin %', 'Stock Capital'],
          rows,
          chart,
          bar1: { key: 'RevenueK', name: 'Revenue (₹K)', color: '#2DD4BF' },
          bar2: { key: 'ProfitK', name: 'Gross Profit (₹K)', color: '#8B5CF6' },
          kpis: [
            { label: `Projected Revenue (${dateRange})`, val: formatINR(financialSummary.monthlyRevenue * scaleFactor, true) },
            { label: `Projected Profit (${dateRange})`, val: formatINR(financialSummary.grossProfit * scaleFactor, true) },
            { label: 'Gross Margin', val: `${financialSummary.grossMarginPct}%` },
          ],
        };
      }

      case 'Risk Performance': {
        const rows = activeRisks.map((r) => [
          r.id,
          r.type,
          r.severity,
          r.status,
          r.affectedEntityName,
          r.estimatedImpactInr,
          r.recommendedAction,
        ]);
        const chart = ['Critical', 'High', 'Medium', 'Low'].map((sev) => {
          const matching = activeRisks.filter((r) => r.severity === sev);
          return {
            name: sev,
            Count: matching.length,
            ExposureK: Math.round(matching.reduce((s, r) => s + r.estimatedImpactInr, 0) / 1000),
          };
        });
        return {
          headers: ['Risk ID', 'Type', 'Severity', 'Status', 'Affected Entity', 'Impact (INR)', 'Recommendation'],
          rows,
          chart,
          bar1: { key: 'ExposureK', name: 'Exposure (₹K)', color: '#EC4899' },
          bar2: { key: 'Count', name: 'Alert Count', color: '#F59E0B' },
          kpis: [
            { label: 'Active Risks', val: String(activeRisks.filter((r) => r.status === 'Open').length) },
            { label: 'Resolved Risks', val: String(activeRisks.filter((r) => r.status === 'Resolved').length) },
            { label: 'Total Risk Exposure', val: formatINR(activeRisks.reduce((s, r) => s + r.estimatedImpactInr, 0), true) },
          ],
        };
      }
    }
  }, [category, dateRange, scaleFactor, state, activeRisks, financialSummary]);

  const handleExportCSV = () => {
    const slug = category.toLowerCase().replace(/\s+/g, '_');
    downloadCSV(`supplychainiq_${slug}_${dateRange}.csv`, reportData.headers, reportData.rows);
    showToast(`Exported ${category} CSV report`);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Performance Reports & Export"
        subtitle="Cross-functional operational reports calculated from live platform state with one-click CSV export."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '7d' | '30d' | '90d')}
              aria-label="Select reporting period"
              className="glass-surface rounded-full px-4 py-2 text-xs text-white focus:outline-none focus:border-violet-400/60"
            >
              <option value="7d" className="bg-[#120A20]">Last 7 Days</option>
              <option value="30d" className="bg-[#120A20]">Last 30 Days</option>
              <option value="90d" className="bg-[#120A20]">Last 90 Days</option>
            </select>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2 text-xs font-medium btn-primary-gradient rounded-full flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        }
      />

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-full glass-pill-bar w-fit">
        {REPORT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap ${
              category === cat ? 'pill-tab-active text-white' : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {reportData.kpis.map((kpi, idx) => (
          <GlassCard
            key={kpi.label}
            glow={idx === 0 ? 'violet' : idx === 1 ? 'teal' : 'amber'}
            className="p-5"
          >
            <div className="text-xs text-[#948FA6]">{kpi.label}</div>
            <div className="font-mono text-2xl font-bold text-white mt-1.5 tabular-nums">
              {kpi.val}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Report Visualization */}
      <GlassCard glow="violet" className="p-6">
        <h2 className="text-sm font-bold text-white mb-4">{category} Breakdown</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData.chart}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
              <YAxis stroke="#948FA6" fontSize={11} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
              <Legend wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
              <Bar dataKey={reportData.bar1.key} name={reportData.bar1.name} fill={reportData.bar1.color} radius={[6, 6, 0, 0]} />
              <Bar dataKey={reportData.bar2.key} name={reportData.bar2.name} fill={reportData.bar2.color} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Report Data Table */}
      <div className="glass-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#948FA6]">
                {reportData.headers.map((h) => (
                  <th key={h} className="py-3 px-4 font-medium whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {reportData.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-white/[0.03] transition-colors">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`py-2.5 px-4 ${
                        typeof cell === 'number' ? 'font-mono tabular-nums text-white' : 'text-[#9CA3AF]'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
