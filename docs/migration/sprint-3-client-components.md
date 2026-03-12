# Sprint 3 — Client Component Migration & "use client" Boundaries

**Sprint Duration:** 2 weeks  
**Story Points:** 21  
**Priority:** P0 — Feature parity (the app becomes fully functional)  
**Depends on:** Sprint 2 complete

---

## Sprint Goal

Migrate every existing React component from `src/components/` into the Next.js `app/` tree, add `"use client"` directives where required, resolve all TypeScript errors caused by the framework switch, and achieve **full UI/UX feature parity** with the current Vite build. Charts render, forms work, live data fetches succeed, and the export-plan download works.

---

## Pre-Sprint: Client Boundary Decision Map

The codebase analysis identified these boundaries:

| Directive | Files |
|-----------|-------|
| **`"use client"` required** | `AuthContext.tsx`, `useProfileState.ts`, `useDashboardLiveData.ts`, `ErrorBoundary.tsx`, `LandingPage.tsx`, `ChatIntake.tsx`, `Dashboard.tsx`, `PostIntakeChat.tsx`, `NotFoundPage.tsx`, `LoginPage.tsx`, `MessageBubble.tsx`, `QuickReplies.tsx`, `HeroGrowthChart.tsx`, `LivePreviewPanel.tsx`, `geminiService.ts`, `dataService.ts`, `exportPlan.ts`, `apiConfig.ts` |
| **Server-safe (no directive)** | `types.ts`, `brain.ts`, `parser.ts`, `projections.ts`, `portfolioAllocation.ts`, `steps.ts`, `cityData.ts`, `dashboardModel.ts`, `toolCache.ts` (pure in-memory, stateless per-request on server — but only used client-side) |
| **Pure presentational** | `TypingIndicator.tsx` |

---

## Technical Tasks

### 1. Relocate Source Files Into the App Directory

Move components from `src/components/` and `src/lib/` to a structure aligned with Next.js conventions. Two viable approaches:

> **Recommended:** Keep `src/` as the source root via `tsconfig.paths` (`@/*` → `./src/*`). Place page files in `app/` and import components from `@/components/*`. This minimises file moves.

```
src/
├── components/        ← stays in place, add "use client" where needed
│   ├── Dashboard.tsx
│   ├── ChatIntake.tsx
│   ├── LandingPage.tsx
│   ├── PostIntakeChat.tsx
│   ├── NotFoundPage.tsx
│   ├── ErrorBoundary.tsx
│   ├── HeroGrowthChart.tsx
│   ├── LivePreviewPanel.tsx
│   ├── auth/
│   │   └── LoginPage.tsx
│   └── chat/
│       ├── MessageBubble.tsx
│       ├── QuickReplies.tsx
│       └── TypingIndicator.tsx
├── contexts/          ← stays
├── hooks/             ← stays
└── lib/               ← stays
```

### 2. Add `"use client"` Directives

Add the directive as the **very first line** of each file that needs it:

- [ ] `src/contexts/AuthContext.tsx` — line 1: `"use client";`
- [ ] `src/hooks/useProfileState.ts` — line 1: `"use client";`
- [ ] `src/hooks/useDashboardLiveData.ts` — line 1: `"use client";`
- [ ] `src/components/ErrorBoundary.tsx` — line 1: `"use client";`
- [ ] `src/components/LandingPage.tsx` — line 1: `"use client";`
- [ ] `src/components/ChatIntake.tsx` — line 1: `"use client";`
- [ ] `src/components/Dashboard.tsx` — line 1: `"use client";`
- [ ] `src/components/PostIntakeChat.tsx` — line 1: `"use client";`
- [ ] `src/components/NotFoundPage.tsx` — line 1: `"use client";`
- [ ] `src/components/auth/LoginPage.tsx` — line 1: `"use client";`
- [ ] `src/components/HeroGrowthChart.tsx` — line 1: `"use client";`
- [ ] `src/components/LivePreviewPanel.tsx` — line 1: `"use client";`
- [ ] `src/components/chat/MessageBubble.tsx` — line 1: `"use client";`
- [ ] `src/components/chat/QuickReplies.tsx` — line 1: `"use client";`
- [ ] `src/lib/apiConfig.ts` — line 1: `"use client";` (reads `process.env.NEXT_PUBLIC_*`)
- [ ] `src/lib/geminiService.ts` — line 1: `"use client";` (uses fetch + apiConfig)
- [ ] `src/lib/dataService.ts` — line 1: `"use client";` (uses fetch + toolCache)
- [ ] `src/lib/exportPlan.ts` — line 1: `"use client";` (creates DOM elements for download)

### 3. Replace `react-router-dom` Hooks in Every Component

Complete the navigation migration started in Sprint 2 by updating all remaining call sites:

| File | Find | Replace With |
|------|------|-------------|
| `LandingPage.tsx` | `import { useNavigate } from 'react-router-dom'` | `import { useRouter } from 'next/navigation'` |
| | `const navigate = useNavigate()` | `const router = useRouter()` |
| | `navigate('/login')` | `router.push('/login')` |
| | `navigate('/intake')` | `router.push('/intake')` |
| `NotFoundPage.tsx` | `useNavigate` | `useRouter` |
| | `navigate('/')` | `router.push('/')` |
| `LoginPage.tsx` | `useNavigate`, `useSearchParams` | `useRouter`, `useSearchParams` from `next/navigation` |
| | `navigate(redirect \|\| '/')` | `router.push(redirect \|\| '/')` |
| `Dashboard.tsx` | `useNavigate` | `useRouter` |
| | `navigate('/chat')` | `router.push('/chat')` |
| `PostIntakeChat.tsx` | `useNavigate`, `useLocation` | `useRouter`, `usePathname` |
| | `navigate('/dashboard')` | `router.push('/dashboard')` |

