# Sprint 5 — Performance, SEO, Testing & Production Polish

**Sprint Duration:** 1.5 weeks  
**Story Points:** 13  
**Priority:** P1 — Production-readiness  
**Depends on:** Sprint 4 complete (full feature parity achieved)

---

## Sprint Goal

Leverage Next.js capabilities that were unavailable in the Vite SPA: server-side rendering for the landing page (SEO), `next/image` optimisation, metadata API across all routes, `next/font` verification, Lighthouse audit to match or exceed the current 97/100/100/100 scores, comprehensive test migration, and CI pipeline configuration.

---

## Technical Tasks

### 1. Landing Page — Server Component Extraction

The landing page is the most SEO-critical route. Currently it is entirely `"use client"` because of `useNavigate`. After Sprint 2's navigation migration:

- [ ] Evaluate whether `LandingPage.tsx` can become a **Server Component**:
  - The hero content, feature bullets, and footer are static HTML.
  - The CTA buttons use `<Link href="/login">` (server-safe).
  - The `HeroGrowthChart` uses recharts → must stay client.
- [ ] Split `LandingPage.tsx` into:
  - `app/page.tsx` — Server Component (renders static hero, SEO copy, feature sections).
  - `src/components/HeroGrowthChart.tsx` — remains `"use client"` (imported via dynamic boundary).
  - `src/components/LandingCTA.tsx` — `"use client"` only if it needs `useAuth()`, otherwise use `<Link>`.

**Benefit:** The landing page HTML is fully SSR'd — crawlers see complete content without executing JS.

### 2. `next/image` Migration

Replace all `<img>` tags with `next/image` for automatic WebP conversion, lazy loading, and responsive `srcset`.

| Current | Next.js |
|---------|---------|
| `<img src="/logo.png" alt="..." width="36" height="36" />` | `<Image src="/logo.png" alt="..." width={36} height={36} />` |
| `background-image: url('/hero-bg.webp')` | Keep as CSS (or use `Image` with `fill` in a wrapper) |

**Files to update:**

- [ ] `src/components/LandingPage.tsx` — 2 logo `<img>` tags
- [ ] `src/components/ChatIntake.tsx` — 1 logo `<img>`
- [ ] `src/components/Dashboard.tsx` — 1 logo `<img>`
- [ ] `src/components/PostIntakeChat.tsx` — 1 logo `<img>`
- [ ] `src/components/auth/LoginPage.tsx` — 1 logo `<img>`

> Note: `next/image` can only be used in client components if the component has `"use client"`. All logo-containing components already have the directive.

### 3. Per-Route Metadata

Next.js allows each `page.tsx` to export `metadata` or `generateMetadata()`.

- [ ] `app/page.tsx` (Landing):
  ```ts
  export const metadata: Metadata = {
    title: 'Wealthwise AI — Your Personal Financial Roadmap',
    description: 'Build your complete financial profile in minutes...',
    openGraph: { ... },
    twitter: { ... },
  };
  ```

- [ ] `app/login/page.tsx`:
  ```ts
  export const metadata: Metadata = {
    title: 'Log In — Wealthwise AI',
  };
  ```

- [ ] `app/(protected)/intake/page.tsx`:
  ```ts
  export const metadata: Metadata = {
    title: 'Financial Profile Setup — Wealthwise AI',
  };
  ```

- [ ] `app/(protected)/dashboard/page.tsx`:
  ```ts
  export const metadata: Metadata = {
    title: 'Your Financial Dashboard — Wealthwise AI',
  };
  ```

- [ ] `app/(protected)/chat/page.tsx`:
  ```ts
  export const metadata: Metadata = {
    title: 'AI Advisor Chat — Wealthwise AI',
  };
  ```

- [ ] `app/not-found.tsx`:
  ```ts
  export const metadata: Metadata = {
    title: 'Page Not Found — Wealthwise AI',
  };
  ```

### 4. Font Verification

- [ ] Confirm `next/font/google` for Inter and Space Grotesk is configured in `app/layout.tsx`.
- [ ] Verify CSS variables `--font-body` and `--font-head` are applied to `<html>` element.
- [ ] Confirm no external Google Fonts `<link>` appears in the page source (fully self-hosted by `next/font`).
- [ ] Run a network audit: no requests to `fonts.googleapis.com` or `fonts.gstatic.com`.

### 5. Lighthouse Audit (Target: 97+ / 100 / 100 / 100)

Run Lighthouse against the production build:

```bash
npm run build && npx next start &
npx lighthouse http://localhost:3000/dashboard --output html --output-path ./lighthouse-nextjs-dashboard.html --chrome-flags='--headless --no-sandbox'
```

**Checklist against known audit items:**

| Audit | Current Score | Target | Action if Failing |
|-------|--------------|--------|-------------------|
| Performance | 97 | ≥ 95 | Check bundle size, image optimization |
| Accessibility | 100 | 100 | Verify `<main>` landmark, color contrast, ARIA |
| Best Practices | 100 | 100 | Verify source maps, HTTPS, no console errors |
| SEO | 100 | 100 | Verify metadata, robots.txt, crawlable links |
| FCP | 1.4s | < 2.0s | SSR helps — should improve |
| LCP | 2.0s | < 2.5s | `next/image` helps — should improve |
| CLS | 0.092 | < 0.1 | Image `width`/`height` attributes present |
| TBT | low | < 200ms | Code splitting from App Router |

