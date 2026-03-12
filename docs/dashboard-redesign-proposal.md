# Wealthwise AI Dashboard Redesign Proposal

**Date:** March 11, 2026
**Status:** Draft — Pending Approval
**Scope:** Complete overhaul of `/dashboard` route

---

## Executive Summary

The current dashboard renders 11 vertically-stacked full-width rows (Market Banner, KPI Strip, Emergency Fund, FIRE Tracker, Action Plan, Net Worth Chart, Salary + Tax, Income Growth, Budget + Debt, Milestones, What-If, Portfolio, Ask AI CTA). Each section competes for attention, resulting in a wall of data that overwhelms rather than empowers. Emoji-heavy headings, excessive source footnotes, and uniform visual weight make it impossible to build a clear reading hierarchy.

This proposal reimagines the dashboard as a **three-panel, sidebar-driven layout** with a luxury dark aesthetic, generous whitespace, and world-class motion design. The guiding principle: **show the signal, hide the noise, animate the meaning.**

---

## 1. Data Audit & Information Hierarchy

### 1.1 Current Data Points Inventory

| Current Section | Data Points | Priority |
|---|---|---|
| Market Banner | S&P 500, Fed Funds, 10-Yr Yield, HYSA APY, VIX, CPI | Contextual |
| KPI Strip | Take-Home/mo, Monthly Surplus, Savings Rate, Risk Profile, Side Income, Partner Income | Critical |
| Emergency Fund Card | Current savings, Goal amount, Monthly expenses | High |
| FIRE Tracker | FIRE Number, Coast-FIRE Age, Years to FIRE, Progress % | High |
| Action Plan | 5-8 prioritized financial steps + completion state | Critical |
| Net Worth Chart | Scenario band (P10/P50/P90) + US median peer benchmark over time | Critical |
| Salary Percentile | Career, salary vs. national distribution, live BLS data | Medium |
| Tax Bracket Card | Effective rate, marginal bracket, annual tax | Medium |
| Income Growth | Stacked bar (salary + side + partner + match) by age | High |
| Budget Breakdown | Donut chart + legend: rent, transport, groceries, hobbies, etc. | High |
| Debt Payoff | Stacked bar: interest vs. principal over time | Conditional |
| Milestone Timeline | Cards with month, label, value, confidence, category | High |
| What-If Panel | 3 sliders (salary, savings rate, risk) + 10yr projection | Medium |
| Portfolio Allocation | Cards: account type, %, $/mo, priority waterfall | High |
| Ask AI CTA | Single button to navigate to /chat | Low (merge) |

### 1.2 Proposed Information Groups

We consolidate 15 sections into **5 logical domains**, each accessible from a single dashboard view without needing to scroll past 2 viewports.

| Domain | Contains | Rationale |
|---|---|---|
| **Overview** (default view) | Net Worth hero metric, Financial Health Score, 4 KPI cards, Savings Rate sparkline, Market Pulse ticker | The "open the app and feel good" view. One glance tells the user where they stand. |
| **Cash Flow** | Budget breakdown (radial bar), Income Growth (area chart), Debt Payoff (horizontal bar), What-If sliders | All money-in vs. money-out lives here. Unified mental model. |
| **Wealth Plan** | Net Worth scenario band, FIRE Tracker ring, Portfolio Allocation, Milestone Timeline | Long-term projection and strategy. The "where am I going" view. |
| **Action Center** | Personalized Action Plan with step drilldowns, Emergency Fund progress, AI Advisor CTA | The "what do I do next" view. Actionable, not informational. |
| **Intelligence** | Market Banner (redesigned as compact ticker), Salary Percentile, Tax Bracket, AI Chat history snippets | Reference data users check periodically, not daily. |

---

## 2. Layout Architecture Proposal

### 2.1 Three-Panel Structure

```
+-------+----------------------------------------------+
|       |  HEADER (48px)                                |
|       |  Logo   [Overview][Cash Flow][Wealth][Actions] |
|  S    |  [Intel]                           User Avatar |
|  I    +----------------------------------------------+
|  D    |                                              |
|  E    |  MAIN CONTENT GRID                           |
|  B    |                                              |
|  A    |  +--------+  +--------+  +--------+         |
|  R    |  |  Card  |  |  Card  |  |  Card  |         |
|       |  +--------+  +--------+  +--------+         |
|  72px |                                              |
|       |  +-------------------+  +--------+           |
|       |  |   Primary Chart   |  | Secondary|         |
|       |  |                   |  |  Panel   |         |
|       |  +-------------------+  +--------+           |
|       |                                              |
+-------+----------------------------------------------+
```

