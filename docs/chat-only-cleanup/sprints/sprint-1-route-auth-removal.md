# Sprint 1: Route And Auth Removal

## Status

Implemented

## Goal

Remove login/auth routing and make `/chat` accessible in guest mode.

## Scope

- Move active routes to `app/(chat)`.
- Delete old protected/login route files.
- Remove NextAuth providers and auth context.
- Wrap the app in `ProfileProvider userId="guest"`.

## Acceptance Criteria

- `/chat` renders without session requests.
- `/login`, `/dashboard`, `/account`, and `/edit-profile` are not active routes.
- Active source no longer imports `next-auth` or `AuthContext`.

## Verification

Use `rg "next-auth|AuthContext|SessionProvider" app src` and run route/component tests.