- [ ] Run audit on `/` (landing) and `/dashboard`.
- [ ] Save reports to `docs/` for comparison.
- [ ] Fix any regressions.

### 6. Test Migration & Coverage

#### Existing Tests (79 total)

| Test File | Tests | Migration Plan |
|-----------|-------|---------------|
| `src/lib/__tests__/parser.test.ts` | 13 | **No change** — pure unit tests, framework-agnostic |
| `src/lib/__tests__/steps.test.ts` | 15 | **No change** |
| `src/lib/__tests__/projections.test.ts` | 20 | **No change** |
| `src/lib/__tests__/brain.test.ts` | 12 | **No change** |
| `src/lib/__tests__/dashboard.test.tsx` | 7 | **Update imports** — remove react-router mocks, add Next.js navigation mocks |
| `server/__tests__/lookup.test.js` | 8 | **Rewrite** — supertest → Vitest calling handler functions directly |
| `server/__tests__/tools.test.js` | 4 | **Rewrite** — same approach |

- [ ] Update `dashboard.test.tsx`:
  - Mock `next/navigation` instead of `react-router-dom`.
  - Mock `useRouter`, `usePathname` instead of `useNavigate`.

- [ ] Port server tests to `src/server/__tests__/`:
  - `lookup.test.ts` — test the pure lookup logic (no HTTP layer).
  - `tools.test.ts` — test tool registry + execution.

- [ ] **New integration tests** (stretch goal):
  - `app/api/health/route.test.ts` — HTTP-level test using `fetch`.
  - `app/api/chat/route.test.ts` — mock Gemini, test request/response flow.

- [ ] Verify: `npm test` passes with ≥ 79 tests.

### 7. Bundle Analysis

- [ ] Run `npx @next/bundle-analyzer` (or `ANALYZE=true npm run build`).
- [ ] Install `@next/bundle-analyzer` as a dev dependency.
- [ ] Configure in `next.config.js`:
  ```js
  const withBundleAnalyzer = require('@next/bundle-analyzer')({ enabled: process.env.ANALYZE === 'true' });
  module.exports = withBundleAnalyzer({ /* ... */ });
  ```
- [ ] Verify:
  - `recharts` is only in client chunks (not server bundle).
  - `@google/genai` is only in server chunks (not client bundle).
  - No dependency is duplicated across chunks unnecessarily.

### 8. Dead Code & File Cleanup

- [ ] Delete `server/` directory (should be done in Sprint 4, verify here).
- [ ] Delete `src/App.tsx` (replaced by App Router layouts).
- [ ] Delete `src/main.tsx` (replaced by Next.js entry).
- [ ] Delete `index.html` (replaced by `app/layout.tsx`).
- [ ] Delete `vite.config.ts`.
- [ ] Delete `tsconfig.app.json`, `tsconfig.node.json`.
- [ ] Delete `start.sh`.
- [ ] Delete `public/vite.svg`.
- [ ] Delete `public/logo-original.png` (backup from image optimization — not needed in repo).
- [ ] Search for `TODO`, `FIXME`, `HACK` comments — resolve or document.

### 9. Production Build Verification

- [ ] `npm run build` completes without errors or warnings.
- [ ] `npm start` serves the production build.
- [ ] All routes work in production mode.
- [ ] API routes work in production mode.
- [ ] `robots.txt` is served correctly.
- [ ] Open Graph images load correctly.

### 10. Documentation Updates

- [ ] Update `README.md`:
  - Change setup instructions from Vite to Next.js.
  - Update "Available Scripts" section.
  - Document environment variables.
  - Update architecture overview.
- [ ] Update `docs/audit.md` with a new section noting the migration.
- [ ] Archive the sprint documents in `docs/sprints/` for reference.

---

## Dependencies

### Install
| Package | Reason |
|---------|--------|
| `@next/bundle-analyzer` | Bundle size analysis (devDependency) |

### Remove
| Package | Reason |
|---------|--------|
| `puppeteer` | Was used for Vite screenshot capture — may keep if needed for Next.js |
| `lighthouse` | Reinstall as needed for CI; not a build-time dependency |
| `start-server-and-test` | Replaced by `next start` + direct lighthouse |

---

## Acceptance Criteria

- [ ] **Lighthouse scores:** Performance ≥ 95, Accessibility = 100, Best Practices = 100, SEO = 100 on both `/` and `/dashboard`.
- [ ] **Test suite:** All ≥ 79 tests pass. No test imports `react-router-dom` or `supertest`.
- [ ] **SSR verification:** View source of `/` in browser shows server-rendered HTML (not empty `<div id="root">`).
- [ ] **Font self-hosting:** No network requests to `fonts.googleapis.com` in production.
- [ ] **Image optimization:** `next/image` serves WebP with responsive `srcset` for all logo instances.
- [ ] **Bundle hygiene:** `@google/genai` is absent from client bundle. `recharts` is absent from server bundle.
- [ ] **Production build:** `npm run build && npm start` runs cleanly with zero console errors.
- [ ] **Dead files:** None of these exist: `index.html`, `src/main.tsx`, `src/App.tsx`, `vite.config.ts`, `start.sh`, `server/`, `tsconfig.app.json`, `tsconfig.node.json`.
- [ ] **README** accurately describes the Next.js project setup.
- [ ] **Single dev command:** `npm run dev` starts everything (UI + API).