### 2.2 Sidebar Navigation (Persistent, 72px collapsed / 240px expanded)

The sidebar replaces the current Topbar button row. It provides persistent, icon-driven navigation.

| Icon | Label | Route/Action |
|---|---|---|
| Grid icon | Overview | Default dashboard view |
| Arrows icon | Cash Flow | Budget, income, debt view |
| Chart icon | Wealth Plan | Net worth, FIRE, portfolio |
| Checklist icon | Actions | Action plan, emergency fund |
| Lightbulb icon | Intelligence | Market, salary, tax data |
| Message icon | AI Advisor | Navigate to `/chat` |
| Settings icon | Settings | Slide-out panel: Redo Intake, Download Plan, Tour |
| Sign Out icon | Sign Out | Bottom-pinned, muted |

**Behavior:**

- Collapsed by default on desktop (72px icon rail), expands on hover with a smooth 200ms ease-out
- On mobile (<768px): hidden off-screen, triggered by hamburger menu with a full-screen overlay
- Active state: vertical accent bar (2px) on the left edge of the active icon, color matches the domain accent

### 2.3 Header Bar (48px fixed)

- **Left:** App logo wordmark "Wealthwise" in a clean sans-serif (Inter or Geist), no emoji
- **Center:** Domain tab bar (Overview, Cash Flow, Wealth Plan, Actions, Intelligence) as pill-shaped toggles with animated underline indicator
- **Right:** User avatar circle + dropdown (Settings, Sign Out)
- **Behavior:** Transparent on load, gains `backdrop-filter: blur(12px)` background on scroll (via IntersectionObserver or scroll listener)

### 2.4 Main Content Grid

- CSS Grid: `grid-template-columns: repeat(12, 1fr)` with 24px gap
- Cards snap to a **bento grid** system:
  - **Full-width:** `grid-column: span 12` (primary charts)
  - **Two-thirds:** `grid-column: span 8`
  - **One-third:** `grid-column: span 4`
  - **Half:** `grid-column: span 6`
- Maximum content width: `1440px`, centered
- Minimum card height: `180px`
- All cards use a unified **glass-card** treatment (see Section 3)

---

## 3. Component & Animation Re-imagination

### 3.1 Design Token System

```
Palette (Dark Mode Only):
--surface-0:         #0A0E14          // App background
--surface-1:         #111820          // Card background
--surface-2:         #1A2230          // Elevated card / hover state
--surface-border:    rgba(255,255,255,0.06)
--glass:             rgba(17,24,32,0.72)
--glass-border:      rgba(255,255,255,0.08)

--text-primary:      #F0F2F5          // Headings, primary values
--text-secondary:    #8A94A6          // Labels, descriptions
--text-muted:        #505A6B          // Footnotes, timestamps

--accent-teal:       #00DDB3          // Positive values, primary CTA
--accent-purple:     #8B7AFF          // Expected scenario, secondary accent
--accent-rose:       #FF6B8A          // Negative values, warnings
--accent-amber:      #FFBE5C          // Caution, pending states
--accent-blue:       #5B9BFF          // Informational

Typography:
--font-display:      'Geist', 'Inter', system-ui
--font-mono:         'Geist Mono', 'JetBrains Mono', monospace

--text-4xl:          2.25rem / 1.1    // Hero metric (Net Worth)
--text-3xl:          1.875rem / 1.15  // Section headings
--text-2xl:          1.5rem / 1.2     // Card titles
--text-xl:           1.25rem / 1.3    // KPI values
--text-base:         0.9375rem / 1.6  // Body text
--text-sm:           0.8125rem / 1.5  // Labels, captions
--text-xs:           0.6875rem / 1.4  // Timestamps, footnotes

Spacing:
--space-1: 4px   --space-2: 8px   --space-3: 12px
--space-4: 16px  --space-5: 20px  --space-6: 24px
--space-8: 32px  --space-10: 40px --space-12: 48px
--space-16: 64px

Radius:
--radius-sm:  8px     // Buttons, badges
--radius-md:  12px    // Cards
--radius-lg:  16px    // Modals, sheets
--radius-xl:  24px    // Feature cards

Shadows:
--shadow-card:     0 1px 2px rgba(0,0,0,0.3), 0 4px 16px rgba(0,0,0,0.2)
--shadow-elevated: 0 4px 8px rgba(0,0,0,0.4), 0 12px 40px rgba(0,0,0,0.3)
--shadow-glow:     0 0 20px rgba(0,221,179,0.15)
```

