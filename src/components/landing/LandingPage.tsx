import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Clock,
  EyeOff,
  FlaskConical,
  IndianRupee,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { ModuleId } from '../../types/supplyChain';
import { BrandLogoMark, LandingNavbar } from './LandingNavbar';
import { HeroDashboardPreview } from './HeroDashboardPreview';
import { ProductShowcaseSection } from './ProductShowcaseSection';
import { FeaturesShowcaseSection } from './FeaturesShowcaseSection';
import { ScenarioLabShowcaseSection } from './ScenarioLabShowcaseSection';

interface LandingPageProps {
  onLaunchPlatform: (module?: ModuleId) => void;
  onNavigateLogin: () => void;
}

const PROBLEMS = [
  {
    id: '01',
    title: 'Inventory Blind Spots',
    description:
      'Stock shortages are discovered only after demand exceeds available inventory—forcing emergency procurement at inflated spot rates.',
    impact: 'Unplanned stockouts & lost B2B orders',
    icon: EyeOff,
    span: 'lg:col-span-7',
  },
  {
    id: '02',
    title: 'Supplier Uncertainty',
    description:
      'Delayed shipments and unreliable suppliers disrupt warehouse receiving schedules without early alternate-sourcing warnings.',
    impact: 'Cascading lead-time misses',
    icon: Clock,
    span: 'lg:col-span-5',
  },
  {
    id: '03',
    title: 'Reactive Decisions',
    description:
      'Operations teams spend hours firefighting spreadsheets after problems hit instead of anticipating inflection points weeks ahead.',
    impact: 'Fragmented, slow escalation loops',
    icon: AlertCircle,
    span: 'lg:col-span-5',
  },
  {
    id: '04',
    title: 'Hidden Financial Impact',
    description:
      'Excess overstock, dead SKUs, rising freight surcharges, and capital locked in slow-moving stock quietly erode operating margins.',
    impact: 'Trapped working capital & margin leakage',
    icon: IndianRupee,
    span: 'lg:col-span-7',
  },
];

