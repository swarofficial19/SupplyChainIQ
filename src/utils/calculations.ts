import type {
  AppSettings,
  CustomerOrder,
  Product,
  ProductForecast,
  PurchaseOrder,
  ReplenishmentRecommendation,
  RiskItem,
  ScenarioParams,
  Shipment,
  StockStatus,
  Supplier,
  SupplyChainState,
} from '../types/supplyChain';
import { addDaysISO, daysBetween } from './formatters';
import { DEMO_TODAY } from '../data/seedData';

export function computeDaysOfCover(product: Product): number {
  const effectiveDemand = Math.max(product.avgDailyDemand, 0.1);
  return Number((product.availableQty / effectiveDemand).toFixed(1));
}

export function computeStockStatus(product: Product, settings?: AppSettings): StockStatus {
  const criticalDays = settings?.criticalCoverDaysThreshold ?? 5;
  const watchlistDays = settings?.watchlistCoverDaysThreshold ?? 12;
  const overstockDays = settings?.overstockCoverDaysThreshold ?? 55;

  const recentTotal = product.demandHistory.reduce((s, v) => s + v, 0);
  if (product.avgDailyDemand < 0.8 && recentTotal <= 8 && product.availableQty > 50) {
    return 'Dead Stock';
  }

  const daysCover = computeDaysOfCover(product);
  const netAvailable = product.availableQty - product.reservedQty;

  if (netAvailable <= product.safetyStock || daysCover <= criticalDays) {
    return 'Critical';
  }
  if (product.availableQty <= product.reorderPoint || daysCover <= watchlistDays) {
    return 'Watchlist';
  }
  if (daysCover >= overstockDays) {
    return 'Overstock';
  }
  return 'Healthy';
}

export function computeIncomingQuantityForProduct(
  productId: string,
  purchaseOrders: PurchaseOrder[]
): number {
  return purchaseOrders
    .filter((po) => ['Submitted', 'Confirmed', 'Processing', 'Shipped', 'Partially Received'].includes(po.status))
    .reduce((sum, po) => {
      const item = po.items.find((i) => i.productId === productId);
      if (!item) return sum;
      return sum + Math.max(0, item.quantity - item.receivedQuantity);
    }, 0);
}

export function computeSupplierOverallScore(supplier: Supplier): number {
  const leadTimeScore = Math.max(40, Math.min(100, 110 - supplier.avgLeadTimeDays * 5));
  return Math.round(
    supplier.reliabilityScore * 0.35 +
      supplier.qualityScore * 0.25 +
      leadTimeScore * 0.2 +
      supplier.priceCompetitivenessScore * 0.2
  );
}

