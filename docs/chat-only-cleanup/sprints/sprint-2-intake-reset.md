# Sprint 2: Intake And Reset

## Status

Implemented

## Goal

Keep Reset Plan and intake completion working without dashboard routing.

## Scope

- Reset Plan clears profile and routes to `/intake`.
- Intake completion persists the profile and routes to `/chat`.
- Existing draft state remains keyed to the guest user.

## Acceptance Criteria

- Reset confirmation protects against accidental clearing.
- Completing intake lands on `/chat`.
- No active source routes to `/dashboard`.

## Verification

Run component tests and manually complete the intake once.
