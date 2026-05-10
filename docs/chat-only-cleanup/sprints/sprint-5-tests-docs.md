# Sprint 5: Tests And Documentation

## Status

Implemented

## Goal

Align tests, scripts, and current docs with the chat-only app.

## Scope

- Rewrite route/auth tests for guest chat access.
- Remove dashboard/login metadata expectations.
- Replace Lighthouse scripts with chat/intake audits.
- Update README.

## Acceptance Criteria

- Test suite no longer expects login/dashboard routes.
- README describes `/chat` and `/intake` as the active app surface.
- Lighthouse scripts target chat-only routes.

## Verification

Run `npm run lint`, `npm run build`, and `npm test`.