### 3.2 Glass Card Component

Every widget lives inside a unified `<GlassCard>` component:

```
Visual Properties:
- background: var(--glass)
- backdrop-filter: blur(16px) saturate(1.2)
- border: 1px solid var(--glass-border)
- border-radius: var(--radius-md)
- box-shadow: var(--shadow-card)
- padding: var(--space-6)

Hover State (subtle):
- border-color transitions to rgba(255,255,255,0.12)
- box-shadow gains slight glow: 0 0 0 1px rgba(255,255,255,0.04)
- transform: translateY(-1px) over 200ms ease-out
```

### 3.3 Animation Library Selection: **Motion for React** (formerly Framer Motion)

**Why Motion over alternatives:**

| Criterion | Motion (v12) | react-spring | @formkit/auto-animate |
|---|---|---|---|
| Layout animations | Native `layout` prop, automatic FLIP with scale correction | Manual with `useTransition` | Basic add/remove only |
| Scroll-linked | `useScroll` + `MotionValue` pipeline, hardware-accelerated via ScrollTimeline API | Requires manual scroll listener | None |
| Gesture support | Built-in `whileHover`, `whileTap`, `whileDrag` with cross-device reliability | None built-in | None |
| Exit animations | `<AnimatePresence>` with `exit` prop | `useTransition` (less ergonomic) | Basic fade-out |
| Spring physics | Default for physical properties (x, y, scale, rotate) | Core strength, equally good | None |
| Hardware acceleration | Hybrid engine: Web Animations API for 120fps, JS fallback when needed | Pure JS only | CSS transitions |
| Bundle size | Tree-shakable, ~17KB for core | ~22KB for web target | ~2KB but very limited |
| React 19 / Next.js 16 | Full RSC support with `"motion/react"` import, `'use client'` boundary | Compatible | Compatible |
| TypeScript | First-class, extensive types | Good | Minimal |
| Ecosystem | 30M+ monthly npm downloads, backed by Framer & Figma | 185K dependents, mature | 13.8K stars, simpler |

**Verdict:** Motion is the clear choice. It's the only library that provides layout animations, scroll-linked values, gesture support, and exit animations in a single coherent API. Its hybrid rendering engine (Web Animations API + JS fallback) delivers 120fps performance that matches the premium feel we need.

### 3.4 Charting Library: **Recharts (keep) + Custom SVG + Motion**

**Current State:** We already use Recharts v3.7.0 with `ResponsiveContainer`, `AreaChart`, `PieChart`, etc.

**Recommendation:** Keep Recharts as the data-layout engine but heavily **re-skin** it and augment with Motion-powered custom SVG overlays.

**Why not switch to Tremor, Nivo, or Visx?**

| Library | Pros | Cons | Verdict |
|---|---|---|---|
| **Tremor** | Beautiful defaults, Tailwind-native, built on Recharts | Adds Tailwind dependency (we use vanilla CSS), Radix UI overhead, opinionated light-mode defaults | Pass — would require adding Tailwind to the project |
| **Nivo** | Gorgeous out-of-box, SSR support, extensive chart types | Large bundle (D3 dependency), harder to customize colors/animation to our specific dark theme | Pass — too opinionated |
| **Visx** | Low-level D3 primitives for React, maximum control | Requires building everything from scratch, significant dev time | Pass — too low-level for our timeline |
| **Recharts (keep)** | Already integrated, 15+ components in use, lightweight, easy to re-skin via style props | Default styling is generic; needs custom tooltip, custom legend, gradient definitions | **Winner** — minimal migration cost, maximum ROI |

**Reskinning Strategy:**

1. **Replace all default Recharts styles** with our design tokens (grid lines, axis ticks, tooltip, legend)
2. **Custom Tooltip component** — glassmorphic card with Motion enter/exit animations
3. **Custom Legend component** — horizontal pill badges below chart with animated dot indicators
4. **Animated gradient fills** — Motion-powered `opacity` animation on SVG `<linearGradient>` stops for chart entrance
5. **Number transitions** — Use Motion's number animation for all metric values (KPIs, chart labels, FIRE progress)

### 3.5 Component-by-Component Animation Specification

---

#### 3.5.1 Overview: Hero Net Worth Metric

**Current:** KPI card with `formatDollar(takeHomeMonthly)` static text.

**Redesigned:** Full-width hero area at top of Overview.

