# Sprint 2 — Mobile-First Responsive Overhaul

> **Points:** 13 · **Theme:** Make every page look professional on mobile, tablet, and desktop  
> **Depends on:** Sprint 1 (component split enables per-component responsive work)

---

## Goals

1. Refactor CSS grid from fixed-width bento to fluid responsive grid
2. Add a collapsible mobile navigation (hamburger menu)
3. Make charts scroll-friendly on small screens
4. Create horizontal-scroll KPI strip for mobile
5. Add mobile viewport screenshot captures

---

## Stories

### 2.1 — Responsive CSS Grid System (3 pts)

**Red tests:**
- At viewport 390px, `.bento-6` takes 100% width (no horizontal overflow)
- At viewport 768px, `.bento-3` takes 100% width (single column)
- At viewport 1024px+, `.bento-3` takes ~50% width (2-column layout)
- Dashboard container has no horizontal scrollbar at any standard breakpoint
- Chart containers have a minimum height of 200px on mobile

**Green implementation:**
- Replace fixed bento grid with CSS Grid + `auto-fit` / `minmax()`
- Breakpoints: `--bp-mobile: 480px`, `--bp-tablet: 768px`, `--bp-desktop: 1024px`
- Add `container-type: inline-size` for container queries on section wrappers
- Chart `ResponsiveContainer` uses `aspect` prop for mobile height scaling

**Refactor:**
- Remove all fixed `width` values from chart containers
- Consolidate scattered `@media` queries into organised breakpoint blocks

---

### 2.2 — Mobile Navigation (3 pts)

**Red tests:**
- Topbar renders hamburger button at viewport < 768px
- Hamburger toggle shows/hides mobile nav drawer
- Mobile drawer has all action buttons (Ask AI, Redo Intake, Download, Start Over, Sign Out)
- Focus trap activates when drawer is open
- Escape key closes the drawer
- LandingNav collapses to hamburger on mobile

**Green implementation:**
- Add `MobileNav.tsx` component with slide-in drawer from right
- Use `aria-expanded` on hamburger button, `role="dialog"` on drawer
- CSS: drawer overlay with `position: fixed`, transform slide animation
- Topbar conditionally renders desktop buttons vs hamburger based on viewport
- Use `matchMedia` hook or CSS-only approach

**Refactor:**
- Extract `useMediaQuery` hook for reuse
- Ensure smooth transition between mobile and desktop layouts

---

### 2.3 — Touch-Friendly Interactions (2 pts)

**Red tests:**
- Action plan items have minimum tap target of 48×48px
- What-If slider thumbs are 44px on mobile
- Market badges are at least 44px tall on mobile
- Chart expand buttons have adequate spacing on mobile
- Chart toolbar wraps to new line on narrow screens

**Green implementation:**
- Add mobile-specific padding/sizing to interactive elements
- Make chart toolbars use `flex-wrap` with gap
- Budget legend scrolls horizontally on mobile instead of wrapping awkwardly
- Milestone cards use horizontal scroll on mobile

**Refactor:**
- Audit all `button` and `a` elements for WCAG 2.2 target size (24px minimum)

---

### 2.4 — Horizontal Scroll KPI Strip (2 pts)

**Red tests:**
- KPI row scrolls horizontally on mobile (< 768px)
- KPI row shows scroll indicator (gradient fade on edges)
- Individual KPI cards maintain minimum width of 140px
- On desktop, KPI row wraps normally (no scroll)

**Green implementation:**
- CSS: `.kpi-row` gets `overflow-x: auto` + `scroll-snap-type: x mandatory` on mobile
- Each `.kpi-card` gets `scroll-snap-align: start` + `flex-shrink: 0`
- Edge fade: pseudo-elements with gradient mask on `.kpi-row`

**Refactor:**
- Verify no layout shift on KPI load

---

### 2.5 — Mobile Screenshot Captures (3 pts)

**Red tests:**
- `capture-dashboard.mjs` accepts `--mobile` flag
- Mobile captures use 390×844 viewport with deviceScaleFactor 3
- Mobile screenshots saved as `*-mobile.png` suffix
- Login page capture exists (`login-viewport.png`)
- Chat page capture exists (`chat-full.png`)

**Green implementation:**
- Add `--mobile` CLI argument to capture script
- Add login page visit (navigate to `/login`, screenshot)
- Add chat page visit (seed auth + profile + prefill message, navigate to `/chat`)
- Two-pass capture: desktop (1400×900) then mobile (390×844)
- Update port default from `5175` to `3000`

**Refactor:**
- Add npm script: `"screenshots": "start-server-and-test 'next start -p 4173' http://127.0.0.1:4173 'node scripts/capture-dashboard.mjs http://localhost:4173'"`
- Ensure all captures are deterministic (fixed dates, seeded data)

---

## Acceptance Criteria

- [ ] Dashboard renders without horizontal overflow at 390px, 768px, 1024px, 1440px
- [ ] Mobile hamburger nav opens/closes with animation
- [ ] All interactive elements meet 44px minimum touch target on mobile
- [ ] KPI strip scrolls horizontally on mobile with snap points
- [ ] 20+ new mobile screenshots in `screenshots/`
- [ ] Login and chat pages included in captures
- [ ] All existing tests pass + 15+ new tests
- [ ] `next build` succeeds
- [ ] Lighthouse mobile Performance ≥ 90
