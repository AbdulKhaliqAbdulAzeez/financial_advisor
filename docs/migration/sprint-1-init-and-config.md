# Sprint 1 — Next.js Initialisation & Configuration

**Sprint Duration:** 1 week  
**Story Points:** 8  
**Priority:** P0 — Foundation (all subsequent sprints depend on this)

---

## Sprint Goal

Stand up a parallel Next.js 15 (App Router) project skeleton **inside the existing repo**, migrate all configuration (TypeScript, ESLint, environment variables, static assets), and verify that a bare "Hello World" page builds and runs at every route path that currently exists.

---

## Technical Tasks

### 1. Install Next.js & Remove Vite Tooling

- [ ] `npm install next@latest`
- [ ] `npm uninstall vite @vitejs/plugin-react eslint-plugin-react-refresh`
- [ ] `npm uninstall concurrently start-server-and-test` (dev-only orchestration tools)
- [ ] `npm uninstall dotenv` (Next.js loads `.env` natively)
- [ ] Delete `vite.config.ts`
- [ ] Delete `index.html` (its metadata moves to `app/layout.tsx`)
- [ ] Delete `src/main.tsx` (Next.js has its own entry point)

### 2. Create the App Router Skeleton

Create the following empty file-system routes (each containing a minimal placeholder component):

```
app/
├── layout.tsx          ← root layout (html, body, metadata, fonts, global CSS)
├── page.tsx            ← Landing (currently "/")
├── not-found.tsx       ← 404 (currently catch-all "*")
├── loading.tsx         ← global Suspense fallback (replaces RouteFallback)
├── login/
│   └── page.tsx        ← LoginPage (currently "/login")
├── intake/
│   └── page.tsx        ← ChatIntake (currently "/intake")
├── dashboard/
│   └── page.tsx        ← Dashboard (currently "/dashboard")
├── chat/
│   └── page.tsx        ← PostIntakeChat (currently "/chat")
└── api/                ← (empty for now — Sprint 4)
```

### 3. Migrate `index.html` → `app/layout.tsx` + `next/font`

Transfer every `<head>` concern from the current `index.html`:

| Current (`index.html`)                     | Next.js Equivalent                                                  |
| ------------------------------------------ | ------------------------------------------------------------------- |
| `<meta charset>`, `<meta viewport>`        | Automatic in Next.js                                                |
| `<title>` + `<meta name="description">`    | `export const metadata: Metadata` in `app/layout.tsx`               |
| Open Graph & Twitter Card meta tags        | Same `metadata` export                                              |
| `<meta name="theme-color">`                | Same `metadata` export                                              |
| `<link rel="icon">` (favicon, webp, apple) | `metadata.icons` object                                             |
| Google Fonts `<link>` + preconnect         | Replace with `next/font/google` (`Inter`, `Space_Grotesk`)          |
| `<noscript>` font fallback                 | Not needed — `next/font` inlines critical CSS                       |
| `<body><div id="root">` + script           | Replaced by `app/layout.tsx` `children` prop                        |

### 4. Migrate Global CSS

- [ ] Copy `src/index.css` → `app/globals.css`
- [ ] Remove the Google Fonts `@import` comment line (handled by `next/font`)
- [ ] Import `./globals.css` in `app/layout.tsx`

### 5. Migrate Static Assets

- [ ] Next.js uses `public/` in the project root — **same location** as current setup. No file moves needed.
- [ ] Verify `logo.png`, `logo-192.webp`, `favicon.ico`, `hero-bg.webp`, `hero-bg.png`, `robots.txt`, `vite.svg` are all present.
- [ ] Delete `public/vite.svg` (no longer relevant).
- [ ] Confirm `og-preview.png` exists or create a placeholder (needed for OG image meta).

### 6. Migrate Environment Variables

