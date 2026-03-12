# Sprint 3 — Dashboard Data Realism & Enrichment

> **Points:** 13 · **Theme:** Make projections, goals, and milestones contextually accurate using user data  
> **Depends on:** Nothing (can parallel Sprint 1)

---

## Goals

1. COL-adjust all financial goals and milestones to the user's city
2. Add FIRE (Financial Independence, Retire Early) tracker
3. Add emergency fund progress bar
4. Enrich milestones with dynamic timing and values
5. Add savings rate trend mini-chart

---

## Stories

### 3.1 — COL-Adjusted Financial Goals (3 pts)

**Red tests:**
- Home down payment milestone uses `profile.homeTarget × 0.20` when set, else `cityMedianHome × 0.20`
- Wedding fund scales by `colMultiplier`: $30K × COL
- Child cost milestone uses USDA regional data: $17K × COL
- Emergency fund goal uses risk-adjusted months: 3 (aggressive), 6 (moderate), 9 (conservative)
- All goal values round to nearest $100

**Green implementation:**
- Add `getAdjustedHomeDownPayment(profile)` to `projections.ts`
- Add `getAdjustedWeddingFund(profile)` using `colMultiplier`
- Update `calcMilestones()` to use COL-adjusted values
- Update `calcEmergencyFundGoal()` to accept risk profile

**Refactor:**
- Replace hardcoded $60K/$30K/$17K in Dashboard JSX with computed values
- Add unit tests for edge cases (missing city, no COL data, homeTarget=0)

---

### 3.2 — FIRE Tracker Section (3 pts)

**Red tests:**
- `calcFIRENumber(profile)` returns annual expenses × 25
- `calcCoastFIREAge(profile)` returns age at which current nest egg grows to FIRE number by retirement
- `FIRETracker` component renders progress bar, FIRE number, coast-FIRE age
- Progress bar shows `(currentSavings / fireNumber) × 100`%
- Component handles edge case: FIRE number $0 → shows starter message

**Green implementation:**
- Add `calcFIRENumber()` and `calcCoastFIREAge()` to `projections.ts`
- Create `src/components/dashboard/FIRETracker.tsx`
- Circular progress ring (SVG) showing % to FIRE
- KPIs: FIRE Number, Coast-FIRE Age, Years to FIRE at current rate
- Status text: "On track" / "Behind pace" / "Ahead of schedule"

**Refactor:**
- Add FIRE section between milestones and what-if panel in DashboardShell
- Wire into `DashboardProjectionModel`

---

### 3.3 — Emergency Fund Progress Bar (2 pts)

**Red tests:**
- `EmergencyFundCard` shows progress bar with `(savings / emergencyGoal) × 100`%
- Bar colour changes: red (<33%), yellow (33-66%), green (>66%)
- Shows months of runway: `savings / monthlyExpenses`
- Shows target vs current with formatted dollar amounts
- Handles $0 expenses gracefully

**Green implementation:**
- Create `src/components/dashboard/EmergencyFundCard.tsx`
- Animated progress bar (CSS transition on width)
- Status badges: "🚨 Critical", "⚠️ Building", "✅ Funded"

**Refactor:**
- Insert after KPI strip in DashboardShell
- Pull savings and emergency goal from projection model

---

### 3.4 — Dynamic Milestone Enrichment (3 pts)

**Red tests:**
- Milestones sorted by chronological order (months ascending)
- Debt-free milestone shows exact month from `debtPayoff.payoffMonth`
- First $100K milestone computed from `scenarioProjection` data
- Home purchase milestone uses city-adjusted affordability window
- Age-26 insurance event only shows for users under 26 on parents' plan
- Emergency fund fully funded milestone computed from savings rate
- Each milestone shows a confidence indicator (high/medium/low)

**Green implementation:**
- Refactor `calcMilestones()` to return richer `Milestone` objects with:
  - `confidence: 'high' | 'medium' | 'low'`
  - `category: 'financial' | 'life-event' | 'goal'`
  - `icon: string`
- Add first-$100K detection by scanning `scenarioProjection` for P50 crossing $100K
- Sort all milestones chronologically

**Refactor:**
- Update `MilestoneTimeline` component to render confidence badges and category icons
- Remove hardcoded milestone cards from Dashboard JSX

---

### 3.5 — Savings Rate Trend Sparkline (2 pts)

**Red tests:**
- `SavingsRateSparkline` renders a miniature area chart (sparkline)
- Chart shows 12-month projection of savings rate as expenses inflate
- Y-axis range is 0%–50%
- Sparkline turns red when projected savings rate drops below 10%
- Component is 80px tall, inline with KPI strip

**Green implementation:**
- Create `src/components/dashboard/SavingsRateSparkline.tsx`
- 12-month forward projection: `(takeHome - expenses × (1 + inflation)^month) / takeHome`
- Use Recharts `AreaChart` with no axis labels (sparkline mode)

**Refactor:**
- Add sparkline next to Savings Rate KPI
- Wire into DashboardShell

---

## Acceptance Criteria

- [ ] All financial goals use COL-adjusted values
- [ ] FIRE tracker renders with progress ring and KPIs
- [ ] Emergency fund progress bar with colour-coded status
- [ ] Milestones are dynamic, sorted, and have confidence indicators
- [ ] Savings rate sparkline shows 12-month trend
- [ ] 20+ new tests
- [ ] All existing tests pass
- [ ] `next build` succeeds
- [ ] No hardcoded dollar amounts in milestone JSX