export function computeForecast(
  product: Product,
  horizonDays: 7 | 30 | 90,
  purchaseOrders: PurchaseOrder[],
  settings?: AppSettings
): ProductForecast {
  const history = product.demandHistory;
  const firstHalf = history.slice(0, 7);
  const secondHalf = history.slice(7);
  const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / Math.max(1, firstHalf.length);
  const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / Math.max(1, secondHalf.length);

  const growthRatePct = firstAvg > 0 ? Number((((secondAvg - firstAvg) / firstAvg) * 100).toFixed(1)) : 0;

  // Weighted velocity combining long-run baseline with recent 7-day momentum
  const recentDailyVelocity = Number((product.avgDailyDemand * 0.45 + secondAvg * 0.55).toFixed(1));
  const dailySlope = (secondAvg - firstAvg) / 7;

  // Damped trend across longer horizons to stay statistically grounded
  const damping = horizonDays === 7 ? 0.65 : horizonDays === 30 ? 0.3 : 0.15;
  const projectedDailyRate = Math.max(0.2, recentDailyVelocity + dailySlope * horizonDays * 0.15 * damping);
  const predictedDemandUnits = Math.round(projectedDailyRate * horizonDays);

  const incomingSupplyUnits = computeIncomingQuantityForProduct(product.id, purchaseOrders);
  const daysOfCover = Number((product.availableQty / Math.max(0.1, recentDailyVelocity)).toFixed(1));

  const estimatedDepletionDate =
    recentDailyVelocity > 0.1 ? addDaysISO(DEMO_TODAY, Math.floor(daysOfCover)) : null;

  const leadTimeGapDays = Number((product.leadTimeDays - daysOfCover).toFixed(1));

  // Probability heuristic based on cover vs lead time + incoming supply
  const effectiveStock = product.availableQty - product.reservedQty + incomingSupplyUnits * 0.5;
  const leadTimeDemand = recentDailyVelocity * product.leadTimeDays;
  let stockoutProbabilityPct = 8;
  if (effectiveStock <= 0) {
    stockoutProbabilityPct = 96;
  } else if (leadTimeGapDays > 0) {
    stockoutProbabilityPct = Math.min(95, Math.round(62 + leadTimeGapDays * 7));
  } else if (effectiveStock < leadTimeDemand * 1.3) {
    stockoutProbabilityPct = Math.round(35 + ((leadTimeDemand * 1.3 - effectiveStock) / Math.max(1, leadTimeDemand)) * 30);
  }

  const targetCoverDays = Math.max(21, product.leadTimeDays * 2 + 10);
  const netNeeded = Math.ceil(
    recentDailyVelocity * targetCoverDays + product.safetyStock - product.availableQty - incomingSupplyUnits
  );
  const recommendedOrderQty = Math.max(0, netNeeded);

  // Build chart series: last 7 historical days + forecast points
  const series: ProductForecast['series'] = [];
  for (let i = 7; i < history.length; i++) {
    const dayOffset = i - history.length + 1;
    series.push({
      dayLabel: dayOffset === 0 ? 'Today' : `D${dayOffset}`,
      historicalDemand: history[i],
      forecastDemand: null,
      forecastUpper: null,
      forecastLower: null,
      projectedInventory: product.availableQty,
    });
  }

  const step = horizonDays === 7 ? 1 : horizonDays === 30 ? 3 : 9;
  let runningInventory = product.availableQty;
  for (let d = step; d <= horizonDays; d += step) {
    const stepDaily = Math.max(0.2, recentDailyVelocity + dailySlope * d * 0.08 * damping);
    const variance = stepDaily * (0.12 + (d / horizonDays) * 0.18);
    runningInventory = Math.max(0, runningInventory - stepDaily * step);
    series.push({
      dayLabel: `+${d}d`,
      historicalDemand: null,
      forecastDemand: Number(stepDaily.toFixed(1)),
      forecastUpper: Number((stepDaily + variance).toFixed(1)),
      forecastLower: Number(Math.max(0, stepDaily - variance).toFixed(1)),
      projectedInventory: Math.round(runningInventory),
    });
  }

  return {
    product,
    status: computeStockStatus(product, settings),
    horizonDays,
    recentDailyVelocity,
    growthRatePct,
    predictedDemandUnits,
    incomingSupplyUnits,
    daysOfCover,
    estimatedDepletionDate,
    stockoutProbabilityPct,
    recommendedOrderQty,
    leadTimeGapDays,
    series,
  };
}

export function computeReplenishmentRecommendations(
  state: SupplyChainState
): ReplenishmentRecommendation[] {
  const recs: ReplenishmentRecommendation[] = [];

  for (const product of state.products) {
    const incomingQty = computeIncomingQuantityForProduct(product.id, state.purchaseOrders);
    const netPosition = product.availableQty - product.reservedQty + incomingQty;
    const daysOfCover = computeDaysOfCover(product);
    const supplier = state.suppliers.find((s) => s.id === product.supplierId) ?? state.suppliers[0];

    const leadTimeDemand = product.avgDailyDemand * product.leadTimeDays;
    const targetLevel = product.reorderPoint + leadTimeDemand + product.safetyStock;

    if (netPosition <= product.reorderPoint || daysOfCover <= state.settings.watchlistCoverDaysThreshold) {
      const recommendedQty = Math.max(20, Math.ceil((targetLevel - netPosition) / 5) * 5);
      const urgency: ReplenishmentRecommendation['urgency'] =
        daysOfCover <= state.settings.criticalCoverDaysThreshold || product.availableQty - product.reservedQty <= product.safetyStock
          ? 'Immediate'
          : daysOfCover <= 9
          ? 'Soon'
          : 'Planned';

      // If primary supplier reliability < 75% and urgency is Immediate, suggest fastest reliable alternate
      let preferredSupplier = supplier;
      if (urgency === 'Immediate' && supplier.reliabilityScore < 75 && product.alternateSupplierIds.length > 0) {
        const alts = state.suppliers.filter((s) => product.alternateSupplierIds.includes(s.id));
        const bestAlt = alts.sort((a, b) => b.reliabilityScore - a.reliabilityScore)[0];
        if (bestAlt) preferredSupplier = bestAlt;
      }

      const estimatedUnitCost = Math.round(product.unitCost * (preferredSupplier.id === supplier.id ? 1 : preferredSupplier.priceMultiplier / supplier.priceMultiplier));

      recs.push({
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        category: product.category,
        availableQty: product.availableQty,
        reservedQty: product.reservedQty,
        incomingQty,
        avgDailyDemand: product.avgDailyDemand,
        daysOfCover,
        leadTimeDays: preferredSupplier.avgLeadTimeDays,
        recommendedQty,
        preferredSupplierId: preferredSupplier.id,
        preferredSupplierName: preferredSupplier.name,
        estimatedCost: recommendedQty * estimatedUnitCost,
        expectedDeliveryDate: addDaysISO(DEMO_TODAY, preferredSupplier.avgLeadTimeDays),
        urgency,
        riskNote:
          daysOfCover < product.leadTimeDays
            ? `Cover (${daysOfCover}d) is shorter than supplier lead time (${product.leadTimeDays}d).`
            : `Net stock (${netPosition} units) below reorder threshold (${product.reorderPoint}).`,
      });
    }
  }

  return recs.sort((a, b) => a.daysOfCover - b.daysOfCover);
}

