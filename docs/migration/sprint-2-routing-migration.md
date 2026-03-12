# Sprint 2 — Routing Migration & Layout Architecture

**Sprint Duration:** 1 week  
**Story Points:** 13  
**Priority:** P0 — Structural (establishes the layout tree all components live in)  
**Depends on:** Sprint 1 complete

---

## Sprint Goal

Replace `react-router-dom` with the Next.js App Router file-system routing. Implement the root layout, auth-aware layout wrappers, route protection via middleware, and the `loading.tsx` / `error.tsx` boundaries. After this sprint every route path works with real navigation (though page contents are still stubs or thin wrappers around the existing Vite components).

---

## Technical Tasks

### 1. Remove `react-router-dom`

- [ ] `npm uninstall react-router-dom @types/react-router-dom` (if the types package exists separately).
- [ ] Delete `src/App.tsx` — its responsibilities are split across the layout tree and middleware.

### 2. Build the Root Layout (`app/layout.tsx`)

This file replaces `index.html` + `App.tsx`'s `<AuthProvider>` wrapper.

```
app/layout.tsx
```

Responsibilities:
- [ ] Import `next/font/google` for **Inter** and **Space Grotesk**; apply CSS variables `--font-body` / `--font-head` to `<html>`.
- [ ] Import `./globals.css`.
- [ ] Export `metadata: Metadata` object with title, description, Open Graph, Twitter Card, theme-color, and icons (ported from `index.html`).
- [ ] Render `<html lang="en"><body>{children}</body></html>`.
- [ ] Wrap `{children}` in a `<main id="main-content">` landmark (a11y requirement).
- [ ] Wrap `{children}` in the `AuthProvider` (which must be a `"use client"` component — see task 3).

### 3. Create a Client Auth Provider Wrapper

Because `AuthContext.tsx` uses `useState`, `useEffect`, and `localStorage`, it cannot be directly consumed in a Server Component.

- [ ] Create `app/providers.tsx` with `"use client"` directive.
- [ ] Move `<AuthProvider>` from `App.tsx` into this file.
- [ ] Import `Providers` in `app/layout.tsx` and wrap `{children}`.

```tsx
// app/providers.tsx
"use client";
import { AuthProvider } from "@/contexts/AuthContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
```

### 4. Implement Route-Protection Middleware

The current `App.tsx` has inline guards:
- `/intake` → redirect to `/login` if not authenticated; redirect to `/dashboard` if profile is complete.
- `/dashboard`, `/chat` → redirect to `/login` if not authenticated; redirect to `/intake` if no profile.

In Next.js, this moves to **`middleware.ts`** at the project root.

- [ ] Create `middleware.ts`
- [ ] Define `config.matcher` for `['/intake', '/dashboard', '/chat']`.
- [ ] Read the auth session cookie / localStorage-equivalent token from the request.
  > **Decision needed:** The current auth is 100% localStorage. Next.js middleware runs on the Edge and has no access to `localStorage`. Options:
  > - **(A)** Migrate auth to an HTTP-only session cookie (recommended for SSR).
  > - **(B)** Keep localStorage auth and do client-side redirects in a shared layout.
  > The sprint should implement **Option B** initially (lowest risk), with a follow-up ticket for cookie migration.

- [ ] Create `app/(protected)/layout.tsx` — a **route group** layout that checks auth on the client and redirects:

```
app/
├── (protected)/
│   ├── layout.tsx       ← "use client", reads useAuth(), redirects if needed
│   ├── intake/
│   │   └── page.tsx
│   ├── dashboard/
│   │   └── page.tsx
│   └── chat/
│       └── page.tsx
├── login/
│   └── page.tsx
├── layout.tsx
├── page.tsx
└── not-found.tsx
```

### 5. Migrate Navigation Calls

Every component currently importing from `react-router-dom` needs to switch:

| `react-router-dom` API | Next.js Equivalent | Import |
|------------------------|--------------------|--------|
| `useNavigate()` → `navigate('/path')` | `useRouter()` → `router.push('/path')` | `next/navigation` |
| `useLocation()` | `usePathname()` + `useSearchParams()` | `next/navigation` |
| `useSearchParams()` | `useSearchParams()` | `next/navigation` |
| `<Navigate to="/x" replace />` | `redirect('/x')` (server) or `router.replace('/x')` (client) | `next/navigation` |
| `<Link to="/x">` | `<Link href="/x">` | `next/link` |

**Files requiring navigation changes:**

