# Wealthwise AI

Wealthwise AI is a chat-first personal-finance planning app for students and early-career professionals. The product surface is intentionally small: users complete a financial intake, then work with an AI advisor that can answer questions, run live tools, and render inline financial visualizations.

## Features

- Chat-first advisor at `/chat`
- Financial intake and Reset Plan flow at `/intake`
- Guest/local profile persistence with `localStorage`
- Live lookup API for salary, housing, tax, and market assumptions
- Gemini-powered advisor responses with template fallback
- AI-triggered visualizations for health score, net worth, cash flow, FIRE, budget, milestones, and debt payoff
- Quick-reply options for common follow-up questions
- Responsive hero visual using `public/landing-bg.png`
- Unit, component, and API route tests with Vitest + Testing Library

## Screenshots

Screenshots are generated at desktop and mobile viewports. Run `npm run screenshots` to regenerate them.

| Page | Desktop | Mobile |
|------|---------|--------|
| Chat | ![Chat](screenshots/chat-full-desktop.png) | ![Chat](screenshots/chat-full-mobile.png) |
| Intake | ![Intake](screenshots/intake-full-desktop.png) | ![Intake](screenshots/intake-full-mobile.png) |

## Tech Stack

- **Framework:** Next.js 16 App Router
- **UI:** React 19, TypeScript, Recharts
- **AI:** Google Gemini via `@google/genai`
- **Animation:** Motion
- **Testing:** Vitest, Testing Library, jsdom
- **Visual QA:** Lighthouse, pixelmatch, Puppeteer

## Getting Started

Install dependencies:

```bash
npm install
```

Copy the environment file and set optional API keys:

```bash
cp .env.example .env
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3002](http://localhost:3002). The root URL redirects to `/chat`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Serve production build |
| `npm test` | Run full test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run lighthouse` | Alias for `npm run lighthouse:chat` |
| `npm run lighthouse:chat` | Build + Lighthouse audit for `/chat` |
| `npm run lighthouse:intake` | Build + Lighthouse audit for `/intake` |
| `npm run lighthouse:all` | Build + Lighthouse audits for `/chat` and `/intake` |
| `npm run screenshots` | Generate screenshots |
| `npm run visual-diff` | Compare current screenshots against baseline |

## Architecture

```txt
app/
├── page.tsx                 Redirects / to /chat
├── (chat)/
│   ├── chat/page.tsx        Wealthwise AI chat
│   └── intake/page.tsx      Financial intake/reset flow
└── api/
    ├── health/              Health check
    ├── lookup/              Salary/housing/tax lookup
    ├── chat/                Gemini advisor endpoint
    └── tools/[toolName]/    Financial tools

src/
├── components/
│   ├── ChatIntake.tsx
│   ├── PostIntakeChat.tsx
│   ├── chat/
│   │   ├── ChatVisualization.tsx
│   │   ├── MessageBubble.tsx
│   │   └── QuickReplies.tsx
│   └── chat/visualizations/ Chart primitives used by chat visualizations
├── contexts/
│   └── ProfileContext.tsx
├── hooks/
│   └── useProfileState.ts
└── lib/
    ├── financialModel.ts
    ├── projections.ts
    ├── parser.ts
    ├── brain.ts
    └── types.ts
```

## API Routes

### `GET /api/health`

Returns API health status and Gemini availability.

### `GET /api/lookup?career=<career>&city=<city>`

Returns salary, housing, and tax estimates for the specified career/city.

### `GET /api/tools/[toolName]`

Executes financial tools such as market data, mortgage rates, rent-vs-buy, and tax estimation.

### `POST /api/chat`

Proxies advisor conversation to Gemini with function calling. Responses may include `visualization`, `visualizations`, and `quickReplies` metadata for inline chat rendering.

## Visual Regression

To establish a new baseline from current screenshots:

```bash
node scripts/visual-diff.mjs --update-baseline
```

To compare current screenshots against the baseline:

```bash
npm run visual-diff
```

Diff images are saved to `screenshots/diff/`.

## Notes

- If `GEMINI_API_KEY` is unavailable, the chat falls back to template responses.
- User data is stored client-side in `localStorage`; nothing is persisted server-side.
- Tax, market, salary, and housing assumptions are estimates and should not be treated as financial advice.
