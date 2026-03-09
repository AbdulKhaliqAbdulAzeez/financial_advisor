# Codebase Audit — Financial Advisor V2
**Perspective: Donald Knuth (Algorithmic Correctness) + Robert C. Martin (Clean Architecture)**
**Date: March 2, 2026**

---

## Section I — Donald Knuth: Algorithmic Correctness

### 1. RED — Monte Carlo is Faked
**File:** `src/lib/projections.ts` — `projectNetWorthMonteCarlo`

`projectNetWorthMonteCarlo` runs exactly **3 deterministic scenarios** (bear / base / bull) by selecting fixed return rates. This is scenario analysis, not a Monte Carlo simulation. A real Monte Carlo draws N random samples from a return distribution and reports empirical percentiles. The current implementation will never show tail risk that a low-probability catastrophic sequence of returns would reveal.

**Fix:** Run N=1000 trials using a Gaussian random draw each year: `r_t = mean + sigma * randn()`. Report p10 / p50 / p90 empirical percentiles.

---

### 2. RED — FICA Cap Missing
**File:** `src/lib/projections.ts` — `estimateEffectiveTaxRate`

Social Security tax (6.2%) applies only up to the wage base (~$168,600 in 2024, $176,100 in 2025). The current code applies the full 7.65% FICA rate to all earned income. For a $200K earner this overstates FICA by ~$470/year — a visible, wrong number shown to users.

**Fix:**
```ts
const ficaBase = Math.min(grossIncome, 176_100);
const fica = ficaBase * 0.062 + grossIncome * 0.0145; // SS + Medicare
```

---

### 3. RED — Two Inconsistent Tax Systems
**Files:** `src/lib/projections.ts` (`estimateEffectiveTaxRate` uses 2024 brackets) vs `src/components/Dashboard.tsx` (`TaxBracketCard` uses 2025 brackets)

The dashboard displays 2025 brackets but the underlying effective-rate calculation used in projections uses 2024 thresholds. Users will see different numbers between the card and the projection detail, with no explanation.

**Fix:** Unify on 2025 brackets in `estimateEffectiveTaxRate`. Update all 5 threshold values and apply the $15,000 standard deduction.

---

### 4. RED — Two Divergent Projection Engines
**File:** `src/lib/projections.ts`

`projectNetWorth` (used by `calcMilestones`) and `runProjection` (used by the Monte Carlo chart) are parallel implementations of the same simulation loop. They apply salary growth differently — `runProjection` includes promotion multipliers; `projectNetWorth` does not. This means the milestone dates and the chart values are calculated from contradictory assumptions.

**Fix:** Delete `projectNetWorth`. Rewrite `calcMilestones` to call `runProjection` directly so both share identical logic.

---

### 5. ORANGE — `calc401kGrowth` Uses Wrong FV Formula
**File:** `src/lib/projections.ts` — `calc401kGrowth`

The function uses the fixed-payment annuity FV formula: `FV = P × ((1+r)^n − 1) / r`. But annual 401(k) contributions are not fixed — they grow with salary. The correct formula for a growing annuity is:

$$FV = P \times \frac{(1+r)^n - (1+g)^n}{r - g}$$

For a $10K initial contribution growing at 3%/year over 30 years at 7% return, the fixed-payment formula understates the result by ~$180K.

---

### 6. ORANGE — `horizonSigma` Misapplies the Central Limit Theorem
**File:** `src/lib/projections.ts`

```ts
const horizonSigma = sigma / Math.sqrt(years);
```

`σ / √T` is the standard error of the **mean return** — appropriate for estimating average annual performance. The volatility of **terminal wealth** scales as `σ × √T`, not `σ / √T`. This makes long-horizon projections appear artificially tight, giving users false confidence that a 30-year projection has lower uncertainty than a 5-year one.

---

### 7. YELLOW — `wordToNumber` Silent Failure on Partial Matches
**File:** `src/lib/parser.ts` — `wordToNumber`

`wordToNumber("a hundred and twenty five")` returns `NaN` rather than `125`. The function tokenizes on known words but has no fallback for composite phrasing. Downstream callers do not check for `NaN`, so a user saying "I have about a hundred and twenty five thousand in savings" will silently map to `0` in their profile.

---

## Section II — Robert C. Martin: Architecture & Design

### 8. YELLOW — `Dashboard.tsx` is a 1,361-Line God Class
**File:** `src/components/Dashboard.tsx`

