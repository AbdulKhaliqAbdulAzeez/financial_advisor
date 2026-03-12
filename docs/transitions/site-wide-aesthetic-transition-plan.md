# Site-Wide Aesthetic Transition Plan

**Document:** Wealthwise AI — Resonant Stark Design Migration  
**Status:** Strategic Roadmap  
**Date:** 2026-03-11  
**Author:** Engineering Team

---

## 1. Executive Summary

The `dash-v2/` module has established the **Resonant Stark** design system: a premium dark-mode glassmorphism aesthetic driven by CSS custom properties scoped under `.dash-v2`. This document outlines the strategy to propagate that visual identity to every surface of the application — authentication, settings, static pages, and the homepage — while maintaining backward compatibility and enabling an incremental rollout.

---

## 2. Current State Audit

### 2.1 Design Systems in Play

| System | Scope | Root Selector | Token Prefix |
|---|---|---|---|
| **Chroma-Shift** (V1) | `globals.css`, all legacy routes | `:root` | `--bg-`, `--accent-`, `--text-` |
| **Resonant Stark** (V2) | `dash-v2/` only | `.dash-v2` | `--v2-` |

### 2.2 Routes Requiring Migration

| Route | Component | Current System | Complexity |
|---|---|---|---|
| `/` | `LandingPage.tsx` | Chroma-Shift, emojis, glass-card | **High** — full redesign (Part 4) |
| `/login` | `LoginPage.tsx` | Chroma-Shift, `.auth-*` classes | **Medium** — form + OAuth buttons |
| `/intake` | `ChatIntake.tsx` | Chroma-Shift, `.chat-*` classes | **Medium** — chat bubble re-skin |
| `/chat` | `PostIntakeChat.tsx` | Chroma-Shift, `.chat-*` classes | **Low** — shared chat components |
| `/dashboard` | `Dashboard.tsx` (V1) | Chroma-Shift, `.dash-*` classes | **Deprecated** — replaced by V2 |
| `/dashboard?v2=true` | `DashboardV2Root.tsx` | Resonant Stark | **Complete** |

### 2.3 Shared Components Needing Migration

| Component | Location | Used By | Notes |
|---|---|---|---|
| `MobileNav` | `layout/MobileNav.tsx` | Landing, potential global nav | Re-skin with V2 tokens |
| `HeroGrowthChart` | `HeroGrowthChart.tsx` | Landing hero | Replace with new homepage design |
| `ErrorBoundary` | `ErrorBoundary.tsx` | Global | Minimal — just update surface colours |
| `NotFoundPage` | `NotFoundPage.tsx` | 404 route | Typography + surface alignment |

---

## 3. Token Extraction & Sharing Strategy

### 3.1 Current Architecture (Scoped)

```
src/components/dashboard-v2/tokens.css    ← V2 tokens under .dash-v2
app/globals.css                           ← V1 tokens under :root
```

### 3.2 Target Architecture (Shared)

```
src/styles/
  tokens-base.css        ← Core tokens (colours, type, spacing) on :root
  tokens-v2-override.css ← .dash-v2 scoping for dashboard-specific overrides
  globals.css            ← Legacy compat layer (maps old vars → new)
```

### 3.3 Migration Steps

1. **Extract V2 tokens to `:root` scope** — Move the contents of `tokens.css` custom properties from `.dash-v2 { }` to `:root { }` in a new `tokens-base.css`. All `--v2-*` variables become globally available.

2. **Create a legacy compatibility map** — In `globals.css`, add aliases:
   ```css
   :root {
       --bg-deep:     var(--v2-surface-0);
       --bg-panel:    var(--v2-surface-1);
       --accent:      var(--v2-accent-teal);
       --accent2:     var(--v2-accent-purple);
       --text-primary: var(--v2-text-primary);
       --text-secondary: var(--v2-text-secondary);
       /* ... */
   }
   ```

3. **Import order in `app/layout.tsx`:**
   ```tsx
   import '@/styles/tokens-base.css';
   import '@/styles/globals.css'; // legacy compat
   ```

4. **Keep `.dash-v2` scoping** in `tokens-v2-override.css` for any dashboard-specific tokens that shouldn't leak globally (e.g., `--v2-sidebar-collapsed`).

5. **Verification:** Run all existing tests + visual regression screenshots after each step.

---

## 4. Component Reuse Strategy

### 4.1 GlassCard — Universal Surface Primitive

The `GlassCard` component (`dash-v2/GlassCard.tsx`) is the foundation card for every V2 panel. Migration strategy:

1. **Re-export from a shared location:**
   ```
   src/components/ui/GlassCard.tsx  → re-exports from dashboard-v2/GlassCard
   ```

2. **Apply to login form:** Replace `.auth-card.glass-card` with `<GlassCard>` wrapper.

3. **Apply to chat bubbles:** Use `<GlassCard disableHover>` for AI message containers.

4. **Apply to intake panels:** Wrap each intake section in `<GlassCard>`.

### 4.2 Typography Classes

Create shared utility classes that consume V2 tokens:

