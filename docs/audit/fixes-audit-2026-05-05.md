# Project Fixes Audit — 2026-05-05

## Validation Summary

Commands run from the project root:

- `npm run lint` failed with 45 errors and 5 warnings.
- `npm test` failed with 88 failed tests across 8 test files.
- `npm run build` failed because `next/font/google` could not fetch Google Fonts during the production build.
- `node --check scripts/capture-dashboard-playwright.mjs` failed with `SyntaxError: Unexpected end of input`.

The repository also has many pre-existing uncommitted changes. This audit documents problems only; it does not modify application code.

## Highest Priority Fixes

### 1. Restore a Passing Build

**Problem:** `npm run build` fails when Next.js tries to fetch `Inter` and `Space Grotesk` from Google Fonts in `app/layout.tsx`.

**Evidence:** Build fails with:

```text
next/font: error:
Failed to fetch `Inter` from Google Fonts.
Failed to fetch `Space Grotesk` from Google Fonts.
```

**Fix:** Replace `next/font/google` with `next/font/local` and commit the font files, or vendor the fonts through another reliable local asset path. The README says fonts are self-hosted, but the code currently fetches them during build.

**Files to update:**

- `app/layout.tsx`
- `public/` or a new font asset directory
- `README.md`, if the final font strategy differs

### 2. Fix the Broken Screenshot Script

**Problem:** `scripts/capture-dashboard-playwright.mjs` has invalid JavaScript.

**Evidence:** `node --check scripts/capture-dashboard-playwright.mjs` reports:

```text
SyntaxError: Unexpected end of input
```

ESLint also reports a parse error near the end of the same file.

**Fix:** Repair the unmatched block, missing brace, or truncated section in `scripts/capture-dashboard-playwright.mjs`, then run `node --check` and `npm run lint`.

### 3. Reconcile Auth Routing With Tests and Product Intent

**Problem:** The protected layout no longer protects protected routes. `app/(protected)/layout.tsx` renders children for guest users, while the sprint route-protection test expects unauthenticated users to redirect to `/login`.

**Evidence:** `__tests__/sprint2/route-protection.test.tsx` fails because `router.replace('/login')` is never called.

**Fix:** Decide the intended product behavior:

- If dashboard/account/profile pages must be protected, restore the redirect guard in `app/(protected)/layout.tsx`.
- If the app is intentionally chat-first and guest-accessible, update or remove stale route-protection tests and rename the route group if needed so the code and test suite tell the same story.

**Related files:**

- `app/(protected)/layout.tsx`
- `auth.ts`
- `proxy.ts`
- `__tests__/sprint2/route-protection.test.tsx`

### 4. Repair the Intake Step Graph

**Problem:** `src/lib/__tests__/steps.test.ts` has 69 failures. Many expected step IDs are missing or rerouted in `src/lib/steps.ts`.

**Evidence:** Tests fail with missing step handlers such as:

- `housing_utilities`
- `housing_move_risk`
- `debt_payments`
- `career_remote`
- `career_industry_volatility`
- `wealth_tax_strategy`
- `wealth_liquidity_pref`
- `wealth_auto_invest`
- `homeownership_goals`
- `safety_net`

Other failures show route regressions, such as `career_layoff_risk` routing to `career_unemployment_buffer` instead of `career_industry_volatility`, and `investments_risk` routing directly to `short_term_goals`.

**Fix:** Either restore the missing step handlers and expected routing, or intentionally rewrite the tests to match the new chat-first intake flow. Because these failures cover branching, parsing, and complete path walks, treat this as a product-flow regression until the desired step map is confirmed.

**Primary file:**

- `src/lib/steps.ts`

### 5. Fix Test Environment Storage Polyfills

**Problem:** Onboarding tour tests fail because `localStorage.clear` is not a function in the test environment.

**Evidence:** `src/components/dashboard/__tests__/sprint4.test.tsx` fails in `beforeEach` and `afterEach` with:

```text
TypeError: localStorage.clear is not a function
```

**Fix:** Update `vitest.setup.ts` so jsdom has a complete `localStorage` mock with `getItem`, `setItem`, `removeItem`, and `clear`, or stop overriding jsdom's built-in storage with an incomplete mock elsewhere.

**Related file:**

- `vitest.setup.ts`

## Lint Fixes

### React Hook and Compiler Errors

Several files now fail stricter React lint/compiler rules. These are not just formatting issues; some point to stale closures or unpredictable render behavior.