const PILLARS = [
  {
    step: '01',
    key: 'PREDICT',
    title: 'Predict',
    summary: 'Forecast demand, inventory depletion, and emerging risks.',
    detail:
      'Combines moving-average velocity, recent momentum shifts, and open purchase orders to flag SKUs crossing safety buffers before depletion.',
    icon: TrendingUp,
    targetModule: 'forecasting' as ModuleId,
  },
  {
    step: '02',
    key: 'UNDERSTAND',
    title: 'Understand',
    summary: 'Analyze suppliers, operations, costs, and interconnected disruption impact.',
    detail:
      'Connects SKU coverage, vendor reliability scores, inbound shipments, and customer order SLAs into a unified root-cause picture.',
    icon: Layers,
    targetModule: 'suppliers' as ModuleId,
  },
  {
    step: '03',
    key: 'SIMULATE',
    title: 'Simulate',
    summary: 'Explore what-if scenarios before making important decisions.',
    detail:
      'Stress-test supplier delays, sudden demand surges, and cost inflation to quantify revenue exposure and margin sensitivity upfront.',
    icon: FlaskConical,
    targetModule: 'scenario-lab' as ModuleId,
  },
  {
    step: '04',
    key: 'ACT',
    title: 'Act',
    summary: 'Convert intelligence into procurement, mitigation, and operational decisions.',
    detail:
      'Raise replenishment purchase orders, re-route sourcing to alternate vendors, and reallocate stock directly inside the platform.',
    icon: Zap,
    targetModule: 'purchase-orders' as ModuleId,
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    stage: 'DATA',
    label: 'Connect',
    description: 'Bring inventory, suppliers, orders, and shipments together.',
  },
  {
    num: '02',
    stage: 'INTELLIGENCE',
    label: 'Analyze',
    description: 'AI analyzes operational patterns and identifies risks.',
  },
  {
    num: '03',
    stage: 'SIMULATION',
    label: 'Simulate',
    description: 'Explore possible disruptions and their business impact.',
  },
  {
    num: '04',
    stage: 'ACTION',
    label: 'Optimize',
    description: 'Execute intelligent decisions and minimize operational risk.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchPlatform,
  onNavigateLogin,
}) => {
  const [activePillarKey, setActivePillarKey] = useState<string>('PREDICT');

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activePillar = PILLARS.find((p) => p.key === activePillarKey) ?? PILLARS[0];

  return (
    <div id="top" className="relative min-h-screen bg-[#080410] text-white overflow-x-clip">
      {/* Subtle Ambient Background Radial Glows matching existing app */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -top-48 -right-32 w-[640px] h-[640px] rounded-full opacity-25 blur-[140px]"
          style={{ background: 'radial-gradient(circle, #8B5CF6 0%, #6366F1 45%, transparent 72%)' }}
        />
        <div
          className="absolute top-[42%] -left-48 w-[480px] h-[480px] rounded-full opacity-14 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 72%)' }}
        />
      </div>

      {/* SECTION 1 — STICKY NAVBAR */}
      <LandingNavbar
        onLaunchPlatform={onLaunchPlatform}
        onNavigateLogin={onNavigateLogin}
        onScrollTo={scrollToSection}
      />

      <main className="relative z-10">
        {/* SECTION 2 — HERO */}
        <section className="pt-12 sm:pt-16 pb-20 sm:pb-24 px-5 sm:px-8">
          <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-[#A78BFA] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>AI-Powered Supply Chain Intelligence</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.65rem)' }}
              >
                Your supply chain.{' '}
                <span className="bg-gradient-to-r from-[#A78BFA] via-[#2DD4BF] to-[#EC4899] bg-clip-text text-transparent">
                  Predictable. Intelligent. Resilient.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#9CA3AF] leading-relaxed max-w-xl">
                Turn supply chain uncertainty into intelligent decisions. Predict disruptions, anticipate inventory shortages, analyze supplier risks, and simulate business scenarios—all before they impact your bottom line.
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('intelligence')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl btn-primary-gradient whitespace-nowrap"
                >
                  <span>Explore Intelligence</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onLaunchPlatform('command-center')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.12] hover:border-violet-400/40 text-white transition-all whitespace-nowrap"
                >
                  <span>Launch Platform</span>
                </button>
              </div>

              {/* Supporting Indicators */}
              <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#948FA6]">
                <span className="inline-flex items-center gap-1.5 text-[#E5E7EB]">
                  <TrendingUp className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>Predictive Analytics</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#E5E7EB]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>Risk Intelligence</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#E5E7EB]">
                  <FlaskConical className="w-3.5 h-3.5 text-[#EC4899]" />
                  <span>Scenario Simulation</span>
                </span>
              </div>
            </motion.div>

            {/* Hero Right Live Dashboard Composition */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <HeroDashboardPreview onLaunchPlatform={onLaunchPlatform} />
            </motion.div>
          </div>
        </section>

        {/* SECTION 3 — PRODUCT PREVIEW */}
        <ProductShowcaseSection onLaunchPlatform={onLaunchPlatform} />

        {/* SECTION 4 — THE PROBLEM */}
        <section className="py-20 sm:py-24 px-5 sm:px-8 border-t border-white/[0.06]">
          <div className="max-w-[1200px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
              <div className="lg:col-span-7">
                <div className="text-xs font-medium tracking-wider text-[#F59E0B] mb-2">
                  The Operational Gap
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
                  Supply chains don&apos;t fail overnight. The warning signs are missed.
                </h2>
              </div>
              <div className="lg:col-span-5">
                <p className="text-sm sm:text-base text-[#9CA3AF] leading-relaxed">
                  Fragmented spreadsheets and backward-looking ERP reports only surface issues once stock has already run dry or shipments have missed customer commitments.
                </p>
              </div>
            </div>

            {/* Asymmetric Bento Grid (Varied 7/5 and 5/7 spans) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {PROBLEMS.map((problem) => {
                const Icon = problem.icon;
                return (
                  <div
                    key={problem.id}
                    className={`${problem.span} glass-surface rounded-2xl p-6 border border-white/[0.08] flex flex-col justify-between gap-6`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="font-mono text-xs text-[#948FA6]">
                          {problem.id}. Challenge
                        </span>
                        <h3 className="font-display text-xl font-bold text-white mt-1.5">
                          {problem.title}
                        </h3>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#F59E0B] shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>

                    <p className="text-sm text-[#9CA3AF] leading-relaxed">
                      {problem.description}
                    </p>

                    <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                      <span className="text-[#948FA6]">Operational consequence</span>
                      <span className="font-medium text-[#F87171]">{problem.impact}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 5 — OUR SOLUTION */}
        <section id="intelligence" className="py-20 sm:py-24 px-5 sm:px-8 border-t border-white/[0.06]">
          <div className="max-w-[1200px] mx-auto">
            <div className="max-w-2xl mb-12">
              <div className="text-xs font-medium tracking-wider text-[#2DD4BF] mb-2">
                The SupplyChainIQ Architecture
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
                From reactive operations to predictive intelligence.
              </h2>
            </div>

            {/* Connected 4-Pillar Rail */}
            <div className="relative">
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-10 left-12 right-12 h-[1px] bg-gradient-to-r from-[#8B5CF6]/40 via-[#2DD4BF]/50 to-[#EC4899]/40"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative">
                {PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  const isActive = pillar.key === activePillarKey;
                  return (
                    <button
                      key={pillar.key}
                      type="button"
                      onClick={() => setActivePillarKey(pillar.key)}
                      className={`text-left rounded-2xl p-5 border transition-all duration-300 flex flex-col justify-between gap-4 ${
                        isActive
                          ? 'glass-surface border-violet-400/45 shadow-[0_14px_40px_-14px_rgba(139,92,246,0.35)] bg-violet-500/[0.08]'
                          : 'glass-surface border-white/[0.08] hover:border-white/[0.18]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                            isActive
                              ? 'pill-tab-active border-transparent text-white'
                              : 'bg-[#120A20] border-white/[0.1] text-[#A78BFA]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-mono text-xs text-[#948FA6]">
                          {pillar.step} · {pillar.key}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-lg font-bold text-white">
                          {pillar.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1.5 leading-relaxed">
                          {pillar.summary}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Connected Active Pillar Detail Bar */}
            <div className="mt-6 glass-surface rounded-2xl p-5 sm:p-6 border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-1 max-w-3xl">
                <div className="text-xs font-semibold text-[#A78BFA]">
                  {activePillar.step}. {activePillar.key} Pillar
                </div>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                  {activePillar.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchPlatform(activePillar.targetModule)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-white/[0.06] hover:bg-violet-500/25 border border-white/[0.12] hover:border-violet-400/40 text-white transition-all whitespace-nowrap shrink-0 self-start md:self-center"
              >
                <span>Open {activePillar.title} Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 6 — FEATURES */}
        <FeaturesShowcaseSection onLaunchPlatform={onLaunchPlatform} />

        {/* SECTION 7 — SCENARIO LAB SHOWCASE */}
        <ScenarioLabShowcaseSection onLaunchPlatform={onLaunchPlatform} />

        {/* SECTION 8 — HOW IT WORKS */}
        <section className="py-20 sm:py-24 px-5 sm:px-8 border-t border-white/[0.06]">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <div className="text-xs font-medium tracking-wider text-[#A78BFA] mb-2">
                  Operational Flow
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
                  How SupplyChainIQ turns raw data into resilient action.
                </h2>
              </div>

              <div className="inline-flex items-center gap-2 font-mono text-xs text-[#2DD4BF] whitespace-nowrap">
                <span>DATA</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#948FA6]" />
                <span>INTELLIGENCE</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#948FA6]" />
                <span>SIMULATION</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#948FA6]" />
                <span>ACTION</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {WORKFLOW_STEPS.map((item, idx) => (
                <div
                  key={item.num}
                  className="relative glass-surface rounded-2xl p-6 border border-white/[0.08] flex flex-col justify-between gap-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#A78BFA]">
                      {item.num} — {item.label.toUpperCase()}
                    </span>
                    {idx < WORKFLOW_STEPS.length - 1 && (
                      <ArrowRight className="hidden lg:block w-4 h-4 text-white/25" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-mono text-[#2DD4BF] mb-1.5">
                      {item.stage}
                    </div>
                    <p className="text-sm text-[#9CA3AF] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 9 — FINAL CTA */}
        <section className="py-20 sm:py-24 px-5 sm:px-8 border-t border-white/[0.06]">
          <div className="max-w-[1040px] mx-auto glass-surface rounded-3xl p-8 sm:p-14 border border-white/[0.1] text-center space-y-6 shadow-[0_32px_90px_-30px_rgba(139,92,246,0.4)]">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#2DD4BF]">
              <Activity className="w-4 h-4" />
              <span>Ready for live exploration</span>
            </div>

            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white max-w-2xl mx-auto">
              The future doesn&apos;t wait for your supply chain.
            </h2>

            <p className="text-base sm:text-lg text-[#9CA3AF] max-w-xl mx-auto leading-relaxed">
              Make smarter decisions. Prevent disruptions. Build a resilient operation.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onLaunchPlatform('command-center')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-xl btn-primary-gradient whitespace-nowrap"
              >
                <span>Launch SupplyChainIQ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('intelligence')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.12] hover:border-violet-400/40 text-white transition-all whitespace-nowrap"
              >
                <span>Explore Intelligence</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 10 — FOOTER */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#06030C] py-12 px-5 sm:px-8">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/[0.06]">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandLogoMark />
              <span className="font-display text-base font-bold text-white">
                SupplyChainIQ
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#948FA6] max-w-sm leading-relaxed">
              AI-powered Supply Chain Intelligence and Decision Support Platform built for proactive inventory, supplier, fulfillment, and disruption management.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-semibold text-white">Platform</div>
            <ul className="space-y-2 text-[#948FA6]">
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('platform')}
                  className="hover:text-white transition-colors"
                >
                  Product Preview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('products')}
                  className="hover:text-white transition-colors"
                >
                  Inventory & Stock
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('suppliers')}
                  className="hover:text-white transition-colors"
                >
                  Supplier Scorecards
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('shipments')}
                  className="hover:text-white transition-colors"
                >
                  Shipment Tracking
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-xs">
            <div className="font-semibold text-white">Intelligence</div>
            <ul className="space-y-2 text-[#948FA6]">
              <li>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('forecasting')}
                  className="hover:text-white transition-colors"
                >
                  Demand Forecasting
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('risk-center')}
                  className="hover:text-white transition-colors"
                >
                  Risk Detection Center
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('scenario-lab')}
                  className="hover:text-white transition-colors"
                >
                  Scenario Lab
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onLaunchPlatform('copilot')}
                  className="hover:text-white transition-colors"
                >
                  AI Supply Chain Copilot
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <div className="font-semibold text-white">Workspace</div>
            <div className="flex flex-col items-start gap-2.5">
              <button
                type="button"
                onClick={() => onLaunchPlatform('command-center')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl btn-primary-gradient whitespace-nowrap"
              >
                <span>Launch Platform</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="text-[#948FA6] hover:text-white transition-colors"
              >
                Sign In / Demo Login
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#948FA6]">
          <p>SupplyChainIQ — Turning supply chain uncertainty into intelligent decisions.</p>
          <p>Demonstration workspace · Seeded operational data</p>
        </div>
      </footer>
    </div>
  );
};