This single file contains 10+ embedded sub-components (`KPI`, `WhatIfPanel`, `PortfolioSection`, `MarketBanner`, `SalaryPercentileCard`, `FireNumberCard`, `TaxBracketCard`, `ScenarioPlannerChat`, `buildDebtCurve`, and others), all of the chart data-preparation logic, and the top-level layout. It violates the Single Responsibility Principle and is unmaintainable at this size.

**Fix:** Extract each sub-component into `src/components/dashboard/KPI.tsx`, `SalaryPercentileCard.tsx`, etc. Dashboard.tsx becomes a thin composition root.

---

### 9. YELLOW — `projections.ts` is a 749-Line Dumping Ground
**File:** `src/lib/projections.ts`

This module has at least 5 distinct responsibilities:
- Net worth simulation
- Debt payoff calculation
- Tax estimation
- Goal progress tracking
- Action plan generation

These should be separate domain modules: `simulation.ts`, `debtService.ts`, `taxService.ts`, `goalTracker.ts`, `actionPlanner.ts`.

---

### 10. YELLOW — `brain.ts` Mixes Three Abstraction Layers
**File:** `src/lib/brain.ts`

`brain.ts` contains: a salary database (`SALARY_BASE` array), domain logic (`estimateSalary`, `adjustSalaryForCity`), and UI copy generation (`greetWithCity`, `housingContext`, `riskPersonality`, etc.). It also duplicates the amortization formula already present in `projections.ts`.

**Fix:** Split into `salaryData.ts` (data), `salaryEstimator.ts` (logic), `uiCopy.ts` (strings). Delete the duplicate amortization code.

---

### 11. YELLOW — `Partial<UserProfile>` Overused as a Parameter Bag
**File:** `src/lib/types.ts`

Many functions accept `Partial<UserProfile>` as a catch-all. This means the type system provides zero guarantees about which fields are actually present. A function needing `{ age, salary, riskTolerance }` will silently receive `{}` and produce wrong output rather than a compile-time error.

**Fix:** Define specific parameter interfaces for each function, or use `Pick<UserProfile, 'age' | 'salary' | 'riskTolerance'>`.

---

### 12. YELLOW — Step Machine Fragmented Across 3 Files
**Files:** `src/lib/types.ts` (StepId union), `src/lib/steps.ts` (step definitions), `src/components/ChatIntake.tsx` (TOTAL_STEPS magic constant)

Adding one intake step requires edits in 3 separate files, with a `TOTAL_STEPS = 34` magic number that must be manually incremented. If a developer adds a step without updating the constant, the progress bar silently breaks.

**Fix:** `const TOTAL_STEPS = STEP_ORDER.length` — derived, never hardcoded.

---

### 13. ORANGE — Hardcoded `localhost:3001` in `geminiService.ts`
**File:** `src/lib/geminiService.ts`

```ts
const API_BASE = 'http://localhost:3001';
```

This string is hardcoded. The app will fail silently in any staging or production deployment. There is no `.env.example` documenting this dependency.

**Fix:**
```ts
const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:3001';
```
Add `.env.example` with `VITE_API_BASE=http://localhost:3001`.

---

### 14. ORANGE — No Rate Limiting or Input Validation on `/api/chat`
**File:** `server/routes/chat.js`

The POST `/api/chat` endpoint has no rate limiting, no maximum input length, and no server-side sanitization. A single client can send thousands of requests per minute, incurring unbounded Gemini API costs.

**Fix:** Add `express-rate-limit`:
```js
import rateLimit from 'express-rate-limit';
const chatLimiter = rateLimit({ windowMs: 60_000, max: 30 });
router.post('/', chatLimiter, handleChat);
```

---

### 15. ORANGE — `buildProfileSummary` is Untyped — Silent AI Context Rot
**File:** `server/routes/chat.js`

`buildProfileSummary(profile)` is a plain JavaScript function that constructs the context string injected into the Gemini system prompt. It references profile fields by string name with no TypeScript coverage. When `UserProfile` changes — and it has changed multiple times — this function silently omits new fields from the AI context with no compile-time warning.

**Fix:** Move `buildProfileSummary` to a TypeScript module (`server/profileSummary.ts`) typed against `UserProfile`.

---

### 16. ORANGE — `fetchTool<T>` is an Unsound Cast
**File:** `src/lib/dataService.ts`

```ts
return res.json() as T;
```

`res.json()` returns `Promise<unknown>`. The `as T` cast is a lie to the compiler — there is zero runtime validation. If the server returns an unexpected shape, the app silently consumes bad data.

**Fix:** Use a Zod schema validator or at minimum a runtime shape-check before the cast.

---

