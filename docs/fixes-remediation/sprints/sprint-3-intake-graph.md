# Sprint 3 — Intake Step Graph Repair

**Status:** Proposed  
**Goal:** Restore confidence in intake parsing and step routing.

## Scope

- Fix or intentionally revise the 69 failing tests in `src/lib/__tests__/steps.test.ts`.
- Reconcile expected step IDs with the current product intake flow.
- Ensure branching paths do not skip required financial profile data.

## Problem Areas

The audit found missing or rerouted handlers for:

- `housing_utilities`
- `housing_move_risk`
- `debt_payments`
- `career_remote`
- `career_industry_volatility`
- `wealth_tax_strategy`
- `wealth_liquidity_pref`
- `wealth_auto_invest`
- `homeownership_goals`
- `safety_net`

## Tasks

1. Compare `src/lib/steps.ts` against `src/lib/__tests__/steps.test.ts`.
2. Categorize each failure as one of:
   - missing handler that should be restored
   - intentionally removed step with stale test
   - renamed step requiring compatibility alias or test update
   - real route regression
3. Restore missing `parse` and `next` handlers where product flow still needs the data.
4. Update tests where the product flow intentionally changed.
5. Run representative path-walk tests for debt, no-debt, family, housing, career risk, and wealth preferences.

## Acceptance Criteria

- `src/lib/__tests__/steps.test.ts` passes.
- Every step reachable from the intake start has a valid handler.
- No expected route points to an undefined step ID.
- Financial fields needed by dashboard projections are still collected or safely defaulted.

## Verification

```bash
npm test -- src/lib/__tests__/steps.test.ts
```

## Notes

Treat this sprint as product-sensitive. Passing tests by deleting coverage is only acceptable if the removed questions are explicitly confirmed as no longer part of the intake.