```
Layout:
+------------------------------------------------------------+
|  Net Worth                                    as of today   |
|  $342,847                              +$2,140 this month   |
|  [=====  sparkline (90-day) =========]         +4.8% YTD   |
+------------------------------------------------------------+
```

**Animation:**
- On mount: number counts up from $0 to actual value over 1.2s using Motion's `animate` utility with a spring curve (damping: 30, stiffness: 100)
- Sparkline draws left-to-right via SVG `pathLength` animation (0 to 1) over 1.5s with 0.3s delay
- "+$2,140 this month" fades in with `y: 12 -> 0` after sparkline completes (stagger: 0.6s)
- On re-render (data update): value morphs with a smooth number transition (no flash)

---

#### 3.5.2 Financial Health Score

**New widget.** Replaces the scattered KPI strip.

```
Layout:
+----------------------------+
|  Financial Health Score     |
|                             |
|       ╭───────╮            |
|      ╱  78%    ╲           |
|     ╱           ╲          |
|     ╲           ╱          |
|      ╲_________╱           |
|                             |
|  * Positive savings rate    |
|  * Emergency fund building  |
|  * Debt under control       |
+----------------------------+
```

**Calculation:** Weighted composite of savings rate (30%), emergency fund progress (20%), debt-to-income (20%), investment diversification (15%), action plan completion (15%).

**Animation:**
- SVG arc draws from 0 to target percentage using `motion.circle` with `pathLength` and `pathOffset`
- Color interpolates through a gradient: red (0-30%) -> amber (30-60%) -> teal (60-100%)
- Percentage number counts up in sync with arc draw
- Checklist items stagger in: `y: 8 -> 0`, `opacity: 0 -> 1`, 100ms delay between each

---

#### 3.5.3 KPI Card Row (4 cards)

**Current:** Inline text KPIs with optional sparkline.
**Redesigned:** Four distinct glass cards in a 3-column + 1-column grid.

| Card | Primary Value | Accent | Secondary |
|---|---|---|---|
| Monthly Take-Home | `$4,578` | teal if positive | vs. last month delta |
| Monthly Surplus | `$1,254` | teal/rose | % of take-home |
| Savings Rate | `23%` | animated radial ring | national median comparison |
| Next Milestone | `Emergency Fund` | purple | "4 months away" with mini progress bar |

**Animation:**
- Cards enter with staggered `y: 20 -> 0`, `opacity: 0 -> 1`, 80ms stagger
- Numbers use Motion `animate` for counting transitions
- On hover: card lifts `translateY(-2px)` with `shadow-elevated`
- Radial ring (savings rate) draws on scroll-into-view via `whileInView`

---

#### 3.5.4 Market Pulse Ticker (Redesigned)

**Current:** Full-width banner with 6 badge buttons, loading states, error messages, refresh button.
**Redesigned:** Compact horizontal ticker strip in the header area (below the nav tabs), auto-scrolling.

```
Header:
| Wealthwise   [Overview][Cash Flow][Wealth][Actions][Intel]   (avatar) |
|  S&P 5,234.12 +0.8%  |  Fed 4.25%  |  10Y 4.15%  |  VIX 14.2  |  CPI 2.8%  |
```

**Animation:**
- Ticker values update with a vertical "slot machine" flip: old value slides up + fades out, new value slides up from below
- Green/red micro-flash on the background of changed values (100ms pulse)
- Infinite horizontal scroll (marquee-style) on mobile with `motion.div` x translation
- Pull-to-refresh gesture on mobile (drag down)

---

#### 3.5.5 Action Plan (Reimagined)

**Current:** Vertical list of `<button>` elements with emoji numbers and inline strike-through.
**Redesigned:** Card-based horizontal carousel with progressive disclosure.

```
Layout:
+----------+  +----------+  +----------+  +------+
|  Step 1  |  |  Step 2  |  |  Step 3  |  | +3   |
|  -------  |  |  -------  |  | -------  |  |more |
| Build     |  | Max 401k |  | Open     |  |      |
| Emergency |  | Match    |  | Roth IRA |  |      |
| Fund      |  |          |  |          |  |      |
|  [Start]  |  |  [Start] |  | [Start]  |  |      |
+----------+  +----------+  +----------+  +------+
```