export interface OrderRiskAssessment {
  orderId: string;
  riskLevel: 'Safe' | 'At Risk' | 'Critical';
  shortfallUnits: number;
  blockingProducts: string[];
  reason: string;
  recommendation: string;
  orderValue: number;
}

export function computeOrderRisk(
  order: CustomerOrder,
  products: Product[],
  shipments: Shipment[]
): OrderRiskAssessment {
  const orderValue = order.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  if (order.status === 'Delivered' || order.status === 'Cancelled' || order.status === 'Shipped') {
    return {
      orderId: order.id,
      riskLevel: 'Safe',
      shortfallUnits: 0,
      blockingProducts: [],
      reason: `Order is already ${order.status.toLowerCase()}.`,
      recommendation: 'No action required.',
      orderValue,
    };
  }

  let shortfallUnits = 0;
  const blockingProducts: string[] = [];
  let delayedShipmentHit = false;

  for (const item of order.items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;

    const freeStock = Math.max(0, product.availableQty - Math.max(0, product.reservedQty - item.quantity));
    if (freeStock < item.quantity) {
      shortfallUnits += item.quantity - freeStock;
      blockingProducts.push(product.name);
    }

    const delayedInbound = shipments.find(
      (s) => s.status === 'Delayed' && s.items.some((si) => si.productId === product.id)
    );
    if (delayedInbound) {
      delayedShipmentHit = true;
    }
  }

  const daysUntilDue = daysBetween(DEMO_TODAY, order.requiredDeliveryDate);

  if (order.status === 'Delayed' || (shortfallUnits > 0 && (daysUntilDue <= 3 || delayedShipmentHit))) {
    return {
      orderId: order.id,
      riskLevel: 'Critical',
      shortfallUnits,
      blockingProducts,
      reason: delayedShipmentHit
        ? `Inbound shipment delay impacts ${blockingProducts.join(', ') || 'ordered SKUs'}.`
        : `Shortfall of ${shortfallUnits} units with delivery due in ${daysUntilDue} days.`,
      recommendation:
        order.priority === 'Critical'
          ? 'Split fulfillment immediately and expedite alternate supplier stock.'
          : 'Prioritize high-value SKUs or adjust customer ETA by 3 days.',
      orderValue,
    };
  }

  if (shortfallUnits > 0 || (daysUntilDue <= 2 && order.status === 'New')) {
    return {
      orderId: order.id,
      riskLevel: 'At Risk',
      shortfallUnits,
      blockingProducts,
      reason:
        shortfallUnits > 0
          ? `Unreserved buffer tight for ${blockingProducts.join(', ')}.`
          : 'Order still in New queue with tight dispatch window.',
      recommendation: 'Reallocate warehouse reserve stock or prioritize picking queue.',
      orderValue,
    };
  }

  return {
    orderId: order.id,
    riskLevel: 'Safe',
    shortfallUnits: 0,
    blockingProducts: [],
    reason: 'Sufficient stock allocated within SLA window.',
    recommendation: 'Proceed with standard dispatch schedule.',
    orderValue,
  };
}

