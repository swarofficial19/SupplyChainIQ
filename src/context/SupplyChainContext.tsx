import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_TODAY, INITIAL_SUPPLY_CHAIN_STATE } from '../data/seedData';
import type {
  AppNotification,
  AppSettings,
  AuthUser,
  CustomerOrder,
  CustomerOrderStatus,
  ModuleId,
  Product,
  PurchaseOrder,
  PurchaseOrderStatus,
  RiskItem,
  RiskStatus,
  ScenarioParams,
  Shipment,
  ShipmentStatus,
  StockMovement,
  StockMovementType,
  Supplier,
  SupplyChainState,
} from '../types/supplyChain';
import { computeActiveRisks, computeFinancialSummary, computeReplenishmentRecommendations } from '../utils/calculations';
import { addDaysISO } from '../utils/formatters';

const STORAGE_KEY = 'supplychainiq_state_v1';
const AUTH_STORAGE_KEY = 'supplychainiq_auth_v1';
const USERS_STORAGE_KEY = 'supplychainiq_local_users_v1';

interface StoredLocalAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  password: string;
}

const DEMO_PERSONAS: Record<'executive' | 'analyst', AuthUser> = {
  executive: {
    id: 'USR-DEMO-01',
    name: 'Vikramaditya Rao',
    email: 'vikram.rao@meridian-distrib.in',
    role: 'VP Supply Chain Operations',
    company: 'Meridian ElectroDistrib India Pvt. Ltd.',
    isDemo: true,
    signedInAt: DEMO_TODAY,
  },
  analyst: {
    id: 'USR-DEMO-02',
    name: 'Ananya Deshmukh',
    email: 'ananya.d@meridian-distrib.in',
    role: 'Procurement & Risk Lead',
    company: 'Meridian ElectroDistrib India Pvt. Ltd.',
    isDemo: true,
    signedInAt: DEMO_TODAY,
  },
};

interface NavigationTarget {
  module: ModuleId;
  entityId?: string;
}

interface SupplyChainContextValue {
  state: SupplyChainState;
  activeModule: ModuleId;
  focusedEntityId: string | null;
  navigateTo: (module: ModuleId, entityId?: string) => void;
  clearFocusedEntity: () => void;
  activeRisks: RiskItem[];
  replenishmentRecommendations: ReturnType<typeof computeReplenishmentRecommendations>;
  financialSummary: ReturnType<typeof computeFinancialSummary>;
  scenarioParams: ScenarioParams;
  setScenarioParams: React.Dispatch<React.SetStateAction<ScenarioParams>>;

  // Inventory actions
  addProduct: (product: Omit<Product, 'id' | 'lastUpdated'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (params: {
    productId: string;
    type: StockMovementType;
    quantityDelta: number;
    reason: string;
    referenceId?: string;
  }) => void;

  // Supplier actions
  addSupplier: (supplier: Omit<Supplier, 'id'>) => Supplier;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;

  // Purchase Order actions
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'orderDate'>) => PurchaseOrder;
  updatePurchaseOrder: (id: string, updates: Partial<PurchaseOrder>) => void;
  updatePurchaseOrderStatus: (id: string, status: PurchaseOrderStatus) => void;
  receivePurchaseOrder: (id: string) => void;

  // Shipment actions
  updateShipmentStatus: (id: string, status: ShipmentStatus, delayDays?: number, delayReason?: string) => void;

  // Customer Order actions
  createCustomerOrder: (order: Omit<CustomerOrder, 'id' | 'orderDate'>) => CustomerOrder;
  updateCustomerOrder: (id: string, updates: Partial<CustomerOrder>) => void;
  updateCustomerOrderStatus: (id: string, status: CustomerOrderStatus) => void;

