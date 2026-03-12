# Sprint 5 — Tooling, QA & Screenshot Automation

> **Points:** 4 (was 8, but 5.1 & 5.2 already completed) · **Theme:** Final quality pass, visual regression, documentation  
> **Depends on:** Sprints 2 & 4 (responsive + polish complete)

---

## Goals

1. Update capture script for all pages + mobile viewports
2. Add npm script for one-command screenshot generation
3. Lighthouse audit on all pages — maintain ≥ 95/100/100/100
4. Cross-browser smoke test (Chrome, Firefox)
5. Final documentation and README update

---

## Stories

### 5.1 — Screenshot Script Already Done (0 pts — completed pre-sprint)

`scripts/capture-all.mjs` is already implemented and uses a hybrid approach:

1. **Public pages** (landing, login) → captured via **CLI AI Toolkit** (`node ../cli_ai_toolkit/bin/ai.js screenshot`)
2. **Auth-protected pages** (intake, dashboard, chat) → captured via **Puppeteer** with seeded localStorage

Both viewports (desktop 1400×900 @2x and mobile 390×844 @3x) are covered.
25 total screenshots are produced including 13 per-section dashboard captures.

Remaining work:
- Add `--wait-for` selectors for new skeleton/animation components
- Add additional section captures for any new dashboard sections added in Sprint 3

---

### 5.2 — NPM Script Already Done (0 pts — completed pre-sprint)

`package.json` already contains:
```json
"screenshots": "start-server-and-test \"next start -p 4173\" ... \"node scripts/capture-all.mjs http://localhost:4173\""
```

And `build-and-run.sh` calls `capture-all.mjs` directly.

---

### 5.3 — Lighthouse Full-Site Audit (2 pts)

**Red tests:**
- Lighthouse scores ≥ 95 on `/` (landing)
- Lighthouse scores ≥ 90 on `/dashboard` (heavy charts)
- Lighthouse scores ≥ 95 on `/login`
- No accessibility violations above "minor" severity
- Performance budget: LCP < 2.5s, CLS < 0.1, FID < 100ms

**Green implementation:**
- Add Lighthouse scripts for all routes:
  - `lighthouse:landing` — audits `/`
  - `lighthouse:login` — audits `/login`
  - `lighthouse:all` — runs all Lighthouse audits sequentially
- Save reports as `lighthouse-{page}-report.html`

**Refactor:**
- Fix any regressions found during audit
- Optimise any images or fonts flagged by Lighthouse

---

### 5.4 — Visual Regression Baseline (1 pt)

**Red tests:**
- `screenshots/baseline/` directory exists with reference PNGs
- A simple Node script compares current vs baseline using pixel diff
- Diff script outputs pass/fail per screenshot with % pixel difference
- Threshold: < 1% pixel difference = pass

**Green implementation:**
- Add `pixelmatch` to devDependencies (lightweight, no native deps)
- Create `scripts/visual-diff.mjs`:
  - Reads `screenshots/baseline/*.png` and `screenshots/*.png`
  - Runs pixelmatch on each pair
  - Outputs diff images to `screenshots/diff/`
  - Exits with non-zero code if any screenshot exceeds 1% diff
- Leverage existing `scripts/capture-all.mjs` (CLI AI Toolkit + Puppeteer hybrid) to generate the "current" set

**Refactor:**
- Copy current screenshots to `screenshots/baseline/` as initial reference
- Add to CI pipeline (when available)

---

### 5.5 — Documentation Update (1 pt)

**Red tests:** (manual review)
- README includes "Screenshots" section with sample images
- README documents all npm scripts including new ones
- `docs/ui-improvement/` contains all 5 sprint docs + overview
- Capture script README documentation explains CLI arguments

**Green implementation:**
- Update README.md:
  - Add "Screenshots" section referencing `screenshots/` directory
  - Document new scripts: `screenshots`, `lighthouse:all`, `build-and-run.sh`
  - Add architecture diagram showing component tree
- Add script usage docs to top of `capture-all.mjs`

**Refactor:**
- Ensure no stale references to Vite, Express, or old port numbers

---

## Acceptance Criteria

- [ ] `npm run screenshots` generates ~25 PNGs (5 pages × 2 viewports + section shots)
- [ ] All Lighthouse audits ≥ 95/100/100/100 (dashboard ≥ 90 performance)
- [ ] Visual diff baseline established in `screenshots/baseline/`
- [ ] README fully updated with new scripts and architecture
- [ ] All 200+ tests pass
- [ ] `next build` succeeds
- [ ] No console errors or warnings in production build

---

## Final Totals (all 5 sprints)

| Sprint | Points | New Tests (est.) | New Components |
|---|---|---|---|
| Sprint 1: Architecture & Skeletons | 13 | ~20 | ~16 files |
| Sprint 2: Responsive Overhaul | 13 | ~15 | ~3 files |
| Sprint 3: Data Realism | 13 | ~20 | ~4 files + lib updates |
| Sprint 4: Visual Polish | 11 | ~15 | ~3 files |
| Sprint 5: QA & Automation | 8 | ~5 | ~2 scripts |
| **Total** | **58** | **~75** | **~28 files** |

Estimated final test count: **245+ tests** (168 existing + ~75 new)
