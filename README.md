# SupplyChainIQ

**AI-Powered Supply Chain Intelligence & Decision Support Platform**

> *"Your supply chain. Predictable. Intelligent. Resilient."*

SupplyChainIQ transforms fragmented, reactive supply chain tracking into proactive, predictive decision-making. Built for distributors, wholesalers, retailers, and operations managers, it connects inventory health, statistical demand forecasting, supplier reliability, inbound shipment risks, customer order SLAs, financial efficiency, what-if disruption simulations, and Gemini-powered operational analysis inside one cohesive platform.

---

## Core Capabilities

### Public Experience & Access
- **Public Landing Page (`/`)**: Introduces SupplyChainIQ with live operational workspace previews, interactive capability demonstrations, and an embedded interactive Scenario Lab simulator.
- **Authentication & Demo Mode (`/login`)**: Email/password sign-in, local workspace account creation, one-click credential prefill, and instant Demo Login with two presentation personas:
  - **Vikramaditya Rao** — VP Supply Chain Operations (opens Command Center)
  - **Ananya Deshmukh** — Procurement & Risk Lead (opens Scenario Lab)

### Operational Modules (`/app`)
- **Command Center (`/app`)**: Executive overview with composite Supply Chain Health gauge, KPI sparklines, sales vs. purchase velocity, inventory valuation trends, active risk highlights, and on-demand Gemini daily intelligence briefings.
- **Inventory Management (`/app/products`, `/app/stock-levels`, `/app/stock-movement`)**: Full SKU catalog CRUD, warehouse stock coverage vs. safety thresholds and lead times, stock adjustments, and an immutable stock movement ledger.
- **Demand Forecasting (`/app/forecasting`)**: 7/30/90-day moving-average and momentum-weighted statistical demand projections, depletion dates, stockout probability scoring, smart replenishment queue, and Gemini forecast explanations.
- **Risk Center (`/app/risk-center`)**: Deterministic detection of critical stock shortages, demand spikes, supplier reliability drops, delayed shipments, overstock, dead stock, and B2B order SLA risks with workflow status tracking (`Open`, `Acknowledged`, `Resolved`).
- **What-If Scenario Lab (`/app/scenario-lab`)**: Stress-test supplier lead-time delays, demand surges, procurement cost inflation, shipping cost shocks, and combined disruptions with before/after impact charts and one-click mitigation execution (alternate supplier PO creation and stock reallocation).
- **Procurement & Suppliers (`/app/purchase-orders`, `/app/suppliers`)**: End-to-end purchase order lifecycle (including goods receipt updating warehouse stock and movements automatically) and urgency-aware vendor scorecards.
- **Customer Orders & Shipments (`/app/customer-orders`, `/app/shipments`)**: B2B order allocation and SLA risk mitigation, plus simulated inbound shipment tracking with downstream delay impact analysis and Gemini mitigation plans.
- **Financial Intelligence & Reports (`/app/financial-intelligence`, `/app/reports`)**: Working capital lockup, gross margin visibility, slow-moving/dead-stock valuation, holding cost analysis, and cross-functional CSV exports.
- **AI Supply Chain Copilot (`/app/copilot`)**: Context-aware conversational operational analyst grounded strictly in the live workspace state via Gemini.
- **Platform Settings (`/app/settings`)**: Configurable cover-day thresholds, annual holding cost rate, default warehouse, JSON state export, and demo dataset reset.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Charts & Motion**: Recharts 3, Motion (`motion/react`), Lucide React
- **Backend**: Node.js, Express 4 (`tsx server.ts`)
- **AI Integration**: Google Gen AI SDK (`@google/genai`, `gemini-4-hydrogen`)

---

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
├── server.ts                          # Express server, Vite middleware, and Gemini API routes
├── tsconfig.json
├── vite.config.ts
├── .env.example
└── src
    ├── App.tsx                        # Client-side route coordination (/, /login, /app/*)
    ├── index.css                      # Global theme tokens & glassmorphic surface utilities
    ├── main.tsx
    ├── types
    │   └── supplyChain.ts             # Domain types for SKUs, POs, shipments, risks, and auth
    ├── data
    │   └── seedData.ts                # Seeded Indian electronics distributor demo dataset (INR)
    ├── utils
    │   ├── calculations.ts            # Deterministic forecasting, risk, financial & scenario engines
    │   └── formatters.ts              # INR currency, date, number, and CSV export helpers
    ├── context
    │   └── SupplyChainContext.tsx     # Shared operational state, mutations & local demo auth
    └── components
        ├── auth
        │   └── LoginPage.tsx          # Sign-in, local account creation & 1-click Demo Login
        ├── landing
        │   ├── LandingPage.tsx        # Public landing page orchestrating all sections
        │   ├── LandingNavbar.tsx      # Sticky responsive navigation bar
        │   ├── HeroDashboardPreview.tsx
        │   ├── ProductShowcaseSection.tsx
        │   ├── FeaturesShowcaseSection.tsx
        │   └── ScenarioLabShowcaseSection.tsx
        ├── layout
        │   └── AppShell.tsx           # Persistent sidebar, global search (⌘K), alerts & profile menu
        ├── ui
        │   └── SharedUI.tsx           # Reusable GlassCard, MiniSparkline, RadialScoreGauge & modals
        └── modules
            ├── CommandCenter.tsx
            ├── InventoryModule.tsx
            ├── DemandForecastingModule.tsx
            ├── RiskCenterModule.tsx
            ├── ScenarioLabModule.tsx
            ├── PurchaseOrdersModule.tsx
            ├── SuppliersModule.tsx
            ├── CustomerOrdersModule.tsx
            ├── ShipmentsModule.tsx
            ├── FinancialIntelligenceModule.tsx
            ├── ReportsModule.tsx
            ├── CopilotModule.tsx
            └── SettingsModule.tsx
