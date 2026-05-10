# Sprint 3: Source Cleanup

## Status

Implemented

## Goal

Delete old page surfaces while preserving chat visualization primitives.

## Scope

- Remove landing, login, dashboard, account, edit-profile, and auth source.
- Preserve chart primitives required by `ChatVisualization`.
- Remove dashboard barrel exports and shell/view components.

## Acceptance Criteria

- Removed page trees have no active imports.
- Chat visualizations still render.
- Only chat-required chart primitives remain from the old dashboard visual system.

## Verification

Use cleanup guard tests and source searches for removed imports/routes.
