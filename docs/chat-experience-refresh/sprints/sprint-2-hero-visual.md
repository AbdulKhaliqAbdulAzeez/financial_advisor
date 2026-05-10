# Sprint 2 — Above-The-Fold Hero Visual

**Status:** Implemented  
**Goal:** Replace the compact chat header with a richer visual intro for Wealthwise AI.

## Scope
- Add a local WebP hero image.
- Render a full-width hero band above the chat messages.
- Include product message, capability pills, primary input focus action, and reset action.

## Tasks
1. Reuse `public/landing-bg.png`.
2. Replace `pc-site-header` markup with `pc-hero` markup.
3. Style a responsive image-backed hero with dark overlays.
4. Wire **Ask the advisor** to focus the chat textarea.
5. Wire **Reset Plan** to the reset confirmation modal.

## Acceptance Criteria
- `/chat` first viewport explains Wealthwise AI clearly.
- Hero uses a real bitmap image.
- Chat messages remain visible/reachable below the hero.
- Mobile layout stays readable at 375px width.

## Verification
```bash
npm run lint
npm run build
```
