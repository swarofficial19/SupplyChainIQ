export type ModuleId =
  | 'command-center'
  | 'products'
  | 'stock-levels'
  | 'stock-movement'
  | 'forecasting'
  | 'risk-center'
  | 'scenario-lab'
  | 'purchase-orders'
  | 'suppliers'
  | 'customer-orders'
  | 'shipments'
  | 'financial-intelligence'
  | 'reports'
  | 'copilot'
  | 'settings';

export type ProductCategory =
  | 'Electronics'
  | 'Accessories'
  | 'Components'
  | 'Networking'
  | 'Storage';

export type StockStatus =
  | 'Healthy'
  | 'Watchlist'
  | 'Critical'
  | 'Overstock'
  | 'Dead Stock';

export type WarehouseName =
  | 'Mumbai West Hub'
  | 'Bengaluru Tech Depot'
  | 'Delhi NCR Fulfillment';

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: ProductCategory;
  unit: string;
  warehouse: WarehouseName;
  availableQty: number;
  reservedQty: number;
  reorderPoint: number;
  safetyStock: number;
  unitCost: number;
  sellingPrice: number;
  supplierId: string;
  alternateSupplierIds: string[];
  avgDailyDemand: number;
  demandHistory: number[]; // last 14 days of daily unit sales
  leadTimeDays: number;
  lastUpdated: string;
}

export type StockMovementType =
  | 'Inbound Receipt'
  | 'Outbound Dispatch'
  | 'Manual Increase'
  | 'Manual Decrease'
  | 'Damaged Write-Off'
  | 'Customer Return';

export interface StockMovement {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  warehouse: WarehouseName;
  type: StockMovementType;
  quantityDelta: number;
  previousQty: number;
  newQty: number;
  reason: string;
  referenceId?: string;
  timestamp: string;
  performedBy: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  location: string;
  categories: ProductCategory[];
  avgLeadTimeDays: number;
  reliabilityScore: number; // 0-100
  qualityScore: number; // 0-100
  priceCompetitivenessScore: number; // 0-100
  capacityTier: 'High' | 'Moderate' | 'Limited';
  paymentTerms: string;
  totalPurchaseValue: number;
  totalOrdersCount: number;
  delayedOrdersCount: number;
  lastDelayReason?: string;
  priceMultiplier: number; // e.g., 0.92 cheap, 1.08 expensive
}

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Submitted'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Partially Received'
  | 'Received'
  | 'Cancelled';

export interface PurchaseOrderItem {
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  receivedQuantity: number;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  warehouse: WarehouseName;
  status: PurchaseOrderStatus;
  orderDate: string;
  expectedDeliveryDate: string;
  receivedDate?: string;
  items: PurchaseOrderItem[];
  shippingCost: number;
  notes?: string;
}

export type ShipmentStatus =
  | 'Processing'
  | 'Dispatched'
  | 'In Transit'
  | 'Delayed'
  | 'Delivered';

export interface ShipmentTimelineEvent {
  timestamp: string;
  location: string;
  status: string;
  detail: string;
}

export interface Shipment {
  id: string;
  purchaseOrderId: string;
  supplierId: string;
  carrier: string;
  origin: string;
  destination: WarehouseName;
  dispatchDate: string;
  expectedArrival: string;
  actualArrival?: string;
  status: ShipmentStatus;
  delayDays: number;
  delayReason?: string;
  freightCost: number;
  items: Array<{ productId: string; productName: string; quantity: number }>;
  timeline: ShipmentTimelineEvent[];
  isSimulated: boolean;
}

export type CustomerOrderStatus =
  | 'New'
  | 'Processing'
  | 'Ready for Dispatch'
  | 'Shipped'
  | 'Delivered'
  | 'Delayed'
  | 'Cancelled';

export type OrderPriority = 'Critical' | 'High' | 'Standard';

