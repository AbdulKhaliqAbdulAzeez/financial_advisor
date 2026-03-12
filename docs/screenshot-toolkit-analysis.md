# Screenshot CLI Toolkit — Analysis

> Generated after Sprint 5 completion. Covers the **CLI AI Toolkit** (sibling project)
> and how it integrates with Wealthwise AI for automated screenshot capture.

---

## Primary Tool: CLI AI Toolkit

| | |
|---|---|
| **Location** | `../cli_ai_toolkit/` (sibling directory) |
| **Entry point** | `node bin/ai.js screenshot <url> [options]` |
| **Engine** | Puppeteer 24.37.2 via `ScreenshotService` |
| **Architecture** | SOLID — Commander.js CLI → DI container → ScreenshotService |
| **Output format** | PNG / JPEG / WebP with JSON metadata sidecar |

### Screenshot Command Options

```
ai screenshot <url>
  -W, --width <px>          Viewport width (default: 1280)
  -H, --height <px>         Viewport height (default: 800)
  --full-page / --no-full-page  Full page or viewport only (default: full)
  -f, --format <fmt>        png, jpeg, webp (default: png)
  -q, --quality <n>         1-100 for jpeg/webp (default: 90)
  --omit-background         Transparent background (png/webp)
  --wait-for <selector>     Wait for a CSS selector before capture
  --delay <ms>              Delay before capture (default: 0)
  --device-scale <n>        HiDPI scale factor (default: 1)
  -o, --output <dir>        Output directory (default: images/)
  --json                    Machine-readable JSON output
  --quiet                   Suppress logs
```

### Other Commands Available

| Command | Purpose |
|---|---|
| `web-search <query>` | Web search via OpenAI, saves to `references/` |
| `gemini <prompt>` | Gemini AI prompts, saves to `references/ai_feedback/` |
| `image-generate <prompt>` | OpenAI image generation, saves to `images/` |
| `config` | Show resolved environment status |

---

## Integration: `scripts/capture-all.mjs`

Our capture script uses a **hybrid approach**:

1. **Public pages** (landing, login) → captured via **CLI AI Toolkit** `screenshot` command
2. **Auth-protected pages** (intake, dashboard, chat) → captured via **Puppeteer directly**
   (because we need to seed `localStorage` with fake auth + profile before navigation)

### How It Works

```
capture-all.mjs
  ├── Detects CLI AI Toolkit at ../cli_ai_toolkit/
  ├── For each viewport (desktop 1400×900 @2x, mobile 390×844 @3x):
  │   ├── CLI Toolkit: landing full, landing hero, login
  │   │   └── Renames timestamp-based filenames to semantic names
  │   └── Puppeteer (seeded auth):
  │       ├── intake-full-{viewport}.png
  │       ├── dashboard-full-{viewport}.png
  │       │   └── 13 per-section screenshots (desktop only)
  │       └── chat-full-{viewport}.png
  └── Falls back to 100% Puppeteer if CLI Toolkit not found
```

### Output (25 screenshots)

| Category | Desktop | Mobile |
|---|---|---|
| Landing (full page) | `landing-full-desktop.png` | `landing-full-mobile.png` |
| Landing (hero viewport) | `landing-hero-desktop.png` | `landing-hero-mobile.png` |
| Login | `login-desktop.png` | `login-mobile.png` |
| Intake chat | `intake-full-desktop.png` | `intake-full-mobile.png` |
| Dashboard (full page) | `dashboard-full-desktop.png` | `dashboard-full-mobile.png` |
| AI Advisor chat | `chat-full-desktop.png` | `chat-full-mobile.png` |
| Dashboard sections (×13) | `0--live-market-pulse-desktop.png` through `12--have-a-what-if-question--desktop.png` | — |

---

## NPM Scripts

| Script | What It Does |
|---|---|
| `npm run screenshots` | `start-server-and-test` → builds, starts prod on :4173, runs `capture-all.mjs` |
| `npm run lighthouse` | Lighthouse audit on `/` |
| `npm run lighthouse:dashboard` | Lighthouse audit on `/dashboard` |

---

## Existing Auxiliary Tools (in devDependencies)

| Package | Version | Role |
|---|---|---|
| **puppeteer** | 24.37.5 | Used directly for auth-seeded pages in `capture-all.mjs` |
| **lighthouse** | 13.0.3 | Performance/Accessibility/SEO audits |
| **start-server-and-test** | 2.1.5 | Server lifecycle automation for `npm run screenshots` and `npm run lighthouse` |

---

## Recommendations for UI Sprints

1. **Use CLI Toolkit `--wait-for`** for new components (skeleton loaders, animations)
2. **Add `--format webp`** option to reduce screenshot size for documentation
3. **Consider `gemini` command** to get AI feedback on screenshot images during QA
4. **Use `--device-scale 1`** for CI (faster) and `--device-scale 2`+ for docs (sharper)
5. **Use `--json` mode** in CI pipelines for machine-parseable capture results
