import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  FlaskConical,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { ModuleId } from '../../types/supplyChain';
import { BrandLogoMark } from '../landing/LandingNavbar';

interface LoginPageProps {
  onNavigateHome: () => void;
  onLoginSuccess: (targetModule?: ModuleId) => void;
  defaultRedirectModule?: ModuleId;
}

type AuthTab = 'signin' | 'register';
type DemoPersona = 'executive' | 'analyst';

export const LoginPage: React.FC<LoginPageProps> = ({
  onNavigateHome,
  onLoginSuccess,
  defaultRedirectModule = 'command-center',
}) => {
  const {
    state,
    activeRisks,
    authUser,
    loginWithCredentials,
    registerAccount,
    loginWithDemo,
  } = useSupplyChain();

  const [tab, setTab] = useState<AuthTab>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Operations Manager');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedPersona, setSelectedPersona] = useState<DemoPersona>('executive');

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = loginWithCredentials(email, password);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Unable to sign in.');
      return;
    }
    onLoginSuccess(defaultRedirectModule);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = registerAccount({
      name: fullName,
      email,
      role: roleTitle,
      password,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Unable to create account.');
      return;
    }
    onLoginSuccess(defaultRedirectModule);
  };

  const handleFillDemoCredentials = () => {
    setTab('signin');
    setEmail('vikram.rao@meridian-distrib.in');
    setPassword('SupplyChainIQ#2026');
    setErrorMsg(null);
  };

  const handleInstantDemoLogin = () => {
    loginWithDemo(selectedPersona);
    const target: ModuleId =
      selectedPersona === 'analyst' && defaultRedirectModule === 'command-center'
        ? 'scenario-lab'
        : defaultRedirectModule;
    onLoginSuccess(target);
  };

  return (
    <div className="relative min-h-screen bg-[#080410] text-white flex flex-col overflow-x-clip">
      {/* Subtle Ambient Background Glows */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -top-40 -right-32 w-[560px] h-[560px] rounded-full opacity-25 blur-[140px]"
          style={{ background: 'radial-gradient(circle, #8B5CF6 0%, #6366F1 45%, transparent 72%)' }}
        />
        <div
          className="absolute bottom-0 -left-36 w-[440px] h-[440px] rounded-full opacity-15 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, transparent 72%)' }}
        />
      </div>

      {/* Top Navigation Strip */}
      <header className="relative z-10 border-b border-white/[0.08] bg-[#080410]/80 backdrop-blur-xl">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <BrandLogoMark />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
              SupplyChainIQ
            </span>
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 py-10 sm:py-16">
        <div className="max-w-[1120px] w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Side: Operational Context & Presentation Overview */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-7"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#A78BFA] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>SupplyChainIQ Workspace Access</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.1]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
              >
                Predictive control for your entire supply network.
              </h1>

              <p className="text-sm sm:text-base text-[#9CA3AF] leading-relaxed max-w-lg">
                Access real-time stock risk detection, statistical demand forecasting, supplier reliability comparisons, and the interactive What-If Scenario Lab.
              </p>
            </div>

            {/* Clean Hairline Operational Summary */}
            <div className="glass-surface rounded-2xl border border-white/[0.08] divide-y divide-white/[0.06]">
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-white">Active Operational Dataset</div>
                  <div className="text-xs text-[#948FA6] mt-0.5">{state.settings.companyName}</div>
                </div>
                <span className="font-mono text-xs text-[#2DD4BF] tabular-nums">
                  {state.products.length} SKUs · {state.suppliers.length} Suppliers
                </span>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-white">Risk & Fulfillment Alerts</div>
                  <div className="text-xs text-[#948FA6] mt-0.5">
                    Continuously evaluated from stock & transit data
                  </div>
                </div>
                <span className="font-mono text-xs text-[#F59E0B] tabular-nums">
                  {activeRisks.filter((r) => r.status === 'Open').length} Open Risks
                </span>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-white">Interactive Demo Mode</div>
                  <div className="text-xs text-[#948FA6] mt-0.5">
                    Local session persistence · Zero setup required
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Ready to present</span>
                </span>
              </div>
            </div>

            {authUser && (
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-violet-500/[0.08] border border-violet-400/25">
                <div className="text-xs">
                  <div className="font-semibold text-white">
                    Currently signed in as {authUser.name}
                  </div>
                  <div className="text-[#9CA3AF] mt-0.5">
                    {authUser.role} · {authUser.isDemo ? 'Demo Session' : authUser.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLoginSuccess(defaultRedirectModule)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg btn-primary-gradient whitespace-nowrap shrink-0"
                >
                  Resume Workspace
                </button>
              </div>
            )}
          </motion.div>

          {/* Right Side: Login Form + Instant Demo Login */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="glass-surface rounded-2xl border border-white/[0.12] p-6 sm:p-8 shadow-[0_28px_80px_-24px_rgba(139,92,246,0.35)] space-y-6">
              {/* Auth Mode Switcher */}
              <div className="flex items-center justify-between gap-4">
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="inline-flex items-center gap-1 p-1 rounded-full glass-pill-bar"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'signin'}
                    onClick={() => {
                      setTab('signin');
                      setErrorMsg(null);
                    }}
                    className={`px-4 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
                      tab === 'signin'
                        ? 'pill-tab-active text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'register'}
                    onClick={() => {
                      setTab('register');
                      setErrorMsg(null);
                    }}
                    className={`px-4 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap ${
                      tab === 'register'
                        ? 'pill-tab-active text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {tab === 'signin' && (
                  <button
                    type="button"
                    onClick={handleFillDemoCredentials}
                    className="text-xs font-medium text-[#2DD4BF] hover:text-white transition-colors whitespace-nowrap"
                  >
                    Fill demo credentials
                  </button>
                )}
              </div>

              {/* Error Banner */}
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-red-500/10 border border-red-400/30 text-xs text-[#F87171]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Sign In or Register Form */}
              {tab === 'signin' ? (
                <form onSubmit={handleSignInSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
                      Work Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="vikram.rao@meridian-distrib.in"
                        autoComplete="email"
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/[0.04] border border-white/[0.1] rounded-xl text-white placeholder-[#948FA6]/60 focus:outline-none focus:border-violet-400/60 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="login-password" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter workspace password"
                        autoComplete="current-password"
                        className="w-full pl-10 pr-10 py-2.5 text-sm bg-white/[0.04] border border-white/[0.1] rounded-xl text-white placeholder-[#948FA6]/60 focus:outline-none focus:border-violet-400/60 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#948FA6] hover:text-white"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-xl btn-primary-gradient"
                  >
                    <span>Sign In to Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="reg-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Rohan Kapoor"
                          className="w-full pl-10 pr-3 py-2.5 text-sm bg-white/[0.04] border border-white/[0.1] rounded-xl text-white placeholder-[#948FA6]/60 focus:outline-none focus:border-violet-400/60"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-role" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
                        Role
                      </label>
                      <input
                        id="reg-role"
                        type="text"
                        value={roleTitle}
                        onChange={(e) => setRoleTitle(e.target.value)}
                        placeholder="Operations Manager"
                        className="w-full px-3.5 py-2.5 text-sm bg-white/[0.04] border border-white/[0.1] rounded-xl text-white placeholder-[#948FA6]/60 focus:outline-none focus:border-violet-400/60"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
                      Work Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/[0.04] border border-white/[0.1] rounded-xl text-white placeholder-[#948FA6]/60 focus:outline-none focus:border-violet-400/60"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-password" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
                      Password (min. 6 characters)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a local session password"
                        className="w-full pl-10 pr-10 py-2.5 text-sm bg-white/[0.04] border border-white/[0.1] rounded-xl text-white placeholder-[#948FA6]/60 focus:outline-none focus:border-violet-400/60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#948FA6] hover:text-white"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-xl btn-primary-gradient"
                  >
                    <span>Create Account & Enter</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {/* Divider */}
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-white/[0.08]" />
                <span className="mx-3 text-[11px] font-medium text-[#948FA6] whitespace-nowrap">
                  or present instantly with Demo Login
                </span>
                <div className="flex-grow border-t border-white/[0.08]" />
              </div>

              {/* Instant Demo Login Box */}
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.09] space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-white">
                    Choose Demo Presentation Role
                  </div>
                  <span className="text-[11px] text-[#2DD4BF]">1-click access</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedPersona('executive')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selectedPersona === 'executive'
                        ? 'bg-violet-500/[0.14] border-violet-400/50 text-white'
                        : 'bg-white/[0.02] border-white/[0.08] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <UserCheck className="w-3.5 h-3.5 text-[#A78BFA]" />
                      <span>Vikramaditya Rao</span>
                    </div>
                    <div className="text-[11px] text-[#948FA6] mt-1">
                      VP Operations · Command Center
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPersona('analyst')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selectedPersona === 'analyst'
                        ? 'bg-teal-500/[0.12] border-teal-400/50 text-white'
                        : 'bg-white/[0.02] border-white/[0.08] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <FlaskConical className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      <span>Ananya Deshmukh</span>
                    </div>
                    <div className="text-[11px] text-[#948FA6] mt-1">
                      Risk Lead · Scenario Lab
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleInstantDemoLogin}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-xl bg-white/[0.07] hover:bg-violet-500/25 border border-white/[0.14] hover:border-violet-400/50 text-white transition-all"
                >
                  <span>Continue with Demo Login</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[11px] text-center text-[#948FA6]">
                Local demonstration authentication · Session stored in browser for live walkthroughs.
              </p>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};
