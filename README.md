# Wealthwise AI V4

Wealthwise AI is a conversational personal-finance advisor for students and early-career professionals.
It collects profile inputs through a branching chat intake, enriches assumptions with live public data, and generates a dashboard with projections, milestones, and an action plan.

## Features

- Chat intake flow with 19 branching steps
- Live data lookup via backend (`/api/lookup`) with fallback logic
- Net-worth forecasting with Monte Carlo confidence bands (P10 / P50 / P90)
- Budget, debt payoff, and milestone visualizations
- Personalized 6-step action plan
- Session persistence and JSON plan export
- Unit, component, and server integration tests with Vitest + Supertest

## Tech Stack

- Frontend: React 19, TypeScript, Vite, Recharts, React Router
- Backend: Node.js, Express
- Testing: Vitest, Testing Library, Supertest

## Getting Started

### 1) Install dependencies

```bash
npm install
```

### 2) Run frontend + backend together (recommended)

```bash
npm run dev:all
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:3001`

### Alternative: run separately

```bash
npm run dev
npm run dev:server
```

## Scripts

- `npm run dev` — start Vite frontend
- `npm run server` — start API server once
- `npm run dev:server` — start API server in watch mode
- `npm run dev:all` — run UI and API concurrently
- `npm run test` — run full test suite once
- `npm run test:watch` — run tests in watch mode
- `npm run build` — typecheck + production build
- `npm run lint` — run ESLint
- `npm run preview` — preview production build
- `npm run lighthouse` — build + run Lighthouse audit for `/`
- `npm run lighthouse:dashboard` — build + run Lighthouse audit for `/dashboard`

## API Endpoints

### `GET /api/health`

Returns API health status.

Example response:

```json
{
  "status": "ok",
  "timestamp": "2026-02-26T15:00:00.000Z"
}
```

### `GET /api/lookup?career=<career>&city=<city>`

Returns salary, housing, and tax estimates for the specified career/city.

Example:

```bash
curl "http://localhost:3001/api/lookup?career=software+engineer&city=jersey+city+nj"
```

## Project Structure

- `src/` — React app, chat intake, dashboard, and pure financial logic
- `server/` — Express API routes, data maps, and integration tests
- `docs/` — project state, intake prompts, and sprint notes
- `scripts/` — utility scripts (including dashboard screenshot capture)

## Notes

- If the backend is unavailable, the frontend gracefully falls back to local estimation logic.
- Tax and salary assumptions are estimates and should not be treated as financial advice.

## Lighthouse Audits

Run a local Lighthouse report for the root page:

```bash
npm run lighthouse
```

Run a local Lighthouse report for the dashboard route:

```bash
npm run lighthouse:dashboard
```

Reports are written to:

- `lighthouse-report.html`
- `lighthouse-dashboard-report.html`

If Lighthouse cannot find Chrome/Chromium on your machine, install Chrome or set `CHROME_PATH` before running audits.