export function computeActiveRisks(state: SupplyChainState): RiskItem[] {
  const risks: RiskItem[] = [];

  // 1. Inventory Risks (Critical, Demand Spike, Overstock, Dead Stock)
  for (const product of state.products) {
    const status = computeStockStatus(product, state.settings);
    const daysCover = computeDaysOfCover(product);
    const forecast = computeForecast(product, 30, state.purchaseOrders, state.settings);

    if (status === 'Critical') {
      const impact = Math.round(product.avgDailyDemand * Math.max(1, product.leadTimeDays - daysCover) * product.sellingPrice);
      const id = `RSK-STK-${product.id}`;
      risks.push({
        id,
        type: 'Stock Shortage',
        severity: daysCover <= 3 ? 'Critical' : 'High',
        title: `Critical Stock Shortage: ${product.name}`,
        description: `${product.availableQty} ${product.unit} on hand (${product.reservedQty} reserved). Estimated ${daysCover} days cover vs ${product.leadTimeDays}-day supplier lead time.`,
        affectedEntityType: 'product',
        affectedEntityId: product.id,
        affectedEntityName: `${product.name} (${product.sku})`,
        detectionDate: DEMO_TODAY,
        estimatedImpactInr: Math.max(impact, product.sellingPrice * 15),
        recommendedAction: `Raise urgent replenishment PO for ${forecast.recommendedOrderQty} units.`,
        targetModule: 'forecasting',
        status: state.riskStatuses[id] ?? 'Open',
      });
    }

    if (forecast.growthRatePct >= 22) {
      const id = `RSK-DMND-${product.id}`;
      risks.push({
        id,
        type: 'Demand Spike',
        severity: status === 'Critical' ? 'Critical' : 'High',
        title: `Demand Surge (+${forecast.growthRatePct}%): ${product.name}`,
        description: `7-day velocity jumped to ${forecast.recentDailyVelocity}/day (+${forecast.growthRatePct}% vs prior week), accelerating depletion.`,
        affectedEntityType: 'product',
        affectedEntityId: product.id,
        affectedEntityName: `${product.name} (${product.sku})`,
        detectionDate: DEMO_TODAY,
        estimatedImpactInr: Math.round(forecast.predictedDemandUnits * product.sellingPrice * 0.2),
        recommendedAction: 'Increase safety stock buffer and align supplier call-off.',
        targetModule: 'forecasting',
        status: state.riskStatuses[id] ?? 'Open',
      });
    }

    if (status === 'Dead Stock') {
      const id = `RSK-DEAD-${product.id}`;
      risks.push({
        id,
        type: 'Dead Stock',
        severity: 'Medium',
        title: `Dead Stock Capital Lockup: ${product.name}`,
        description: `${product.availableQty} units sitting with only ${product.avgDailyDemand}/day demand (>200 days cover).`,
        affectedEntityType: 'product',
        affectedEntityId: product.id,
        affectedEntityName: `${product.name} (${product.sku})`,
        detectionDate: DEMO_TODAY,
        estimatedImpactInr: product.availableQty * product.unitCost,
        recommendedAction: 'Bundle clearance promotion or liquidate slow SKU.',
        targetModule: 'financial-intelligence',
        status: state.riskStatuses[id] ?? 'Open',
      });
    } else if (status === 'Overstock') {
      const id = `RSK-OVR-${product.id}`;
      risks.push({
        id,
        type: 'Overstock',
        severity: 'Low',
        title: `Overstock Holding Cost: ${product.name}`,
        description: `${daysCover} days of cover exceeds ${state.settings.overstockCoverDaysThreshold}-day target threshold.`,
        affectedEntityType: 'product',
        affectedEntityId: product.id,
        affectedEntityName: `${product.name} (${product.sku})`,
        detectionDate: DEMO_TODAY,
        estimatedImpactInr: Math.round(product.availableQty * product.unitCost * 0.18),
        recommendedAction: 'Pause reorders and run channel discount campaign.',
        targetModule: 'products',
        status: state.riskStatuses[id] ?? 'Open',
      });
    }
  }

  // 2. Shipment Delays
  for (const shipment of state.shipments) {
    if (shipment.status === 'Delayed') {
      const id = `RSK-SHP-${shipment.id}`;
      const affectedValue = shipment.items.reduce((sum, item) => {
        const p = state.products.find((pr) => pr.id === item.productId);
        return sum + item.quantity * (p?.sellingPrice ?? 2000);
      }, 0);
      risks.push({
        id,
        type: 'Shipment Delay',
        severity: shipment.delayDays >= 3 ? 'Critical' : 'High',
        title: `Shipment Delayed (+${shipment.delayDays}d): ${shipment.id}`,
        description: `${shipment.delayReason ?? 'Transit disruption'} on ${shipment.carrier}. Impacts ${shipment.items.map((i) => i.productName).join(', ')}.`,
        affectedEntityType: 'shipment',
        affectedEntityId: shipment.id,
        affectedEntityName: `${shipment.id} (${shipment.origin} → ${shipment.destination})`,
        detectionDate: DEMO_TODAY,
        estimatedImpactInr: Math.round(affectedValue * 0.45),
        recommendedAction: 'Activate alternate supplier split order and notify affected B2B accounts.',
        targetModule: 'shipments',
        status: state.riskStatuses[id] ?? 'Open',
      });
    }
  }

  // 3. Supplier Reliability
  for (const supplier of state.suppliers) {
    if (supplier.reliabilityScore < 75) {
      const id = `RSK-SUP-${supplier.id}`;
      risks.push({
        id,
        type: 'Supplier Delay',
        severity: 'High',
        title: `Unreliable Supplier Alert: ${supplier.name}`,
        description: `Reliability dropped to ${supplier.reliabilityScore}% (${supplier.delayedOrdersCount}/${supplier.totalOrdersCount} delayed orders). ${supplier.lastDelayReason ?? ''}`,
        affectedEntityType: 'supplier',
        affectedEntityId: supplier.id,
        affectedEntityName: supplier.name,
        detectionDate: DEMO_TODAY,
        estimatedImpactInr: Math.round(supplier.totalPurchaseValue * 0.15),
        recommendedAction: 'Shift critical SKUs to Vanguard Electronics or Apex MicroTech.',
        targetModule: 'suppliers',
        status: state.riskStatuses[id] ?? 'Open',
      });
    }
  }

  // 4. Customer Orders At Risk
  for (const order of state.customerOrders) {
    const assessment = computeOrderRisk(order, state.products, state.shipments);
    if (assessment.riskLevel === 'Critical') {
      const id = `RSK-ORD-${order.id}`;
      risks.push({
        id,
        type: 'Order Fulfillment',
        severity: 'Critical',
        title: `Fulfillment Risk: ${order.id} (${order.customerName})`,
        description: assessment.reason,
        affectedEntityType: 'order',
        affectedEntityId: order.id,
        affectedEntityName: `${order.id} · ${order.customerName}`,
        detectionDate: DEMO_TODAY,
        estimatedImpactInr: assessment.orderValue,
        recommendedAction: assessment.recommendation,
        targetModule: 'customer-orders',
        status: state.riskStatuses[id] ?? 'Open',
      });
    }
  }

  const severityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  return risks.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
}