**Animation:**
- Cards enter with `AnimatePresence` + staggered scale: `scale: 0.95 -> 1`, `opacity: 0 -> 1`
- On complete: checkmark SVG draws via `pathLength`, card background transitions to a subtle teal tint, and the card shrinks to 85% scale and moves to a "completed" shelf
- `layout` prop on the card container enables smooth reorder when items complete
- Drag to reorder (stretch goal): use Motion's `Reorder` component to let users prioritize

---

#### 3.5.6 Net Worth Scenario Band (Recharts + Motion)

**Current:** Area chart with 4 series, toolbar toggles, full-screen dialog.
**Redesigned:** Premium area chart with animated entrance and interactive hover.

**Visual Changes:**
- Remove cartesian grid lines entirely (cleaner aesthetic)
- X-axis: minimal, muted tick labels (every 5 years), no axis line
- Y-axis: hidden labels, only show value on tooltip hover (like Bloomberg terminal aesthetic)
- Gradient fills: ultra-subtle, from accent color at 8% opacity at top to 0% at bottom
- Expected line: 2.5px stroke, slightly glowing via `filter: drop-shadow(0 0 6px var(--accent-purple))`
- Tooltip: glassmorphic card that tracks the cursor, showing all 4 values + delta from today

**Animation:**
- On mount: lines draw left-to-right. Achieved by rendering the chart with `clipPath` animated from `width: 0` to `width: 100%` over 2s with an ease-out-cubic curve
- Area fills fade in with 0.5s delay after line draw via `opacity` animation on gradient
- Log/Linear toggle: smooth `layout` animation as Y-axis rescales
- 5-year zoom: chart data transitions with cross-fade (`AnimatePresence mode="wait"`)
- Full-screen: chart dialog enters with `scale: 0.9 -> 1` + `opacity` + backdrop blur-in

---

#### 3.5.7 Budget Breakdown (Recharts + Custom)

**Current:** Standard Recharts `PieChart` (donut) with separate `BudgetLegend`.
**Redesigned:** Radial bar chart (concentric rings) with integrated legend.

```
Layout:
+-------------------------------------------+
|  Monthly Budget                            |
|                                            |
|    ╭═══════╮     Rent       $1,450  38%   |
|   ╱ ╭═════╮ ╲    Transport  $280    7%    |
|  ║  ║ $3.8K ║  ║  Groceries  $420   11%   |
|   ╲ ╰═════╯ ╱    Savings    $890   23%    |
|    ╰═══════╯     Other      $760   21%    |
|                                            |
+-------------------------------------------+
```

**Why radial bar over donut?** Radial bars naturally rank categories by ring size, creating an immediate visual hierarchy. The donut chart makes all slices look equally important.

**Animation:**
- Each ring animates from 0 to its target angle independently, staggered by 100ms (innermost first)
- Legend values count up in sync with their ring
- On hover over a ring: that ring pulses `scaleX: 1.02` and its legend row highlights
- Savings ring (if positive): subtle pulse glow animation (`box-shadow` oscillation) to draw attention

---

#### 3.5.8 FIRE Tracker (Redesigned)

**Current:** SVG circle progress ring + 4 KPI values.
**Redesigned:** Full-width gradient arc gauge + milestone markers.

```
Layout:
+------------------------------------------------------------+
|  Financial Independence Progress              17.3 years   |
|                                                             |
|  ╭──────────────────────────────────╮                      |
|  ║    ████████░░░░░░░░░░░░░░░░░░░░ ║  34% of $1.2M       |
|  ╰──────────────────────────────────╯                      |
|       ^Coast-FIRE(32)    ^Lean-FIRE(45)    ^FIRE(52)       |
|                                                             |
+------------------------------------------------------------+
```

**Animation:**
- Gauge fills from left to right with a gradient that transitions from rose (0%) through amber (50%) to teal (100%)
- Milestone markers drop in from above with spring physics when the gauge reaches them
- Progress percentage counts up with Motion's number animation
- `whileInView` trigger so the animation only plays when scrolled into viewport

---

#### 3.5.9 Milestone Timeline (Redesigned as Horizontal)

**Current:** Vertical list of cards with month, label, value, confidence.
**Redesigned:** Horizontal scrolling timeline with a connecting line.

```
    Today    6mo       1yr       2yr          5yr         10yr
      |--------|---------|---------|------------|-----------|
      o        o         o         o            o           o
   Emergency  Debt     Roth     Down         Coast       Target
   Fund Done  Free     Max'd    Payment      FIRE        Retire
   $12K       $0       $7K      $60K         $480K       $1.2M
```

