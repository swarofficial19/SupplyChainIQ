import React, { useState } from 'react';
import { Download, RotateCcw, Save } from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { WarehouseName } from '../../types/supplyChain';
import { GlassCard, SectionHeader } from '../ui/SharedUI';

export const SettingsModule: React.FC = () => {
  const { state, updateSettings, resetDemoData, showToast } = useSupplyChain();

  const [companyName, setCompanyName] = useState(state.settings.companyName);
  const [defaultWarehouse, setDefaultWarehouse] = useState<WarehouseName>(
    state.settings.defaultWarehouse
  );
  const [criticalDays, setCriticalDays] = useState(state.settings.criticalCoverDaysThreshold);
  const [watchlistDays, setWatchlistDays] = useState(state.settings.watchlistCoverDaysThreshold);
  const [overstockDays, setOverstockDays] = useState(state.settings.overstockCoverDaysThreshold);
  const [holdingRate, setHoldingRate] = useState(state.settings.holdingCostAnnualRatePct);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      companyName,
      defaultWarehouse,
      criticalCoverDaysThreshold: criticalDays,
      watchlistCoverDaysThreshold: watchlistDays,
      overstockCoverDaysThreshold: overstockDays,
      holdingCostAnnualRatePct: holdingRate,
    });
  };

  const handleDownloadSnapshot = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'supplychainiq_demo_snapshot.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Operational state snapshot exported');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <SectionHeader
        title="Platform Settings & Thresholds"
        subtitle="Configure automated risk classification thresholds, regional defaults, and local demonstration persistence."
      />

      <GlassCard glow="violet" className="p-6">
        <form onSubmit={handleSave} className="space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#948FA6] mb-1.5">Organization Name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-violet-400/60"
              />
            </div>
            <div>
              <label className="block text-[#948FA6] mb-1.5">Default Receiving Warehouse</label>
              <select
                value={defaultWarehouse}
                onChange={(e) => setDefaultWarehouse(e.target.value as WarehouseName)}
                className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-violet-400/60"
              >
                <option value="Mumbai West Hub" className="bg-[#120A20]">Mumbai West Hub</option>
                <option value="Bengaluru Tech Depot" className="bg-[#120A20]">Bengaluru Tech Depot</option>
                <option value="Delhi NCR Fulfillment" className="bg-[#120A20]">Delhi NCR Fulfillment</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            <h3 className="text-sm font-bold text-white mb-3">
              Automated Stock Status & Financial Thresholds
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-[#948FA6] mb-1.5">Critical Cover (days)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={criticalDays}
                  onChange={(e) => setCriticalDays(Number(e.target.value))}
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3.5 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
                />
              </div>
              <div>
                <label className="block text-[#948FA6] mb-1.5">Watchlist Cover (days)</label>
                <input
                  type="number"
                  min={2}
                  max={45}
                  value={watchlistDays}
                  onChange={(e) => setWatchlistDays(Number(e.target.value))}
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3.5 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
                />
              </div>
              <div>
                <label className="block text-[#948FA6] mb-1.5">Overstock Cover (days)</label>
                <input
                  type="number"
                  min={20}
                  max={180}
                  value={overstockDays}
                  onChange={(e) => setOverstockDays(Number(e.target.value))}
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3.5 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
                />
              </div>
              <div>
                <label className="block text-[#948FA6] mb-1.5">Annual Holding Cost (%)</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={holdingRate}
                  onChange={(e) => setHoldingRate(Number(e.target.value))}
                  className="w-full bg-white/[0.04] border border-white/[0.12] rounded-xl px-3.5 py-2 font-mono text-white focus:outline-none focus:border-violet-400/60"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-4 py-2 btn-primary-gradient font-medium rounded-full flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Save Configuration
            </button>
          </div>
        </form>
      </GlassCard>

      {/* Data Transparency & Demo Reset */}
      <GlassCard glow="teal" className="p-6 space-y-4 text-xs">
        <div>
          <h3 className="text-sm font-bold text-white">
            Demonstration Data & Persistence Transparency
          </h3>
          <p className="text-[#948FA6] mt-1.5 leading-relaxed">
            SupplyChainIQ runs on a seeded Indian electronics distribution dataset stored locally in your browser (`localStorage`). Carrier timelines, shipment delays, and scenario simulations are demonstration workflows rather than live external carrier APIs. AI briefings, forecast interpretations, delay mitigation analyses, and Copilot answers are generated via the server-side Gemini API endpoint.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadSnapshot}
            className="px-4 py-2 glass-pill-bar hover:border-violet-400/40 text-white rounded-full flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
            Export State Snapshot (JSON)
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="px-4 py-2 bg-rose-500/15 hover:bg-rose-500/25 text-[#F87171] border border-rose-400/30 rounded-full flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data to Initial Seed
          </button>
        </div>
      </GlassCard>
    </div>
  );
};
