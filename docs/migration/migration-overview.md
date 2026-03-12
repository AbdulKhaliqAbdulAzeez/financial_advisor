# Vite → Next.js Migration Plan — Wealthwise AI

**Date:** March 10, 2026  
**Author:** Automated analysis via static codebase audit  
**Current Stack:** Vite 7 · React 19 · TypeScript 5.9 · Express 5 · Recharts 3  
**Target Stack:** Next.js 15 (App Router) · React 19 · TypeScript 5.9 · Recharts 3

---

## Executive Summary

This document outlines a 5-sprint (≈7 week) migration from a client-rendered Vite SPA with a separate Express API server to a unified Next.js application using the App Router. The migration preserves all 79 existing tests, maintains Lighthouse scores of 97+/100/100/100, and enables new capabilities: SSR for the landing page, co-located API routes, `next/image` optimisation, and `next/font` self-hosting.

---

## Codebase Inventory

| Category | Files | Lines (est.) | Migration Impact |
|----------|-------|-------------|------------------|
| React Components | 14 files in `src/components/` | ~3,800 | Add `"use client"`, swap router hooks |
| Pure Lib/Utils | 10 files in `src/lib/` | ~3,700 | Minimal — no framework dependency |
| Contexts & Hooks | 3 files | ~350 | Add `"use client"`, create `ProfileContext` |
| Express Server | 15 files in `server/` | ~1,200 | Rewrite as Route Handlers, delete Express |
| Tests | 7 test files | ~500 | Update router mocks, port Express tests |
| Config | 6 files (vite, tsconfig, eslint, etc.) | ~100 | Replace with Next.js equivalents |

---

## Client Boundary Map

### Files Requiring `"use client"` (18 files)

| File | Reason |
|------|--------|
| `contexts/AuthContext.tsx` | `useState`, `useEffect`, `localStorage` |
| `hooks/useProfileState.ts` | `useState`, `useEffect`, `localStorage` |
| `hooks/useDashboardLiveData.ts` | `useState`, `useEffect`, `useMemo` |
| `components/ErrorBoundary.tsx` | Class component, `window.location` |
| `components/LandingPage.tsx` | `useRouter` (post-migration) |
| `components/ChatIntake.tsx` | `useState`, `useEffect`, `useRef`, `useCallback` |
| `components/Dashboard.tsx` | `useState`, `useEffect`, `useId`, `useMemo`, recharts |
| `components/PostIntakeChat.tsx` | `useState`, `useRef`, `useEffect`, `useRouter` |
| `components/NotFoundPage.tsx` | `useRouter` |
| `components/auth/LoginPage.tsx` | `useState`, `useRouter`, `useSearchParams` |
| `components/HeroGrowthChart.tsx` | `useState`, `useEffect`, recharts |
| `components/LivePreviewPanel.tsx` | `useMemo`, recharts |
| `components/chat/MessageBubble.tsx` | `useMemo`, `useState` |
| `components/chat/QuickReplies.tsx` | `onClick` event handlers |
| `lib/apiConfig.ts` | `process.env.NEXT_PUBLIC_*` |
| `lib/geminiService.ts` | `fetch`, `AbortController` |
| `lib/dataService.ts` | `fetch`, `toolCache` |
| `lib/exportPlan.ts` | DOM API (`document.createElement`, `Blob`) |

### Server-Safe Files (no directive needed) — 10 files

`types.ts`, `brain.ts`, `parser.ts`, `projections.ts`, `portfolioAllocation.ts`, `steps.ts`, `cityData.ts`, `dashboardModel.ts`, `toolCache.ts`; plus `chat/TypingIndicator.tsx` (pure presentational).

---

## Route Mapping

| Current (react-router) | Next.js App Router | Auth Required |
|------------------------|--------------------|---------------|
| `/` | `app/page.tsx` | No |
| `/login` | `app/login/page.tsx` | No |
| `/intake` | `app/(protected)/intake/page.tsx` | Yes |
| `/dashboard` | `app/(protected)/dashboard/page.tsx` | Yes |
| `/chat` | `app/(protected)/chat/page.tsx` | Yes |
| `*` (404) | `app/not-found.tsx` | No |

---

## API Route Mapping

| Express Route | Next.js Route Handler |
|--------------|-----------------------|
| `GET /api/health` | `app/api/health/route.ts` |
| `GET /api/lookup` | `app/api/lookup/route.ts` |
| `GET /api/tools/:toolName` | `app/api/tools/[toolName]/route.ts` |
| `POST /api/chat` | `app/api/chat/route.ts` |

