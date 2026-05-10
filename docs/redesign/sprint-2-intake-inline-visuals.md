# Sprint 2 — Intake Inline Visuals & Background

**Status:** Completed  
**Goal:** Replace split-panel layout with single-column chat where visual snapshot cards appear inline as AI messages at key milestones.

---

## Problem

The old intake had a split-panel layout:
- Left: Chat
- Right: `<LivePreviewPanel>` — a static panel showing all chart previews at once

**Issues:**
- The right panel showed too much data at once before the user had even answered the relevant questions
- On mobile, users had to switch between "Chat" and "Preview" modes
- The preview panel didn't respond to step-by-step progression — it was always visible

---

## Solution

### Single-column chat
`ChatIntake.css` was updated to:
- Remove the split columns (`intake-layout__chat` and `intake-layout__preview`)
- Center the chat panel with `max-width: 740px`
- Apply `landing-bg-original.png` as the full-page background with a dark overlay

### Inline visual cards
New component `InlineChatCard.tsx` renders one of six card types inside the chat as an AI message:

| Card Type | Trigger Step | Data Required |
|---|---|---|
| `profile_snapshot` | `location_current` / `location_move_intent` | age, city |
| `income_overview` | `career_salary_confirm` / `career_salary_custom` | salary > 0 |
| `budget_overview` | `spending_irregular_costs` | monthly expenses > 0 |
| `debt_payoff` | `lifestyle_debt` | debt > 0 |
| `net_worth_projection` | `investments_risk` | salary > 0 |
| `goal_snapshot` | `short_term_goals` | shortTermGoal ≠ 'none' |

Cards are injected ~300ms after the AI text reply to feel like the AI is "computing" the visual.

### `INLINE_VISUAL_STEPS` map
```typescript
const INLINE_VISUAL_STEPS: Partial<Record<StepId, InlineCardType>> = {
    location_current:         'profile_snapshot',
    location_move_intent:     'profile_snapshot',
    career_salary_confirm:    'income_overview',
    career_salary_custom:     'income_overview',
    spending_irregular_costs: 'budget_overview',
    lifestyle_debt:           'debt_payoff',
    investments_risk:         'net_worth_projection',
    short_term_goals:         'goal_snapshot',
};
```

### Message type extension
`ChatIntake.tsx` uses a discriminated union: `IntakeMessage = ChatMessage | VisualCardMessage`. When rendering, visual card messages use `InlineChatCard` instead of `MessageBubble`.

---

## Files

| File | Change |
|---|---|
| `src/components/ChatIntake.tsx` | Removed split layout + `LivePreviewPanel`; added `INLINE_VISUAL_STEPS` + `pushVisualCard` |
| `src/components/ChatIntake.css` | Single-column layout + background image |
| `src/components/intake/InlineChatCard.tsx` | **New** — 6 card types with mini Recharts |
| `src/components/intake/InlineChatCard.css` | **New** — card styling (glass, teal accents) |
