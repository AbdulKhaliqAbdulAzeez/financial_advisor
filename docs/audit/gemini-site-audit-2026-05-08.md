# Wealthwise AI — Project Audit (May 8, 2026)

*This audit was generated using Gemini CLI with Playwright MCP. Due to model capacity limits, Gemini 3 Flash Preview was used as a fallback for this analysis.*

## Executive Summary
Wealthwise AI is currently in a "Chat-First" forced state where most primary routes (Home, Login, Dashboard) are short-circuited via redirects to the `/chat` interface. While the chat interface itself is visually polished and functional, the surrounding application architecture is currently fragmented, with significant features like the V2 Dashboard and the premium Landing Page being entirely unreachable through standard navigation.

## Routes Reviewed
| Route | Status | Observation |
|-------|--------|-------------|
| `/` | 🔄 Redirected | Redirects immediately to `/chat` in `app/page.tsx`. |
| `/login` | 🔄 Redirected | `LoginClient.tsx` contains a `useEffect` that forces a redirect to `/chat`. |
| `/chat` | ✅ Active | The primary reachable interface. Renders `PostIntakeChat`. |
| `/intake` | ⚠️ Bypassed | Accessible but redirects to `/chat` if a profile exists (default behavior). |
| `/dashboard` | 🚫 Unreachable | `app/(protected)/dashboard/page.tsx` redirects to `/chat`. |

## Scorecard
| Category | Rating / 10 | Notes |
|----------|-------------|-------|
| **Overall** | **4.5** | Heavy feature-blocking redirects significantly lower the score. |
| **Visual Design** | **8.5** | Premium dark-mode aesthetic ("Resonant Stark") is excellent. |
| **UX Flow** | **3.0** | Confusing due to forced redirects and inability to reach the dashboard. |
| **Responsiveness** | **7.5** | Mobile layout is functional but suffers from oversized typography. |
| **Accessibility** | **7.0** | Good ARIA basics; some missing alt text on SVG icons. |
| **Performance Perception**| **9.0** | Extremely fast transitions; Next.js App Router used effectively. |
| **Feature Clarity** | **4.0** | Unclear what the "complete" product is given current redirects. |

## Critical Issues
1. **Unreachable Dashboard:** The entire financial dashboard (including the complex V2 implementation) is blocked by a hardcoded redirect in `app/(protected)/dashboard/page.tsx`.
2. **Broken Auth Flow:** The login page is non-functional as it redirects to chat before any user interaction can occur.
3. **Landing Page Drift:** The high-quality landing page component in `src/components/LandingPage.tsx` is not being served at the root route.
4. **Auth.js Errors:** Persistent `ClientFetchError` in console regarding `/api/auth/session`.

## High-Priority Improvements
1. **Restore Canonical Routing:** Remove forced redirects from `app/page.tsx`, `app/login/LoginClient.tsx`, and `app/(protected)/dashboard/page.tsx`.
2. **Fix Hero Typography (Mobile):** The mobile hero text is too large, forcing users to scroll past several viewports just to see the primary CTA.
3. **Suggestion Chip Alignment:** In `PostIntakeChat.tsx`, the suggested question grid has uneven row heights when text wraps.
4. **Intake State Management:** The "Reset Plan" flow should successfully clear all `localStorage` keys and ensure the user is not immediately bounced back to `/chat`.

## Medium-Priority Polish
1. **SVG Alt/Aria:** Ensure all inline SVGs in `MessageBubble.tsx` and `LandingPage.tsx` have `role="img"` and descriptive `aria-label` if they are not purely decorative.
2. **Markdown Parser:** Replace the regex-based `parseMarkdown` in `MessageBubble.tsx` with a more robust library (e.g., `marked` or `react-markdown`) to prevent rendering issues with complex LLM responses.
3. **Input Area Polish:** In mobile view, the chat input area is slightly cramped and suffers from minor overlap with Next.js development overlays.

## Recommended Code Changes
- **File:** `app/page.tsx`
  - *Change:* Export the `LandingPage` component instead of a `redirect('/chat')`.
- **File:** `app/(protected)/dashboard/page.tsx`
  - *Change:* Replace `redirect('/chat')` with `return <DashboardClient />`.
- **File:** `src/components/PostIntakeChat.tsx`
  - *Change:* Update the `.pc-suggestions__grid` CSS to use `grid-template-rows: 1fr` or similar to ensure height consistency.
- **File:** `app/layout.tsx`
  - *Change:* Migrate to `next/font/local` as per the May 5th audit to ensure build stability without Google Fonts fetching.

## Implementation Backlog
1. **Phase 1: Restore Foundation**
   - Fix `npm run build` by self-hosting fonts.
   - Remove forced redirects to allow access to `/` and `/dashboard`.
2. **Phase 2: Auth & State**
   - Repair `api/auth` session handling.
   - Verify `clearProfile` fully resets the experience.
3. **Phase 3: Visual Refinement**
   - Audit mobile typography across all pages.
   - Standardize suggestion chip heights in Chat.
4. **Phase 4: Feature Completion**
   - Re-enable the V2 Dashboard and verify data integration with the live advisor.