### 17. GREEN — Magic Numbers in `portfolioAllocation.ts`
**File:** `src/lib/portfolioAllocation.ts`

Allocation percentages (e.g., `0.15`, `0.60`, `0.25`) appear as bare literals with no named constants and no comments explaining the financial rationale. Future developers cannot distinguish intentional financial modeling decisions from accidental values.

**Fix:** Replace with named constants:
```ts
const EQUITY_TARGET_AGGRESSIVE = 0.90;
const BOND_FLOOR_CONSERVATIVE = 0.40;
```

---

### 18. GREEN — `steps.ts` Mixes Routing, Content, and Display Concerns
**File:** `src/lib/steps.ts`

Each step object contains: the step ID (routing), the question text (content), validation logic (domain), and the placeholder / helper text (display). This means every layer of the intake flow — router, AI prompt builder, UI renderer — reads from the same object. Changing question wording requires touching an object that also controls routing.

**Fix:** Separate into `stepRoutes.ts` (IDs and order), `stepContent.ts` (question text + placeholders), and `stepValidators.ts` (validation logic).

---

## Priority Table

| # | Issue | Category | Priority |
|---|-------|----------|----------|
| 3 | Tax bracket year mismatch (2024 vs 2025) | Correctness | 🔴 RED |
| 2 | FICA cap missing — overstates tax above ~$168K | Correctness | 🔴 RED |
| 4 | Two divergent projection engines → contradictory milestone/chart values | Correctness | 🔴 RED |
| 1 | Monte Carlo is 3 deterministic scenarios, not random trials | Correctness | 🟠 ORANGE |
| 5 | `calc401kGrowth` fixed-payment FV understates projection by ~$180K | Correctness | 🟠 ORANGE |
| 6 | `horizonSigma = σ/√T` gives false confidence on long horizons | Correctness | 🟠 ORANGE |
| 13 | Hardcoded `localhost:3001` in `geminiService.ts` | Deployment | 🟠 ORANGE |
| 14 | No rate limiting on `/api/chat` — unbounded API cost exposure | Security | 🟠 ORANGE |
| 15 | `buildProfileSummary` untyped — silent AI context rot on schema changes | Reliability | 🟠 ORANGE |
| 16 | `fetchTool<T>` unsound cast — bad server data silently consumed | Reliability | 🟠 ORANGE |
| 8 | `Dashboard.tsx` 1,361-line God Class | Architecture | 🟡 YELLOW |
| 9 | `projections.ts` 749-line dumping ground with 5+ responsibilities | Architecture | 🟡 YELLOW |
| 10 | `brain.ts` mixes data/logic/UI copy; duplicates amortization formula | Architecture | 🟡 YELLOW |
| 11 | `Partial<UserProfile>` overused as parameter bag | Type Safety | 🟡 YELLOW |
| 12 | Step machine in 3 files; `TOTAL_STEPS = 34` magic constant | Maintainability | 🟡 YELLOW |
| 7 | `wordToNumber` silent NaN failure on partial word-number parsing | Correctness | 🟡 YELLOW |
| 17 | Magic numbers in `portfolioAllocation.ts` | Readability | 🟢 GREEN |
| 18 | `steps.ts` mixes routing/content/display concerns | Architecture | 🟢 GREEN |

---

## Recommended Fix Order

**Phase A — Fix Wrong Numbers (RED)**
1. Unify on 2025 tax brackets in `estimateEffectiveTaxRate` in `projections.ts`
2. Add FICA wage base cap in `estimateEffectiveTaxRate`
3. Eliminate `projectNetWorth` — make `calcMilestones` call `runProjection` directly

**Phase B — Fix ORANGE Issues**
4. Replace `calc401kGrowth` fixed-payment FV with growing annuity formula
5. Fix `horizonSigma` to use `sigma * Math.sqrt(years)`
6. Add `express-rate-limit` to `/api/chat`
7. Change `API_BASE` in `geminiService.ts` to use `import.meta.env.VITE_API_BASE`
8. Add `.env.example`
9. Extract `buildProfileSummary` to a typed TypeScript module
10. Add Zod validation to `fetchTool<T>`

**Phase C — Architecture Refactors (YELLOW)**
11. `TOTAL_STEPS = STEP_ORDER.length` (one-liner)
12. Extract Dashboard sub-components to `src/components/dashboard/`
13. Split `projections.ts` into domain modules
14. Split `brain.ts` into `salaryData.ts`, `salaryEstimator.ts`, `uiCopy.ts`
15. Replace `Partial<UserProfile>` parameter bags with `Pick<>` types
16. Split `steps.ts` into routes / content / validators
