# Sprint 4 — Visual Polish & Micro-interactions

> **Points:** 11 · **Theme:** Smooth animations, number counters, refined tooltips, onboarding  
> **Depends on:** Sprint 2 (responsive grid in place)

---

## Goals

1. Animated number counters for KPI values
2. Smooth chart transitions on data change
3. Improved tooltip design with consistent styling
4. First-time user onboarding spotlight tour
5. Refined colour system and typography hierarchy

---

## Stories

### 4.1 — Animated Number Counters (2 pts)

**Red tests:**
- `AnimatedValue` component counts from 0 to target value over 800ms
- Counter uses `requestAnimationFrame` for smooth 60fps rendering
- Dollar values animate with `$` prefix and comma separators
- Percentage values animate with `%` suffix
- Component cancels animation on unmount (no memory leak)
- Counter uses easeOutCubic easing function

**Green implementation:**
- Create `src/components/dashboard/shared/AnimatedValue.tsx`
- Uses a custom `useAnimatedNumber` hook with `requestAnimationFrame`
- Format memoised from prop: `'dollar' | 'percent' | 'plain'`

**Refactor:**
- Replace static `formatDollar()` in KPI values with `<AnimatedValue>`
- Trigger on IntersectionObserver visibility (only animate when scrolled into view)

---

### 4.2 — Chart Entry Animations (2 pts)

**Red tests:**
- Charts fade in + scale up when section becomes visible
- Recharts `<Area>` paths animate with `isAnimationActive` + `animationDuration`
- Bar charts stagger bar entry with `animationBegin` offsets
- Pie chart spins in on first render
- Animations respect `prefers-reduced-motion: reduce`

**Green implementation:**
- Set Recharts `isAnimationActive={true}` with 1200ms duration on all charts
- Stagger bars: `animationBegin={i * 50}` per bar
- Pie: use Recharts `startAngle`/`endAngle` animation
- Wrap charts in SectionWrapper to trigger animation only on visibility

**Refactor:**
- Add `@media (prefers-reduced-motion: reduce)` block that disables all CSS transitions and sets Recharts `isAnimationActive={false}`

---

### 4.3 — Unified Tooltip System (2 pts)

**Red tests:**
- `ChartTooltip` renders with consistent dark glass styling
- Tooltip shows colour-coded dot per series
- Tooltip formats values based on chart type ($/mo, $/yr, %, etc.)
- Tooltip has a subtle arrow pointing to data point
- Tooltip repositions to stay within viewport bounds

**Green implementation:**
- Enhance `DollarTooltip` into a more flexible `ChartTooltip`
- Add coloured dot indicators per series
- CSS: arrow pseudo-element, consistent padding/border-radius
- Auto-reposition logic based on Recharts `coordinate` prop

**Refactor:**
- Replace all 4 chart tooltips with unified `ChartTooltip`
- Ensure no tooltip clipping on mobile viewports

---

### 4.4 — First-Time Onboarding Tour (3 pts)

**Red tests:**
- `OnboardingTour` renders spotlight overlay on first dashboard visit
- Tour has 5 steps: KPIs → Net Worth → Action Plan → What-If → AI Advisor
- Each step highlights a section with dimmed overlay around it
- Next/Skip/Back buttons navigate between steps
- Tour completion saves to localStorage (`wealthwise_onboarding_done`)
- Tour does not render on subsequent visits
- Tour is keyboard-navigable (Tab, Enter, Escape to skip)

**Green implementation:**
- Create `src/components/dashboard/OnboardingTour.tsx`
- Spotlight mask: SVG `<clipPath>` or CSS `clip-path` around target element
- Tooltip popover positioned relative to highlighted section
- Step configuration array with `targetSelector`, `title`, `description`, `placement`
- Animate transitions between steps

**Refactor:**
- Wire into DashboardShell — show tour after first data load if not completed
- Add "Replay Tour" button in Topbar actions

---

### 4.5 — Typography & Colour Refinements (2 pts)

**Red tests:**
- All `.dash-title` elements use `font-family: var(--font-head)`
- Section descriptions use `var(--text-secondary)` consistently
- Source footnotes use a new `--text-footnote` colour at 11px
- KPI values use tabular-nums for aligned digit rendering
- No inline `style` props remain for colour (all via CSS classes/variables)

**Green implementation:**
- Add CSS variables: `--text-footnote`, `--text-highlight`, `--text-value`
- Create utility classes: `.text-dollar`, `.text-percent`, `.text-source`
- Apply `font-variant-numeric: tabular-nums` to all monetary values
- Audit and remove inline `style` props in favour of CSS classes

**Refactor:**
- Global find-replace of inline style patterns in dashboard components
- Verify no visual regressions with updated screenshots

---

## Acceptance Criteria

- [ ] KPI values animate from 0 on first view
- [ ] Charts animate in smoothly when scrolled into view
- [ ] All tooltips use consistent glass-card styling
- [ ] First-time tour guides users through 5 dashboard sections
- [ ] No inline `style` props for colours in dashboard components
- [ ] Tabular numbers used for all financial values
- [ ] `prefers-reduced-motion` disables all animations
- [ ] 15+ new tests
- [ ] All existing tests pass
- [ ] `next build` succeeds
