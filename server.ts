import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(res: Response, error: unknown, contextLabel: string) {
  const message = error instanceof Error ? error.message : 'Unknown Gemini API error';
  const statusMatch = message.match(/\b(400|401|403|404|429|500|503)\b/);
  const statusCode = statusMatch ? Number(statusMatch[1]) : 502;
  console.error(`[SupplyChainIQ AI Error - ${contextLabel}]:`, message);

  let userGuidance = message;
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID') || statusCode === 403) {
    userGuidance = 'Gemini API key is missing or invalid. Please check GEMINI_API_KEY in Settings > Secrets.';
  } else if (message.includes('RESOURCE_EXHAUSTED') || statusCode === 429) {
    userGuidance = 'Gemini API rate limit or quota exceeded. Please retry shortly or check your API quota.';
  }

  return res.status(statusCode).json({
    error: userGuidance,
    code: statusCode,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(getGenAIClient()),
      model: MODEL_NAME,
    });
  });

  app.post('/api/ai/briefing', async (req: Request, res: Response) => {
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Configure GEMINI_API_KEY in Settings > Secrets to generate live AI briefings.',
      });
    }

    try {
      const { snapshot } = req.body as { snapshot?: unknown };
      if (!snapshot) {
        return res.status(400).json({ error: 'Operational snapshot is required.' });
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Analyze this live SupplyChainIQ operational snapshot and produce an executive daily intelligence briefing. Strictly use only the numbers, product names, suppliers, orders, and shipments in the data provided. Currency is INR (₹).

Snapshot JSON:
${JSON.stringify(snapshot, null, 2)}`,
        config: {
          systemInstruction:
            'You are SupplyChainIQ Executive Intelligence Analyst for an Indian electronics distributor. Be concise, quantitative, and strictly grounded in the provided JSON data. Never invent products, suppliers, numbers, or external facts.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'One-sentence critical executive takeaway with exact product/metric.',
              },
              criticalRisk: {
                type: Type.STRING,
                description: 'Most urgent stockout, shipment delay, or fulfillment risk with exact INR exposure or days remaining.',
              },
              demandShift: {
                type: Type.STRING,
                description: 'Notable demand velocity or surge trend observed across products.',
              },
              supplierAndLogistics: {
                type: Type.STRING,
                description: 'Supplier reliability or in-transit delay status affecting replenishment.',
              },
              financialEfficiency: {
                type: Type.STRING,
                description: 'Working capital, overstock, dead stock, or procurement cost observation.',
              },
              priorities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concrete, prioritized operational actions for today.',
              },
            },
            required: [
              'headline',
              'criticalRisk',
              'demandShift',
              'supplierAndLogistics',
              'financialEfficiency',
              'priorities',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      return handleGeminiError(res, error, 'briefing');
    }
  });

  app.post('/api/ai/forecast-explain', async (req: Request, res: Response) => {
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
    }

    try {
      const { productForecast, horizonDays } = req.body as {
        productForecast?: unknown;
        horizonDays?: number;
      };
      if (!productForecast) {
        return res.status(400).json({ error: 'Product forecast context is required.' });
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Explain this statistical demand forecast (${horizonDays ?? 30}-day horizon) for the operations manager. Highlight depletion risk, lead-time gap, and exact replenishment timing using only the supplied figures.

Forecast Data:
${JSON.stringify(productForecast, null, 2)}`,
        config: {
          systemInstruction:
            'You are a SupplyChainIQ Demand Analyst. Explain statistical moving-average/regression forecasts clearly in 2-3 tight paragraphs or structured bullets. Never claim to use an external ML model; refer to recent sales velocity and lead time accurately.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              leadTimeAssessment: { type: Type.STRING },
              recommendedAction: { type: Type.STRING },
            },
            required: ['summary', 'leadTimeAssessment', 'recommendedAction'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      return handleGeminiError(res, error, 'forecast-explain');
    }
  });

  app.post('/api/ai/delay-impact', async (req: Request, res: Response) => {
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
    }

    try {
      const { delayContext } = req.body as { delayContext?: unknown };
      if (!delayContext) {
        return res.status(400).json({ error: 'Delay impact context is required.' });
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Analyze this simulated shipment delay impact report and recommend concrete mitigation steps grounded in the available inventory, affected customer orders, revenue exposure (INR), and alternate suppliers.

Delay Impact Data:
${JSON.stringify(delayContext, null, 2)}`,
        config: {
          systemInstruction:
            'You are a SupplyChainIQ Logistics Risk Advisor. Provide clear, actionable mitigation guidance strictly grounded in the provided data. Acknowledge that shipment telemetry is a demo simulation.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              impactSummary: { type: Type.STRING },
              customerRiskAnalysis: { type: Type.STRING },
              mitigationSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['impactSummary', 'customerRiskAnalysis', 'mitigationSteps'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      return handleGeminiError(res, error, 'delay-impact');
    }
  });

  app.post('/api/ai/copilot', async (req: Request, res: Response) => {
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Configure GEMINI_API_KEY in Settings > Secrets to chat with Supply Chain Copilot.',
      });
    }

    try {
      const { question, history, context } = req.body as {
        question?: string;
        history?: Array<{ role: string; text: string }>;
        context?: unknown;
      };

      if (!question || !question.trim()) {
        return res.status(400).json({ error: 'Question is required.' });
      }

      const conversationHistory = (history ?? []).slice(-6).map((m) => `${m.role.toUpperCase()}: ${m.text}`).join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Current SupplyChainIQ Business Context (JSON):
${JSON.stringify(context, null, 2)}

Recent Conversation:
${conversationHistory || 'None'}

User Question:
${question}`,
        config: {
          systemInstruction:
            'You are SupplyChainIQ Copilot, an enterprise supply chain intelligence analyst for an Indian electronics distributor (currency INR ₹). Always ground your response in the provided JSON data. Quantify impacts accurately. If specific data is missing, explicitly state that it is unavailable rather than inventing values. Distinguish demo simulations clearly when discussing shipments or Scenario Lab outputs.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Direct, high-clarity executive summary answering the user question.',
              },
              keyFindings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Quantified observations grounded in live products, suppliers, orders, and financials.',
              },
              risks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Specific operational, financial, or fulfillment risks and uncertainties.',
              },
              recommendedActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Concrete next steps the user can execute inside SupplyChainIQ.',
              },
            },
            required: ['summary', 'keyFindings', 'risks', 'recommendedActions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      return handleGeminiError(res, error, 'copilot');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SupplyChainIQ server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SupplyChainIQ server:', err);
  process.exit(1);
});