export interface DelayImpactAnalysis {
  shipment: Shipment;
  supplier: Supplier | undefined;
  affectedProducts: Array<{
    product: Product;
    incomingQty: number;
    daysOfCover: number;
    predictedStockoutDate: string;
    alternateSuppliers: Supplier[];
  }>;
  affectedOrders: Array<{
    order: CustomerOrder;
    orderValue: number;
  }>;
  totalRevenueExposure: number;
}

export function computeShipmentDelayImpact(
  shipment: Shipment,
  state: SupplyChainState
): DelayImpactAnalysis {
  const supplier = state.suppliers.find((s) => s.id === shipment.supplierId);
  const affectedProductIds = new Set(shipment.items.map((i) => i.productId));

  const affectedProducts = shipment.items
    .map((item) => {
      const product = state.products.find((p) => p.id === item.productId);
      if (!product) return null;
      const daysOfCover = computeDaysOfCover(product);
      const predictedStockoutDate = addDaysISO(DEMO_TODAY, Math.floor(daysOfCover));
      const alternateSuppliers = state.suppliers.filter((s) =>
        product.alternateSupplierIds.includes(s.id)
      );
      return {
        product,
        incomingQty: item.quantity,
        daysOfCover,
        predictedStockoutDate,
        alternateSuppliers,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const affectedOrders = state.customerOrders
    .filter(
      (o) =>
        !['Delivered', 'Cancelled', 'Shipped'].includes(o.status) &&
        o.items.some((i) => affectedProductIds.has(i.productId))
    )
    .map((order) => ({
      order,
      orderValue: order.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
    }));

  const totalRevenueExposure = affectedOrders.reduce((s, o) => s + o.orderValue, 0);

  return {
    shipment,
    supplier,
    affectedProducts,
    affectedOrders,
    totalRevenueExposure,
  };
}

export interface ScenarioSimulationResult {
  baseline: {
    productsAtRiskCount: number;
    ordersAffectedCount: number;
    revenueExposureInr: number;
    monthlyProcurementCostInr: number;
    monthlyLogisticsCostInr: number;
    grossMarginPct: number;
  };
  simulated: {
    productsAtRiskCount: number;
    ordersAffectedCount: number;
    revenueExposureInr: number;
    additionalProcurementCostInr: number;
    additionalLogisticsCostInr: number;
    totalShortageUnits: number;
    grossMarginPct: number;
  };
  affectedProducts: Array<{
    productId: string;
    sku: string;
    name: string;
    category: string;
    currentCoverDays: number;
    simulatedCoverDays: number;
    simulatedLeadTimeDays: number;
    stockoutGapDays: number;
    shortageUnits: number;
    revenueAtRiskInr: number;
    alternateSuppliers: Array<{ id: string; name: string; leadTimeDays: number; reliabilityScore: number }>;
  }>;
  affectedOrders: Array<{
    orderId: string;
    customerName: string;
    priority: string;
    dueDate: string;
    orderValueInr: number;
    impactReason: string;
  }>;
  mitigationActions: Array<{
    id: string;
    title: string;
    detail: string;
    estimatedSavingsInr: number;
    actionType: 'create-po' | 'expedite' | 'reallocate';
    targetProductId?: string;
    targetSupplierId?: string;
  }>;
  comparisonChart: Array<{
    metric: string;
    Current: number;
    Simulated: number;
  }>;
}

export function runScenarioSimulation(
  state: SupplyChainState,
  params: ScenarioParams
): ScenarioSimulationResult {
  const demandMultiplier = 1 + params.demandIncreasePct / 100;
  const procurementMultiplier = 1 + params.procurementCostIncreasePct / 100;
  const shippingMultiplier = 1 + params.shippingCostIncreasePct / 100;

  // Baseline calculations
  const baselineCritical = state.products.filter(
    (p) => computeStockStatus(p, state.settings) === 'Critical'
  );
  const baselineAtRiskOrders = state.customerOrders.filter(
    (o) => computeOrderRisk(o, state.products, state.shipments).riskLevel !== 'Safe'
  );
  const baselineRevenueExposure = baselineAtRiskOrders.reduce(
    (s, o) => s + o.items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
    0
  );

  const monthlyProcurementBase = state.products.reduce(
    (s, p) => s + p.avgDailyDemand * 30 * p.unitCost,
    0
  );
  const monthlyRevenueBase = state.products.reduce(
    (s, p) => s + p.avgDailyDemand * 30 * p.sellingPrice,
    0
  );
  const monthlyLogisticsBase =
    state.purchaseOrders.reduce((s, po) => s + po.shippingCost, 0) * 1.4;

  const baseGrossMarginPct =
    monthlyRevenueBase > 0
      ? Number((((monthlyRevenueBase - monthlyProcurementBase - monthlyLogisticsBase) / monthlyRevenueBase) * 100).toFixed(1))
      : 0;

  // Simulated product impact
  const affectedProducts: ScenarioSimulationResult['affectedProducts'] = [];
  let totalShortageUnits = 0;

  for (const product of state.products) {
    const isTargetSupplier =
      params.targetSupplierId === 'all' || product.supplierId === params.targetSupplierId;

    const effectiveDelay = isTargetSupplier ? params.supplierDelayDays : 0;
    const simulatedDailyDemand = product.avgDailyDemand * demandMultiplier;
    const currentCoverDays = computeDaysOfCover(product);
    const simulatedCoverDays = Number(
      (product.availableQty / Math.max(0.1, simulatedDailyDemand)).toFixed(1)
    );
    const simulatedLeadTimeDays = product.leadTimeDays + effectiveDelay;
    const stockoutGapDays = Number((simulatedLeadTimeDays - simulatedCoverDays).toFixed(1));

    const netAvailable = Math.max(0, product.availableQty - product.reservedQty);
    const demandDuringLeadTime = simulatedDailyDemand * simulatedLeadTimeDays;
    const shortageUnits = Math.max(0, Math.round(demandDuringLeadTime - netAvailable));

    const isAtRisk =
      stockoutGapDays > 0 ||
      simulatedCoverDays <= state.settings.criticalCoverDaysThreshold ||
      (shortageUnits > 0 && (effectiveDelay > 0 || params.demandIncreasePct > 0));

    if (isAtRisk && (shortageUnits > 0 || stockoutGapDays > -1)) {
      const effectiveShortage = Math.max(shortageUnits, Math.round(simulatedDailyDemand * Math.max(1, stockoutGapDays)));
      totalShortageUnits += effectiveShortage;
      const altSups = state.suppliers
        .filter((s) => product.alternateSupplierIds.includes(s.id))
        .map((s) => ({
          id: s.id,
          name: s.name,
          leadTimeDays: s.avgLeadTimeDays,
          reliabilityScore: s.reliabilityScore,
        }));

      affectedProducts.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        category: product.category,
        currentCoverDays,
        simulatedCoverDays,
        simulatedLeadTimeDays,
        stockoutGapDays,
        shortageUnits: effectiveShortage,
        revenueAtRiskInr: Math.round(effectiveShortage * product.sellingPrice),
        alternateSuppliers: altSups,
      });
    }
  }

  affectedProducts.sort((a, b) => b.revenueAtRiskInr - a.revenueAtRiskInr);
  const affectedProductIds = new Set(affectedProducts.map((p) => p.productId));

  // Simulated customer orders affected
  const affectedOrders: ScenarioSimulationResult['affectedOrders'] = [];
  for (const order of state.customerOrders) {
    if (['Delivered', 'Cancelled', 'Shipped'].includes(order.status)) continue;
    const matchedItems = order.items.filter((i) => affectedProductIds.has(i.productId));
    const assessment = computeOrderRisk(order, state.products, state.shipments);
    const dueWithinWindow = daysBetween(DEMO_TODAY, order.requiredDeliveryDate) <= 5 + params.supplierDelayDays;

    if (matchedItems.length > 0 && (dueWithinWindow || assessment.riskLevel !== 'Safe')) {
      const orderValueInr = order.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
      affectedOrders.push({
        orderId: order.id,
        customerName: order.customerName,
        priority: order.priority,
        dueDate: order.requiredDeliveryDate,
        orderValueInr,
        impactReason: `Depends on ${matchedItems.map((m) => m.productName).join(', ')} facing simulated depletion.`,
      });
    }
  }

  const simulatedRevenueExposureInr = affectedOrders.reduce((s, o) => s + o.orderValueInr, 0);
  const simulatedProcurementCost = monthlyProcurementBase * demandMultiplier * procurementMultiplier;
  const simulatedLogisticsCost = monthlyLogisticsBase * (1 + (params.demandIncreasePct / 100) * 0.5) * shippingMultiplier;
  const additionalProcurementCostInr = Math.round(simulatedProcurementCost - monthlyProcurementBase);
  const additionalLogisticsCostInr = Math.round(simulatedLogisticsCost - monthlyLogisticsBase);

  const simulatedRevenueTotal = monthlyRevenueBase * demandMultiplier - simulatedRevenueExposureInr * 0.25;
  const simulatedGrossMarginPct =
    simulatedRevenueTotal > 0
      ? Number(
          (((simulatedRevenueTotal - simulatedProcurementCost - simulatedLogisticsCost) / simulatedRevenueTotal) * 100).toFixed(1)
        )
      : baseGrossMarginPct;

  const mitigationActions: ScenarioSimulationResult['mitigationActions'] = [];
  if (affectedProducts.length > 0) {
    const topProduct = affectedProducts[0];
    const bestAlt = topProduct.alternateSuppliers.sort((a, b) => a.leadTimeDays - b.leadTimeDays)[0];
    if (bestAlt) {
      mitigationActions.push({
        id: 'MIT-1',
        title: `Switch ${topProduct.name} replenishment to ${bestAlt.name}`,
        detail: `Cuts lead time to ${bestAlt.leadTimeDays} days (${bestAlt.reliabilityScore}% reliability) to cover ${topProduct.shortageUnits}-unit deficit.`,
        estimatedSavingsInr: Math.round(topProduct.revenueAtRiskInr * 0.72),
        actionType: 'create-po',
        targetProductId: topProduct.productId,
        targetSupplierId: bestAlt.id,
      });
    }
  }
  if (affectedOrders.length > 0) {
    mitigationActions.push({
      id: 'MIT-2',
      title: `Prioritize & split fulfill top ${Math.min(4, affectedOrders.length)} Critical/High B2B orders`,
      detail: `Reallocate unreserved stock to protect key enterprise accounts before SLA breach.`,
      estimatedSavingsInr: Math.round(simulatedRevenueExposureInr * 0.45),
      actionType: 'reallocate',
    });
  }
  if (params.procurementCostIncreasePct > 0 || params.shippingCostIncreasePct > 0) {
    mitigationActions.push({
      id: 'MIT-3',
      title: 'Lock quarterly rate contracts & consolidate LTL freight',
      detail: `Mitigates ${params.procurementCostIncreasePct}% procurement & ${params.shippingCostIncreasePct}% freight inflation across Mumbai & Bengaluru hubs.`,
      estimatedSavingsInr: Math.round((additionalProcurementCostInr + additionalLogisticsCostInr) * 0.3),
      actionType: 'expedite',
    });
  }

  return {
    baseline: {
      productsAtRiskCount: baselineCritical.length,
      ordersAffectedCount: baselineAtRiskOrders.length,
      revenueExposureInr: baselineRevenueExposure,
      monthlyProcurementCostInr: Math.round(monthlyProcurementBase),
      monthlyLogisticsCostInr: Math.round(monthlyLogisticsBase),
      grossMarginPct: baseGrossMarginPct,
    },
    simulated: {
      productsAtRiskCount: affectedProducts.length,
      ordersAffectedCount: affectedOrders.length,
      revenueExposureInr: simulatedRevenueExposureInr,
      additionalProcurementCostInr,
      additionalLogisticsCostInr,
      totalShortageUnits,
      grossMarginPct: simulatedGrossMarginPct,
    },
    affectedProducts,
    affectedOrders,
    mitigationActions,
    comparisonChart: [
      {
        metric: 'Products at Risk',
        Current: baselineCritical.length,
        Simulated: affectedProducts.length,
      },
      {
        metric: 'Orders Affected',
        Current: baselineAtRiskOrders.length,
        Simulated: affectedOrders.length,
      },
      {
        metric: 'Revenue Exposure (₹K)',
        Current: Math.round(baselineRevenueExposure / 1000),
        Simulated: Math.round(simulatedRevenueExposureInr / 1000),
      },
      {
        metric: 'Extra Cost (₹K)',
        Current: 0,
        Simulated: Math.round((additionalProcurementCostInr + additionalLogisticsCostInr) / 1000),
      },
    ],
  };
}

export function computeFinancialSummary(state: SupplyChainState) {
  const totalInventoryValue = state.products.reduce(
    (s, p) => s + p.availableQty * p.unitCost,
    0
  );
  const potentialRetailValue = state.products.reduce(
    (s, p) => s + p.availableQty * p.sellingPrice,
    0
  );

  // Derived 30-day revenue & COGS from product demand velocity
  const monthlyRevenue = state.products.reduce(
    (s, p) => s + p.avgDailyDemand * 30 * p.sellingPrice,
    0
  );
  const monthlyCogs = state.products.reduce(
    (s, p) => s + p.avgDailyDemand * 30 * p.unitCost,
    0
  );

  const totalPoSpend = state.purchaseOrders
    .filter((po) => po.status !== 'Cancelled')
    .reduce(
      (s, po) =>
        s + po.items.reduce((is, i) => is + i.quantity * i.unitCost, 0) + po.shippingCost,
      0
    );

  const logisticsExpenditure = state.purchaseOrders
    .filter((po) => po.status !== 'Cancelled')
    .reduce((s, po) => s + po.shippingCost, 0);

  const annualHoldingCost = Math.round(
    totalInventoryValue * (state.settings.holdingCostAnnualRatePct / 100)
  );
  const monthlyHoldingCost = Math.round(annualHoldingCost / 12);

  const grossProfit = Math.round(monthlyRevenue - monthlyCogs);
  const grossMarginPct =
    monthlyRevenue > 0 ? Number(((grossProfit / monthlyRevenue) * 100).toFixed(1)) : 0;

  let slowMovingValue = 0;
  let deadStockValue = 0;
  for (const p of state.products) {
    const status = computeStockStatus(p, state.settings);
    if (status === 'Dead Stock') {
      deadStockValue += p.availableQty * p.unitCost;
    } else if (status === 'Overstock') {
      slowMovingValue += p.availableQty * p.unitCost;
    }
  }

  return {
    totalInventoryValue: Math.round(totalInventoryValue),
    potentialRetailValue: Math.round(potentialRetailValue),
    monthlyRevenue: Math.round(monthlyRevenue),
    monthlyCogs: Math.round(monthlyCogs),
    totalPoSpend: Math.round(totalPoSpend),
    logisticsExpenditure: Math.round(logisticsExpenditure),
    monthlyHoldingCost,
    annualHoldingCost,
    grossProfit,
    grossMarginPct,
    workingCapitalTiedUp: Math.round(totalInventoryValue + totalPoSpend * 0.4),
    slowMovingValue: Math.round(slowMovingValue),
    deadStockValue: Math.round(deadStockValue),
  };
}
