# Sprint 1 — Auth Simplification & Sign-In Redesign

**Status:** Completed  
**Goal:** Make the sign-in page the sole entry point with enough context that no landing page is needed.

---

## Changes

### `app/page.tsx`
- **Before:** Rendered `<LandingPage />` component (full animated marketing page)
- **After:** Calls `redirect('/login')` — the root URL immediately sends users to sign-in

### `src/components/auth/LoginPage.tsx`
- **Before:** Centered single-column layout with logo, headline, and auth card
- **After:** Split two-column layout:
  - **Left (hero panel):** Logo, headline, value-prop description, 3 feature bullets with check icons, stats row (15 min / 31 data points / 9 tools)
  - **Right (auth panel):** Existing auth card (tabs, OAuth, email/password form) + trust bar

### `src/components/auth/LoginPage.css`
- **Before:** Dark solid background (`var(--v2-surface-0)`) with ambient blobs
- **After:**
  - `landing-bg-original.png` as full-page fixed background
  - Dark gradient overlay for legibility
  - `display: grid; grid-template-columns: 1fr 460px` on desktop
  - Single-column stacked layout on mobile (≤768px) — hero collapses above the card
  - Feature detail text hidden on very small screens

---

## Copy

**Hero headline:** "Build your financial roadmap in 15 minutes."

**Features:**
1. Personalized projections — Net worth trajectory, retirement readiness, and scenario analysis based on your real numbers.
2. AI-powered advice — Ask anything — mortgages, taxes, salary benchmarks, rent vs. buy — backed by live data.
3. 100% private by design — Your data never leaves your browser. No data sold. No tracking.

**Stats:** `15 min` to your full plan · `31` financial data points · `9` live data tools

**Trust bar:** Data stays in your browser · Powered by Gemini 2.5 · Zero data sold