**Animation:**
- Timeline line draws from left to right via SVG `pathLength`
- Milestone dots pop in sequentially as the line reaches them: `scale: 0 -> 1` with spring bounce
- Labels fade in with `y: 10 -> 0` stagger after their dot lands
- Horizontal scroll controlled by drag gesture + snap points (Motion `dragConstraints`)

---

#### 3.5.10 What-If Scenario Panel

**Current:** Three sliders + static KPI comparison.
**Redesigned:** Interactive modal/slide-out with real-time chart preview.

**Behavior:**
- Accessed via a "What If" floating action button (bottom-right) or sidebar
- Opens as a right-side slide-out panel (360px wide) with `x: 360 -> 0` animation
- Contains the three sliders with smooth thumb tracking
- A mini net-worth chart (simplified area chart) live-updates as sliders change
- Difference value animates with color interpolation (green gradient for positive, rose for negative)

---

### 3.6 Ambient Background Treatment

**Current:** Three static `blob` divs with CSS gradients.
**Redesigned:** Subtle animated gradient mesh that responds to the financial state.

**Implementation:**
- Two or three large radial gradients positioned using CSS custom properties
- Animation: slow drift using Motion's `animate` on the gradient positions (20-30s loop, ease-in-out)
- Color state: the gradients subtly shift hue based on overall financial health:
  - Healthy (score > 70): cool teal / blue tones
  - Moderate (40-70): neutral purple / blue
  - Attention needed (< 40): warm amber undertones
- Performance: runs on `will-change: background` with `requestAnimationFrame` throttling
- Respects `prefers-reduced-motion`: falls back to static gradient

---

## 4. UX Improvements & Progressive Disclosure

### 4.1 Top-Level Dashboard: Maximum 6 Cards Visible

The Overview view shows exactly 6 items in the initial viewport:

```
Row 1: [Hero Net Worth (span 8)]  [Financial Health Score (span 4)]
Row 2: [KPI Card 1 (span 3)] [KPI Card 2 (span 3)] [KPI Card 3 (span 3)] [KPI Card 4 (span 3)]
```

Everything else is one click away via sidebar navigation. No infinite scroll on the default view.

### 4.2 Drill-Down Patterns

| Surface Widget | Drill-Down Method | Reveals |
|---|---|---|
| Net Worth hero metric | Click | Slide-out: full scenario band chart with toggles |
| Financial Health Score | Click score | Modal: breakdown of all scoring factors with improvement tips |
| KPI Cards | Click any card | Expand inline (accordion): historical trend sparkline + context |
| Action Plan card | Click step | Slide-out panel: detailed explanation, links, AI "Ask about this" |
| Budget ring | Click category | Inline expand: subcategory breakdown + month-over-month |
| Milestone dot | Click/tap | Popover: full milestone detail card with confidence + assumptions |
| FIRE gauge | Click | Navigate to full Wealth Plan view with FIRE tracker expanded |

### 4.3 Slide-Out Panel System

A reusable `<SlideOutPanel>` component handles all drill-downs:

**Animation:**
- Backdrop: `opacity: 0 -> 0.4` (dark overlay)
- Panel: enters from right `x: '100%' -> 0` with spring (stiffness: 300, damping: 30)
- Content inside: staggered `y: 20 -> 0` with 50ms delay per child
- Exit: reverses with `mode="wait"` on `AnimatePresence`
- Trap focus inside panel; Escape key closes

### 4.4 Tab System Within Views

Each domain view (Cash Flow, Wealth Plan, etc.) can contain internal tabs for sub-views:

**Example — Cash Flow view:**
- Tab 1: **Budget** (radial bar chart + legend)
- Tab 2: **Income** (area chart of income growth)
- Tab 3: **Debt** (horizontal bar payoff timeline)

**Tab Animation:**
- Animated underline pill slides to active tab position using `motion.div` with `layoutId="tab-indicator"`
- Content area cross-fades with `AnimatePresence mode="wait"`: exiting content `opacity: 0, x: -20`, entering content `opacity: 1, x: 0`

### 4.5 Contextual Tooltips Instead of Footnotes

**Current Problem:** Every section has a `<p className="dash-source">` paragraph with dense attribution text. This adds visual clutter and nobody reads it.

**Solution:**
- Remove all inline source footnotes
- Add a small `(i)` icon button in the top-right corner of each card
- On hover/click: popover with the source attribution, methodology note, and "Last updated" timestamp
- One global "Methodology & Sources" page accessible from Settings

### 4.6 Notification System for Financial Alerts

