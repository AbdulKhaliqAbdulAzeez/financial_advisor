# Sprint 3 — Dashboard Embedded Chat Drawer

**Status:** Completed  
**Goal:** Remove `/chat` route entirely; add a collapsible right-side `ChatDrawer` to the dashboard shell.

---

## Problem

The AI advisor lived on a separate `/chat` page. This broke the user's context:
- Navigating to `/chat` meant leaving the financial data they were looking at
- There was no way to reference dashboard charts while chatting
- The "AI Advisor" entry in the sidebar routed away from the dashboard

---

## Solution

### `ChatDrawer.tsx` (new)
A fixed-position panel (`position: fixed; right: 0; width: 380px`) that slides in from the right using Framer Motion. Contains the full `PostIntakeChat` UI (messages, suggested questions, tool badges, input area).

**Behavior:**
- **Desktop (≥1024px):** Overlays on top of content (doesn't push — main content `padding-right` adjusts to avoid occlusion)
- **Mobile (<1024px):** Full-width panel with a semi-transparent backdrop
- **Mobile (≤480px):** Bottom sheet style with rounded top corners

### Event-based communication
To avoid prop-drilling through the component tree, `OverviewView` dispatches a custom event when the CTA button is clicked:

```javascript
window.dispatchEvent(new CustomEvent('ww:open-chat'))
```

`Shell.tsx` listens for this event and calls `setChatOpen(true)`.

### Sidebar integration
A new "AI Advisor" button with a chat bubble icon was added to the bottom utility section of both desktop and mobile sidebars. The button reflects the drawer's open/closed state with an active style.

### Mobile nav
A chat icon button was added to the mobile top bar (next to the wordmark) as an alternative entry point.

### `/chat` route
`app/(protected)/chat/page.tsx` now calls `redirect('/dashboard')`. The `ChatClient.tsx` file is preserved but no longer routed to.

---

## Files

| File | Change |
|---|---|
| `src/components/dashboard-v2/ChatDrawer.tsx` | **New** — slide-in advisor panel |
| `src/components/dashboard-v2/ChatDrawer.css` | **New** — drawer styles |
| `src/components/dashboard-v2/Shell.tsx` | `chatOpen` state + event listener + `ChatDrawer` render |
| `src/components/dashboard-v2/Shell.css` | Mobile advisor button styles |
| `src/components/dashboard-v2/Sidebar.tsx` | AI Advisor toggle button (desktop + mobile) |
| `src/components/dashboard-v2/views/OverviewView.tsx` | CTA uses `window.dispatchEvent` instead of router.push |
| `app/(protected)/chat/page.tsx` | `redirect('/dashboard')` |

---

## Drawer Toggle Entry Points

1. Sidebar "AI Advisor" button (desktop icon rail)
2. Sidebar "AI Advisor" button (mobile overlay)
3. Mobile top bar chat icon
4. "Chat with Advisor" CTA card in Overview section
5. `domain === 'advisor'` in `handleDomainChange` callback (Shell)
