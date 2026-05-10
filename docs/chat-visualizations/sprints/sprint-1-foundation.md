# Sprint 1 — Foundation & Type Integration

**Status:** Proposed  
**Goal:** Establish the data contracts and component scaffold for rendering visualizations in chat.

## Scope
- Define the `visualization` metadata structure in the core types.
- Update the messaging components to recognize and space for charts.
- Create the core dispatcher component for visualizations.

## Tasks
1. **Update `src/lib/types.ts`**: Add `visualization` field to `ChatMessage` with support for `type` (health-score, net-worth, etc.).
2. **Scaffold `src/components/chat/ChatVisualization.tsx`**: Create the dispatcher component that consumes `ProfileContext` and `buildDashboardProjectionModel`.
3. **Update `src/components/chat/MessageBubble.tsx`**: 
    - Inject `<ChatVisualization />` into the bubble flow.
    - Add conditional padding/margins to ensure charts look "native" to the bubble.
4. **Style Foundation**: Create `src/components/chat/ChatVisualization.css` for standardized chart containers within chat (backgrounds, borders, max-widths).

## Acceptance Criteria
- `ChatMessage` type correctly includes visualization metadata.
- `MessageBubble` renders a placeholder div when `message.visualization` is present.
- `ChatVisualization` successfully calculates the `DashboardProjectionModel` from the current profile.

## Verification
```bash
# Verify type safety
npm run build --no-emit
# Run existing chat tests to ensure no regressions
npm test src/components/chat
```