**Current:** Inline `alert-box` divs (e.g., "Your expenses exceed take-home").
**Redesigned:** Toast notification system with persistence.

**Behavior:**
- Critical alerts (negative cash flow, debt spiral) appear as a toast in the top-right
- Toast enters with `y: -40 -> 0, opacity: 0 -> 1` with spring
- Auto-dismiss after 8 seconds with progress bar along bottom edge
- All alerts also appear in a notification drawer (bell icon in header)
- Alert severity: Critical (rose pulse border), Warning (amber), Info (blue)

### 4.7 Responsive Behavior

| Breakpoint | Layout Changes |
|---|---|
| **1440px+** | Full 12-column grid, sidebar expanded (240px), all KPIs in row |
| **1024-1439px** | 12-column grid, sidebar collapsed (72px icon rail) |
| **768-1023px** | 6-column grid, sidebar hidden (hamburger), cards stack 2-wide |
| **< 768px** | Single column, bottom tab bar replaces sidebar, cards full-width, charts resize to 280px height minimum |

**Mobile-Specific:**
- Bottom navigation bar (5 icons) replaces sidebar
- Swipe between domain views (gesture-based with Motion drag + snap)
- Pull-to-refresh on Overview for market data
- Charts use touch-optimized tooltips (tap instead of hover)

---

## 5. Technical Implementation Plan

### 5.1 New Dependencies

| Package | Version | Purpose | Size Impact |
|---|---|---|---|
| `motion` | ^12.x | Animation engine (layout, scroll, gestures, exit) | ~17KB gzipped (tree-shakable) |

**No other new dependencies needed.** Recharts stays. No Tailwind, no Radix, no additional UI libraries.

### 5.2 New Component Tree

```
src/components/dashboard-v2/
    Shell.tsx                  // New layout: sidebar + header + grid
    Sidebar.tsx                // Collapsible icon rail navigation
    Header.tsx                 // Top bar with domain tabs + ticker
    GlassCard.tsx              // Unified card wrapper with Motion
    SlideOutPanel.tsx          // Reusable drill-down panel
    AnimatedNumber.tsx         // Motion-powered number counter
    MarketTicker.tsx           // Compact horizontal ticker
    HealthScore.tsx            // SVG arc gauge with Motion
    KPICard.tsx                // Individual KPI with sparkline
    ActionCarousel.tsx         // Horizontal action plan cards
    RadialBudget.tsx           // Concentric ring budget chart
    FIREGauge.tsx              // Horizontal gradient gauge
    HorizontalTimeline.tsx     // Scrollable milestone timeline
    WhatIfSlideOut.tsx         // Right-side scenario panel
    NotificationToast.tsx      // Alert toast system
    InfoPopover.tsx            // Source/methodology popover
    views/
        OverviewView.tsx       // Default landing
        CashFlowView.tsx       // Budget + Income + Debt
        WealthPlanView.tsx     // Net Worth + FIRE + Portfolio
        ActionCenterView.tsx   // Actions + Emergency + AI CTA
        IntelligenceView.tsx   // Market + Salary + Tax
```

### 5.3 Migration Strategy

1. **Phase A:** Build `dashboard-v2/` directory alongside existing `dashboard/` — zero disruption
2. **Phase B:** Implement Shell, GlassCard, AnimatedNumber, Sidebar, Header (structural skeleton)
3. **Phase C:** Port Overview view (hero metric, health score, KPI cards)
4. **Phase D:** Port Cash Flow view (reskinned Recharts charts + RadialBudget)
5. **Phase E:** Port Wealth Plan view (net worth chart + FIRE gauge + portfolio + timeline)
6. **Phase F:** Port Action Center + Intelligence views
7. **Phase G:** Feature-flag switchover: `?v2=true` query param for testing
8. **Phase H:** Remove old `dashboard/` directory after validation

### 5.4 Performance Budget

| Metric | Target | Current | Strategy |
|---|---|---|---|
| LCP | < 1.5s | ~2.1s | Skeleton loading, code-split views, preconnect to API |
| FID | < 50ms | ~80ms | Motion animations are non-blocking (Web Animations API) |
| CLS | < 0.05 | ~0.12 | Fixed-size card grid, no layout shift from chart loading |
| Bundle (dashboard) | < 120KB gz | ~95KB | Motion tree-shakes well, split views as dynamic imports |
| Animation FPS | 120fps | 30-60fps (Recharts) | Motion hybrid engine, GPU compositing, `will-change` hints |

### 5.5 Accessibility

