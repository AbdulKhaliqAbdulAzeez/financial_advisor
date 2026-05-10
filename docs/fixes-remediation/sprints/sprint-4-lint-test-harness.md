# Sprint 4 — Lint & Test Harness Cleanup

**Status:** Proposed  
**Goal:** Resolve lint failures and test-environment problems after the core product flow is stable.

## Scope

- Fix React hook/compiler lint errors.
- Remove unused imports and unused values.
- Replace `any` types with narrow types.
- Fix test harness issues around `localStorage`, NextAuth session fetching, and React `act(...)` noise.

## Tasks

1. Update `vitest.setup.ts` with a complete storage mock if jsdom storage is unavailable.
2. Mock NextAuth session fetches in setup or provider tests to avoid `ClientFetchError` noise.
3. Fix `AdvisorFAB.tsx` stale callback ordering and dependencies.
4. Fix hook dependency and memoization issues in `useDashboardLiveData.ts`.
5. Move render-time `Date.now()` usage in `MarketBanner.tsx` into a stable state/effect pattern.
6. Address `react-hooks/set-state-in-effect` reports in the dashboard, onboarding, auth, and media query hooks.
7. Remove unused imports/values and convert stable `let` bindings to `const`.
8. Replace explicit `any` in server tools and tests with targeted response types.

## Acceptance Criteria

- `npm run lint` passes.
- Onboarding tour tests no longer fail because of missing `localStorage.clear`.
- Provider tests no longer emit auth session fetch errors.
- React hook/compiler fixes preserve existing UI behavior.

## Verification

```bash
npm run lint
npm test -- src/components/dashboard/__tests__/sprint4.test.tsx
npm test -- __tests__/sprint2/providers-and-context.test.tsx
```

## Out Of Scope

- Large component rewrites.
- Cosmetic dashboard redesign.

