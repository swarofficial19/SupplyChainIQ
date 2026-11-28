import React, { useCallback, useEffect, useState } from 'react';
import { SupplyChainProvider, useSupplyChain } from './context/SupplyChainContext';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './components/landing/LandingPage';
import { LoginPage } from './components/auth/LoginPage';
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

type AppView = 'landing' | 'login' | 'platform';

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

function parseRouteFromLocation(): { view: AppView; module: ModuleId } {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/') {
    return { view: 'landing', module: 'command-center' };
  }
  if (path === '/login' || path === '/signin') {
    return { view: 'login', module: 'command-center' };
  }
  if (path === '/app' || path === '/dashboard') {
    return { view: 'platform', module: 'command-center' };
  }
  if (path === '/scenario-lab' || path === '/app/scenario-lab') {
    return { view: 'platform', module: 'scenario-lab' };
  }
  const segment = path.replace(/^\/app\//, '').replace(/^\//, '') as ModuleId;
  if (VALID_MODULES.includes(segment)) {
    return { view: 'platform', module: segment };
  }
  return { view: 'platform', module: 'command-center' };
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
  const [view, setView] = useState<AppView>(() => parseRouteFromLocation().view);
  const [redirectModule, setRedirectModule] = useState<ModuleId>('command-center');

  // Sync initial deep-linked module (e.g. /app/scenario-lab, /dashboard, or /login)
  useEffect(() => {
    const parsed = parseRouteFromLocation();
    setView(parsed.view);
    if (parsed.view === 'platform') {
      navigateTo(parsed.module);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle browser back / forward navigation
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromLocation();
      setView(parsed.view);
      if (parsed.view === 'platform') {
        navigateTo(parsed.module);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep URL synchronized when navigating modules inside the platform
  useEffect(() => {
    if (view !== 'platform') return;
    const expectedPath =
      activeModule === 'command-center' ? '/app' : `/app/${activeModule}`;
    if (window.location.pathname !== expectedPath) {
      window.history.replaceState({ view: 'platform', module: activeModule }, '', expectedPath);
    }
  }, [activeModule, view]);

  const handleLaunchPlatform = useCallback(
    (module: ModuleId = 'command-center') => {
      navigateTo(module);
      const targetPath = module === 'command-center' ? '/app' : `/app/${module}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: 'platform', module }, '', targetPath);
      }
      setView('platform');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [navigateTo]
  );

  const handleNavigateLanding = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({ view: 'landing' }, '', '/');
    }
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleNavigateLogin = useCallback((targetModule: ModuleId = 'command-center') => {
    setRedirectModule(targetModule);
    if (window.location.pathname !== '/login') {
      window.history.pushState({ view: 'login' }, '', '/login');
    }
    setView('login');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (view === 'landing') {
    return (
      <LandingPage
        onLaunchPlatform={handleLaunchPlatform}
        onNavigateLogin={() => handleNavigateLogin('command-center')}
      />
    );
  }

  if (view === 'login') {
    return (
      <LoginPage
        onNavigateHome={handleNavigateLanding}
        onLoginSuccess={handleLaunchPlatform}
        defaultRedirectModule={redirectModule}
      />
    );
  }

  return (
    <AppShell
      onNavigateLanding={handleNavigateLanding}
      onNavigateLogin={() => handleNavigateLogin(activeModule)}
    >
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
