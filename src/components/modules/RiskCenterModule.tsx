import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  Search,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { RiskItem, RiskSeverity, RiskStatus } from '../../types/supplyChain';
import { formatINR } from '../../utils/formatters';
import {
  EmptyState,
  GlassCard,
  SectionHeader,
  severityToTone,
  StatusIndicator,
} from '../ui/SharedUI';

export const RiskCenterModule: React.FC = () => {
  const {
    activeRisks,
    focusedEntityId,
    clearFocusedEntity,
    setRiskStatus,
    navigateTo,
  } = useSupplyChain();

  const [severityFilter, setSeverityFilter] = useState<'ALL' | RiskSeverity>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RiskStatus>('ALL');
  const [search, setSearch] = useState('');
  const [selectedRisk, setSelectedRisk] = useState<RiskItem | null>(null);

  useEffect(() => {
    if (focusedEntityId) {
      const match = activeRisks.find(
        (r) => r.id === focusedEntityId || r.affectedEntityId === focusedEntityId
      );
      if (match) {
        setSelectedRisk(match);
        clearFocusedEntity();
      }
    }
  }, [focusedEntityId, activeRisks, clearFocusedEntity]);

  const filteredRisks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeRisks.filter((r) => {
      if (severityFilter !== 'ALL' && r.severity !== severityFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q) {
        return (
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.affectedEntityName.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeRisks, severityFilter, statusFilter, search]);

  const summary = useMemo(() => {
    const open = activeRisks.filter((r) => r.status === 'Open');
    return {
      critical: open.filter((r) => r.severity === 'Critical').length,
      high: open.filter((r) => r.severity === 'High').length,
      totalExposure: open.reduce((s, r) => s + r.estimatedImpactInr, 0),
      resolved: activeRisks.filter((r) => r.status === 'Resolved').length,
    };
  }, [activeRisks]);

  const activeDetail =
    (selectedRisk && activeRisks.find((r) => r.id === selectedRisk.id)) ??
    filteredRisks[0] ??
    null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Operational Risk Center"
        subtitle="Continuously detected inventory shortages, demand anomalies, supplier bottlenecks, and fulfillment exposure."
      />

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 text-xs">
        <GlassCard glow="magenta" className="p-5">
          <div className="text-[#948FA6]">Critical Open Risks</div>
          <div className="font-mono text-2xl font-bold text-[#F87171] mt-1.5 tabular-nums">
            {summary.critical}
          </div>
        </GlassCard>
        <GlassCard glow="amber" className="p-5">
          <div className="text-[#948FA6]">High Priority Open</div>
          <div className="font-mono text-2xl font-bold text-[#F59E0B] mt-1.5 tabular-nums">
            {summary.high}
          </div>
        </GlassCard>
        <GlassCard glow="violet" className="p-5">
          <div className="text-[#948FA6]">Open Financial Exposure</div>
          <div className="font-mono text-2xl font-bold text-white mt-1.5 tabular-nums">
            {formatINR(summary.totalExposure, true)}
          </div>
        </GlassCard>
        <GlassCard glow="teal" className="p-5">
          <div className="text-[#948FA6]">Resolved Risks</div>
          <div className="font-mono text-2xl font-bold text-[#34D399] mt-1.5 tabular-nums">
            {summary.resolved}
          </div>
        </GlassCard>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-full glass-pill-bar">
          {(['ALL', 'Critical', 'High', 'Medium', 'Low'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all duration-300 ${
                severityFilter === sev
                  ? 'pill-tab-active text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | RiskStatus)}
          aria-label="Filter by risk status"
          className="glass-surface rounded-full px-4 py-2 text-xs text-white focus:outline-none focus:border-violet-400/60"
        >
          <option value="ALL" className="bg-[#120A20]">All Statuses</option>
          <option value="Open" className="bg-[#120A20]">Open</option>
          <option value="Acknowledged" className="bg-[#120A20]">Acknowledged</option>
          <option value="Resolved" className="bg-[#120A20]">Resolved</option>
        </select>

        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#948FA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search risks, SKUs, suppliers..."
            className="w-full glass-surface rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
          />
        </div>
      </div>

      {filteredRisks.length === 0 ? (
        <EmptyState
          title="No risks match your active filters"
          description="Try resetting severity or status filters to inspect all detected operational risks."
          actionLabel="Show All Risks"
          onAction={() => {
            setSeverityFilter('ALL');
            setStatusFilter('ALL');
            setSearch('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Risk Table */}
          <GlassCard className="xl:col-span-7 overflow-hidden">
            <div className="divide-y divide-white/[0.06]">
              {filteredRisks.map((risk) => {
                const isSelected = activeDetail?.id === risk.id;
                return (
                  <button
                    key={risk.id}
                    type="button"
                    onClick={() => setSelectedRisk(risk)}
                    className={`w-full text-left p-4 transition-colors flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-violet-500/15' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-[11px]">
                        <StatusIndicator label={risk.severity} tone={severityToTone(risk.severity)} />
                        <span className="text-white/20">·</span>
                        <span className="text-[#9CA3AF]">{risk.type}</span>
                        <span className="text-white/20">·</span>
                        <span className="font-mono text-[#948FA6]">{risk.status}</span>
                      </div>
                      <div className="text-xs font-semibold text-white">{risk.title}</div>
                      <div className="text-[11px] text-[#948FA6] line-clamp-1">
                        {risk.affectedEntityName}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-semibold text-white tabular-nums">
                        {formatINR(risk.estimatedImpactInr, true)}
                      </div>
                      <div className="text-[10px] text-[#948FA6]">{risk.detectionDate}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          {/* Risk Detail Panel */}
          <div className="xl:col-span-5">
            {activeDetail && (
              <GlassCard glow="violet" className="p-6 space-y-4 sticky top-20 text-xs">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <StatusIndicator
                    label={`${activeDetail.severity} · ${activeDetail.type}`}
                    tone={severityToTone(activeDetail.severity)}
                  />
                  <span className="font-mono text-[#948FA6]">{activeDetail.id}</span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white">{activeDetail.title}</h3>
                  <p className="text-[#9CA3AF] mt-2 leading-relaxed">{activeDetail.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                    <div className="text-[#948FA6]">Affected Entity</div>
                    <div className="font-medium text-white mt-0.5 truncate">
                      {activeDetail.affectedEntityName}
                    </div>
                  </div>
                  <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl">
                    <div className="text-[#948FA6]">Estimated Impact</div>
                    <div className="font-mono text-sm font-semibold text-[#F87171] mt-0.5 tabular-nums">
                      {formatINR(activeDetail.estimatedImpactInr)}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-violet-500/[0.08] border border-violet-400/30 rounded-xl space-y-1">
                  <div className="text-[#2DD4BF] font-semibold">Recommended Mitigation</div>
                  <p className="text-white leading-relaxed">{activeDetail.recommendedAction}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(activeDetail.targetModule, activeDetail.affectedEntityId)
                    }
                    className="px-4 py-2 btn-primary-gradient font-medium rounded-full inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspect Entity
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {activeDetail.status === 'Open' && (
                    <button
                      type="button"
                      onClick={() => setRiskStatus(activeDetail.id, 'Acknowledged')}
                      className="px-3.5 py-2 glass-pill-bar hover:border-violet-400/40 text-white rounded-full transition-colors"
                    >
                      Acknowledge
                    </button>
                  )}
                  {activeDetail.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => setRiskStatus(activeDetail.id, 'Resolved')}
                      className="px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-[#34D399] border border-emerald-400/30 rounded-full inline-flex items-center gap-1 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark Resolved
                    </button>
                  )}
                </div>
              </GlassCard>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