export interface CustomerOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface CustomerOrder {
  id: string;
  customerName: string;
  customerCity: string;
  items: CustomerOrderItem[];
  orderDate: string;
  requiredDeliveryDate: string;
  priority: OrderPriority;
  status: CustomerOrderStatus;
  shipmentTrackingRef?: string;
  notes?: string;
}

export type RiskSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type RiskType =
  | 'Stock Shortage'
  | 'Demand Spike'
  | 'Demand Decline'
  | 'Supplier Delay'
  | 'Shipment Delay'
  | 'Rising Cost'
  | 'Overstock'
  | 'Dead Stock'
  | 'Order Fulfillment';

export type RiskStatus = 'Open' | 'Acknowledged' | 'Resolved';

export interface RiskItem {
  id: string;
  type: RiskType;
  severity: RiskSeverity;
  title: string;
  description: string;
  affectedEntityType: 'product' | 'supplier' | 'shipment' | 'order' | 'po';
  affectedEntityId: string;
  affectedEntityName: string;
  detectionDate: string;
  estimatedImpactInr: number;
  recommendedAction: string;
  targetModule: ModuleId;
  status: RiskStatus;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: RiskSeverity;
  category: string;
  timestamp: string;
  read: boolean;
  targetModule: ModuleId;
  entityId?: string;
}

export interface ScenarioParams {
  presetName:
    | 'Primary Supplier Delay'
    | 'Demand Surge'
    | 'Procurement Cost Shock'
    | 'Logistics Cost Shock'
    | 'Combined Disruption'
    | 'Custom';
  supplierDelayDays: number; // 0 - 14
  demandIncreasePct: number; // 0 - 100
  procurementCostIncreasePct: number; // 0 - 50
  shippingCostIncreasePct: number; // 0 - 50
  targetSupplierId: string; // 'all' or specific supplierId
}

export interface AppSettings {
  companyName: string;
  defaultWarehouse: WarehouseName;
  criticalCoverDaysThreshold: number;
  watchlistCoverDaysThreshold: number;
  overstockCoverDaysThreshold: number;
  holdingCostAnnualRatePct: number;
  autoRefreshAiBriefing: boolean;
}

export interface SupplyChainState {
  products: Product[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  shipments: Shipment[];
  customerOrders: CustomerOrder[];
  stockMovements: StockMovement[];
  riskStatuses: Record<string, RiskStatus>;
  notifications: AppNotification[];
  settings: AppSettings;
}

export interface ProductForecast {
  product: Product;
  status: StockStatus;
  horizonDays: 7 | 30 | 90;
  recentDailyVelocity: number;
  growthRatePct: number;
  predictedDemandUnits: number;
  incomingSupplyUnits: number;
  daysOfCover: number;
  estimatedDepletionDate: string | null;
  stockoutProbabilityPct: number;
  recommendedOrderQty: number;
  leadTimeGapDays: number;
  series: Array<{
    dayLabel: string;
    historicalDemand: number | null;
    forecastDemand: number | null;
    forecastUpper: number | null;
    forecastLower: number | null;
    projectedInventory: number;
  }>;
}

export interface ReplenishmentRecommendation {
  productId: string;
  sku: string;
  productName: string;
  category: ProductCategory;
  availableQty: number;
  reservedQty: number;
  incomingQty: number;
  avgDailyDemand: number;
  daysOfCover: number;
  leadTimeDays: number;
  recommendedQty: number;
  preferredSupplierId: string;
  preferredSupplierName: string;
  estimatedCost: number;
  expectedDeliveryDate: string;
  urgency: 'Immediate' | 'Soon' | 'Planned';
  riskNote: string;
}

export interface AIBriefingResponse {
  headline: string;
  criticalRisk: string;
  demandShift: string;
  supplierAndLogistics: string;
  financialEfficiency: string;
  priorities: string[];
}

export interface CopilotStructuredAnswer {
  summary: string;
  keyFindings: string[];
  risks: string[];
  recommendedActions: string[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  company: string;
  isDemo: boolean;
  signedInAt: string;
}

