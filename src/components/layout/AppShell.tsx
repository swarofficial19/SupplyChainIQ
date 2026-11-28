import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Check,
  ClipboardList,
  FlaskConical,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ModuleId } from '../../types/supplyChain';
import { formatINR } from '../../utils/formatters';
import { DemoDataDisclosure, severityToTone, StatusIndicator } from '../ui/SharedUI';

interface NavGroup {
  group: string;
  items: Array<{ id: ModuleId; label: string; icon: React.FC<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Overview',
    items: [{ id: 'command-center', label: 'Command Center', icon: LayoutDashboard }],
  },
  {
    group: 'Inventory',
    items: [
      { id: 'products', label: 'All Products', icon: Package },
      { id: 'stock-levels', label: 'Stock Levels', icon: Layers },
      { id: 'stock-movement', label: 'Stock Movement', icon: Activity },
    ],
  },
  {
    group: 'Intelligence',
    items: [
      { id: 'forecasting', label: 'Demand Forecasting', icon: TrendingUp },
      { id: 'risk-center', label: 'Risk Center', icon: AlertOctagon },
      { id: 'scenario-lab', label: 'Scenario Lab', icon: FlaskConical },
    ],
  },
  {
    group: 'Operations',
    items: [
      { id: 'purchase-orders', label: 'Purchase Orders', icon: ClipboardList },
      { id: 'suppliers', label: 'Suppliers', icon: Users },
      { id: 'customer-orders', label: 'Customer Orders', icon: ShoppingCart },
      { id: 'shipments', label: 'Shipments', icon: Truck },
    ],
  },
  {
    group: 'Analytics',
    items: [
      { id: 'financial-intelligence', label: 'Financial Intelligence', icon: IndianRupee },
      { id: 'reports', label: 'Performance Reports', icon: BarChart3 },
    ],
  },
  {
    group: 'AI',
    items: [{ id: 'copilot', label: 'Supply Chain Copilot', icon: Bot }],
  },
  {
    group: 'Settings',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
];

const MODULE_META: Record<ModuleId, { section: string; label: string; subtitle: string }> = {
  'command-center': {
    section: 'Overview',
    label: 'Command Center',
    subtitle: 'Proactive visibility across stock, suppliers, orders & risk',
  },
  products: {
    section: 'Inventory',
    label: 'All Products',
    subtitle: 'Manage SKU catalog, thresholds & stock valuations',
  },
  'stock-levels': {
    section: 'Inventory',
    label: 'Stock Levels',
    subtitle: 'Warehouse coverage against safety stock & reorder points',
  },
  'stock-movement': {
    section: 'Inventory',
    label: 'Stock Movement',
    subtitle: 'Immutable ledger of receipts, dispatches & adjustments',
  },
  forecasting: {
    section: 'Intelligence',
    label: 'Demand Forecasting',
    subtitle: 'Statistical velocity models & smart replenishment queue',
  },
  'risk-center': {
    section: 'Intelligence',
    label: 'Risk Center',
    subtitle: 'Real-time operational & fulfillment exposure alerts',
  },
  'scenario-lab': {
    section: 'Intelligence',
    label: 'Scenario Lab',
    subtitle: 'Simulate supplier delays, demand surges & cost shocks',
  },
  'purchase-orders': {
    section: 'Operations',
    label: 'Purchase Orders',
    subtitle: 'Vendor procurement lifecycle & goods receipt control',
  },
  suppliers: {
    section: 'Operations',
    label: 'Suppliers',
    subtitle: 'Vendor scorecards & urgency-aware comparison',
  },
  'customer-orders': {
    section: 'Operations',
    label: 'Customer Orders',
    subtitle: 'B2B order SLA tracking & fulfillment risk mitigation',
  },
  shipments: {
    section: 'Operations',
    label: 'Shipments',
    subtitle: 'Simulated inbound tracking & delay impact analysis',
  },
  'financial-intelligence': {
    section: 'Analytics',
    label: 'Financial Intelligence',
    subtitle: 'Working capital, margin analytics & holding costs',
  },
  reports: {
    section: 'Analytics',
    label: 'Performance Reports',
    subtitle: 'Cross-functional intelligence & CSV exports',
  },
  copilot: {
    section: 'AI',
    label: 'Supply Chain Copilot',
    subtitle: 'Gemini-powered conversational operational analyst',
  },
  settings: {
    section: 'Settings',
    label: 'Settings',
    subtitle: 'Risk thresholds, regional defaults & demo state',
  },
};

const QUICK_PILL_TABS: Array<{ id: ModuleId; label: string }> = [
  { id: 'command-center', label: 'Overview' },
  { id: 'forecasting', label: 'Forecasts' },
  { id: 'scenario-lab', label: 'Scenario Lab' },
  { id: 'copilot', label: 'AI Copilot' },
];

const SupplyChainIQLogo: React.FC = () => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 30 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <defs>
      <linearGradient id="logoGrad" x1="0" y1="0" x2="30" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#9333EA" />
        <stop offset="100%" stopColor="#6366F1" />
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="28" height="28" rx="8" fill="rgba(22, 14, 38, 0.9)" stroke="rgba(167, 139, 250, 0.35)" strokeWidth="1.2" />
    <path
      d="M8 19.5L13 14L17 16.5L22 9.5"
      stroke="url(#logoGrad)"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="19.5" r="2.1" fill="#F59E0B" />
    <circle cx="13" cy="14" r="2.1" fill="#2DD4BF" />
    <circle cx="17" cy="16.5" r="2.1" fill="#A78BFA" />
    <circle cx="22" cy="9.5" r="2.3" fill="#EC4899" />
  </svg>
);