```css
/* src/styles/typography.css */
.type-display-lg { font-family: var(--v2-font-display); font-size: var(--v2-text-4xl); line-height: var(--v2-lh-4xl); font-weight: 700; }
.type-display-md { font-family: var(--v2-font-display); font-size: var(--v2-text-3xl); line-height: var(--v2-lh-3xl); font-weight: 600; }
.type-body       { font-family: var(--v2-font-display); font-size: var(--v2-text-base); line-height: var(--v2-lh-base); }
.type-caption    { font-family: var(--v2-font-display); font-size: var(--v2-text-sm); line-height: var(--v2-lh-sm); color: var(--v2-text-secondary); }
.type-mono       { font-family: var(--v2-font-mono); font-size: var(--v2-text-sm); line-height: var(--v2-lh-sm); }
```

### 4.3 AnimatedNumber — Reusable Data Display

`AnimatedNumber.tsx` (spring-based counter) can be used on:
- Login page: user count, feature stats
- Landing page: animated stat counters in the stats bar
- Settings page: account creation date, profile completion

---

## 5. Route-by-Route Migration Plan

### 5.1 `/login` — Authentication Page

**Priority:** Phase 1 (immediate — Part 3 of this epic)

| Task | Detail |
|---|---|
| Wrap in `.dash-v2` scope | Apply `className="dash-v2"` to the auth shell |
| Replace `.auth-card` | Use `<GlassCard>` component |
| Apply V2 input styles | New `.v2-input` class with surface-1 bg, surface-border |
| Add OAuth buttons | Google, GitHub provider buttons with brand colours |
| Remove emojis | Replace eye toggle icons, error icons, CTA text |
| Typography | Use `--v2-font-display`, `--v2-text-*` scale |
| Background | V2 ambient blobs (teal + purple gradients, fixed position) |

### 5.2 `/intake` — Chat Intake

**Priority:** Phase 2

| Task | Detail |
|---|---|
| Message bubbles | Apply V2 surface colours + glass borders |
| Input field | V2 styled input with teal focus ring |
| Quick reply chips | Use V2 accent colours for interactive chips |
| Progress indicator | Replace with V2-token-based step counter |
| Topbar | Unify with V2 Header component (simplified version) |

### 5.3 `/chat` — Post-Intake AI Chat

**Priority:** Phase 2 (shares components with `/intake`)

| Task | Detail |
|---|---|
| Bubble styling | Shared with intake — same migration |
| Tool call cards | Wrap in `<GlassCard>` with V2 accent borders |
| Typing indicator | Re-skin dots with `--v2-accent-teal` |

### 5.4 `/` — Landing Page

**Priority:** Phase 1 (immediate — Part 4 of this epic)

Full redesign documented in separate design spec. Key changes:
- Replace emoji-heavy feature cards with icon-free typographic cards
- Framer Motion entrance animations
- Mesh gradient background (CSS-only, no canvas)
- Grid-based layout with V2 spacing tokens
- Inter + Space Grotesk typography per V2 system

### 5.5 Static Pages (Privacy, Terms, 404)

**Priority:** Phase 3

| Task | Detail |
|---|---|
| Wrap in V2 scope | `className="dash-v2"` on outer shell |
| Typography | Apply `.type-body`, `.type-display-md` classes |
| Surface | V2 surface-0 background, surface-1 content panels |
| Links | `--v2-accent-teal` colour with underline offset |

---

## 6. Implementation Sequence

```
Phase 1 (Current Epic)
  ├── Part 3: OAuth + Login Page redesign
  └── Part 4: Homepage redesign

Phase 2 (Next Sprint)
  ├── Extract tokens to :root scope (tokens-base.css)
  ├── Intake chat re-skin
  └── Post-intake chat re-skin

Phase 3 (Polish)
  ├── Static pages (404, privacy, terms)
  ├── Legacy dashboard removal (drop V1 flag)
  └── Remove globals.css legacy variables
```

---

## 7. Testing Strategy

| Layer | Tool | Scope |
|---|---|---|
| Unit | Vitest + Testing Library | Component render + behaviour |
| Type safety | `tsc --noEmit` | Full project zero-error gate |
| Visual regression | `capture-all.mjs` + `visual-diff.mjs` | Pre/post screenshot comparison |
| AI audit | CLI AI Toolkit + Gemini | Automated visual quality rating |
| Lighthouse | Lighthouse CI scripts | Performance, accessibility, SEO |
| Manual | Browser DevTools | Responsive breakpoints, motion |

---

## 8. Risk Mitigation

| Risk | Mitigation |
|---|---|
| Token collision during migration | Keep `.dash-v2` scoping until Phase 3; use `--v2-` prefix everywhere |
| Legacy route visual regression | Screenshot every route before + after; `pixelmatch` diff |
| Bundle size increase | Tree-shake unused V1 styles in Phase 3 cleanup |
| OAuth provider downtime | Retain email/password as fallback; graceful error states |
| Accessibility regression | Maintain WCAG AA contrast ratios (already validated in V2 tokens); run axe-core |

---

## 9. Success Criteria

- All routes render with Resonant Stark design language
- Zero TypeScript errors across the project
- Lighthouse Performance score remains above 90
- Lighthouse Accessibility score remains above 95
- All existing tests pass (461+ test assertions)
- Visual diff shows intentional changes only
- Gemini AI audit rates each page 7/10 or higher
