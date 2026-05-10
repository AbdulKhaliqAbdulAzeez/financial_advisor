# Chat-Only Cleanup Spec

## Goals

Convert Wealthwise AI into a focused chat-first planning app. The active product surface is `/chat`, the intake/reset flow is `/intake`, and `/` redirects to `/chat`.

## Scope

- Remove login, landing/home, dashboard, account, and edit-profile routes.
- Remove NextAuth and Prisma auth infrastructure.
- Keep guest/local profile persistence.
- Keep chat-required chart primitives for inline visualizations.
- Remove dashboard deep links from chat visualization cards.
- Update tests, scripts, and current documentation to match the chat-only app.

## Route Contract

| Route | Behavior |
|---|---|
| `/` | Redirect to `/chat`. |
| `/chat` | Main Wealthwise AI advisor. |
| `/intake` | Financial intake and Reset Plan destination. |
| `/api/chat` | Gemini advisor endpoint. |
| `/api/tools/[toolName]` | Financial tools. |
| `/api/lookup` | Lookup API. |
| `/api/health` | Health API. |

## Auth And Profile Model

The app runs in guest mode with `ProfileProvider userId="guest"`. Profile state remains local to the browser through `localStorage`.

## Audit Remediation

- Fix mobile hero sizing and input layout.
- Improve quick-reply and suggestion chip wrapping.
- Add accessible labels and hide decorative SVGs from assistive tech.
- Replace raw HTML markdown rendering with React-rendered markdown nodes.
- Remove dashboard-only links and source references.

## Verification

Run `npm run lint`, `npm run build`, focused Vitest suites, and `npm test`. Manual QA should cover `/`, `/chat`, `/intake`, Reset Plan, quick replies, and 375px mobile layout.