| File | Current Imports | Change Required |
|------|----------------|-----------------|
| `src/components/LandingPage.tsx` | `useNavigate` | → `useRouter` from `next/navigation` |
| `src/components/NotFoundPage.tsx` | `useNavigate` | → `useRouter` |
| `src/components/auth/LoginPage.tsx` | `useNavigate`, `useSearchParams` | → `useRouter`, `useSearchParams` from `next/navigation` |
| `src/components/ChatIntake.tsx` | — (receives `onComplete` callback) | Parent page does the `router.push` |
| `src/components/Dashboard.tsx` | `useNavigate` | → `useRouter` |
| `src/components/PostIntakeChat.tsx` | `useNavigate`, `useLocation` | → `useRouter`, `usePathname` |
| `src/components/ErrorBoundary.tsx` | `window.location.href` | Keep as-is (hard reload, framework-agnostic) |

### 6. Implement `loading.tsx` and `error.tsx` Boundaries

- [ ] Create `app/loading.tsx` — replaces `RouteFallback` from `App.tsx`. Shown during `Suspense` while page chunks load.
- [ ] Create `app/error.tsx` — `"use client"` error boundary. Replaces `<ErrorBoundary>` wrapping in route definitions.
- [ ] Create `app/(protected)/dashboard/error.tsx` — specific retry-capable error boundary for the dashboard (currently `<ErrorBoundary onRetry={…}>`).

### 7. Wire Placeholder Pages to Existing Components (Thin Wrappers)

Each page file becomes a thin server-component wrapper that renders the existing client component:

```tsx
// app/(protected)/dashboard/page.tsx
import { DashboardClient } from "./DashboardClient";
export default function DashboardPage() {
  return <DashboardClient />;
}
```

Where `DashboardClient.tsx` is the renamed/moved existing `Dashboard.tsx` with `"use client"` at the top.

- [ ] `app/page.tsx` → renders `LandingPage`
- [ ] `app/login/page.tsx` → renders `LoginPage`
- [ ] `app/(protected)/intake/page.tsx` → renders `ChatIntake`
- [ ] `app/(protected)/dashboard/page.tsx` → renders `Dashboard`
- [ ] `app/(protected)/chat/page.tsx` → renders `PostIntakeChat`
- [ ] `app/not-found.tsx` → renders `NotFoundPage`

### 8. Handle Profile State Across Protected Routes

The current `App.tsx` manages `useProfileState(user?.id)` at the router level and passes `profile` / `setProfile` / `clearProfile` down to every protected component via props.

- [ ] Move `useProfileState` into the `(protected)/layout.tsx` client component.
- [ ] Pass `profile`, `setProfile`, `clearProfile` via a new `ProfileContext` provider (or extend `AuthContext`).
- [ ] Update `ChatIntake`, `Dashboard`, `PostIntakeChat` to `useProfile()` from context instead of props.

### 9. Remove `react-router-dom` Residue

- [ ] Delete `src/App.tsx`.
- [ ] Global search for `from 'react-router-dom'` — must return 0 results.
- [ ] Global search for `BrowserRouter|Routes|Route|Navigate` — must return 0 results.

---

## Dependencies

### Install
| Package | Reason |
|---------|--------|
| *(none — `next/navigation`, `next/link` are built-in)* | — |

### Remove
| Package | Reason |
|---------|--------|
| `react-router-dom` | Replaced by App Router |

---

## Acceptance Criteria

- [ ] `npm run dev` starts without errors; no console warnings about missing routes.
- [ ] Navigating to `/` shows the landing page content.
- [ ] Navigating to `/login` shows the login form.
- [ ] Navigating to `/intake` while unauthenticated redirects to `/login`.
- [ ] Navigating to `/dashboard` while unauthenticated redirects to `/login`.
- [ ] Navigating to `/chat` while unauthenticated redirects to `/login`.
- [ ] After login, navigating to `/intake` shows the chat intake.
- [ ] After completing intake, user is redirected to `/dashboard`.
- [ ] Navigating to `/chat` from dashboard works (and back button returns to dashboard).
- [ ] Navigating to `/nonexistent` shows the custom 404 page.
- [ ] `npm run build` succeeds with no errors.
- [ ] `npm run lint` passes.
- [ ] No imports from `react-router-dom` remain in the codebase.
- [ ] Browser back/forward navigation works correctly for all routes.
- [ ] The `<main id="main-content">` landmark is present in the DOM at all routes (Lighthouse a11y audit passes).
