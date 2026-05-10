# Site Redesign — 3-Page Flow: Overview

**Date:** 2026-03-11  
**Status:** Implemented across 4 sprints

---

## Rationale

The original app had 6+ pages: Landing (`/`), Sign In (`/login`), Intake (`/intake`), Dashboard (`/dashboard`), Chat (`/chat`), Account (`/account`), and Edit Profile (`/edit-profile`). This created a fragmented user experience and made the product's value proposition unclear.

The redesign collapses the user journey into **3 core pages**:

| Page | Route | Purpose |
|---|---|---|
| Sign In | `/login` | Entry point — communicates app value + handles auth |
| Intake | `/intake` | Conversational profile builder with inline visual feedback |
| Dashboard | `/dashboard` | Full financial overview + embedded AI advisor |

---

## Architecture Diagram

```
Before (6+ pages)                After (3 pages)
─────────────────                ────────────────
Landing (/)                      [removed]
Sign In (/login)         →       Sign In (/login) [redesigned]
Intake (/intake)         →       Intake (/intake) [single-column + inline visuals]
Dashboard (/dashboard)   →       Dashboard (/dashboard) [+ embedded chat drawer]
Chat (/chat)             →       [absorbed into /dashboard as ChatDrawer]
Account (/account)               Account (/account) [kept]
Edit Profile (/edit-profile)     Edit Profile (/edit-profile) [kept]
```

---

## User Flow

```
/ (root)
  └─→ /login          (redirected)
        └─→ Sign In / Register
              └─→ /intake
                    └─→ Conversational profile builder
                          └─→ /dashboard
                                ├─→ Full financial overview
                                └─→ [Chat drawer toggle] → AI Advisor (embedded)
```

---

## Key Design Decisions

### 1. Landing page removed
The sign-in page was redesigned with a split layout: left = value proposition, right = auth card. This gives new users immediate context without requiring a separate landing page hop.

### 2. Intake single-column with inline visuals
The old split-panel layout (chat left, live preview right) was replaced with a single centered chat column. Instead of the static preview panel, **visual cards are injected as AI messages** at milestone steps — so users see their numbers update in the flow of conversation rather than on a separate panel.

### 3. Chat absorbed into the dashboard
`/chat` now redirects to `/dashboard`. The `PostIntakeChat` UI was extracted into a `ChatDrawer` component that slides in from the right side of the dashboard. Users can toggle it from the sidebar, the mobile nav, or the inline CTA card.

### 4. Background imagery for sign-in and intake
`landing-bg-original.png` is applied as a full-page background to both the sign-in and intake pages, creating visual continuity and a more premium first impression.

---

## Files Changed

| File | Change |
|---|---|
| `app/page.tsx` | Replaced LandingPage with `redirect('/login')` |
| `app/(protected)/chat/page.tsx` | Replaced ChatClient with `redirect('/dashboard')` |
| `src/components/auth/LoginPage.tsx` | Split layout — value prop + auth card |
| `src/components/auth/LoginPage.css` | Background image + split grid layout |
| `src/components/ChatIntake.tsx` | Single-column chat + inline visual cards |
| `src/components/ChatIntake.css` | Background image + single-column layout |
| `src/components/intake/InlineChatCard.tsx` | **New** — milestone visual cards |
| `src/components/intake/InlineChatCard.css` | **New** — card styles |
| `src/components/dashboard-v2/ChatDrawer.tsx` | **New** — embedded AI advisor panel |
| `src/components/dashboard-v2/ChatDrawer.css` | **New** — drawer styles |
| `src/components/dashboard-v2/Shell.tsx` | Added chat drawer + event listener |
| `src/components/dashboard-v2/Sidebar.tsx` | Added AI Advisor toggle button |
| `src/components/dashboard-v2/views/OverviewView.tsx` | CTA uses custom event instead of router |
| `src/components/dashboard-v2/DashboardV2Root.tsx` | Improved section descriptions |
| `src/lib/steps.ts` | Updated intro message copy |
