# Sprint 1 — Build & Tooling Stabilization

**Status:** Proposed  
**Goal:** Remove blockers that prevent basic validation from running cleanly.

## Scope

- Repair invalid JavaScript in `scripts/capture-dashboard-playwright.mjs`.
- Remove the duplicate `screenshot:dashboard` key in `package.json`.
- Make production builds deterministic by removing build-time Google Fonts fetching.
- Fix README port mismatch if the dev server remains on `3002`.

## Tasks

1. Run `node --check scripts/capture-dashboard-playwright.mjs` and repair the truncated or unmatched block.
2. Run `npm run lint` and confirm the screenshot script parse error is gone.
3. Replace `next/font/google` with a self-hosted font strategy, or update the docs if the project intentionally requires network font fetches.
4. Remove one duplicate `screenshot:dashboard` script entry from `package.json`.
5. Align README dev URL with `package.json` scripts.

## Acceptance Criteria

- `node --check scripts/capture-dashboard-playwright.mjs` passes.
- `npm run build` no longer fails because of Google Font network requests.
- `package.json` has no duplicate script keys.
- README points users to the actual dev server port.

## Verification

```bash
node --check scripts/capture-dashboard-playwright.mjs
npm run build
npm run lint
```

## Out Of Scope

- Fixing all lint errors.
- Regenerating screenshot baselines.
- Changing route/auth behavior.