---

## Environment Variable Mapping

| Current (Vite/Express) | Next.js | Scope |
|-----------------------|---------|-------|
| `VITE_API_BASE` | `NEXT_PUBLIC_API_BASE` | Client |
| `import.meta.env.PROD` | `process.env.NODE_ENV === 'production'` | Client |
| `GEMINI_API_KEY` | `GEMINI_API_KEY` | Server only |
| `ALPHA_VANTAGE_KEY` | `ALPHA_VANTAGE_KEY` | Server only |
| `PORT` | *(removed — Next.js manages port)* | — |
| `ALLOWED_ORIGIN` | *(removed — same-origin)* | — |

---

## Dependency Changes

### Packages to Remove
| Package | Reason |
|---------|--------|
| `vite`, `@vitejs/plugin-react` | Replaced by Next.js |
| `react-router-dom` | Replaced by App Router |
| `express`, `cors`, `express-rate-limit` | Replaced by Route Handlers |
| `dotenv` | Next.js loads `.env` natively |
| `concurrently` | Single `next dev` command |
| `start-server-and-test` | Vite-era orchestration |
| `eslint-plugin-react-refresh` | Vite-specific |
| `supertest`, `@types/supertest` | Express testing |
| `@types/express`, `@types/cors` | No longer needed |

### Packages to Add
| Package | Reason |
|---------|--------|
| `next` | Core framework |
| `eslint-config-next` | Next.js lint rules |
| `@next/bundle-analyzer` | Bundle analysis (devDep) |

### Packages to Keep
| Package | Notes |
|---------|-------|
| `react`, `react-dom` | Core — same version |
| `recharts` | Client-only charting |
| `@google/genai` | Moves to server-only API routes |
| `vitest`, `jsdom`, `@testing-library/*` | Test tooling unchanged |
| `typescript`, `typescript-eslint` | Type checking |
| `puppeteer` | Screenshot capture scripts |
| `lighthouse` | Audit scripts |

---

## Sprint Timeline

| Sprint | Title | Duration | Story Points | Cumulative |
|--------|-------|----------|-------------|------------|
| **1** | [Init & Config](sprint-1-init-and-config.md) | 1 week | 8 | 8 |
| **2** | [Routing Migration](sprint-2-routing-migration.md) | 1 week | 13 | 21 |
| **3** | [Client Components](sprint-3-client-components.md) | 2 weeks | 21 | 42 |
| **4** | [API Routes & Server](sprint-4-api-routes-server.md) | 1.5 weeks | 13 | 55 |
| **5** | [Performance, SEO & QA](sprint-5-performance-seo-qa.md) | 1.5 weeks | 13 | 68 |
| | **Total** | **~7 weeks** | **68 pts** | |

---

## Risk Register

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| localStorage auth incompatible with SSR/middleware | High | High | Sprint 2 uses client-side route guards initially; cookie migration is a follow-up |
| Recharts SSR hydration mismatch | Medium | Medium | All chart components are `"use client"` — no SSR attempted |
| Test flakiness from navigation mock changes | Low | Medium | Update mocks in Sprint 5 before other changes |
| Gemini API key leak to client bundle | High | Low | `@google/genai` is only imported in `app/api/` routes — verified by bundle analysis |
| CLS regression from `next/image` layout shift | Medium | Low | Explicit `width`/`height` already provided on all images |

---

## Files to Delete (cumulative by end of Sprint 5)

```
index.html
src/main.tsx
src/App.tsx
vite.config.ts
tsconfig.app.json
tsconfig.node.json
start.sh
public/vite.svg
public/logo-original.png
server/                    ← entire directory
```

---

## Success Metrics

| Metric | Current (Vite) | Target (Next.js) |
|--------|---------------|-----------------|
| Lighthouse Performance | 97 | ≥ 95 |
| Lighthouse Accessibility | 100 | 100 |
| Lighthouse Best Practices | 100 | 100 |
| Lighthouse SEO | 100 | 100 |
| Test count | 79 | ≥ 79 |
| Dev start commands | 2 (`npm run dev` + `npm run dev:server`) | 1 (`npm run dev`) |
| Build output | SPA (empty HTML shell) | SSR (server-rendered landing page) |
| Bundle: main JS chunk | 237 KB (gzip: 76 KB) | ≤ 250 KB main chunk |
| LCP (dashboard) | 2.0s | ≤ 2.5s |
| FCP (landing) | 1.4s | ≤ 1.5s (improved by SSR) |