```

---

## Routes

| Path | View | Description |
| :--- | :--- | :--- |
| `/` | Public Landing Page | Product overview, live previews, and interactive Scenario Lab demo |
| `/login`, `/signin` | Login Page | Email/password workspace access, account creation & Demo Login |
| `/app`, `/dashboard` | Command Center | Main operational dashboard inside `AppShell` |
| `/app/:module` | Platform Modules | Deep links to any module (e.g., `/app/scenario-lab`, `/app/forecasting`, `/app/copilot`) |

---

## API Endpoints

The Express backend (`server.ts`) exposes:

- `GET /api/health` — Returns server status and whether `GEMINI_API_KEY` is configured.
- `POST /api/ai/briefing` — Generates structured executive daily briefings from the live operational snapshot.
- `POST /api/ai/forecast-explain` — Explains statistical SKU demand forecasts and replenishment timing.
- `POST /api/ai/delay-impact` — Analyzes simulated shipment delays and recommends mitigation steps.
- `POST /api/ai/copilot` — Answers natural-language supply chain questions grounded in workspace JSON context.

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and set your Gemini API key if you want live AI briefings, forecast explanations, delay impact analysis, and Copilot responses:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

> **Note:** All deterministic dashboards, forecasting math, risk detection, CRUD operations, CSV exports, and Scenario Lab simulations run locally even without a `GEMINI_API_KEY`.

### 3. Run in Development

Starts the Express server with Vite middleware on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Verify Types

```bash
npm run lint     # Runs tsc --noEmit
```

---

## Deployment

SupplyChainIQ is structured as a full-stack Node.js + Vite SPA (`server.ts` serves both the Express `/api/*` endpoints and the compiled frontend bundle).

### Production Build & Start

1. Build the static frontend assets into `dist/` (which also preserves `src/assets` via `vite.config.ts`):

```bash
npm run build
```

2. Start the production server with `NODE_ENV=production`:

```bash
NODE_ENV=production npm start
```

> **Node.js Runtime Note:** `"start": "node server.ts"` relies on Node.js native TypeScript execution (Node 22.14+ or `npx tsx server.ts`). Ensure your hosting runtime uses Node 22+ or executes `tsx server.ts`.

### Production Environment Variables

Configure these variables in your hosting provider (Cloud Run, Render, Railway, Fly.io, or Docker):

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | Yes (prod) | Set to `production` so `server.ts` serves static files from `dist/` and enables SPA fallback routing for `/`, `/login`, and `/app/*`. |
| `PORT` | Optional | HTTP port the Express server binds to on `0.0.0.0` (defaults to `3000`). |
| `GEMINI_API_KEY` | Optional | Server-side Google Gemini API key for live AI briefings, forecast explanations, delay analysis, and Copilot. Never exposed to the browser bundle. |
| `APP_URL` | Optional | Public URL where the deployed application is hosted. |

### Health & SPA Routing Verification

- **Health Check Endpoint**: `GET /api/health` returns `{ status: "ok", aiConfigured: boolean, model: "gemini-4-hydrogen" }` for load-balancer or uptime probes.
- **SPA Fallback**: In production mode, `server.ts` serves `dist/index.html` for all non-API routes (`/{*splat}`), ensuring direct reloads on `/login`, `/app`, or `/app/scenario-lab` work cleanly.

---

## Demo & Data Transparency

- Operational records (products, suppliers, purchase orders, simulated shipments, customer orders, and stock movements) are seeded in `src/data/seedData.ts` and persisted in browser `localStorage` (`supplychainiq_state_v1`), with values formatted in Indian Rupees (`INR ₹`).
- Shipment tracking statuses and Scenario Lab outputs represent **local operational simulations** rather than live external carrier or ERP feeds.
- Demo credentials available on `/login` via **Fill demo credentials**:
  - **Email:** `vikram.rao@meridian-distrib.in`
  - **Password:** `SupplyChainIQ#2026`
  - Or select **Continue with Demo Login** for instant one-click presentation access.

