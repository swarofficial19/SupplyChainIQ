import React, { useCallback, useEffect, useState } from 'react';
import { SupplyChainProvider, useSupplyChain } from './context/SupplyChainContext';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './components/landing/LandingPage';
import type { ModuleId } from './types/supplyChain';
import { CommandCenter } from './components/modules/CommandCenter';
import { InventoryModule } from './components/modules/InventoryModule';
import { DemandForecastingModule } from './components/modules/DemandForecastingModule';
import { RiskCenterModule } from './components/modules/RiskCenterModule';
import { ScenarioLabModule } from './components/modules/ScenarioLabModule';
import { PurchaseOrdersModule } from './components/modules/PurchaseOrdersModule';
import { SuppliersModule } from './components/modules/SuppliersModule';
import { CustomerOrdersModule } from './components/modules/CustomerOrdersModule';
import { ShipmentsModule } from './components/modules/ShipmentsModule';
import { FinancialIntelligenceModule } from './components/modules/FinancialIntelligenceModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { CopilotModule } from './components/modules/CopilotModule';
import { SettingsModule } from './components/modules/SettingsModule';

const VALID_MODULES: ModuleId[] = [
  'command-center',
  'products',
  'stock-levels',
  'stock-movement',
  'forecasting',
  'risk-center',
  'scenario-lab',
  'purchase-orders',
  'suppliers',
  'customer-orders',
  'shipments',
  'financial-intelligence',
  'reports',
  'copilot',
  'settings',
];

function parseRouteFromLocation(): { isPlatform: boolean; module: ModuleId } {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/') {
    return { isPlatform: false, module: 'command-center' };
  }
  if (path === '/app' || path === '/dashboard') {
    return { isPlatform: true, module: 'command-center' };
  }
  if (path === '/scenario-lab' || path === '/app/scenario-lab') {
    return { isPlatform: true, module: 'scenario-lab' };
  }
  const segment = path.replace(/^\/app\//, '').replace(/^\//, '') as ModuleId;
  if (VALID_MODULES.includes(segment)) {
    return { isPlatform: true, module: segment };
  }
  return { isPlatform: true, module: 'command-center' };
}

const ActiveModuleRouter: React.FC = () => {
  const { activeModule } = useSupplyChain();

  switch (activeModule) {
    case 'command-center':
      return <CommandCenter />;
    case 'products':
      return <InventoryModule mode="products" />;
    case 'stock-levels':
      return <InventoryModule mode="stock-levels" />;
    case 'stock-movement':
      return <InventoryModule mode="stock-movement" />;
    case 'forecasting':
      return <DemandForecastingModule />;
    case 'risk-center':
      return <RiskCenterModule />;
    case 'scenario-lab':
      return <ScenarioLabModule />;
    case 'purchase-orders':
      return <PurchaseOrdersModule />;
    case 'suppliers':
      return <SuppliersModule />;
    case 'customer-orders':
      return <CustomerOrdersModule />;
    case 'shipments':
      return <ShipmentsModule />;
    case 'financial-intelligence':
      return <FinancialIntelligenceModule />;
    case 'reports':
      return <ReportsModule />;
    case 'copilot':
      return <CopilotModule />;
    case 'settings':
      return <SettingsModule />;
    default:
      return <CommandCenter />;
  }
};

const AppRoutes: React.FC = () => {
  const { activeModule, navigateTo } = useSupplyChain();
  const [isPlatformView, setIsPlatformView] = useState<boolean>(() => {
    return parseRouteFromLocation().isPlatform;
  });

  // Sync initial deep-linked module (e.g. /app/scenario-lab or /dashboard)
  useEffect(() => {
    const parsed = parseRouteFromLocation();
    setIsPlatformView(parsed.isPlatform);
    if (parsed.isPlatform) {
      navigateTo(parsed.module);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle browser back / forward navigation
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromLocation();
      setIsPlatformView(parsed.isPlatform);
      if (parsed.isPlatform) {
        navigateTo(parsed.module);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep URL synchronized when navigating modules inside the platform
  useEffect(() => {
    if (!isPlatformView) return;
    const expectedPath =
      activeModule === 'command-center' ? '/app' : `/app/${activeModule}`;
    if (window.location.pathname !== expectedPath) {
      window.history.replaceState({ view: 'platform', module: activeModule }, '', expectedPath);
    }
  }, [activeModule, isPlatformView]);

  const handleLaunchPlatform = useCallback(
    (module: ModuleId = 'command-center') => {
      navigateTo(module);
      const targetPath = module === 'command-center' ? '/app' : `/app/${module}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: 'platform', module }, '', targetPath);
      }
      setIsPlatformView(true);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [navigateTo]
  );

  const handleNavigateLanding = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({ view: 'landing' }, '', '/');
    }
    setIsPlatformView(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (!isPlatformView) {
    return <LandingPage onLaunchPlatform={handleLaunchPlatform} />;
  }

  return (
    <AppShell onNavigateLanding={handleNavigateLanding}>
      <ActiveModuleRouter />
    </AppShell>
  );
};

export default function App() {
  return (
    <SupplyChainProvider>
      <AppRoutes />
    </SupplyChainProvider>
  );
}
