# Wealthwise AI: Project Overview

Wealthwise AI is a chat-first personal-finance planning app. The active product surface is intentionally focused: users complete a guided financial intake, then use the `/chat` advisor to ask questions, run financial tools, and view inline visualizations.

## Product Shape

- `/` redirects to `/chat`.
- `/chat` is the primary AI advisor.
- `/intake` is the financial profile intake and Reset Plan destination.
- User profile data is stored locally in the browser under a guest profile key.
- Login, dashboard, account, and edit-profile pages are no longer active product surfaces.

## Core Features

- Conversational intake for financial profile setup.
- Freeform AI advisor with Gemini and template fallback.
- Tool-backed answers for market data, housing, mortgage, tax, insurance, job market, learning resources, and rent-vs-buy analysis.
- Inline chat visualizations for health score, cash flow, net worth, FIRE progress, budget, milestones, and debt payoff.
- Quick replies for follow-up choices.
- Reset Plan flow that clears the local profile and restarts intake.

## Technical Stack

- **Framework:** Next.js 16 App Router
- **Language:** TypeScript
- **UI:** React 19, Recharts, Motion
- **AI:** Google Gemini via `@google/genai`
- **State:** React context plus browser `localStorage`
- **Testing:** Vitest, Testing Library, jsdom

## Key Source Areas

- `app/(chat)/chat`: Chat route.
- `app/(chat)/intake`: Intake route.
- `app/api/chat`: Gemini advisor endpoint.
- `src/components/PostIntakeChat.tsx`: Post-intake advisor UI.
- `src/components/ChatIntake.tsx`: Guided intake UI.
- `src/components/chat/ChatVisualization.tsx`: Inline visualization renderer.
- `src/server/tools`: Tool registry and financial tools.
- `src/lib`: Shared financial modeling, parsing, and types.

## Notes

Historical planning and audit docs may still describe earlier login/dashboard iterations. Current source and README describe the active chat-only product.
