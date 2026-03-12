# Wealthwise AI — Audit Report (2026-03-11)

## Scope

Codebase audit across client UI, API routes, persistence logic, and migration leftovers.

## Severity Legend

- **Critical**: Breaks core functionality or can crash/hang user flow
- **High**: Significant reliability/security issue
- **Medium**: Important correctness/performance issue
- **Low**: Cleanup, stale references, or minor quality issue

---

## Completed Fixes (already applied)

### Critical / High

1. **Intake chat not scrolling** (**Critical**)  
   Root cause: `#main-content` had no fixed height in the app shell chain, preventing `.chat-messages` overflow from activating.  
   **Fix:** Added `#main-content` to full-height rule in `app/globals.css`.

2. **Dev API base misconfigured to old port** (**Critical**)  
   Root cause: default API base pointed to `http://localhost:3001` from pre-Next.js setup.  
   **Fix:** Updated `src/lib/apiConfig.ts` fallback to same-origin (`''`).

3. **Intake flow could freeze on network/AI failure** (**High**)  
   Root cause: Promise chains in `ChatIntake` used `.then()` without `.catch()`.  
   **Fix:** Added catch handlers that reset typing/disabled state and provide graceful fallback messaging.

4. **No rate limiting on tools endpoint** (**High**)  
   Root cause: `/api/tools/[toolName]` had no request throttling.  
   **Fix:** Added IP-based rate limiting and unhandled-error protection.

### Medium

5. **Malformed JSON in chat route returned raw 500** (**Medium**)  
   Root cause: `request.json()` parsing outside try/catch.  
   **Fix:** Added guarded parsing with `400` response on invalid JSON.

6. **Keyboard effect in onboarding reattached each render** (**Medium**)  
   Root cause: missing effect dependency array and callback order risk.  
   **Fix:** Reordered callbacks before effect and added dependencies.

7. **Onboarding spotlight dimmed entire dashboard (no visible cutout)** (**High**)  
   Root cause: `clip-path` polygon hole logic was brittle and rendered as a full-screen mask in real browser conditions.  
   **Fix:** Replaced clip-path mask with a robust spotlight overlay (`box-shadow` cutout), added viewport-clamped popover positioning, and synchronized target rect updates on scroll/resize in `src/components/dashboard/OnboardingTour.tsx` and `app/globals.css`.

8. **Stale migration references (`VITE_API_BASE`)** (**Medium/Low**)  
   Root cause: leftover Vite-era strings in hooks/tests.  
   **Fix:** Updated to `NEXT_PUBLIC_API_BASE` references.

### Low

9. **Dead file cleanup** (**Low**)  
   Removed unused `src/index.css` (legacy Vite stylesheet).

10. **SSR-safe draft loading in intake** (**Critical**)  
   Root cause: intake draft helpers touched `localStorage` without explicit browser guard.  
   **Fix:** Added `typeof window !== 'undefined'` guards in draft load/save/clear helpers in `src/components/ChatIntake.tsx`.

11. **Explicit browser guards in auth/profile persistence** (**High**)  
   Root cause: storage helpers relied on try/catch only.  
   **Fix:** Added `canUseStorage()` guards in `src/contexts/AuthContext.tsx` and `src/hooks/useProfileState.ts`.

12. **Lookup endpoint now rate-limited** (**Medium**)  
   Root cause: `/api/lookup` had no per-IP throttling.  
   **Fix:** Added `checkRateLimit()` in `app/api/lookup/route.ts`.

13. **Stale closure risk in intake AI history** (**Medium**)  
   Root cause: `handleSend` passed stale `messages` closure to AI generation.  
   **Fix:** Introduced `historyForAI` and updated callback dependencies in `src/components/ChatIntake.tsx`.

---

## Remaining Open Items

### 1) Low — Optional follow-up type-hardening

- **Files:** API route/tool typing spots with `any`
- **Issue:** type precision can be improved.
- **Risk:** lower compile-time safety.
- **Planned fix:** refine config/args types where practical.

---

## Execution Plan Status

1. ✅ Fixed remaining **Critical** item.
2. ✅ Fixed **High** browser-guard items.
3. ✅ Applied **Medium** API/runtime fixes.
4. ✅ Ran full validation (`vitest`, `next build`) and updated this report.

---

## Validation Results

- ✅ `npx vitest run` passes (`317/317` tests)
- ✅ `npx next build` succeeds
- ✅ Intake chat scroll bug resolved (height chain fix)
- ✅ API routes now return structured `400` for malformed chat JSON
- ✅ `/api/tools` and `/api/lookup` are rate-limited