- All Motion animations respect `prefers-reduced-motion` via `useReducedMotion()` hook (already in codebase)
- Reduced motion mode: instant transitions (duration: 0), no scroll-linked animations, static charts
- All cards maintain ARIA roles (`region`, `img` for charts, `navigation` for sidebar)
- Focus management: slide-out panels trap focus, Escape key closes, return focus to trigger
- Color contrast: all text meets WCAG 2.1 AA (4.5:1 for body, 3:1 for large text) even with transparent backgrounds
- Chart accessibility: maintain existing `aria-labelledby`, `aria-describedby`, `tabIndex` patterns

---

## 6. Visual Identity Summary

| Attribute | Old Dashboard | New Dashboard |
|---|---|---|
| Layout | Single column, 11 scrollable rows | 3-panel sidebar + header + bento grid |
| Navigation | 6 buttons in top bar | Icon-rail sidebar + domain tabs |
| Visual density | 15+ sections visible on scroll | 6 cards max per view |
| Typography | Mixed sizes, informal | Strict typographic scale, Inter/Geist |
| Icons/Decoration | Heavy emoji usage throughout | Zero emoji, SVG icon system |
| Color palette | Ad-hoc teal/purple/pink | Token-driven 5-color accent system |
| Charts | Default Recharts styling | Reskinned Recharts, Motion-enhanced |
| Animation | Recharts built-in only | Full Motion suite: layout, scroll, gesture, exit |
| Drill-down | Fullscreen chart dialogs | Slide-out panels, inline expansion |
| Alerts | Inline colored boxes | Toast notifications + alert drawer |
| Data attribution | Inline paragraph footnotes | Info popover on each card |
| Mobile | Responsive but same layout | Dedicated bottom tab bar + swipe navigation |

---

## Appendix A: Interaction Storyboard (Overview Load)

```
T+0ms     Shell mounts. Sidebar icons fade in (stagger 40ms each).
          Header fades in. Ambient gradient begins slow drift.
          Skeleton placeholders pulse in the grid.

T+200ms   Data arrives from buildDashboardProjectionModel().
          Skeletons cross-fade out (opacity: 1 -> 0, 150ms).

T+350ms   Hero Net Worth card enters (y: 24 -> 0, opacity: 0 -> 1).
          Number begins counting from $0 to actual value (1.2s spring).
          Sparkline starts drawing (pathLength 0 -> 1, 1.5s).

T+450ms   Financial Health Score card enters (100ms after hero).
          Arc begins drawing (1s spring).
          Percentage counts up in sync.

T+550ms   KPI Card 1 enters.
T+630ms   KPI Card 2 enters.
T+710ms   KPI Card 3 enters.
T+790ms   KPI Card 4 enters.
          All number values are counting up during this window.

T+1000ms  Market ticker begins scrolling horizontally.

T+1500ms  All entrance animations complete.
          Dashboard is fully interactive.
          Total perceived load time: ~800ms (first meaningful paint at T+350ms).
```

---

## Appendix B: Motion Code Patterns

### Staggered Card Entrance

```tsx
import { motion } from 'motion/react';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      type: 'spring',
      damping: 25,
      stiffness: 200,
    },
  }),
};

function KPIRow({ cards }) {
  return (
    <div className="kpi-grid">
      {cards.map((card, i) => (
        <motion.div
          key={card.id}
          className="glass-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          custom={i}
        >
          <AnimatedNumber value={card.value} />
          <span className="kpi-label">{card.label}</span>
        </motion.div>
      ))}
    </div>
  );
}
```

### Slide-Out Panel

```tsx
import { motion, AnimatePresence } from 'motion/react';

function SlideOutPanel({ isOpen, onClose, children }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="panel-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="slide-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {children}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
```

### Animated Number Counter

```tsx
import { useMotionValue, useSpring, useTransform, motion } from 'motion/react';
import { useEffect } from 'react';

function AnimatedNumber({ value, format = 'dollar' }) {
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { damping: 30, stiffness: 100 });
  const display = useTransform(springValue, (v) =>
    format === 'dollar' ? `$${Math.round(v).toLocaleString()}` : `${Math.round(v)}%`
  );

  useEffect(() => { motionValue.set(value); }, [value, motionValue]);

  return <motion.span>{display}</motion.span>;
}
```

---

**Next Steps:** Upon approval of this proposal, we proceed to Phase A — building the structural skeleton (`Shell`, `GlassCard`, `Sidebar`, `Header`) with Motion installed and configured.
