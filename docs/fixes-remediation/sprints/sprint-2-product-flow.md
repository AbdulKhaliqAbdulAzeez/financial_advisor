# Sprint 2 — Product Flow Alignment

**Status:** Proposed  
**Goal:** Make route behavior, auth behavior, tests, and docs agree.

## Scope

- Decide whether `/` is landing-first or chat-first.
- Decide whether `/chat` is an advisor route, a dashboard redirect, or an intake route.
- Decide whether the `(protected)` route group should enforce authentication or support guest mode.
- Update route tests and page implementations to match those decisions.

## Tasks

1. Confirm the source of truth between `docs/redesign/overview.md`, current app code, and failing sprint tests.
2. Update `app/page.tsx` and its metadata to match the chosen root route behavior.
3. Update `app/(protected)/chat/page.tsx` to match the chosen chat/advisor behavior.
4. Update `app/(protected)/layout.tsx`, `auth.ts`, and `proxy.ts` to match the chosen auth policy.
5. Update stale route tests rather than preserving contradictory expectations.
6. Update README route descriptions and screenshots section if route behavior changes.

## Acceptance Criteria

- Route behavior is documented in one clear flow.
- `__tests__/sprint2/route-protection.test.tsx` passes or is intentionally updated for guest mode.
- `__tests__/sprint3/page-simplification.test.ts` passes or is intentionally updated for the final `/chat` behavior.
- `__tests__/sprint5/metadata.test.ts` passes for route metadata.
- `__tests__/sprint5/ssr-and-fonts.test.ts` expectations match the final root page.

## Verification

```bash
npm test -- __tests__/sprint2/route-protection.test.tsx
npm test -- __tests__/sprint3/page-simplification.test.ts
npm test -- __tests__/sprint5/metadata.test.ts
npm test -- __tests__/sprint5/ssr-and-fonts.test.ts
```

## Decision Log Template

Record final decisions here before implementation:

- `/` behavior:
- `/chat` behavior:
- Protected route policy:
- Tests updated or implementation restored:

