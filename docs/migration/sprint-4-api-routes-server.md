# Sprint 4 — Express → Next.js API Routes & Server Migration

**Sprint Duration:** 1.5 weeks  
**Story Points:** 13  
**Priority:** P1 — Backend parity  
**Depends on:** Sprint 3 complete (client pages must be making fetch calls to the API)

---

## Sprint Goal

Replace the standalone Express server (`server/`) with co-located Next.js **Route Handlers** under `app/api/`. Migrate all middleware (CORS, rate limiting, logging), the Gemini AI chat proxy, the BLS lookup endpoint, and the 9-tool registry. After this sprint the `server/` directory is deleted and `npm run dev` serves both UI and API from a single process.

---

## Current Express Architecture

| Method | Path | Handler File | Middleware |
|--------|------|-------------|------------|
| `GET` | `/api/health` | Inline in `server/index.js` | — |
| `GET` | `/api/lookup` | `server/routes/lookup.js` | — |
| `GET` | `/api/tools/:toolName` | `server/routes/tools.js` | — |
| `POST` | `/api/chat` | `server/routes/chat.js` | Rate limit (30/min) |

**Shared modules:**
- `server/tools/index.js` — tool registry (9 tools)
- `server/tools/*.js` — individual tool implementations
- `server/data/taxBrackets.js` — state tax data
- `server/data/occupationMap.js` — BLS SOC code mappings

---

## Technical Tasks

### 1. Create API Route Handlers

#### `app/api/health/route.ts`

- [ ] Export `GET` handler.
- [ ] Return JSON with `{ status: 'ok', gemini: boolean }` (check if `GEMINI_API_KEY` is set).
- [ ] Port from inline handler in `server/index.js` lines 87–91.

#### `app/api/lookup/route.ts`

- [ ] Export `GET` handler.
- [ ] Parse `request.nextUrl.searchParams` for `career`, `city`, `state` query params.
- [ ] Port logic from `server/routes/lookup.js`:
  - BLS salary lookup (SOC code mapping → synthetic percentiles).
  - Housing price estimation.
  - State tax bracket lookup.
- [ ] Import `server/data/occupationMap.js` and `server/data/taxBrackets.js` (move to `src/server/data/` — see task 5).

#### `app/api/tools/[toolName]/route.ts`

- [ ] Export `GET` handler.
- [ ] Read `toolName` from dynamic route params.
- [ ] Parse query string for tool-specific arguments.
- [ ] Port logic from `server/routes/tools.js`:
  - Look up tool in registry.
  - Return 404 for unknown tools.
  - Execute tool, return result or 502 on failure.
- [ ] Import the tool registry (moved to `src/server/tools/` — see task 5).

#### `app/api/chat/route.ts`

- [ ] Export `POST` handler.
- [ ] Parse `request.json()` for `{ messages, profile?, mode? }`.
- [ ] Port logic from `server/routes/chat.js`:
  - Initialise `@google/genai` with `GEMINI_API_KEY`.
  - Use model `gemini-2.5-flash-lite`.
  - Build system prompt based on `mode` (intake vs freeform).
  - Execute up to 3 tool-call rounds.
  - Return `{ reply, toolResults? }` JSON.
- [ ] Guard with rate limiting (see task 3).

### 2. Migrate Server Data & Tool Modules

Move server-only code out of the top-level `server/` directory into a Next.js-compatible location:

```
src/server/              ← new directory for server-only code
├── data/
│   ├── taxBrackets.ts   ← convert from .js → .ts
│   └── occupationMap.ts ← convert from .js → .ts
├── tools/
│   ├── index.ts         ← tool registry
│   ├── marketData.ts
│   ├── marketNews.ts
│   ├── housingPrices.ts
│   ├── taxCalculator.ts
│   ├── mortgageRates.ts
│   ├── insuranceQuotes.ts
│   ├── jobMarketData.ts
│   ├── rentVsBuy.ts
│   └── financialEducation.ts
└── lib/
    └── gemini.ts        ← Gemini client initialisation (server-only)
```

- [ ] Convert all `.js` files to `.ts` with proper type annotations.
- [ ] Ensure **none** of these files have `"use client"` — they are server-only.
- [ ] Verify that `@google/genai` is only imported in server code (not leaked to client bundle).

### 3. Implement Rate Limiting for the Chat Route

The current Express app uses `express-rate-limit` (30 req/min per IP on `/api/chat`).

**Options for Next.js:**

| Approach | Pros | Cons |
|----------|------|------|
| **`next-rate-limit`** (npm) | Drop-in for Route Handlers | Extra dependency |
| **Upstash `@upstash/ratelimit`** | Edge-compatible, Redis-backed | Requires Upstash account |
| **Custom in-memory Map** | Zero dependencies | Doesn't scale past single process |

- [ ] Implement a simple in-memory rate limiter in `src/server/lib/rateLimit.ts` (matches current Express behaviour).
- [ ] Apply it at the top of `app/api/chat/route.ts` via a check on the request IP (`request.headers.get('x-forwarded-for')` or `request.ip`).
- [ ] Return `429 Too Many Requests` with `Retry-After` header when limit is exceeded.

