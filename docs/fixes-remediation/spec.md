# Audit Fixes Remediation Spec

**Date:** 2026-05-05  
**Source Audit:** [Project Fixes Audit — 2026-05-05](../audit/fixes-audit-2026-05-05.md)  
**Status:** Proposed  
**Goal:** Return the project to a stable, buildable, testable state with code, tests, and documentation aligned around one intended product flow.

## Problem Statement

The current project has drift between implementation, tests, and documentation. The most serious issues are:

- Production build fails because `next/font/google` fetches fonts at build time.
- Screenshot tooling contains invalid JavaScript.
- Lint fails with React hook/compiler errors and TypeScript cleanup issues.
- Tests fail in routing, landing/chat expectations, onboarding storage setup, visual baselines, and the intake step graph.
- Product routing is ambiguous: parts of the code describe a chat-first guest flow, while tests and docs still expect protected dashboard/chat routes and a landing page.

## Non-Goals

- Redesigning the dashboard UI beyond what is required to restore validation.
- Rewriting financial calculation logic unless needed for failing tests.
- Adding new product features outside the audited fix list.
- Reverting unrelated uncommitted user changes.

## Success Criteria

The remediation is complete when these commands pass from the project root:

```bash
npm run lint
npm test
npm run build
node --check scripts/capture-dashboard-playwright.mjs
```

Additional success criteria:

- README route, port, font, and screenshot documentation matches the final implementation.
- Route behavior is intentional and consistently represented in app code, tests, and docs.
- Intake step tests either pass against restored handlers or are intentionally updated to reflect a confirmed new intake flow.
- Screenshot baselines are regenerated or tests are adjusted to match the chosen baseline policy.

## Architecture Decisions To Confirm First

### Root Route

Choose one:

- **Landing-first:** `/` renders the marketing/landing page with metadata and static hero content.
- **Chat-first:** `/` starts the intake/chat experience directly, and landing-page tests/docs are updated.

Recommended: **Landing-first** if preserving existing sprint tests is the priority. **Chat-first** if the redesign in `docs/redesign/overview.md` is the current product source of truth.

### Chat Route

Choose one:

- **Advisor route:** `/chat` renders `PostIntakeChat` or `ChatClient`.
- **Dashboard-only advisor:** `/chat` redirects to `/dashboard`, where the advisor lives in `ChatDrawer`.
- **Intake route:** `/chat` renders `ChatIntake`.

Recommended: **Dashboard-only advisor** if following the redesign docs. Update stale tests accordingly.

### Protected Routes

Choose one:

- **Strict protection:** unauthenticated users redirect to `/login`.
- **Guest mode:** protected route group allows `guest` profiles.

Recommended: Keep **strict protection** for dashboard/account/profile if auth is part of the project rubric; otherwise rename or document the guest-mode behavior clearly.

## Workstreams

| Workstream | Purpose | Primary Files |
|---|---|---|
| Build & Tooling | Restore deterministic build and valid scripts | `app/layout.tsx`, `scripts/capture-dashboard-playwright.mjs`, `package.json` |
| Product Flow Alignment | Resolve route/auth/landing/chat drift | `app/page.tsx`, `app/(protected)/layout.tsx`, `app/(protected)/chat/page.tsx`, tests |
| Intake Graph | Restore or update step handlers and routing | `src/lib/steps.ts`, `src/lib/__tests__/steps.test.ts` |
| Test Harness | Fix localStorage/session mocks and noisy providers | `vitest.setup.ts`, provider tests |
| Lint Cleanup | Address hook/compiler, unused, and typing failures | files listed in audit |
| Visual QA | Restore screenshot baseline policy | `screenshots/baseline/`, `scripts/`, README |

## Sprint Plan

| Sprint | Title | Outcome |
|---|---|---|
| [Sprint 1](sprints/sprint-1-build-tooling.md) | Build & Tooling Stabilization | Build blockers and script syntax errors removed |
| [Sprint 2](sprints/sprint-2-product-flow.md) | Product Flow Alignment | Routes, auth behavior, docs, and route tests agree |
| [Sprint 3](sprints/sprint-3-intake-graph.md) | Intake Step Graph Repair | Intake parser/routing tests pass or are intentionally revised |
| [Sprint 4](sprints/sprint-4-lint-test-harness.md) | Lint & Test Harness Cleanup | Lint errors and harness-level test failures are resolved |
| [Sprint 5](sprints/sprint-5-visual-qa-docs.md) | Visual QA & Documentation | Screenshot baselines and docs match stable implementation |

## Risk Register

| Risk | Impact | Mitigation |
|---|---:|---|
| Route decisions conflict with current redesign direction | High | Confirm route/auth decisions before coding Sprint 2 |
| Intake tests encode outdated product behavior | High | Review `docs/audit/intake-question-expansion-2026-03-11.md` and current UI before restoring handlers |
| Font self-hosting introduces missing asset paths | Medium | Add assets and verify with production build |
| Screenshot baselines are too large for repo policy | Medium | Document baseline exclusion and adjust tests if needed |
| React compiler lint fixes change behavior | Medium | Prefer small, behavior-preserving refactors with focused tests |

## Verification Matrix

| Area | Command/Test |
|---|---|
| Syntax | `node --check scripts/capture-dashboard-playwright.mjs` |
| Lint | `npm run lint` |
| Unit/component/API tests | `npm test` |
| Production build | `npm run build` |
| Visual tooling | `npm run screenshots`, `npm run visual-diff` |

