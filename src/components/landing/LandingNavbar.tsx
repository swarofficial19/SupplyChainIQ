import React, { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import type { ModuleId } from '../../types/supplyChain';

interface LandingNavbarProps {
  onLaunchPlatform: (module?: ModuleId) => void;
  onNavigateLogin: () => void;
  onScrollTo: (sectionId: string) => void;
}

const NAV_LINKS = [
  { id: 'platform', label: 'Platform' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'features', label: 'Features' },
  { id: 'scenario-lab', label: 'Scenario Lab' },
];

export const BrandLogoMark: React.FC = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 30 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <defs>
      <linearGradient id="landingLogoGrad" x1="0" y1="0" x2="30" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#9333EA" />
        <stop offset="100%" stopColor="#6366F1" />
      </linearGradient>
    </defs>
    <rect
      x="1"
      y="1"
      width="28"
      height="28"
      rx="8"
      fill="rgba(22, 14, 38, 0.9)"
      stroke="rgba(167, 139, 250, 0.35)"
      strokeWidth="1.2"
    />
    <path
      d="M8 19.5L13 14L17 16.5L22 9.5"
      stroke="url(#landingLogoGrad)"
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

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  onLaunchPlatform,
  onNavigateLogin,
  onScrollTo,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onScrollTo(id);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-[#080410]/88 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_12px_40px_-16px_rgba(0,0,0,0.75)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-lg"
        >
          <BrandLogoMark />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
            SupplyChainIQ
          </span>
        </a>

        {/* Zone 2: Center Navigation Links */}
        <nav
          aria-label="Landing page sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9CA3AF]"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className="relative py-1 hover:text-white transition-colors whitespace-nowrap shrink-0 after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 hover:after:w-full after:bg-[#A78BFA] after:transition-all after:duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Sign In + Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNavigateLogin}
            className="hidden sm:inline-flex items-center px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-lg"
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={() => onLaunchPlatform('command-center')}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl btn-primary-gradient whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <span>Launch Platform</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[#9CA3AF] hover:text-white transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0B0616]/95 backdrop-blur-xl border-b border-white/[0.08] px-5 py-4 space-y-2">
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] rounded-xl transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>
          <div className="pt-2 border-t border-white/[0.08] space-y-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateLogin();
              }}
              className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-medium rounded-xl bg-white/[0.04] border border-white/[0.1] text-white"
            >
              Sign In / Demo Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLaunchPlatform('command-center');
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl btn-primary-gradient"
            >
              <span>Launch Platform</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
