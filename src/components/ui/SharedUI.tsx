import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Info,
  PackageX,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import type { RiskSeverity, StockStatus } from '../../types/supplyChain';

export type GlowTone = 'violet' | 'amber' | 'teal' | 'magenta' | 'none';

const GLOW_STYLES: Record<GlowTone, string> = {
  violet: 'radial-gradient(circle at 0% 0%, rgba(139, 92, 246, 0.22), transparent 55%)',
  amber: 'radial-gradient(circle at 0% 0%, rgba(245, 158, 11, 0.18), transparent 55%)',
  teal: 'radial-gradient(circle at 0% 0%, rgba(45, 212, 191, 0.18), transparent 55%)',
  magenta: 'radial-gradient(circle at 0% 0%, rgba(236, 72, 153, 0.2), transparent 55%)',
  none: 'none',
};

export const GlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  glow?: GlowTone;
  interactive?: boolean;
  onClick?: () => void;
}> = ({ children, className = '', glow = 'none', interactive = false, onClick }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      style={{
        backgroundImage: glow !== 'none' ? GLOW_STYLES[glow] : undefined,
      }}
      className={`relative glass-surface rounded-2xl ${
        interactive || onClick
          ? 'glass-surface-interactive cursor-pointer text-left'
          : ''
      } ${className}`}
    >
      {children}
    </Tag>
  );
};

export const GlassExpandButton: React.FC<{
  onClick: () => void;
  label?: string;
}> = ({ onClick, label = 'Expand view' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-violet-500/20 border border-white/[0.08] hover:border-violet-400/40 flex items-center justify-center text-[#948FA6] hover:text-white transition-all duration-300 shrink-0"
  >
    <ArrowUpRight className="w-4 h-4" />
  </button>
);

export const MiniSparkline: React.FC<{
  points: number[];
  color?: string;
  idSuffix: string;
}> = ({ points, color = '#A78BFA', idSuffix }) => {
  const safe = points.length >= 2 ? points : [10, 12, 11, 14, 15];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = Math.max(1, max - min);
  const width = 72;
  const height = 28;

  const coords = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * (width - 4) + 2;
    const y = height - 4 - ((v - min) / range) * (height - 8);
    return { x, y };
  });

  // Smooth cubic curve path
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i];
    const next = coords[i + 1];
    const cx = ((curr.x + next.x) / 2).toFixed(1);
    d += ` C ${cx} ${curr.y.toFixed(1)}, ${cx} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible shrink-0">
      <defs>
        <filter id={`spark-glow-${idSuffix}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        filter={`url(#spark-glow-${idSuffix})`}
      />
      <circle
        cx={coords[coords.length - 1].x}
        cy={coords[coords.length - 1].y}
        r="2.5"
        fill="#FFFFFF"
        stroke={color}
        strokeWidth="1.5"
      />
    </svg>
  );
};