### 4. Handle CORS

Next.js API routes don't need CORS when the client and API share the same origin (which they do in this architecture). However:

- [ ] If external clients may call the API, add CORS headers in `middleware.ts` for `/api/*` routes.
- [ ] For same-origin only: remove CORS entirely (simpler).
- [ ] Remove `cors` npm package.

### 5. Implement Request Logging (Optional)

The current Express server logs `method path status duration` for every `/api/*` request.

- [ ] Create `src/server/lib/logger.ts` with a wrapper function:

```ts
export function withLogging(handler: NextRouteHandler): NextRouteHandler {
  return async (request, context) => {
    const start = Date.now();
    const response = await handler(request, context);
    console.log(`[API] ${request.method} ${request.nextUrl.pathname} ${response.status} ${Date.now() - start}ms`);
    return response;
  };
}
```

- [ ] Apply to each API route handler.

### 6. Update Client-Side API Calls

After the Express server is removed, the API is served from the same origin. This simplifies `apiConfig.ts`:

- [ ] If `NEXT_PUBLIC_API_BASE` is empty/unset, default to `''` (same origin) — **this is already the current behaviour**.
- [ ] Verify that all `fetch('/api/...')` calls work correctly in both dev and production.

### 7. Migrate Server Tests

Current server tests:
- `server/__tests__/lookup.test.js` (8 tests) — uses `supertest` against Express.
- `server/__tests__/tools.test.js` (4 tests) — uses `supertest` against Express.

**Options:**
| Approach | Effort | Quality |
|----------|--------|---------|
| **Rewrite with `next/test` (experimental)** | High | Best integration |
| **Unit-test the handler functions directly** | Medium | Good — test logic, not HTTP |
| **Use `node --test` or Vitest + fetch** | Low | Tests the running server |

- [ ] Recommended: Extract handler logic into testable functions, unit-test with Vitest.
- [ ] Create `src/server/__tests__/lookup.test.ts` — port existing 8 tests.
- [ ] Create `src/server/__tests__/tools.test.ts` — port existing 4 tests.
- [ ] Delete `server/__tests__/`.

### 8. Delete the Express Server

- [ ] Delete the entire `server/` directory.
- [ ] `npm uninstall express cors express-rate-limit` (and `@types/express`, `@types/cors` if they exist).
- [ ] `npm uninstall supertest @types/supertest` (test helper for Express — replaced by Vitest direct testing).
- [ ] Remove `server`, `dev:server`, `dev:all` scripts from `package.json`.
- [ ] Delete `start.sh`.

### 9. Environment Variable Audit

- [ ] `GEMINI_API_KEY` — used in `app/api/chat/route.ts` and `app/api/health/route.ts`. Server-only (no `NEXT_PUBLIC_` prefix). ✅
- [ ] `ALPHA_VANTAGE_KEY` — used in `src/server/tools/marketData.ts` and `marketNews.ts`. Server-only. ✅
- [ ] `PORT` — no longer needed (Next.js manages its port). Remove from `.env.example`.
- [ ] `ALLOWED_ORIGIN` — no longer needed if API is same-origin. Remove or keep for edge cases.
- [ ] Update `.env.example` with final variable list.

---

## Dependencies

### Install
| Package | Reason |
|---------|--------|
| *(none)* | — |

### Remove
| Package | Reason |
|---------|--------|
| `express` | Replaced by Next.js Route Handlers |
| `cors` | Not needed (same-origin) |
| `express-rate-limit` | Replaced by custom in-memory limiter |
| `@types/express` | No longer needed |
| `@types/cors` | No longer needed |
| `supertest` | Express test utility — replaced by Vitest |
| `@types/supertest` | No longer needed |

### Keep
| Package | Reason |
|---------|--------|
| `@google/genai` | Used in `app/api/chat/route.ts` (server-only) |

---

## Acceptance Criteria

- [ ] `GET /api/health` returns `{ status: 'ok', gemini: true/false }`.
- [ ] `GET /api/lookup?career=Software+Engineering&city=Austin&state=TX` returns salary + housing + tax data.
- [ ] `GET /api/tools/get_market_data?symbol=AAPL` returns market data (or graceful error).
- [ ] `GET /api/tools/unknown_tool` returns 404.
- [ ] `POST /api/chat` with valid messages returns an AI response.
- [ ] Rate limit on `/api/chat` returns 429 after 30 requests in 1 minute.
- [ ] Dashboard live data (market, salary) loads successfully from the new API routes.
- [ ] Post-intake AI chat sends and receives messages through the new API routes.
- [ ] All migrated server tests pass (12+ tests).
- [ ] `npm run build` succeeds.
- [ ] The `server/` directory is deleted.
- [ ] No `express`, `cors`, or `supertest` imports remain in the codebase.
- [ ] `start.sh` is deleted.
- [ ] Only one dev command is needed: `npm run dev`.
