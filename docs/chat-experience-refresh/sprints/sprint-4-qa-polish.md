# Sprint 4 — QA, Tests & Polish

**Status:** Implemented  
**Goal:** Verify reset, hero rendering, quick replies, and build safety.

## Scope
- Add focused unit tests for quick replies and chat interactions.
- Verify build and lint.
- Document known full-suite baseline failures separately from this feature.

## Tasks
1. Add API tests for quick reply inference.
2. Extend `MessageBubble` tests for quick reply rendering/click behavior.
3. Add `PostIntakeChat` tests for hero rendering, focus action, reset modal, and suggested-question user bubble rendering.
4. Run focused tests, build, and lint.

## Acceptance Criteria
- Focused tests pass.
- Build passes.
- Lint passes.
- Full test suite only fails for known unrelated route/metadata baseline failures, if any remain.

## Verification
```bash
npm run lint
npm run build
npx vitest run src/components/chat app/api/chat
```