export const RadialScoreGauge: React.FC<{
  score: number;
  label: string;
  legend: Array<{ label: string; value: string; color: string }>;
}> = ({ score, label, legend }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const totalSegments = 24;
  const activeSegments = Math.round((clamped / 100) * totalSegments);
  const cx = 130;
  const cy = 116;
  const radius = 92;

  // Color ramp: yellow (#F59E0B) -> teal (#2DD4BF) -> blue (#3B82F6) -> purple (#8B5CF6) -> magenta (#EC4899)
  const palette = [
    '#F59E0B',
    '#EAB308',
    '#84CC16',
    '#2DD4BF',
    '#22D3EE',
    '#3B82F6',
    '#6366F1',
    '#8B5CF6',
    '#A855F7',
    '#EC4899',
  ];

  const segments = Array.from({ length: totalSegments }, (_, i) => {
    const startAngle = Math.PI + (i / totalSegments) * Math.PI;
    const endAngle = Math.PI + ((i + 0.72) / totalSegments) * Math.PI;
    const x1 = cx + radius * Math.cos(startAngle);
    const y1 = cy + radius * Math.sin(startAngle);
    const x2 = cx + radius * Math.cos(endAngle);
    const y2 = cy + radius * Math.sin(endAngle);
    const colorIdx = Math.min(palette.length - 1, Math.floor((i / totalSegments) * palette.length));
    const isActive = i < activeSegments;
    return {
      d: `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      color: palette[colorIdx],
      isActive,
    };
  });

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[260px]">
        <svg viewBox="0 0 260 135" className="w-full h-auto overflow-visible">
          <defs>
            <filter id="gauge-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {segments.map((seg, idx) => (
            <path
              key={idx}
              d={seg.d}
              fill="none"
              stroke={seg.isActive ? seg.color : 'rgba(255,255,255,0.08)'}
              strokeWidth="12"
              strokeLinecap="butt"
              filter={seg.isActive ? 'url(#gauge-glow)' : undefined}
            />
          ))}
        </svg>
        <div className="absolute inset-x-0 bottom-2 flex flex-col items-center text-center">
          <span className="font-mono text-3xl font-bold text-white tabular-nums tracking-tight">
            {clamped}
          </span>
          <span className="text-[11px] text-[#948FA6] mt-0.5">{label}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 w-full mt-4 pt-4 border-t border-white/[0.08] text-xs">
        {legend.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: item.color, boxShadow: `0 0 8px ${item.color}` }}
              />
              <span className="text-[#948FA6] truncate">{item.label}</span>
            </div>
            <span className="font-mono text-white font-medium tabular-nums shrink-0">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Semantic status indicator obeying Zero-Pill Discipline:
 * Clean inline icon + text label without enclosed capsule pills.
 */
export const StatusIndicator: React.FC<{
  label: string;
  tone: 'healthy' | 'warning' | 'critical' | 'info' | 'ai' | 'neutral';
}> = ({ label, tone }) => {
  const toneStyles: Record<typeof tone, string> = {
    healthy: 'text-[#34D399]',
    warning: 'text-[#F59E0B]',
    critical: 'text-[#F87171]',
    info: 'text-[#2DD4BF]',
    ai: 'text-[#A78BFA]',
    neutral: 'text-[#948FA6]',
  };

  const Icon =
    tone === 'healthy'
      ? CheckCircle2
      : tone === 'warning'
      ? Clock
      : tone === 'critical'
      ? AlertTriangle
      : tone === 'ai'
      ? TrendingUp
      : Info;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${toneStyles[tone]}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};

export function stockStatusToTone(
  status: StockStatus
): 'healthy' | 'warning' | 'critical' | 'info' | 'neutral' {
  switch (status) {
    case 'Healthy':
      return 'healthy';
    case 'Watchlist':
      return 'warning';
    case 'Critical':
      return 'critical';
    case 'Overstock':
      return 'info';
    case 'Dead Stock':
      return 'neutral';
  }
}

export function severityToTone(
  severity: RiskSeverity
): 'critical' | 'warning' | 'info' | 'neutral' {
  switch (severity) {
    case 'Critical':
      return 'critical';
    case 'High':
      return 'warning';
    case 'Medium':
      return 'info';
    case 'Low':
      return 'neutral';
  }
}

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
    <div>
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{title}</h1>
      {subtitle && <p className="text-xs sm:text-sm text-[#948FA6] mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <GlassCard className="flex flex-col items-center justify-center py-12 px-6 text-center">
    <PackageX className="w-9 h-9 text-[#948FA6] mb-3" />
    <h3 className="text-sm font-semibold text-white">{title}</h3>
    <p className="text-xs text-[#948FA6] max-w-md mt-1">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 px-4 py-2 text-xs font-medium btn-primary-gradient rounded-lg whitespace-nowrap shrink-0"
      >
        {actionLabel}
      </button>
    )}
  </GlassCard>
);

export const ModalDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, wide = false, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04020A]/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${
          wide ? 'max-w-3xl' : 'max-w-xl'
        } max-h-[90vh] flex flex-col glass-surface rounded-2xl shadow-2xl border border-white/[0.12]`}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2 className="text-base font-semibold text-white">{title}</h2>
            {subtitle && <p className="text-xs text-[#948FA6] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#948FA6] hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const DemoDataDisclosure: React.FC<{ label?: string }> = ({
  label = 'Demonstration dataset · Calculations & simulations run live on local operational state',
}) => (
  <div className="flex items-center gap-2 text-xs text-[#948FA6]">
    <ShieldAlert className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
    <span>{label}</span>
  </div>
);

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(18, 10, 32, 0.92)',
  backdropFilter: 'blur(16px)',
  border: '1px solid rgba(167, 139, 250, 0.25)',
  borderRadius: '12px',
  fontSize: '12px',
  color: '#FFFFFF',
  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)',
};