| Current (Vite)                          | Next.js Equivalent                      | File         |
| --------------------------------------- | --------------------------------------- | ------------ |
| `VITE_API_BASE`                         | `NEXT_PUBLIC_API_BASE`                  | `.env.local` |
| `import.meta.env.PROD`                  | `process.env.NODE_ENV === 'production'` | inline       |
| `GEMINI_API_KEY`                        | `GEMINI_API_KEY` (server-only, no change) | `.env.local` |
| `ALPHA_VANTAGE_KEY`                     | `ALPHA_VANTAGE_KEY` (server-only)       | `.env.local` |
| `PORT`                                  | Not needed (Next.js manages port)       | —            |
| `ALLOWED_ORIGIN`                        | Handled by Next.js middleware           | `.env.local` |

- [ ] Create/update `.env.local` with the renamed variables.
- [ ] Create `.env.example` documenting all expected variables.
- [ ] Update `src/lib/apiConfig.ts` to read `process.env.NEXT_PUBLIC_API_BASE` and `process.env.NODE_ENV` instead of `import.meta.env.*`.

### 7. Migrate TypeScript Configuration

- [ ] Delete `tsconfig.app.json` and `tsconfig.node.json` (Next.js generates its own).
- [ ] Replace `tsconfig.json` with the minimal Next.js version:

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

### 8. Migrate ESLint Configuration

- [ ] `npm install eslint-config-next`
- [ ] Update `eslint.config.js`: remove `eslint-plugin-react-refresh`, add `eslint-config-next`.
- [ ] Confirm `npm run lint` passes.

### 9. Update `package.json` Scripts

```jsonc
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] Remove `dev:server`, `dev:all`, `server`, `preview`, `lighthouse`, `lighthouse:dashboard` scripts.
- [ ] Keep `test` and `test:watch` (Vitest stays for now; we migrate tests later if needed).

### 10. Verify `next dev` Boots

- [ ] Run `npm run dev` and confirm the app loads at `http://localhost:3000`.
- [ ] Confirm each placeholder route returns its minimal content:
  - `/` → "Landing placeholder"
  - `/login` → "Login placeholder"
  - `/intake` → "Intake placeholder"
  - `/dashboard` → "Dashboard placeholder"
  - `/chat` → "Chat placeholder"
  - `/nonexistent` → custom 404

---

## Dependencies

### Install
| Package | Reason |
|---------|--------|
| `next` | Core framework |
| `eslint-config-next` | Next.js-specific lint rules |

### Remove
| Package | Reason |
|---------|--------|
| `vite` | Replaced by Next.js |
| `@vitejs/plugin-react` | Vite-specific |
| `eslint-plugin-react-refresh` | Vite-specific HMR lint |
| `concurrently` | No need for dual-server orchestration |
| `start-server-and-test` | Lighthouse script helper (can reinstall later) |
| `dotenv` | Next.js loads `.env` natively |

### Keep (unchanged)
| Package | Reason |
|---------|--------|
| `react`, `react-dom` | Core |
| `recharts` | Charts (client-only, unchanged) |
| `@google/genai` | Moves to API routes |
| `vitest`, `jsdom`, `@testing-library/*` | Test tooling |
| `typescript`, `typescript-eslint` | Type checking |

---

## Acceptance Criteria

- [ ] `npm run dev` starts Next.js dev server without errors.
- [ ] `npm run build` produces a production build without errors.
- [ ] All 6 routes (`/`, `/login`, `/intake`, `/dashboard`, `/chat`, `/random-404`) return correct placeholder content.
- [ ] `npm run lint` passes with no errors.
- [ ] `npm test` still passes (79 existing tests, no regressions).
- [ ] All environment variables are documented in `.env.example`.
- [ ] Google Fonts load via `next/font` (no external `<link>` tag in page source).
- [ ] Static assets (`/logo.png`, `/favicon.ico`, `/robots.txt`) are served correctly.
- [ ] No references to `vite`, `import.meta.env`, or `react-router-dom` remain in source code.
- [ ] `index.html`, `src/main.tsx`, and `vite.config.ts` are deleted.
