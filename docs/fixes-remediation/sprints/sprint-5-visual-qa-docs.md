# Sprint 5 — Visual QA & Documentation

**Status:** Proposed  
**Goal:** Restore visual regression tooling and documentation after code behavior is stable.

## Scope

- Regenerate screenshot baselines or update tests to reflect an intentional no-baseline policy.
- Verify screenshot and visual-diff scripts work after Sprint 1 repairs.
- Update README and docs so setup, routes, screenshots, and validation commands are accurate.

## Tasks

1. Decide whether `screenshots/baseline/` should be committed.
2. If baselines are committed, run screenshot generation and commit at least the expected baseline PNG set.
3. If baselines are not committed, update tooling tests to validate script behavior without requiring checked-in PNGs.
4. Run visual-diff tooling against the chosen baseline policy.
5. Update README screenshots, route descriptions, font notes, and validation commands.
6. Add a final remediation summary doc if substantial route/product decisions were made.

## Acceptance Criteria

- `__tests__/sprint5-qa/tooling-qa.test.ts` passes.
- Screenshot tooling has a documented baseline policy.
- README matches the final implementation.
- Final full validation passes.

## Verification

```bash
npm test -- __tests__/sprint5-qa/tooling-qa.test.ts
npm run screenshots
npm run visual-diff
npm run lint
npm test
npm run build
```

## Notes

Run this sprint last. Screenshot baselines are only useful after route, layout, and build behavior have stopped moving.

