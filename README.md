# Wealthwise AI

Wealthwise AI is a conversational personal-finance advisor for students and early-career professionals.
It collects profile inputs through a branching chat intake, enriches assumptions with live public data, and generates a dashboard with projections, milestones, and an action plan.

## Features

- Chat intake flow with 19 branching steps
- Live data lookup via Next.js API routes (`/api/lookup`) with fallback logic
- Net-worth forecasting with Monte Carlo confidence bands (P10 / P50 / P90)
- Budget, debt payoff, and milestone visualizations
- Personalized 6-step action plan
- Session persistence and JSON plan export
- Animated KPI counters, chart entry animations, and unified tooltip system
- First-time onboarding spotlight tour
- Visual regression testing with pixelmatch
- Lighthouse audits for all routes
- Unit, component, and API route tests with Vitest + Testing Library

## Screenshots

Screenshots are automatically generated for every page at both desktop (1400×900 @2x) and mobile (390×844 @3x) viewports. Run `npm run screenshots` to regenerate them. Sample captures:

| Page | Desktop | Mobile |
|------|---------|--------|
| Landing | ![Landing](screenshots/landing-full-desktop.png) | ![Landing](screenshots/landing-full-mobile.png) |
| Dashboard | ![Dashboard](screenshots/dashboard-full-desktop.png) | ![Dashboard](screenshots/dashboard-full-mobile.png) |
| Chat | ![Chat](screenshots/chat-full-desktop.png) | ![Chat](screenshots/chat-full-mobile.png) |
| Login | ![Login](screenshots/login-desktop.png) | ![Login](screenshots/login-mobile.png) |

Per-section dashboard captures are also generated (13 sections on desktop). All screenshots are stored in `screenshots/` with baselines in `screenshots/baseline/`.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **UI:** React 19, TypeScript, Recharts
- **Server:** Next.js API Routes (built-in, no separate server needed)
- **AI:** Google Gemini 2.5 Flash-Lite via `@google/genai`
- **Testing:** Vitest, Testing Library, jsdom
- **Visual QA:** Lighthouse, pixelmatch, Puppeteer, CLI AI Toolkit
- **Fonts:** Self-hosted via `next/font` (Inter, Space Grotesk)
- **Images:** Optimized via `next/image` (auto WebP, lazy loading)

## Getting Started

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment

Copy `.env.example` to `.env` and set your API keys:

```bash
cp .env.example .env
```

Required variables:
- `GEMINI_API_KEY` — Google Gemini API key (optional; falls back to template responses)

### 3) Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js dev server (UI + API) |
| `npm run build` | Production build |
| `npm start` | Serve production build |
| `npm test` | Run full test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run lighthouse` | Build + Lighthouse audit for `/` |
| `npm run lighthouse:dashboard` | Build + Lighthouse audit for `/dashboard` |
| `npm run lighthouse:login` | Build + Lighthouse audit for `/login` |
| `npm run lighthouse:all` | Build + Lighthouse audit for all routes |
| `npm run screenshots` | Generate all screenshots (desktop + mobile) |
| `npm run visual-diff` | Compare current screenshots against baseline |
| `bash scripts/build-and-run.sh` | Full CI pipeline: lint, test, build, screenshots |

## Architecture

```
app/                        Next.js App Router
├── layout.tsx              Root layout (fonts, metadata)
├── page.tsx                Landing page (/)
├── login/page.tsx          Login (/login)
├── (protected)/            Auth-gated group
│   ├── layout.tsx          Auth guard wrapper
│   ├── intake/page.tsx     Chat intake (/intake)
│   ├── dashboard/page.tsx  Dashboard (/dashboard)
│   └── chat/page.tsx       AI advisor (/chat)
└── api/                    API routes
    ├── health/             Health check
    ├── lookup/             Salary/housing/tax lookup
    ├── chat/               Gemini AI proxy
    └── tools/[toolName]/   MCP financial tools

src/
├── components/
│   ├── Dashboard.tsx             Dashboard page wrapper
│   ├── ChatIntake.tsx            Branching chat intake
│   ├── PostIntakeChat.tsx        AI advisor chat
│   ├── LandingPage.tsx           Marketing landing
│   └── dashboard/                Dashboard subsystem
│       ├── DashboardShell.tsx    Main bento-grid layout
│       ├── DashboardSkeleton.tsx Loading skeleton
│       ├── KPIStrip.tsx          Animated KPI cards
│       ├── NetWorthChart.tsx     Net worth projection
│       ├── IncomeChart.tsx       Income growth chart
│       ├── BudgetChart.tsx       Budget pie chart
│       ├── DebtPayoffChart.tsx   Debt payoff timeline
│       ├── ActionPlan.tsx        6-step action plan
│       ├── WhatIfPanel.tsx       What-if scenario planner
│       ├── OnboardingTour.tsx    First-time spotlight tour
│       └── shared/               Reusable primitives
│           ├── AnimatedValue.tsx Animated number counter
│           ├── ChartTooltip.tsx  Unified glass tooltip
│           └── SectionWrapper.tsx Lazy-loading section
├── hooks/                  Custom hooks
├── contexts/               React contexts (Auth, Profile)
└── lib/                    Pure financial logic
    ├── projections.ts      Monte Carlo engine
    ├── parser.ts           Profile parser
    ├── brain.ts            Rule engine for action plan
    └── types.ts            Shared TypeScript types
```

## API Routes

All API routes are served by Next.js under `/api/`:

### `GET /api/health`

Returns API health status and Gemini availability.

### `GET /api/lookup?career=<career>&city=<city>`

Returns salary, housing, and tax estimates for the specified career/city.

### `GET /api/tools/[toolName]`

Executes one of 9 MCP financial tools (market data, mortgage rates, etc.).

### `POST /api/chat`

Proxies conversation to Gemini with function calling for AI advisor responses.

## Project Structure

```
app/                    Next.js App Router pages & API routes
  (protected)/          Auth-gated routes (dashboard, intake, chat)
  api/                  API route handlers (health, lookup, chat, tools)
  login/                Login page
src/
  components/           React components (Dashboard, ChatIntake, etc.)
  contexts/             React contexts (Auth, Profile)
  hooks/                Custom hooks
  lib/                  Pure financial logic (projections, parser, brain)
docs/                   Project documentation & sprint plans
public/                 Static assets (logos, images, robots.txt)
scripts/                Screenshot capture & visual regression tools
screenshots/            Generated page screenshots + baseline
__tests__/              Test suites organized by sprint
```

## Visual Regression

To establish a new baseline from current screenshots:

```bash
node scripts/visual-diff.mjs --update-baseline
```

To compare current screenshots against the baseline:

```bash
npm run visual-diff
```

Diff images are saved to `screenshots/diff/` for any screenshot exceeding the 1% pixel threshold.

## Notes

- If the Gemini API key is unavailable, the chat falls back to template responses.
- Tax and salary assumptions are estimates and should not be treated as financial advice.
- All user data is stored client-side in `localStorage` — nothing is persisted server-side.

## Lighthouse Audits

Run Lighthouse audits for individual pages or all routes at once:

```bash
npm run lighthouse          # Landing page (/)
npm run lighthouse:dashboard # Dashboard (/dashboard)
npm run lighthouse:login    # Login (/login)
npm run lighthouse:all      # All routes sequentially
```

Reports are written to:

- `lighthouse-report.html`
- `lighthouse-dashboard-report.html`
- `lighthouse-login-report.html`

If Lighthouse cannot find Chrome/Chromium on your machine, install Chrome or set `CHROME_PATH` before running audits.