### 4. Migrate `apiConfig.ts` — Environment Variable Reads

```ts
// BEFORE (Vite)
const raw = import.meta.env.VITE_API_BASE ?? '';
const isProd = import.meta.env.PROD;

// AFTER (Next.js)
const raw = process.env.NEXT_PUBLIC_API_BASE ?? '';
const isProd = process.env.NODE_ENV === 'production';
```

- [ ] Update `src/lib/apiConfig.ts` with the above changes.
- [ ] Search entire codebase for `import.meta.env` — must return 0 results.

### 5. Handle Recharts (Client-Only Charting)

Recharts requires a DOM. All chart-containing components already have `"use client"`, but verify:

- [ ] `Dashboard.tsx` — uses `ResponsiveContainer`, `AreaChart`, `BarChart`, `PieChart`, `Tooltip`, `Legend`, etc. ✅ Already `"use client"`.
- [ ] `HeroGrowthChart.tsx` — uses `ResponsiveContainer`, `AreaChart`. ✅
- [ ] `LivePreviewPanel.tsx` — uses `ResponsiveContainer`, `AreaChart`, `BarChart`, `PieChart`, `LineChart`. ✅
- [ ] **No `next/dynamic` needed** — these are imported inside `"use client"` components, so they are client-bundled automatically.

### 6. Migrate the Profile Prop-Drilling to Context

Currently `App.tsx → AppRoutes()` manages profile state and passes `profile`, `onReset`, `onLogout` via props. In the new App Router world:

- [ ] Create `src/contexts/ProfileContext.tsx` (`"use client"`):
  - Provides `profile`, `setProfile`, `clearProfile`, `isDone`.
  - Uses `useProfileState(userId)` internally.
  - Gets `userId` from `useAuth()`.

- [ ] Wrap `{children}` in `app/providers.tsx` with `<ProfileProvider>` (inside `<AuthProvider>`).

- [ ] Refactor component interfaces:
  - `Dashboard` — remove `profile`, `onReset`, `onLogout` props → use `useProfile()` + `useAuth()`.
  - `ChatIntake` — remove `onComplete`, `onLogout`, `userId` props → use `useProfile()` + `useAuth()`.
  - `PostIntakeChat` — remove `profile` prop → use `useProfile()`.
  - `LoginPage` — already uses `useAuth()`.
  - `LandingPage` — no profile dependency.

### 7. Handle `exportPlan.ts` (Browser Download)

This module uses `document.createElement('a')`, `URL.createObjectURL`, and `document.body.appendChild` to trigger a JSON file download. It must remain client-only.

- [ ] Add `"use client"` directive.
- [ ] No other changes needed — the DOM APIs are available in the browser.

### 8. Handle `ErrorBoundary.tsx` (Class Component)

- [ ] Next.js `error.tsx` files are function components that receive `{ error, reset }` props. The existing `ErrorBoundary` class component can remain as a utility for wrapping sub-trees within pages.
- [ ] Add `"use client"` directive.
- [ ] Replace `window.location.href = '/'` with `router.push('/')` or keep as a hard-reload escape hatch.

### 9. Move Shared Layout UI (Topbar) to Layout Components

Every page currently renders its own `<header className="topbar">` with the logo, brand name, and action buttons. This is duplicated across `ChatIntake`, `Dashboard`, `PostIntakeChat`, and `LandingPage`.

- [ ] Extract `src/components/layout/Topbar.tsx` (`"use client"`):
  - Renders logo, brand name, and slot for right-side actions.
  - Accepts `actions?: ReactNode` prop.
- [ ] Use `Topbar` in each page component, removing duplicated markup.
- [ ] **(Stretch goal)** Move `Topbar` into `app/(protected)/layout.tsx` so it renders once for all protected routes.

### 10. TypeScript Compile Check

- [ ] Run `npx tsc --noEmit` and resolve every error.
- [ ] Common expected errors:
  - `import.meta.env` references (should all be migrated by now).
  - React Router type imports (`NavigateFunction`, etc.) — delete.
  - Prop interface changes from the context migration.

---

## Dependencies

### Install
| Package | Reason |
|---------|--------|
| *(none)* | — |

### Remove
| Package | Reason |
|---------|--------|
| *(none — `react-router-dom` was removed in Sprint 2)* | — |

---

## Acceptance Criteria

- [ ] Every page renders with full UI (not just placeholders) — **visual parity** with the Vite build.
- [ ] Landing page hero, CTA buttons, and growth chart animate correctly.
- [ ] Login form submits and authenticates (localStorage flow).
- [ ] Chat intake progresses through all 31 questions, parses responses, shows live preview panel.
- [ ] Dashboard renders all 4 chart types: Net Worth, Income, Budget (pie), Debt Payoff.
- [ ] Dashboard What-If sliders adjust projections in real time.
- [ ] Dashboard market data and salary benchmarks load from API (or degrade gracefully).
- [ ] "Export Plan" button triggers a JSON file download.
- [ ] Post-intake AI chat sends messages and receives streamed responses.
- [ ] `npm run build` succeeds with zero errors.
- [ ] `npx tsc --noEmit` passes.
- [ ] No imports from `react-router-dom` remain.
- [ ] No references to `import.meta.env` remain.
- [ ] `"use client"` is present on exactly the files listed above (no more, no less).
- [ ] Server-safe lib files (`projections.ts`, `parser.ts`, `brain.ts`, etc.) do **not** have `"use client"` — confirming they can be imported by future Server Components or API routes.
