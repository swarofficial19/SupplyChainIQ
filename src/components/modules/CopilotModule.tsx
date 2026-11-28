import React, { useMemo, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useSupplyChain } from '../../context/SupplyChainContext';
import type { CopilotStructuredAnswer } from '../../types/supplyChain';
import {
  computeDaysOfCover,
  computeForecast,
  computeOrderRisk,
  computeStockStatus,
  computeSupplierOverallScore,
  runScenarioSimulation,
} from '../../utils/calculations';
import { GlassCard, SectionHeader } from '../ui/SharedUI';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  plainText: string;
  structured?: CopilotStructuredAnswer;
  error?: string;
}

const SUGGESTED_PROMPTS = [
  'Which products are likely to run out this week?',
  'What should I reorder today?',
  'Which supplier is the most reliable?',
  'Which customer orders are at risk?',
  'How much capital is tied up in slow-moving stock?',
  'What happens if my supplier is delayed by 5 days?',
  'Summarize today\'s supply chain situation.',
];

export const CopilotModule: React.FC = () => {
  const {
    state,
    activeRisks,
    replenishmentRecommendations,
    financialSummary,
    scenarioParams,
  } = useSupplyChain();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const liveContextPayload = useMemo(() => {
    const scenarioResult = runScenarioSimulation(state, scenarioParams);
    return {
      currency: 'INR',
      productsSummary: state.products.map((p) => {
        const forecast7d = computeForecast(p, 7, state.purchaseOrders, state.settings);
        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          category: p.category,
          warehouse: p.warehouse,
          availableQty: p.availableQty,
          reservedQty: p.reservedQty,
          avgDailyDemand: p.avgDailyDemand,
          recent7dVelocity: forecast7d.recentDailyVelocity,
          growthRatePct: forecast7d.growthRatePct,
          daysOfCover: computeDaysOfCover(p),
          leadTimeDays: p.leadTimeDays,
          status: computeStockStatus(p, state.settings),
          unitCost: p.unitCost,
          sellingPrice: p.sellingPrice,
          supplierId: p.supplierId,
        };
      }),
      suppliers: state.suppliers.map((s) => ({
        id: s.id,
        name: s.name,
        location: s.location,
        overallScore: computeSupplierOverallScore(s),
        reliabilityScore: s.reliabilityScore,
        qualityScore: s.qualityScore,
        avgLeadTimeDays: s.avgLeadTimeDays,
        delayedOrdersCount: s.delayedOrdersCount,
        totalPurchaseValue: s.totalPurchaseValue,
      })),
      replenishmentQueue: replenishmentRecommendations,
      purchaseOrders: state.purchaseOrders.map((po) => ({
        id: po.id,
        supplierId: po.supplierId,
        status: po.status,
        expectedDeliveryDate: po.expectedDeliveryDate,
        totalValue:
          po.items.reduce((s, i) => s + i.quantity * i.unitCost, 0) + po.shippingCost,
      })),
      shipments: state.shipments.map((s) => ({
        id: s.id,
        purchaseOrderId: s.purchaseOrderId,
        status: s.status,
        delayDays: s.delayDays,
        delayReason: s.delayReason,
        expectedArrival: s.expectedArrival,
        isSimulated: s.isSimulated,
      })),
      ordersAtRisk: state.customerOrders
        .map((o) => ({
          id: o.id,
          customerName: o.customerName,
          priority: o.priority,
          dueDate: o.requiredDeliveryDate,
          status: o.status,
          risk: computeOrderRisk(o, state.products, state.shipments),
        }))
        .filter((o) => o.risk.riskLevel !== 'Safe'),
      activeRisks: activeRisks.slice(0, 10),
      financialSummary,
      activeScenarioLab: {
        params: scenarioParams,
        simulated: scenarioResult.simulated,
        affectedProductsCount: scenarioResult.affectedProducts.length,
        affectedOrdersCount: scenarioResult.affectedOrders.length,
      },
    };
  }, [state, activeRisks, replenishmentRecommendations, financialSummary, scenarioParams]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      plainText: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const history = nextMessages.slice(0, -1).map((m) => ({
        role: m.role,
        text: m.plainText,
      }));

      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history,
          context: liveContextPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const structured = data as CopilotStructuredAnswer;
      setMessages((prev) => [
        ...prev,
        {
          id: `ast-${Date.now()}`,
          role: 'assistant',
          plainText: structured.summary,
          structured,
        },
      ]);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unable to reach Supply Chain Copilot.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          plainText: errorMsg,
          error: errorMsg,
        },
      ]);
    } finally {
      setLoading(false);
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="AI Supply Chain Copilot"
        subtitle="Context-aware operational analyst grounded in your live inventory, supplier, order, financial, and Scenario Lab data."
        actions={
          messages.length > 0 ? (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="px-3.5 py-2 text-xs font-medium glass-pill-bar hover:border-violet-400/40 text-white rounded-full flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#948FA6]" />
              Clear Conversation
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Suggested Prompts Sidebar */}
        <GlassCard glow="violet" className="xl:col-span-4 p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-xs font-bold text-white pb-2.5 border-b border-white/[0.08]">
            <Sparkles className="w-4 h-4 text-[#A78BFA]" />
            Suggested Intelligence Queries
          </div>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => sendQuestion(prompt)}
                className="w-full text-left px-3.5 py-2.5 text-xs text-[#9CA3AF] hover:text-white bg-white/[0.03] hover:bg-violet-500/15 border border-white/[0.08] hover:border-violet-400/40 rounded-xl transition-all duration-300 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </GlassCard>

        {/* Conversation Panel */}
        <GlassCard className="xl:col-span-8 flex flex-col min-h-[540px] max-h-[72vh] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-400/35 flex items-center justify-center mb-3 shadow-[0_0_24px_rgba(139,92,246,0.3)]">
                  <Bot className="w-6 h-6 text-[#A78BFA]" />
                </div>
                <h2 className="text-sm font-bold text-white">
                  Ready to analyze your live supply chain
                </h2>
                <p className="text-xs text-[#948FA6] max-w-md mt-1.5 leading-relaxed">
                  Ask about upcoming stockouts, vendor reliability, order fulfillment exposure, capital lockup, or disruption simulations. Responses are organized into Summary, Key Findings, Risks, and Recommended Actions.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-400/35 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4 text-[#A78BFA]" />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-2xl p-4 text-xs ${
                      msg.role === 'user'
                        ? 'pill-tab-active text-white'
                        : msg.error
                        ? 'bg-rose-500/10 border border-rose-400/30 text-[#F87171]'
                        : 'bg-white/[0.04] border border-white/[0.08] text-[#9CA3AF] space-y-3'
                    }`}
                  >
                    {msg.role === 'user' || msg.error ? (
                      <p className="leading-relaxed">{msg.plainText}</p>
                    ) : (
                      msg.structured && (
                        <>
                          <div>
                            <div className="text-[11px] font-semibold text-[#A78BFA] mb-1">
                              Summary
                            </div>
                            <p className="text-white leading-relaxed">
                              {msg.structured.summary}
                            </p>
                          </div>

                          {msg.structured.keyFindings.length > 0 && (
                            <div className="pt-2.5 border-t border-white/[0.08]">
                              <div className="text-[11px] font-semibold text-[#2DD4BF] mb-1">
                                Key Findings
                              </div>
                              <ul className="space-y-1 text-[#9CA3AF]">
                                {msg.structured.keyFindings.map((item, i) => (
                                  <li key={i}>• {item}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {msg.structured.risks.length > 0 && (
                            <div className="pt-2.5 border-t border-white/[0.08]">
                              <div className="text-[11px] font-semibold text-[#F59E0B] mb-1">
                                Risks & Uncertainties
                              </div>
                              <ul className="space-y-1 text-[#9CA3AF]">
                                {msg.structured.risks.map((item, i) => (
                                  <li key={i}>• {item}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {msg.structured.recommendedActions.length > 0 && (
                            <div className="pt-2.5 border-t border-white/[0.08]">
                              <div className="text-[11px] font-semibold text-[#34D399] mb-1">
                                Recommended Actions
                              </div>
                              <ul className="space-y-1 text-white">
                                {msg.structured.recommendedActions.map((item, i) => (
                                  <li key={i}>
                                    <span className="font-mono text-[#34D399] mr-1.5">
                                      0{i + 1}.
                                    </span>
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </>
                      )
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.12] flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
              ))
            )}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#A78BFA]">
                <Bot className="w-4 h-4 animate-pulse" />
                <span>Analyzing operational telemetry and generating structured insights...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="p-3.5 border-t border-white/[0.08] bg-white/[0.02] flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SupplyChainIQ Copilot about inventory, suppliers, risks, or scenarios..."
              className="flex-1 bg-white/[0.04] border border-white/[0.12] rounded-full px-4 py-2.5 text-xs text-white placeholder-[#948FA6] focus:outline-none focus:border-violet-400/60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2.5 btn-primary-gradient font-medium text-xs rounded-full flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
};
