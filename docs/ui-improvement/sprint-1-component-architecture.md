# Sprint 1 — Component Architecture & Skeleton Loading

> **Points:** 13 · **Theme:** Break up the Dashboard monolith, add loading skeletons, and section-entry animations  
> **Depends on:** Nothing (can start immediately)

---

## Goals

1. Extract all inline sub-components from `Dashboard.tsx` into `src/components/dashboard/` modules
2. Create a `DashboardShell` layout component that composes sections
3. Add skeleton loading placeholders for every section
4. Animate section entry with IntersectionObserver fade-in
5. Create a reusable `SectionWrapper` glass card component

---

## Stories

### 1.1 — Extract chart components (3 pts)

**Red tests:**
- `NetWorthChart` renders with mock projection data and shows 4 Area traces
- `IncomeChart` renders stacked bars with conditional partner/side/match bars
- `BudgetChart` renders Pie + legend with correct slice count
- `DebtPayoffChart` renders conditional on debt data; hidden when no debt
- Each component accepts typed props (no context dependency)

**Green implementation:**
- Move `renderNetWorthChart`, `renderIncomeChart`, `renderBudgetChart`, `renderDebtChart` from Dashboard.tsx into standalone files
- Extract `DollarTooltip`, `ChartDialog`, `buildDebtCurve`, `yAxisDollar`, `getTickInterval` into `dashboard/shared/`
- Each chart component receives data + callbacks via props (pure presentational)

**Refactor:**
- Update Dashboard.tsx to import from `dashboard/` — verify all 168+ tests still pass

---

### 1.2 — Extract card components (3 pts)

**Red tests:**
- `KPIStrip` renders correct number of KPI cards given a profile
- `ActionPlan` renders checkable items, toggles `action-step-done` class
- `MilestoneTimeline` renders timeline cards + conditional life events
- `WhatIfPanel` renders 3 sliders and projects 10-year difference
- `PortfolioAllocation` renders allocation cards from `calcPortfolioAllocation`
- `SalaryPercentileCard` renders bar with user dot at correct position
- `TaxBracketCard` renders stacked bracket bar with correct segment count
- `MarketBanner` renders badges and status banner (already extracted, add tests)
- `AskAICTA` renders advisor button

**Green implementation:**
- Move each sub-component into its own file under `src/components/dashboard/`
- Keep each component as a pure presentational component accepting typed props

**Refactor:**
- Ensure every component has a named export and `displayName`
- Add barrel `index.ts` for clean imports

---

### 1.3 — DashboardShell layout (2 pts)

**Red tests:**
- `DashboardShell` renders all 13 sections in correct order
- `DashboardShell` applies `bento-6` / `bento-3` grid classes correctly
- Conditional sections (debt, salary) only render when data is present

**Green implementation:**
- Create `DashboardShell.tsx` that receives the full `DashboardProjectionModel` + live data
- Composes all extracted section components in the bento grid
- Replaces the 900+ line JSX return in current Dashboard.tsx

**Refactor:**
- Dashboard.tsx becomes a thin ~50-line wrapper: context consumption + model building + `<DashboardShell />`

---

### 1.4 — Skeleton loading states (3 pts)

**Red tests:**
- `DashboardSkeleton` renders animated placeholder bars for each section
- Each chart component shows skeleton when `loading` prop is true
- KPIStrip shows pulse-animated placeholder values during load
- MarketBanner skeleton renders 6 badge placeholders

**Green implementation:**
- Create `DashboardSkeleton.tsx` — full-page skeleton matching dashboard layout
- Add `loading?: boolean` prop to each chart/card component
- CSS: `.skeleton-pulse` animation (shimmer effect on dark cards)

**Refactor:**
- Wire up loading state: show skeleton during first `useDashboardLiveData` fetch

---

### 1.5 — Section entry animation (2 pts)

**Red tests:**
- `SectionWrapper` applies `data-visible="false"` initially, `data-visible="true"` after intersection
- IntersectionObserver fires with `threshold: 0.1` and `rootMargin: 0px 0px -50px 0px`
- Animation class `section-enter` is added when visible

**Green implementation:**
- Create `SectionWrapper.tsx` — wraps each dashboard section
- Uses `useRef` + `IntersectionObserver` to trigger `data-visible` attribute
- CSS: `[data-visible="false"] { opacity: 0; transform: translateY(20px); }` with transition

**Refactor:**
- Wrap each section in `<SectionWrapper>` inside DashboardShell
- Verify smooth scroll and no layout shift (CLS)

---

## Acceptance Criteria

- [ ] `Dashboard.tsx` reduced from ~1,457 lines to ~80 lines
- [ ] 15+ new component files in `src/components/dashboard/`
- [ ] All existing 168 tests pass
- [ ] 20+ new tests for extracted components
- [ ] Skeleton loading visible during data fetch
- [ ] Sections fade in on scroll
- [ ] `next build` succeeds
- [ ] Lighthouse Performance ≥ 95
