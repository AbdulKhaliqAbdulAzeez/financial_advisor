# UI Improvement Plan — Overview

> Make the Wealthwise AI interface production-grade: polished visual design, realistic dashboard data presentation, and responsive across all devices.

---

## Current State Assessment

### What's Working Well
- **Chroma-Shift design system** — cohesive dark theme with cosmic teal/violet accents and CSS variables
- **4 Recharts visualisations** — Net Worth scenario band, Income Growth bars, Budget pie, Debt payoff
- **Live Market Pulse banner** — real-time S&P 500, Fed Funds, VIX, CPI from backend
- **9 dashboard sections** — KPIs, action plan, charts, salary percentile, tax bracket, milestones, what-if, portfolio, AI CTA
- **Accessibility** — ARIA labels, keyboard navigation, focus management, WCAG-compliant contrast
- **Lighthouse** — 97/100/100/100

### Key Gaps Identified

| Area | Issue |
|---|---|
| **Dashboard density** | 1,457-line monolith — all sections render inline with no tabs/grouping |
| **Mobile experience** | CSS has some responsive rules but no mobile-first layout; no mobile screenshots exist |
| **Loading states** | Only the salary card has a skeleton; charts appear abruptly |
| **Data realism** | Milestone values are static ($60K down payment for everyone); no COL adjustment on goals |
| **Interactivity** | What-If panel has 3 sliders; no scenario save/compare capability |
| **Component structure** | Dashboard.tsx has 7 sub-components defined inline — hard to test and maintain |
| **Visual polish** | Inline styles scattered throughout; no animation/transition on section entry |
| **Navigation** | Dashboard has no way to jump between sections; long scroll only |
| **Empty states** | Minimal fallback UI when API calls fail or data is missing |
| **Onboarding** | No first-time user welcome or guided tour of the dashboard |
| **Screenshot coverage** | Login page, chat page, and mobile views not captured |

---

## Improvement Themes (5 Sprints)

| Sprint | Theme | Story Points | Focus |
|---|---|---|---|
| **Sprint 1** | Component Architecture & Skeletons | 13 | Break up Dashboard monolith, skeleton loading states, section-entry animations |
| **Sprint 2** | Mobile-First Responsive Overhaul | 13 | Responsive grid, mobile nav, touch-friendly interactions, mobile screenshot captures |
| **Sprint 3** | Dashboard Data Realism & Enrichment | 13 | COL-adjusted goals, FIRE tracker, emergency fund progress, smarter milestones |
| **Sprint 4** | Visual Polish & Micro-interactions | 11 | Smooth transitions, number animations, improved chart tooltips, onboarding tour |
| **Sprint 5** | Tooling, QA & Screenshot Automation | 4 | Visual regression, Lighthouse audit, docs update (capture script already done via CLI AI Toolkit) |

**Total: ~54 story points across 5 sprints** (down from 58 — Sprint 5 screenshot tooling already completed)

---

## Definition of Done (per sprint)

1. All new tests written first (TDD red phase) and passing (green phase)
2. `next build` succeeds with zero warnings
3. Lighthouse scores maintained ≥ 95/100/100/100
4. Screenshots updated in `screenshots/` directory
5. No new TypeScript `any` casts without justification
6. Mobile viewport tested (390×844)

---

## Architecture Decisions

### Dashboard Decomposition

The 1,457-line `Dashboard.tsx` will be split into:

```
src/components/dashboard/
  DashboardShell.tsx          — layout grid + section order
  KPIStrip.tsx                — financial overview KPIs  
  MarketBanner.tsx            — live market pulse (already a sub-component)
  ActionPlan.tsx              — personalised checklist
  NetWorthChart.tsx           — scenario band chart + controls
  IncomeChart.tsx             — income growth bar chart
  BudgetChart.tsx             — pie chart + legend
  DebtPayoffChart.tsx         — debt amortisation chart
  SalaryPercentile.tsx        — salary benchmarks card
  TaxBracketCard.tsx          — tax visualiser card
  MilestoneTimeline.tsx       — milestone cards
  WhatIfPanel.tsx             — scenario sliders
  PortfolioAllocation.tsx     — portfolio recommendation cards
  AskAICTA.tsx                — bottom CTA section
  DashboardSkeleton.tsx       — skeleton loading state
  shared/
    ChartDialog.tsx           — full-screen chart modal
    DollarTooltip.tsx         — reusable chart tooltip
    SectionWrapper.tsx        — glass card with entry animation + IntersectionObserver
```

### Responsive Grid Strategy

- **Desktop (≥1024px)**: Current 2-column bento grid
- **Tablet (768–1023px)**: Single column, charts at 100% width
- **Mobile (≤767px)**: Stacked cards, horizontal-scroll KPI strip, collapsed nav

---

## Data Realism Improvements

| Current | Improved |
|---|---|
| Static $60K home down payment | COL-adjusted: `homeTarget × 0.20` or city median × 20% |
| Wedding fund always $30K | Scaled by city COL multiplier |
| Emergency fund = 6× expenses | Graduated: 3mo (aggressive) → 6mo (moderate) → 9mo (conservative) |
| No FIRE tracking | Add FIRE number, coastFIRE age, and progress % |
| No savings rate trend | Show month-over-month savings rate trajectory |
| Static insurance milestone | Dynamic age-26 countdown with cost projection |

---

## Dependency Timeline

```
Sprint 1 (architecture) ──┐
                           ├── Sprint 2 (responsive) ──┐
Sprint 3 (data realism) ──┘                            ├── Sprint 5 (QA)
                           ├── Sprint 4 (polish) ──────┘
```

Sprints 1 & 3 can be parallelised. Sprint 2 depends on Sprint 1's component split. Sprint 4 depends on Sprint 2's responsive grid. Sprint 5 is the final QA pass.