export const AppShell: React.FC<{
  children: React.ReactNode;
  onNavigateLanding?: () => void;
  onNavigateLogin?: () => void;
}> = ({ children, onNavigateLanding, onNavigateLogin }) => {
  const {
    state,
    activeModule,
    navigateTo,
    activeRisks,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    toastMessage,
    dismissToast,
    authUser,
    logout,
  } = useSupplyChain();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const openRiskCount = activeRisks.filter((r) => r.status === 'Open').length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const results: Array<{
      type: string;
      id: string;
      title: string;
      subtitle: string;
      module: ModuleId;
    }> = [];

    for (const p of state.products) {
      if (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Product',
          id: p.id,
          title: p.name,
          subtitle: `${p.sku} · ${p.availableQty} ${p.unit} · ${p.warehouse}`,
          module: 'products',
        });
      }
    }

    for (const s of state.suppliers) {
      if (s.name.toLowerCase().includes(q) || s.location.toLowerCase().includes(q)) {
        results.push({
          type: 'Supplier',
          id: s.id,
          title: s.name,
          subtitle: `${s.location} · ${s.reliabilityScore}% reliability`,
          module: 'suppliers',
        });
      }
    }

    for (const po of state.purchaseOrders) {
      if (po.id.toLowerCase().includes(q) || po.status.toLowerCase().includes(q)) {
        results.push({
          type: 'Purchase Order',
          id: po.id,
          title: po.id,
          subtitle: `${po.status} · ${po.items.length} item(s) · ETA ${po.expectedDeliveryDate}`,
          module: 'purchase-orders',
        });
      }
    }

    for (const shp of state.shipments) {
      if (
        shp.id.toLowerCase().includes(q) ||
        shp.carrier.toLowerCase().includes(q) ||
        shp.purchaseOrderId.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Shipment',
          id: shp.id,
          title: `${shp.id} (${shp.status})`,
          subtitle: `${shp.origin} → ${shp.destination}`,
          module: 'shipments',
        });
      }
    }

    for (const ord of state.customerOrders) {
      if (
        ord.id.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q) ||
        ord.customerCity.toLowerCase().includes(q)
      ) {
        const val = ord.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
        results.push({
          type: 'Customer Order',
          id: ord.id,
          title: `${ord.id} · ${ord.customerName}`,
          subtitle: `${ord.status} · ${formatINR(val)}`,
          module: 'customer-orders',
        });
      }
    }

    for (const rsk of activeRisks) {
      if (
        rsk.title.toLowerCase().includes(q) ||
        rsk.type.toLowerCase().includes(q) ||
        rsk.affectedEntityName.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Risk',
          id: rsk.id,
          title: rsk.title,
          subtitle: `${rsk.severity} · ${rsk.type}`,
          module: 'risk-center',
        });
      }
    }

    return results.slice(0, 12);
  }, [searchQuery, state, activeRisks]);

  const meta = MODULE_META[activeModule];

  const renderSidebarNav = (onSelect?: () => void) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary Navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.group}>
          <div className="px-3 mb-1.5 text-[11px] font-medium tracking-wider text-[#948FA6]/80">
            {group.group}
          </div>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigateTo(item.id);
                    onSelect?.();
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-xs font-medium rounded-xl transition-all duration-300 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'pill-tab-active text-white'
                      : 'text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#948FA6]'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'risk-center' && openRiskCount > 0 && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'text-white' : 'text-[#F87171]'
                      }`}
                    >
                      {openRiskCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="relative min-h-screen flex bg-gradient-to-br from-[#080410] via-[#0B0616] to-[#0E071B] text-white overflow-x-clip">
      {/* Ambient Diffused Background Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -top-40 -right-32 w-[620px] h-[620px] rounded-full opacity-30 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #8B5CF6 0%, #6366F1 40%, transparent 72%)' }}
        />
        <div
          className="absolute top-1/3 -left-40 w-[460px] h-[460px] rounded-full opacity-18 blur-[120px]"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-36 right-1/4 w-[500px] h-[500px] rounded-full opacity-20 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #EC4899 0%, transparent 70%)' }}
        />
      </div>

      {/* Desktop Glass Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#100820]/70 backdrop-blur-xl border-r border-white/[0.08] z-30">
        <button
          type="button"
          onClick={() => onNavigateLanding?.()}
          title="Back to SupplyChainIQ Home"
          className="h-16 flex items-center gap-3 px-4 border-b border-white/[0.08] shrink-0 text-left hover:bg-white/[0.02] transition-colors"
        >
          <SupplyChainIQLogo />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            SupplyChainIQ
          </span>
        </button>

        {renderSidebarNav()}

        <div className="p-3.5 border-t border-white/[0.08] text-[11px] text-[#948FA6]">
          <div className="font-medium text-white truncate">{state.settings.companyName}</div>
          <div className="mt-0.5 text-[#948FA6]/80">Demo environment · INR (₹)</div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#100820]/95 backdrop-blur-xl border-r border-white/[0.1] flex flex-col h-full z-10">
            <div className="h-16 flex items-center justify-between px-4 border-b border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateLanding?.();
                }}
                className="flex items-center gap-2.5 text-left"
              >
                <SupplyChainIQLogo />
                <span className="font-display text-base font-bold text-white">SupplyChainIQ</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-[#948FA6] hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarNav(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="relative z-10 flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#080410]/75 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Left: Bold Page Title & Muted One-Line Subtitle */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-[#9CA3AF] hover:text-white bg-white/[0.04] border border-white/[0.08] rounded-xl"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-white tracking-tight truncate">
                  {meta.label}
                </h2>
                <span className="hidden sm:inline text-xs text-[#948FA6]">· {meta.section}</span>
              </div>
              <p className="text-[11px] sm:text-xs text-[#948FA6] truncate">{meta.subtitle}</p>
            </div>
          </div>

          {/* Right: Floating Pill Glass Nav + Utility Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Floating Pill Navigation Bar */}
            <nav
              aria-label="Workspace quick tabs"
              className="hidden xl:flex items-center gap-1 p-1 rounded-full glass-pill-bar"
            >
              {QUICK_PILL_TABS.map((tab) => {
                const isActive = activeModule === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => navigateTo(tab.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'pill-tab-active text-white'
                        : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* Global Search */}
            <div className="relative" ref={searchRef}>
              <div className="flex items-center glass-pill-bar rounded-full px-3 py-1.5 focus-within:border-violet-400/50 transition-colors w-40 sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#948FA6] shrink-0 mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search SKUs, POs..."
                  aria-label="Global search"
                  className="bg-transparent text-xs text-white placeholder-[#948FA6] focus:outline-none w-full"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="text-[#948FA6] hover:text-white ml-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="hidden md:inline font-mono text-[10px] text-[#948FA6] ml-1">⌘K</span>
                )}
              </div>

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-surface rounded-2xl shadow-2xl overflow-hidden z-40 border border-white/[0.12]">
                  <div className="px-4 py-2.5 border-b border-white/[0.08] text-[11px] text-[#948FA6] flex justify-between">
                    <span>Search Results</span>
                    <span className="font-mono tabular-nums">{searchResults.length} matches</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                    {searchResults.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-[#948FA6]">
                        No matching products, suppliers, orders, shipments, or risks.
                      </div>
                    ) : (
                      searchResults.map((res) => (
                        <button
                          key={`${res.type}-${res.id}`}
                          type="button"
                          onClick={() => {
                            navigateTo(res.module, res.id);
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-white/[0.06] transition-colors flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-white truncate">
                              {res.title}
                            </div>
                            <div className="text-[11px] text-[#948FA6] truncate mt-0.5">
                              <span>{res.type}</span>
                              <span className="mx-1.5 opacity-50">·</span>
                              <span>{res.subtitle}</span>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#948FA6] shrink-0" />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label="Notifications"
                className="relative p-2 text-[#9CA3AF] hover:text-white glass-pill-bar rounded-full hover:border-violet-400/40 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[#EC4899] text-white font-mono text-[10px] font-semibold rounded-full flex items-center justify-center tabular-nums shadow-[0_0_10px_rgba(236,72,153,0.7)]">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-surface rounded-2xl shadow-2xl overflow-hidden z-40 border border-white/[0.12]">
                  <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      Intelligence Alerts ({unreadCount} unread)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] text-[#A78BFA] hover:text-white flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        Mark read
                      </button>
                      <button
                        type="button"
                        onClick={clearNotifications}
                        className="text-[11px] text-[#948FA6] hover:text-[#F87171] flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-white/[0.06]">
                    {state.notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-[#948FA6]">
                        All notifications cleared.
                      </div>
                    ) : (
                      state.notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            navigateTo(n.targetModule, n.entityId);
                            setNotificationsOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-white/[0.06] transition-colors ${
                            n.read ? 'opacity-65' : 'bg-violet-500/[0.05]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <StatusIndicator label={n.category} tone={severityToTone(n.severity)} />
                            <span className="font-mono text-[10px] text-[#948FA6]">{n.timestamp}</span>
                          </div>
                          <div className="text-xs font-medium text-white mt-1">{n.title}</div>
                          <div className="text-[11px] text-[#948FA6] mt-0.5 line-clamp-2">
                            {n.message}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="User profile menu"
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 glass-pill-bar rounded-full hover:border-violet-400/40 transition-colors"
              >
                {!avatarError ? (
                  <img
                    src="/src/assets/images/avatar_ops_director_1795895897140.jpg"
                    alt="Vikramaditya Rao"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="w-6 h-6 rounded-full object-cover ring-1 ring-violet-400/40"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-violet-500/25 text-violet-200 text-[11px] font-semibold flex items-center justify-center">
                    VR
                  </div>
                )}
                <span className="hidden md:inline text-xs font-medium text-white whitespace-nowrap">
                  {authUser ? authUser.name : 'V. Rao'}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 glass-surface rounded-2xl shadow-2xl py-2 z-40 border border-white/[0.12]">
                  <div className="px-4 py-2.5 border-b border-white/[0.08]">
                    <div className="text-xs font-semibold text-white truncate">
                      {authUser ? authUser.name : 'Vikramaditya Rao'}
                    </div>
                    <div className="text-[11px] text-[#948FA6] truncate">
                      {authUser ? authUser.role : 'VP Supply Chain Operations'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('copilot');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] flex items-center gap-2"
                  >
                    <Bot className="w-3.5 h-3.5 text-[#A78BFA]" />
                    Ask Supply Chain Copilot
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('scenario-lab');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] flex items-center gap-2"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    Open Scenario Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] flex items-center gap-2"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#948FA6]" />
                    Platform Settings
                  </button>
                  <div className="my-1 border-t border-white/[0.08]" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                      onNavigateLogin?.();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-[#F87171] hover:text-white hover:bg-white/[0.05] flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {authUser ? 'Sign Out / Switch Demo' : 'Go to Login Page'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Sub-header Demo Disclosure Strip */}
        <div className="px-4 sm:px-6 py-2 border-b border-white/[0.05] bg-white/[0.015] flex flex-wrap items-center justify-between gap-2">
          <DemoDataDisclosure />
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => navigateTo('scenario-lab')}
              className="text-[#2DD4BF] hover:text-white font-medium transition-colors whitespace-nowrap"
            >
              Simulate Disruption
            </button>
            <span className="text-white/20" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateTo('copilot')}
              className="text-[#A78BFA] hover:text-white font-medium transition-colors whitespace-nowrap"
            >
              Ask AI Copilot
            </button>
          </div>
        </div>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Glass Action Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 glass-surface border border-violet-400/35 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-3 text-xs">
          <Boxes className="w-4 h-4 text-[#2DD4BF] shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-[#948FA6] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