Important examples:

- `src/components/dashboard-v2/AdvisorFAB.tsx`: `dismissCallout` is used before it is declared, and missing hook dependencies are reported.
- `src/hooks/useDashboardLiveData.ts`: `useCallback` dependencies are incomplete for `job.data` and `market.data`; React compiler cannot preserve memoization.
- `src/components/dashboard/MarketBanner.tsx`: `Date.now()` is called during render.
- `src/components/dashboard/DashboardShell.tsx`, `src/components/dashboard/OnboardingTour.tsx`, `src/components/dashboard/shared/AnimatedValue.tsx`, `src/hooks/useMediaQuery.ts`, `src/hooks/useReducedMotion.ts`, and `src/contexts/AuthContext.tsx`: synchronous state updates inside effects trigger `react-hooks/set-state-in-effect`.

**Fix:** Address these case by case. For simple stale closure problems, move callbacks above effects and include them in dependency arrays. For render-time time calculations, compute state in an effect or memoize from a stable timestamp. For hook compiler warnings, include all inferred dependencies or remove fragile manual memoization.

### Unused Imports, Unused Values, and Prefer-Const

Lint also reports straightforward cleanup issues:

- Unused imports in tests and components, including `Legend`, `HTMLAttributes`, `BarChart`, `Bar`, `CartesianGrid`, `act`, `vi`, and `existsSync`.
- Unused variables such as `profile`, `startAge`, `full`, and placeholder `_` bindings.
- `prefer-const` issues in `CashFlowSankey.tsx`, `brain.ts`, and `parser.ts`.
- `no-explicit-any` issues in tests and server tools.

**Fix:** Remove unused imports/values, convert stable `let` bindings to `const`, replace `any` with narrow response types, and rerun `npm run lint`.

## Test Failures to Triage

### Landing Page and Metadata Drift

**Problems:**

- `app/page.tsx` no longer exports route metadata.
- `app/page.tsx` is expected to render static landing hero HTML, but it now delegates to `ChatIntake`.
- `src/components/LandingPage.tsx` is expected to use `next/image`.

**Fix:** Decide whether `/` should be the landing page or the chat-first intake. Then align `app/page.tsx`, `LandingPage.tsx`, metadata tests, and README screenshots with that decision.

### Chat Page Drift

**Problem:** `app/(protected)/chat/page.tsx` renders `ChatIntake`, but the sprint simplification test expects a thin wrapper around `PostIntakeChat` or `ChatClient`.

**Fix:** Restore the post-intake chat route component if `/chat` is supposed to be the advisor experience, or update tests and docs if `/chat` is now the intake experience.

### Missing Visual Regression Baselines

**Problem:** `screenshots/baseline/` has 0 PNG files, but tooling tests expect at least 20 baseline screenshots.

**Fix:** Regenerate and commit visual regression baselines, or update the tests if baselines are intentionally excluded from source control.

## Tooling and Configuration Fixes

### Duplicate Script Key

**Problem:** `package.json` defines `screenshot:dashboard` twice.

**Evidence:** Vitest startup warns about a duplicate object key.

**Fix:** Remove one duplicate script entry.

### README Port Mismatch

**Problem:** `package.json` runs the dev server on port `3002`, but README setup tells users to open `http://localhost:3000`.

**Fix:** Update README to `http://localhost:3002`, or change the script back to port `3000`.

### Auth Test Noise

**Problem:** Several tests log `ClientFetchError: Failed to parse URL from /api/auth/session` and React `act(...)` warnings from `SessionProvider`.

**Fix:** Mock NextAuth session fetching in Vitest setup or in provider tests so unit tests do not perform client session fetches against relative API URLs.

## Recommended Fix Order

1. Repair `scripts/capture-dashboard-playwright.mjs` syntax and remove the duplicate `package.json` script.
2. Make production builds deterministic by self-hosting fonts.
3. Decide the canonical product flow for `/`, `/chat`, and protected routes.
4. Reconcile `src/lib/steps.ts` with the intended intake flow and restore passing step tests.
5. Fix `vitest.setup.ts` storage/session mocks to reduce noisy test failures.
6. Work through lint errors from highest behavioral risk to simple cleanup.
7. Regenerate screenshot baselines after the app builds and routes are stable.

## Verification Targets

After fixes, the project should pass:

```bash
npm run lint
npm test
npm run build
node --check scripts/capture-dashboard-playwright.mjs
```

