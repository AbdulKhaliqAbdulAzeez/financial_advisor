# Sprint 2 — Component Porting & Optimization

**Status:** Proposed  
**Goal:** Adapt existing Dashboard V2 components for the chat interface.

## Scope
- Port key visualizations (Health Score, Net Worth, Sankey, FIRE).
- Optimize layouts for narrow chat bubbles.
- Ensure all charts reflect live profile data.

## Tasks
1. **Health Score Integration**: Map `health-score` type to the `HealthScore` component. Adjust SVG scaling for chat bubbles.
2. **Net Worth Hero**: Map `net-worth` type. Create a "compact" version of `NetWorthHero` that removes heavy ambient gradients but keeps the projection number.
3. **Cash Flow Sankey**: Map `cash-flow` type. Fix labels that might overlap in narrow containers.
4. **FIRE & Budget**: Integrate `FIREGauge` and `RadialBudget`.
5. **Timeline Integration**: Map `timeline` type to `HorizontalTimeline`.

## Acceptance Criteria
- All 5+ visualization types render real data in the `ChatVisualization` dispatcher.
- Charts do not overflow the chat bubble on a 375px (mobile) viewport.
- Clicking tooltips/hover states within the chat bubble works as expected.

## Verification
- Manual visual inspection on mobile and desktop viewports.
- Verify `ChatVisualization` correctly handles missing profile data (fallback/loading states).
