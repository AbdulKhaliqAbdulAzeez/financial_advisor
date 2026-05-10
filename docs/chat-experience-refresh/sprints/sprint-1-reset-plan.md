# Sprint 1 — Reset Plan Flow

**Status:** Implemented  
**Goal:** Add a reliable reset action that clears the saved plan and restarts intake.

## Scope
- Add a reset action to the chat hero.
- Confirm destructive reset before clearing profile state.
- Restore the `/intake` route so reset lands in the actual intake flow.

## Tasks
1. Read `clearProfile` from `ProfileContext` in `PostIntakeChat`.
2. Add reset confirmation state and modal.
3. Implement `handleResetPlan()` to clear profile, clear prefill state, reset local chat state, and route to `/intake`.
4. Restore `app/(protected)/intake/page.tsx` to render `IntakeClient`.

## Acceptance Criteria
- Clicking **Reset Plan** opens confirmation.
- Cancel keeps current chat and profile untouched.
- Confirm clears profile state and routes to `/intake`.
- `/intake` renders the planning intake instead of redirecting back to chat.

## Verification
```bash
npm run build
npx vitest run src/components
```