  // Risk & Notification actions
  setRiskStatus: (riskId: string, status: RiskStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  addNotification: (notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void;

  // Settings & Reset
  updateSettings: (updates: Partial<AppSettings>) => void;
  resetDemoData: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  dismissToast: () => void;

  // Auth & Demo Session
  authUser: AuthUser | null;
  loginWithCredentials: (email: string, password: string) => { ok: boolean; error?: string };
  registerAccount: (params: {
    name: string;
    email: string;
    role: string;
    password: string;
  }) => { ok: boolean; error?: string };
  loginWithDemo: (persona?: 'executive' | 'analyst') => AuthUser;
  logout: () => void;
}

const SupplyChainContext = createContext<SupplyChainContextValue | null>(null);

function loadInitialState(): SupplyChainState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SUPPLY_CHAIN_STATE;
    const parsed = JSON.parse(raw) as SupplyChainState;
    if (!parsed || !Array.isArray(parsed.products) || parsed.products.length === 0) {
      return INITIAL_SUPPLY_CHAIN_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_SUPPLY_CHAIN_STATE;
  }
}

function loadInitialAuth(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export const SupplyChainProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SupplyChainState>(loadInitialState);
  const [authUser, setAuthUser] = useState<AuthUser | null>(loadInitialAuth);
  const [activeModule, setActiveModule] = useState<ModuleId>('command-center');
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [scenarioParams, setScenarioParams] = useState<ScenarioParams>({
    presetName: 'Primary Supplier Delay',
    supplierDelayDays: 5,
    demandIncreasePct: 0,
    procurementCostIncreasePct: 0,
    shippingCostIncreasePct: 0,
    targetSupplierId: 'SUP-01',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const navigateTo = (module: ModuleId, entityId?: string) => {
    setActiveModule(module);
    setFocusedEntityId(entityId ?? null);
  };

  const clearFocusedEntity = () => setFocusedEntityId(null);

  const activeRisks = useMemo(() => computeActiveRisks(state), [state]);
  const replenishmentRecommendations = useMemo(
    () => computeReplenishmentRecommendations(state),
    [state]
  );
  const financialSummary = useMemo(() => computeFinancialSummary(state), [state]);

  const addProduct: SupplyChainContextValue['addProduct'] = (productInput) => {
    const newId = `PRD-${Math.floor(200 + Math.random() * 799)}`;
    const created: Product = {
      ...productInput,
      id: newId,
      lastUpdated: DEMO_TODAY,
    };
    setState((prev) => ({
      ...prev,
      products: [created, ...prev.products],
    }));
    showToast(`Added product ${created.name} (${created.sku})`);
    return created;
  };

  const updateProduct: SupplyChainContextValue['updateProduct'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, ...updates, lastUpdated: DEMO_TODAY } : p
      ),
    }));
    showToast('Product record updated');
  };

  const deleteProduct: SupplyChainContextValue['deleteProduct'] = (id) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
    showToast('Product removed from catalog');
  };

  const adjustStock: SupplyChainContextValue['adjustStock'] = ({
    productId,
    type,
    quantityDelta,
    reason,
    referenceId,
  }) => {
    setState((prev) => {
      const target = prev.products.find((p) => p.id === productId);
      if (!target) return prev;
      const previousQty = target.availableQty;
      const newQty = Math.max(0, previousQty + quantityDelta);
      const movement: StockMovement = {
        id: `MOV-${Math.floor(1000 + Math.random() * 8999)}`,
        productId: target.id,
        sku: target.sku,
        productName: target.name,
        warehouse: target.warehouse,
        type,
        quantityDelta: newQty - previousQty,
        previousQty,
        newQty,
        reason,
        referenceId,
        timestamp: `${DEMO_TODAY} ${new Date().toTimeString().slice(0, 5)}`,
        performedBy: 'Vikramaditya Rao',
      };
      return {
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, availableQty: newQty, lastUpdated: DEMO_TODAY } : p
        ),
        stockMovements: [movement, ...prev.stockMovements],
      };
    });
    showToast('Stock level adjusted and logged');
  };

  const addSupplier: SupplyChainContextValue['addSupplier'] = (supplierInput) => {
    const newId = `SUP-0${state.suppliers.length + 1}`;
    const created: Supplier = {
      ...supplierInput,
      id: newId,
    };
    setState((prev) => ({
      ...prev,
      suppliers: [created, ...prev.suppliers],
    }));
    showToast(`Supplier ${created.name} added`);
    return created;
  };

  const updateSupplier: SupplyChainContextValue['updateSupplier'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    showToast('Supplier profile updated');
  };

  const createPurchaseOrder: SupplyChainContextValue['createPurchaseOrder'] = (poInput) => {
    const num = 888 + state.purchaseOrders.length;
    const created: PurchaseOrder = {
      ...poInput,
      id: `PO-2026-${num}`,
      orderDate: DEMO_TODAY,
    };

    setState((prev) => {
      const poSubtotal = created.items.reduce((s, i) => s + i.quantity * i.unitCost, 0) + created.shippingCost;
      const supplier = prev.suppliers.find((s) => s.id === created.supplierId);
      let nextShipments = prev.shipments;

      // If created as Shipped directly, create a corresponding simulated shipment
      if (created.status === 'Shipped') {
        const shp: Shipment = {
          id: `SHP-${406 + prev.shipments.length}`,
          purchaseOrderId: created.id,
          supplierId: created.supplierId,
          carrier: 'BlueDart Express Cargo (Demo Sim)',
          origin: supplier?.location ?? 'Supplier Hub',
          destination: created.warehouse,
          dispatchDate: DEMO_TODAY,
          expectedArrival: created.expectedDeliveryDate,
          status: 'Dispatched',
          delayDays: 0,
          freightCost: created.shippingCost,
          items: created.items.map((i) => ({
            productId: i.productId,
            productName: i.productName,
            quantity: i.quantity,
          })),
          timeline: [
            {
              timestamp: `${DEMO_TODAY} 10:15`,
              location: supplier?.location ?? 'Origin Hub',
              status: 'Dispatched',
              detail: `Created & dispatched with ${created.id}.`,
            },
          ],
          isSimulated: true,
        };
        nextShipments = [shp, ...prev.shipments];
      }

      return {
        ...prev,
        purchaseOrders: [created, ...prev.purchaseOrders],
        shipments: nextShipments,
        suppliers: prev.suppliers.map((s) =>
          s.id === created.supplierId
            ? {
                ...s,
                totalPurchaseValue: s.totalPurchaseValue + poSubtotal,
                totalOrdersCount: s.totalOrdersCount + 1,
              }
            : s
        ),
        notifications: [
          {
            id: `NTF-${Date.now()}`,
            title: `Purchase Order Created: ${created.id}`,
            message: `${created.items.length} SKU(s) ordered from ${supplier?.name ?? created.supplierId} (${created.status}).`,
            severity: 'Low',
            category: 'Procurement',
            timestamp: `${DEMO_TODAY} 12:00`,
            read: false,
            targetModule: 'purchase-orders',
            entityId: created.id,
          },
          ...prev.notifications,
        ],
      };
    });

    showToast(`Purchase Order ${created.id} created (${created.status})`);
    return created;
  };

  const updatePurchaseOrder: SupplyChainContextValue['updatePurchaseOrder'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((po) => (po.id === id ? { ...po, ...updates } : po)),
    }));
    showToast(`Purchase Order ${id} updated`);
  };

  const updatePurchaseOrderStatus: SupplyChainContextValue['updatePurchaseOrderStatus'] = (id, status) => {
    if (status === 'Received') {
      receivePurchaseOrder(id);
      return;
    }

    setState((prev) => {
      const targetPo = prev.purchaseOrders.find((p) => p.id === id);
      if (!targetPo) return prev;
      let nextShipments = prev.shipments;

      if (status === 'Shipped' && !prev.shipments.some((s) => s.purchaseOrderId === id)) {
        const supplier = prev.suppliers.find((s) => s.id === targetPo.supplierId);
        const newShipment: Shipment = {
          id: `SHP-${406 + prev.shipments.length}`,
          purchaseOrderId: targetPo.id,
          supplierId: targetPo.supplierId,
          carrier: 'SafeExpress Logistics (Demo Sim)',
          origin: supplier?.location ?? 'Supplier Hub',
          destination: targetPo.warehouse,
          dispatchDate: DEMO_TODAY,
          expectedArrival: targetPo.expectedDeliveryDate,
          status: 'Dispatched',
          delayDays: 0,
          freightCost: targetPo.shippingCost,
          items: targetPo.items.map((i) => ({
            productId: i.productId,
            productName: i.productName,
            quantity: i.quantity,
          })),
          timeline: [
            {
              timestamp: `${DEMO_TODAY} 11:00`,
              location: supplier?.location ?? 'Origin Facility',
              status: 'Dispatched',
              detail: `Shipment initiated for ${targetPo.id}.`,
            },
          ],
          isSimulated: true,
        };
        nextShipments = [newShipment, ...prev.shipments];
      }

      return {
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((po) =>
          po.id === id ? { ...po, status } : po
        ),
        shipments: nextShipments,
      };
    });
    showToast(`${id} status changed to ${status}`);
  };

  const receivePurchaseOrder: SupplyChainContextValue['receivePurchaseOrder'] = (id) => {
    setState((prev) => {
      const po = prev.purchaseOrders.find((p) => p.id === id);
      if (!po || po.status === 'Received') return prev;

      const movements: StockMovement[] = [];
      const updatedProducts = prev.products.map((prod) => {
        const item = po.items.find((i) => i.productId === prod.id);
        if (!item) return prod;
        const delta = Math.max(0, item.quantity - item.receivedQuantity);
        if (delta === 0) return prod;

        const newQty = prod.availableQty + delta;
        movements.push({
          id: `MOV-${Math.floor(1000 + Math.random() * 8999)}-${prod.id.slice(-2)}`,
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          warehouse: po.warehouse,
          type: 'Inbound Receipt',
          quantityDelta: delta,
          previousQty: prod.availableQty,
          newQty,
          reason: `Goods received for ${po.id}`,
          referenceId: po.id,
          timestamp: `${DEMO_TODAY} ${new Date().toTimeString().slice(0, 5)}`,
          performedBy: 'Vikramaditya Rao',
        });

        return {
          ...prod,
          availableQty: newQty,
          lastUpdated: DEMO_TODAY,
        };
      });

      return {
        ...prev,
        products: updatedProducts,
        stockMovements: [...movements, ...prev.stockMovements],
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === id
            ? {
                ...p,
                status: 'Received',
                receivedDate: DEMO_TODAY,
                items: p.items.map((i) => ({ ...i, receivedQuantity: i.quantity })),
              }
            : p
        ),
        shipments: prev.shipments.map((s) =>
          s.purchaseOrderId === id
            ? {
                ...s,
                status: 'Delivered',
                actualArrival: DEMO_TODAY,
                timeline: [
                  ...s.timeline,
                  {
                    timestamp: `${DEMO_TODAY} 14:30`,
                    location: po.warehouse,
                    status: 'Delivered',
                    detail: `GRN completed and stock incremented for ${po.id}.`,
                  },
                ],
              }
            : s
        ),
      };
    });
    showToast(`Goods received for ${id}; inventory & movements updated`);
  };

  const updateShipmentStatus: SupplyChainContextValue['updateShipmentStatus'] = (
    id,
    status,
    delayDays = 0,
    delayReason
  ) => {
    setState((prev) => {
      const target = prev.shipments.find((s) => s.id === id);
      if (!target) return prev;

      const updatedShipment: Shipment = {
        ...target,
        status,
        delayDays: status === 'Delayed' ? Math.max(1, delayDays || 3) : status === 'Delivered' ? target.delayDays : 0,
        delayReason: status === 'Delayed' ? delayReason || 'Simulated carrier transit congestion' : undefined,
        expectedArrival:
          status === 'Delayed'
            ? addDaysISO(target.expectedArrival, Math.max(1, delayDays || 3))
            : target.expectedArrival,
        actualArrival: status === 'Delivered' ? DEMO_TODAY : target.actualArrival,
        timeline: [
          ...target.timeline,
          {
            timestamp: `${DEMO_TODAY} ${new Date().toTimeString().slice(0, 5)}`,
            location: status === 'Delivered' ? target.destination : 'Regional Transit Hub',
            status,
            detail:
              status === 'Delayed'
                ? `Simulated delay (+${Math.max(1, delayDays || 3)}d): ${delayReason || 'Carrier route disruption'}.`
                : `Status updated to ${status} (Demo Simulation).`,
          },
        ],
      };

      const nextNotifications =
        status === 'Delayed'
          ? [
              {
                id: `NTF-${Date.now()}`,
                title: `Shipment Delay Alert: ${target.id} (+${updatedShipment.delayDays}d)`,
                message: `${updatedShipment.delayReason}. Review Delay Impact Analysis.`,
                severity: 'Critical' as const,
                category: 'Logistics Alert',
                timestamp: `${DEMO_TODAY} 12:00`,
                read: false,
                targetModule: 'shipments' as ModuleId,
                entityId: target.id,
              },
              ...prev.notifications,
            ]
          : prev.notifications;

      return {
        ...prev,
        shipments: prev.shipments.map((s) => (s.id === id ? updatedShipment : s)),
        notifications: nextNotifications,
      };
    });

    if (status === 'Delivered') {
      const target = state.shipments.find((s) => s.id === id);
      if (target) {
        receivePurchaseOrder(target.purchaseOrderId);
        return;
      }
    }
    showToast(`Shipment ${id} marked as ${status}`);
  };

  const createCustomerOrder: SupplyChainContextValue['createCustomerOrder'] = (orderInput) => {
    const newId = `ORD-${5115 + state.customerOrders.length}`;
    const created: CustomerOrder = {
      ...orderInput,
      id: newId,
      orderDate: DEMO_TODAY,
    };

    setState((prev) => {
      // Reserve stock for newly created active order
      const updatedProducts = prev.products.map((p) => {
        const line = created.items.find((i) => i.productId === p.id);
        if (!line) return p;
        return {
          ...p,
          reservedQty: p.reservedQty + line.quantity,
          lastUpdated: DEMO_TODAY,
        };
      });
      return {
        ...prev,
        products: updatedProducts,
        customerOrders: [created, ...prev.customerOrders],
      };
    });

    showToast(`Customer Order ${created.id} created & stock reserved`);
    return created;
  };

  const updateCustomerOrder: SupplyChainContextValue['updateCustomerOrder'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      customerOrders: prev.customerOrders.map((o) => (o.id === id ? { ...o, ...updates } : o)),
    }));
    showToast(`Order ${id} updated`);
  };

  const updateCustomerOrderStatus: SupplyChainContextValue['updateCustomerOrderStatus'] = (id, status) => {
    setState((prev) => {
      const existing = prev.customerOrders.find((o) => o.id === id);
      if (!existing) return prev;
      let updatedProducts = prev.products;
      const movements: StockMovement[] = [];

      // If transitioning to Shipped/Delivered from an unshipped state, deduct available & reserved
      const wasUnshipped = !['Shipped', 'Delivered', 'Cancelled'].includes(existing.status);
      const isNowDispatched = status === 'Shipped' || status === 'Delivered';

      if (wasUnshipped && isNowDispatched) {
        updatedProducts = prev.products.map((p) => {
          const item = existing.items.find((i) => i.productId === p.id);
          if (!item) return p;
          const newAvail = Math.max(0, p.availableQty - item.quantity);
          const newRes = Math.max(0, p.reservedQty - item.quantity);
          movements.push({
            id: `MOV-${Math.floor(1000 + Math.random() * 8999)}-${p.id.slice(-2)}`,
            productId: p.id,
            sku: p.sku,
            productName: p.name,
            warehouse: p.warehouse,
            type: 'Outbound Dispatch',
            quantityDelta: -(p.availableQty - newAvail),
            previousQty: p.availableQty,
            newQty: newAvail,
            reason: `Dispatched customer order ${existing.id} (${existing.customerName})`,
            referenceId: existing.id,
            timestamp: `${DEMO_TODAY} ${new Date().toTimeString().slice(0, 5)}`,
            performedBy: 'Vikramaditya Rao',
          });
          return {
            ...p,
            availableQty: newAvail,
            reservedQty: newRes,
            lastUpdated: DEMO_TODAY,
          };
        });
      } else if (wasUnshipped && status === 'Cancelled') {
        updatedProducts = prev.products.map((p) => {
          const item = existing.items.find((i) => i.productId === p.id);
          if (!item) return p;
          return {
            ...p,
            reservedQty: Math.max(0, p.reservedQty - item.quantity),
          };
        });
      }

      return {
        ...prev,
        products: updatedProducts,
        stockMovements: [...movements, ...prev.stockMovements],
        customerOrders: prev.customerOrders.map((o) =>
          o.id === id ? { ...o, status } : o
        ),
      };
    });
    showToast(`Order ${id} updated to ${status}`);
  };

  const setRiskStatus: SupplyChainContextValue['setRiskStatus'] = (riskId, status) => {
    setState((prev) => ({
      ...prev,
      riskStatuses: {
        ...prev.riskStatuses,
        [riskId]: status,
      },
    }));
    showToast(`Risk marked as ${status}`);
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const clearNotifications = () => {
    setState((prev) => ({ ...prev, notifications: [] }));
  };

  const addNotification: SupplyChainContextValue['addNotification'] = (notif) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          ...notif,
          id: `NTF-${Date.now()}`,
          timestamp: `${DEMO_TODAY} ${new Date().toTimeString().slice(0, 5)}`,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const updateSettings: SupplyChainContextValue['updateSettings'] = (updates) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
    showToast('Settings saved');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_SUPPLY_CHAIN_STATE);
    showToast('Demonstration dataset restored to defaults');
  };

  const loginWithCredentials: SupplyChainContextValue['loginWithCredentials'] = (
    email,
    password
  ) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return { ok: false, error: 'Please enter both email and password.' };
    }

    // Built-in presentation demo credentials
    if (
      normalizedEmail === 'vikram.rao@meridian-distrib.in' &&
      password === 'SupplyChainIQ#2026'
    ) {
      const user: AuthUser = {
        ...DEMO_PERSONAS.executive,
        signedInAt: new Date().toISOString(),
      };
      setAuthUser(user);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } catch {
        // ignore
      }
      showToast(`Signed in as ${user.name}`);
      return { ok: true };
    }

    try {
      const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
      const accounts = rawUsers ? (JSON.parse(rawUsers) as StoredLocalAccount[]) : [];
      const matched = accounts.find(
        (acc) => acc.email.toLowerCase() === normalizedEmail && acc.password === password
      );
      if (matched) {
        const user: AuthUser = {
          id: matched.id,
          name: matched.name,
          email: matched.email,
          role: matched.role || 'Supply Chain Manager',
          company: state.settings.companyName,
          isDemo: false,
          signedInAt: new Date().toISOString(),
        };
        setAuthUser(user);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
        showToast(`Welcome back, ${user.name}`);
        return { ok: true };
      }
    } catch {
      // ignore storage errors
    }

    return {
      ok: false,
      error: 'Invalid credentials. Use the demo credentials or choose Instant Demo Login below.',
    };
  };

  const registerAccount: SupplyChainContextValue['registerAccount'] = ({
    name,
    email,
    role,
    password,
  }) => {
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!trimmedName || !normalizedEmail || password.length < 6) {
      return {
        ok: false,
        error: 'Provide a full name, valid email, and password (at least 6 characters).',
      };
    }

    try {
      const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
      const accounts = rawUsers ? (JSON.parse(rawUsers) as StoredLocalAccount[]) : [];
      if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const newAcc: StoredLocalAccount = {
        id: `USR-${Date.now()}`,
        name: trimmedName,
        email: normalizedEmail,
        role: role.trim() || 'Operations Manager',
        password,
      };
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([...accounts, newAcc]));

      const user: AuthUser = {
        id: newAcc.id,
        name: newAcc.name,
        email: newAcc.email,
        role: newAcc.role,
        company: state.settings.companyName,
        isDemo: false,
        signedInAt: new Date().toISOString(),
      };
      setAuthUser(user);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      showToast(`Workspace account created for ${user.name}`);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to save local account in browser storage.' };
    }
  };

  const loginWithDemo: SupplyChainContextValue['loginWithDemo'] = (persona = 'executive') => {
    const user: AuthUser = {
      ...DEMO_PERSONAS[persona],
      company: state.settings.companyName,
      signedInAt: new Date().toISOString(),
    };
    setAuthUser(user);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
    showToast(`Signed in with Demo Account (${user.name})`);
    return user;
  };

  const logout = () => {
    setAuthUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Signed out of workspace');
  };

  return (
    <SupplyChainContext.Provider
      value={{
        state,
        activeModule,
        focusedEntityId,
        navigateTo,
        clearFocusedEntity,
        activeRisks,
        replenishmentRecommendations,
        financialSummary,
        scenarioParams,
        setScenarioParams,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        addSupplier,
        updateSupplier,
        createPurchaseOrder,
        updatePurchaseOrder,
        updatePurchaseOrderStatus,
        receivePurchaseOrder,
        updateShipmentStatus,
        createCustomerOrder,
        updateCustomerOrder,
        updateCustomerOrderStatus,
        setRiskStatus,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        addNotification,
        updateSettings,
        resetDemoData,
        toastMessage,
        showToast,
        dismissToast: () => setToastMessage(null),
        authUser,
        loginWithCredentials,
        registerAccount,
        loginWithDemo,
        logout,
      }}
    >
      {children}
    </SupplyChainContext.Provider>
  );
};

export function useSupplyChain() {
  const ctx = useContext(SupplyChainContext);
  if (!ctx) throw new Error('useSupplyChain must be used inside SupplyChainProvider');
  return ctx;
}
