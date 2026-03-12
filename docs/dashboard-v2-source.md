# Dashboard V2 — Concatenated Source

All files from `src/components/dashboard-v2/`. 10 files total.

---

## 1. `tokens.css` — Resonant Stark Design Token System

```css
/* ============================================================
   Dashboard V2 — "Resonant Stark" Design Token System
   Premium dark-mode tokens: surfaces, accents, typography,
   spacing, radii, shadows. Scoped under .dash-v2 to avoid
   collisions with the existing global stylesheet.
   ============================================================ */

.dash-v2 {
    /* ── Surfaces ── */
    --v2-surface-0:       #0A0E14;
    --v2-surface-1:       #111820;
    --v2-surface-2:       #1A2230;
    --v2-surface-border:  rgba(255, 255, 255, 0.06);
    --v2-glass:           rgba(17, 24, 32, 0.72);
    --v2-glass-border:    rgba(255, 255, 255, 0.08);

    /* ── Accents ── */
    --v2-accent-teal:     #00DDB3;
    --v2-accent-purple:   #8B7AFF;
    --v2-accent-rose:     #FF6B8A;
    --v2-accent-amber:    #FFBE5C;
    --v2-accent-blue:     #5B9BFF;

    /* ── Text ── */
    --v2-text-primary:    #F0F2F5;
    --v2-text-secondary:  #8A94A6;
    --v2-text-muted:      #505A6B;

    /* ── Typography ── */
    --v2-font-display:    var(--font-body, 'Inter'), system-ui, sans-serif;
    --v2-font-mono:       'JetBrains Mono', 'Fira Code', monospace;

    --v2-text-4xl:        2.25rem;
    --v2-lh-4xl:          1.1;
    --v2-text-3xl:        1.875rem;
    --v2-lh-3xl:          1.15;
    --v2-text-2xl:        1.5rem;
    --v2-lh-2xl:          1.2;
    --v2-text-xl:         1.25rem;
    --v2-lh-xl:           1.3;
    --v2-text-base:       0.9375rem;
    --v2-lh-base:         1.6;
    --v2-text-sm:         0.8125rem;
    --v2-lh-sm:           1.5;
    --v2-text-xs:         0.6875rem;
    --v2-lh-xs:           1.4;

    /* ── Spacing ── */
    --v2-space-1:   4px;
    --v2-space-2:   8px;
    --v2-space-3:   12px;
    --v2-space-4:   16px;
    --v2-space-5:   20px;
    --v2-space-6:   24px;
    --v2-space-8:   32px;
    --v2-space-10:  40px;
    --v2-space-12:  48px;
    --v2-space-16:  64px;

    /* ── Radii ── */
    --v2-radius-sm:  8px;
    --v2-radius-md:  12px;
    --v2-radius-lg:  16px;
    --v2-radius-xl:  24px;

    /* ── Shadows ── */
    --v2-shadow-card:     0 1px 2px rgba(0, 0, 0, 0.3),
                          0 4px 16px rgba(0, 0, 0, 0.2);
    --v2-shadow-elevated: 0 4px 8px rgba(0, 0, 0, 0.4),
                          0 12px 40px rgba(0, 0, 0, 0.3);
    --v2-shadow-glow:     0 0 20px rgba(0, 221, 179, 0.15);

    /* ── Layout constants ── */
    --v2-sidebar-collapsed: 72px;
    --v2-sidebar-expanded:  240px;
    --v2-header-height:     56px;
    --v2-grid-gap:          24px;
    --v2-max-width:         1440px;

    /* ── Transitions ── */
    --v2-ease-out:    cubic-bezier(0.16, 1, 0.3, 1);
    --v2-ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
    --v2-duration-fast:   150ms;
    --v2-duration-normal: 200ms;
    --v2-duration-slow:   400ms;
}

/* ── Base reset scoped to V2 shell ── */
.dash-v2 {
    font-family: var(--v2-font-display);
    font-size: var(--v2-text-base);
    line-height: var(--v2-lh-base);
    color: var(--v2-text-primary);
    background: var(--v2-surface-0);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}

.dash-v2 *,
.dash-v2 *::before,
.dash-v2 *::after {
    box-sizing: border-box;
}

/* ── Reduced-motion global override ── */
@media (prefers-reduced-motion: reduce) {
    .dash-v2 *,
    .dash-v2 *::before,
    .dash-v2 *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
    }
}
```

---

## 2. `GlassCard.tsx` — Backdrop-Blur Card Wrapper

```tsx
'use client';
// ============================================================
//  GlassCard — unified wrapper with backdrop blur, border,
//  and subtle hover lift. Every dashboard-v2 widget lives
//  inside one of these.
// ============================================================

import { type ReactNode, type HTMLAttributes } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

export interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
    /** Card content */
    children: ReactNode;
    /** Visual emphasis level — `default` or `elevated` (stronger shadow) */
    variant?: 'default' | 'elevated';
    /** When true, disables the hover lift animation */
    disableHover?: boolean;
    /** Optional CSS class appended to the root */
    className?: string;
    /** Optional data-testid for testing */
    'data-testid'?: string;
}

const hoverDefault = {
    y: -1,
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
};

const hoverElevated = {
    y: -2,
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
};

export function GlassCard({
    children,
    variant = 'default',
    disableHover = false,
    className = '',
    'data-testid': testId,
    ...motionProps
}: GlassCardProps) {
    const classes = [
        'v2-glass-card',
        variant === 'elevated' ? 'v2-glass-card--elevated' : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <motion.div
            className={classes}
            whileHover={disableHover ? undefined : (variant === 'elevated' ? hoverElevated : hoverDefault)}
            data-testid={testId}
            {...motionProps}
        >
            {children}
        </motion.div>
    );
}

GlassCard.displayName = 'GlassCard';
```

---

## 3. `GlassCard.css` — Card Styles

```css
/* ============================================================
   GlassCard styles
   ============================================================ */

.v2-glass-card {
    background: var(--v2-glass);
    backdrop-filter: blur(16px) saturate(1.2);
    -webkit-backdrop-filter: blur(16px) saturate(1.2);
    border: 1px solid var(--v2-glass-border);
    border-radius: var(--v2-radius-md);
    box-shadow: var(--v2-shadow-card);
    padding: var(--v2-space-6);
    will-change: transform;
    transition: border-color var(--v2-duration-normal) var(--v2-ease-out),
                box-shadow var(--v2-duration-normal) var(--v2-ease-out);
}

.v2-glass-card:hover {
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: var(--v2-shadow-card), 0 0 0 1px rgba(255, 255, 255, 0.04);
}

.v2-glass-card--elevated {
    box-shadow: var(--v2-shadow-elevated);
}

.v2-glass-card--elevated:hover {
    box-shadow: var(--v2-shadow-elevated), var(--v2-shadow-glow);
}
```

---

## 4. `Sidebar.tsx` — Collapsible Icon-Rail Navigation

```tsx
'use client';
// ============================================================
//  Sidebar — collapsible icon-rail navigation.
//  Desktop: 72px collapsed rail, expands to 240px on hover.
//  Mobile (<768px): hidden off-screen, toggled via hamburger.
// ============================================================

import { useState, useCallback, useId, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// ---- Types ----

export type DomainId =
    | 'overview'
    | 'cashflow'
    | 'wealth'
    | 'actions'
    | 'intelligence'
    | 'advisor';

export interface SidebarItem {
    id: DomainId;
    label: string;
    icon: ReactNode;
}

export interface SidebarProps {
    /** Currently active domain */
    activeDomain: DomainId;
    /** Called when a domain icon is clicked */
    onDomainChange: (domain: DomainId) => void;
    /** Open / closed state on mobile (controlled externally by Shell) */
    mobileOpen?: boolean;
    /** Called to close the mobile drawer */
    onMobileClose?: () => void;
}

// ---- SVG Icon Components (minimal, professional) ----

function IconGrid() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
            <rect x="11" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
            <rect x="2" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
            <rect x="11" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
    );
}

function IconArrows() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 3v14M6 7l4-4 4 4M6 13l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function IconChart() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M3 17V9l4 3 4-7 6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function IconChecklist() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M3 5h0M7 5h10M3 10h0M7 10h10M3 15h0M7 15h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="3" cy="5" r="1" fill="currentColor" />
            <circle cx="3" cy="10" r="1" fill="currentColor" />
            <circle cx="3" cy="15" r="1" fill="currentColor" />
        </svg>
    );
}

function IconLightbulb() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M8 16h4M9 18h2M10 2a6 6 0 0 0-3.5 10.86V14a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1v-1.14A6 6 0 0 0 10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function IconMessage() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M4 4h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7l-4 3V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function IconSettings() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 1v2M10 17v2M18.36 5l-1.73 1M3.37 14l-1.73 1M19 10h-2M3 10H1M18.36 15l-1.73-1M3.37 6l-1.73-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    );
}

function IconSignOut() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M7 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3M13 14l4-4-4-4M17 10H7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

// ---- Nav item definitions ----

const NAV_ITEMS: SidebarItem[] = [
    { id: 'overview',      label: 'Overview',      icon: <IconGrid /> },
    { id: 'cashflow',      label: 'Cash Flow',     icon: <IconArrows /> },
    { id: 'wealth',        label: 'Wealth Plan',   icon: <IconChart /> },
    { id: 'actions',       label: 'Actions',       icon: <IconChecklist /> },
    { id: 'intelligence',  label: 'Intelligence',  icon: <IconLightbulb /> },
    { id: 'advisor',       label: 'AI Advisor',    icon: <IconMessage /> },
];

const BOTTOM_ITEMS: SidebarItem[] = [
    { id: 'overview' as DomainId, label: 'Settings',  icon: <IconSettings /> },
];

// ---- Component ----

export function Sidebar({
    activeDomain,
    onDomainChange,
    mobileOpen = false,
    onMobileClose,
}: SidebarProps) {
    const [hovered, setHovered] = useState(false);
    const navId = useId();

    const handleSelect = useCallback(
        (id: DomainId) => {
            onDomainChange(id);
            onMobileClose?.();
        },
        [onDomainChange, onMobileClose],
    );

    // Shared nav list renderer
    const renderNavItems = (items: SidebarItem[], section: string) =>
        items.map((item) => {
            const isActive = item.id === activeDomain && section === 'main';
            return (
                <li key={`${section}-${item.id}`} className="v2-sidebar__item">
                    <button
                        type="button"
                        className={`v2-sidebar__btn ${isActive ? 'v2-sidebar__btn--active' : ''}`}
                        onClick={() => handleSelect(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={item.label}
                    >
                        {isActive && (
                            <motion.span
                                className="v2-sidebar__indicator"
                                layoutId="sidebar-indicator"
                                transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                            />
                        )}
                        <span className="v2-sidebar__icon">{item.icon}</span>
                        <span className="v2-sidebar__label">{item.label}</span>
                    </button>
                </li>
            );
        });

    // ── Desktop sidebar ──
    const desktopSidebar = (
        <motion.nav
            className="v2-sidebar"
            aria-label="Dashboard navigation"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            animate={{ width: hovered ? 240 : 72 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            data-expanded={hovered}
        >
            <div className="v2-sidebar__logo">
                <span className="v2-sidebar__logo-mark">W</span>
                <AnimatePresence>
                    {hovered && (
                        <motion.span
                            className="v2-sidebar__logo-text"
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -8 }}
                            transition={{ duration: 0.15 }}
                        >
                            Wealthwise
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>

            <ul className="v2-sidebar__nav" id={navId} role="list">
                {renderNavItems(NAV_ITEMS, 'main')}
            </ul>

            <div className="v2-sidebar__divider" />

            <ul className="v2-sidebar__bottom" role="list">
                {renderNavItems(BOTTOM_ITEMS, 'bottom')}
                <li className="v2-sidebar__item">
                    <button
                        type="button"
                        className="v2-sidebar__btn v2-sidebar__btn--muted"
                        aria-label="Sign out"
                    >
                        <span className="v2-sidebar__icon"><IconSignOut /></span>
                        <span className="v2-sidebar__label">Sign Out</span>
                    </button>
                </li>
            </ul>
        </motion.nav>
    );

    // ── Mobile overlay sidebar ──
    const mobileSidebar = (
        <AnimatePresence>
            {mobileOpen && (
                <>
                    <motion.div
                        className="v2-sidebar-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={onMobileClose}
                        aria-hidden="true"
                    />
                    <motion.nav
                        className="v2-sidebar v2-sidebar--mobile"
                        aria-label="Dashboard navigation"
                        initial={{ x: '-100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        data-expanded="true"
                    >
                        <div className="v2-sidebar__logo">
                            <span className="v2-sidebar__logo-mark">W</span>
                            <span className="v2-sidebar__logo-text">Wealthwise</span>
                        </div>

                        <ul className="v2-sidebar__nav" role="list">
                            {renderNavItems(NAV_ITEMS, 'main')}
                        </ul>

                        <div className="v2-sidebar__divider" />

                        <ul className="v2-sidebar__bottom" role="list">
                            {renderNavItems(BOTTOM_ITEMS, 'bottom')}
                            <li className="v2-sidebar__item">
                                <button
                                    type="button"
                                    className="v2-sidebar__btn v2-sidebar__btn--muted"
                                    aria-label="Sign out"
                                >
                                    <span className="v2-sidebar__icon"><IconSignOut /></span>
                                    <span className="v2-sidebar__label">Sign Out</span>
                                </button>
                            </li>
                        </ul>
                    </motion.nav>
                </>
            )}
        </AnimatePresence>
    );

    return (
        <>
            {desktopSidebar}
            {mobileSidebar}
        </>
    );
}

Sidebar.displayName = 'Sidebar';
```

---

## 5. `Sidebar.css` — Desktop Rail + Mobile Overlay

```css
/* ============================================================
   Sidebar styles — desktop rail + mobile overlay
   ============================================================ */

/* ── Desktop sidebar (icon rail) ── */
.v2-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 100;
    height: 100dvh;
    width: 72px;              /* controlled by motion animate */
    overflow: hidden;
    display: flex;
    flex-direction: column;
    background: var(--v2-surface-1);
    border-right: 1px solid var(--v2-surface-border);
    padding: var(--v2-space-4) 0;
    user-select: none;
}

/* ── Logo ── */
.v2-sidebar__logo {
    display: flex;
    align-items: center;
    gap: var(--v2-space-3);
    padding: var(--v2-space-3) var(--v2-space-5);
    margin-bottom: var(--v2-space-6);
    min-height: 48px;
}

.v2-sidebar__logo-mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border-radius: var(--v2-radius-sm);
    background: linear-gradient(135deg, var(--v2-accent-teal), var(--v2-accent-purple));
    color: var(--v2-surface-0);
    font-weight: 700;
    font-size: var(--v2-text-base);
    line-height: 1;
}

.v2-sidebar__logo-text {
    font-size: var(--v2-text-base);
    font-weight: 600;
    color: var(--v2-text-primary);
    white-space: nowrap;
    letter-spacing: -0.01em;
}

/* ── Nav lists ── */
.v2-sidebar__nav,
.v2-sidebar__bottom {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--v2-space-1);
}

.v2-sidebar__nav {
    flex: 1;
}

.v2-sidebar__divider {
    height: 1px;
    background: var(--v2-surface-border);
    margin: var(--v2-space-4) var(--v2-space-5);
}

.v2-sidebar__bottom {
    margin-top: auto;
    padding-bottom: var(--v2-space-2);
}

/* ── Nav item ── */
.v2-sidebar__item {
    padding: 0 var(--v2-space-3);
}

.v2-sidebar__btn {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--v2-space-3);
    width: 100%;
    padding: var(--v2-space-3) var(--v2-space-3);
    border: none;
    border-radius: var(--v2-radius-sm);
    background: transparent;
    color: var(--v2-text-secondary);
    font-family: var(--v2-font-display);
    font-size: var(--v2-text-sm);
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: color var(--v2-duration-fast) var(--v2-ease-out),
                background var(--v2-duration-fast) var(--v2-ease-out);
}

.v2-sidebar__btn:hover {
    color: var(--v2-text-primary);
    background: rgba(255, 255, 255, 0.04);
}

.v2-sidebar__btn--active {
    color: var(--v2-accent-teal);
}

.v2-sidebar__btn--active:hover {
    color: var(--v2-accent-teal);
    background: rgba(0, 221, 179, 0.06);
}

.v2-sidebar__btn--muted {
    color: var(--v2-text-muted);
}

.v2-sidebar__btn--muted:hover {
    color: var(--v2-text-secondary);
}

/* ── Active indicator bar ── */
.v2-sidebar__indicator {
    position: absolute;
    left: -12px;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 20px;
    border-radius: 0 2px 2px 0;
    background: var(--v2-accent-teal);
}

/* ── Icon & label ── */
.v2-sidebar__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
}

.v2-sidebar__label {
    opacity: 0;
    transition: opacity var(--v2-duration-fast) var(--v2-ease-out);
    overflow: hidden;
}

/* Show labels when sidebar is expanded */
.v2-sidebar[data-expanded='true'] .v2-sidebar__label {
    opacity: 1;
}

/* ── Mobile overlay ── */
.v2-sidebar-backdrop {
    display: none;
}

.v2-sidebar--mobile {
    display: none;
}

/* ── Responsive: hide desktop on mobile, show mobile drawer ── */
@media (max-width: 767px) {
    .v2-sidebar:not(.v2-sidebar--mobile) {
        display: none;
    }

    .v2-sidebar-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 99;
        background: rgba(0, 0, 0, 0.6);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
    }

    .v2-sidebar--mobile {
        display: flex;
        width: 280px;
        z-index: 100;
    }

    .v2-sidebar--mobile .v2-sidebar__label {
        opacity: 1;
    }
}
```

---

## 6. `Header.tsx` — Top Bar with Domain Tabs

```tsx
'use client';
// ============================================================
//  Header — top bar with domain tab toggles, logo on mobile,
//  and placeholder slots for the market ticker and user avatar.
// ============================================================

import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import type { DomainId } from './Sidebar';

export interface HeaderTab {
    id: DomainId;
    label: string;
}

export interface HeaderProps {
    /** Active domain (synced with Sidebar) */
    activeDomain: DomainId;
    /** Called when a tab is clicked */
    onDomainChange: (domain: DomainId) => void;
    /** Hamburger toggle for mobile sidebar */
    onMobileMenuToggle?: () => void;
    /** Whether the mobile menu is open (for ARIA) */
    mobileMenuOpen?: boolean;
    /** Slot: market ticker (rendered below tabs when provided) */
    tickerSlot?: ReactNode;
    /** Slot: user avatar area (right side) */
    avatarSlot?: ReactNode;
}

const TABS: HeaderTab[] = [
    { id: 'overview',      label: 'Overview' },
    { id: 'cashflow',      label: 'Cash Flow' },
    { id: 'wealth',        label: 'Wealth Plan' },
    { id: 'actions',       label: 'Actions' },
    { id: 'intelligence',  label: 'Intelligence' },
];

export function Header({
    activeDomain,
    onDomainChange,
    onMobileMenuToggle,
    mobileMenuOpen = false,
    tickerSlot,
    avatarSlot,
}: HeaderProps) {
    return (
        <header className="v2-header">
            <div className="v2-header__inner">
                {/* Mobile hamburger */}
                <button
                    type="button"
                    className="v2-header__hamburger"
                    onClick={onMobileMenuToggle}
                    aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={mobileMenuOpen}
                >
                    <span className="v2-header__hamburger-bar" />
                    <span className="v2-header__hamburger-bar" />
                    <span className="v2-header__hamburger-bar" />
                </button>

                {/* Mobile wordmark (hidden on desktop — sidebar shows it) */}
                <span className="v2-header__wordmark">Wealthwise</span>

                {/* Domain tabs */}
                <nav className="v2-header__tabs" aria-label="Dashboard sections">
                    <div className="v2-header__tab-list" role="tablist">
                        {TABS.map((tab) => {
                            const isActive = tab.id === activeDomain;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    className={`v2-header__tab ${isActive ? 'v2-header__tab--active' : ''}`}
                                    aria-selected={isActive}
                                    onClick={() => onDomainChange(tab.id)}
                                >
                                    {tab.label}
                                    {isActive && (
                                        <motion.span
                                            className="v2-header__tab-indicator"
                                            layoutId="header-tab-indicator"
                                            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </nav>

                {/* Right slot: avatar placeholder */}
                <div className="v2-header__right">
                    {avatarSlot ?? (
                        <div className="v2-header__avatar-placeholder" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                <circle cx="10" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.5" />
                                <path d="M3.5 18c0-3.59 2.91-6.5 6.5-6.5s6.5 2.91 6.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                        </div>
                    )}
                </div>
            </div>

            {/* Ticker slot (empty for now) */}
            {tickerSlot && (
                <div className="v2-header__ticker">{tickerSlot}</div>
            )}
        </header>
    );
}

Header.displayName = 'Header';
```

---

## 7. `Header.css` — Header Styles

```css
/* ============================================================
   Header styles — top bar, tabs, responsive behavior
   ============================================================ */

.v2-header {
    position: fixed;
    top: 0;
    left: var(--v2-sidebar-collapsed);
    right: 0;
    z-index: 90;
    background: rgba(10, 14, 20, 0.65);
    backdrop-filter: blur(12px) saturate(1.2);
    -webkit-backdrop-filter: blur(12px) saturate(1.2);
    border-bottom: 1px solid var(--v2-surface-border);
    transition: left var(--v2-duration-normal) var(--v2-ease-out);
}

.v2-header__inner {
    display: flex;
    align-items: center;
    gap: var(--v2-space-4);
    height: var(--v2-header-height);
    max-width: var(--v2-max-width);
    margin: 0 auto;
    padding: 0 var(--v2-space-6);
}

/* ── Hamburger: mobile only ── */
.v2-header__hamburger {
    display: none;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    width: 36px;
    height: 36px;
    padding: 8px;
    border: none;
    border-radius: var(--v2-radius-sm);
    background: transparent;
    cursor: pointer;
    flex-shrink: 0;
}

.v2-header__hamburger-bar {
    display: block;
    width: 100%;
    height: 1.5px;
    background: var(--v2-text-secondary);
    border-radius: 1px;
    transition: background var(--v2-duration-fast) var(--v2-ease-out);
}

.v2-header__hamburger:hover .v2-header__hamburger-bar {
    background: var(--v2-text-primary);
}

/* ── Wordmark: mobile only ── */
.v2-header__wordmark {
    display: none;
    font-weight: 600;
    font-size: var(--v2-text-base);
    color: var(--v2-text-primary);
    letter-spacing: -0.01em;
    white-space: nowrap;
}

/* ── Tab navigation ── */
.v2-header__tabs {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
}

.v2-header__tabs::-webkit-scrollbar {
    display: none;
}

.v2-header__tab-list {
    display: flex;
    align-items: center;
    gap: var(--v2-space-1);
}

.v2-header__tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 36px;
    padding: 0 var(--v2-space-4);
    border: none;
    border-radius: var(--v2-radius-sm);
    background: transparent;
    color: var(--v2-text-secondary);
    font-family: var(--v2-font-display);
    font-size: var(--v2-text-sm);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--v2-duration-fast) var(--v2-ease-out);
}

.v2-header__tab:hover {
    color: var(--v2-text-primary);
}

.v2-header__tab--active {
    color: var(--v2-text-primary);
}

/* ── Animated underline indicator ── */
.v2-header__tab-indicator {
    position: absolute;
    bottom: 0;
    left: var(--v2-space-3);
    right: var(--v2-space-3);
    height: 2px;
    border-radius: 1px;
    background: var(--v2-accent-teal);
}

/* ── Right slot ── */
.v2-header__right {
    display: flex;
    align-items: center;
    gap: var(--v2-space-3);
    margin-left: auto;
    flex-shrink: 0;
}

.v2-header__avatar-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 1px solid var(--v2-glass-border);
    color: var(--v2-text-muted);
    background: var(--v2-surface-2);
}

/* ── Ticker slot ── */
.v2-header__ticker {
    border-top: 1px solid var(--v2-surface-border);
    padding: var(--v2-space-2) var(--v2-space-6);
    max-width: var(--v2-max-width);
    margin: 0 auto;
}

/* ── Responsive ── */
@media (max-width: 767px) {
    .v2-header {
        left: 0;
    }

    .v2-header__hamburger {
        display: flex;
    }

    .v2-header__wordmark {
        display: block;
    }

    .v2-header__tabs {
        flex: 1;
    }

    .v2-header__tab {
        font-size: var(--v2-text-xs);
        padding: 0 var(--v2-space-3);
        height: 32px;
    }
}

@media (max-width: 480px) {
    .v2-header__tabs {
        /* On very small screens, allow horizontal scroll */
        flex: 1;
        overflow-x: auto;
    }
}
```

---

## 8. `Shell.tsx` — Master Layout

```tsx
'use client';

import { useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sidebar, type DomainId } from './Sidebar';
import { Header } from './Header';
import './Shell.css';
import './tokens.css';

/* ── Props ─────────────────────────────────────────────────── */
export interface ShellProps {
    /** Currently-active domain tab. Controlled externally or defaults to 'overview'. */
    activeDomain?: DomainId;
    /** Callback when the domain changes via sidebar or header tabs. */
    onDomainChange?: (domain: DomainId) => void;
    /** Slot: scrolling ticker bar below the header. */
    tickerSlot?: ReactNode;
    /** Slot: avatar element in the header right area. */
    avatarSlot?: ReactNode;
    /** Main content area (the bento grid cards). */
    children?: ReactNode;
}

/* ── Component ─────────────────────────────────────────────── */
export function Shell({
    activeDomain: controlledDomain,
    onDomainChange,
    tickerSlot,
    avatarSlot,
    children,
}: ShellProps) {
    /* Internal state used when uncontrolled */
    const [internalDomain, setInternalDomain] = useState<DomainId>('overview');
    const [mobileOpen, setMobileOpen] = useState(false);

    const activeDomain = controlledDomain ?? internalDomain;

    const handleDomainChange = (domain: DomainId) => {
        setInternalDomain(domain);
        onDomainChange?.(domain);
        setMobileOpen(false);
    };

    return (
        <div className="dash-v2 v2-shell">
            {/* Ambient gradient blobs */}
            <div className="v2-shell__ambient" aria-hidden="true">
                <div className="v2-shell__blob v2-shell__blob--teal" />
                <div className="v2-shell__blob v2-shell__blob--purple" />
            </div>

            {/* Sidebar */}
            <Sidebar
                activeDomain={activeDomain}
                onDomainChange={handleDomainChange}
                mobileOpen={mobileOpen}
                onMobileClose={() => setMobileOpen(false)}
            />

            {/* Header */}
            <Header
                activeDomain={activeDomain}
                onDomainChange={handleDomainChange}
                onMobileMenuToggle={() => setMobileOpen((prev) => !prev)}
                mobileMenuOpen={mobileOpen}
                tickerSlot={tickerSlot}
                avatarSlot={avatarSlot}
            />

            {/* Main content: offset by sidebar + header */}
            <main className="v2-shell__main">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeDomain}
                        className="v2-shell__grid"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    >
                        {children}
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    );
}
```

---

## 9. `Shell.css` — Layout Grid + Ambient Blobs

```css
/* ============================================================
   Shell — master layout: sidebar + header + bento grid
   ============================================================ */

.v2-shell {
    position: relative;
    min-height: 100vh;
    background: var(--v2-surface-0);
    overflow-x: hidden;
}

/* ── Ambient gradient blobs ── */
.v2-shell__ambient {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    overflow: hidden;
}

.v2-shell__blob {
    position: absolute;
    border-radius: 50%;
    filter: blur(120px);
    opacity: 0.08;
    will-change: transform;
}

.v2-shell__blob--teal {
    width: 600px;
    height: 600px;
    top: -120px;
    left: 15%;
    background: var(--v2-accent-teal);
}

.v2-shell__blob--purple {
    width: 500px;
    height: 500px;
    bottom: -80px;
    right: 10%;
    background: var(--v2-accent-purple);
}

/* ── Main content area ── */
.v2-shell__main {
    position: relative;
    z-index: 1;
    margin-left: var(--v2-sidebar-collapsed);
    padding-top: calc(var(--v2-header-height) + var(--v2-space-6));
    padding-right: var(--v2-space-6);
    padding-bottom: var(--v2-space-8);
    padding-left: var(--v2-space-6);
    min-height: 100vh;
    transition: margin-left var(--v2-duration-normal) var(--v2-ease-out);
}

/* ── 12-column bento grid ── */
.v2-shell__grid {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    gap: var(--v2-grid-gap);
    max-width: var(--v2-max-width);
    margin: 0 auto;
    width: 100%;
}

/* ── Responsive overrides ── */

/* Tablet — 8-column grid */
@media (max-width: 1024px) {
    .v2-shell__grid {
        grid-template-columns: repeat(8, 1fr);
        gap: var(--v2-space-4);
    }
}

/* Mobile — stacked */
@media (max-width: 767px) {
    .v2-shell__main {
        margin-left: 0;
        padding-left: var(--v2-space-4);
        padding-right: var(--v2-space-4);
        padding-top: calc(var(--v2-header-height) + var(--v2-space-4));
    }

    .v2-shell__grid {
        grid-template-columns: 1fr;
        gap: var(--v2-space-4);
    }

    .v2-shell__blob--teal {
        width: 300px;
        height: 300px;
        opacity: 0.05;
    }

    .v2-shell__blob--purple {
        width: 250px;
        height: 250px;
        opacity: 0.04;
    }
}

/* ── Reduced motion ── */
@media (prefers-reduced-motion: reduce) {
    .v2-shell__blob {
        display: none;
    }
}
```

---

## 10. `index.ts` — Barrel Export

```ts
/* ============================================================
   dashboard-v2 barrel export
   ============================================================ */

export { GlassCard } from './GlassCard';
export type { GlassCardProps } from './GlassCard';

export { Sidebar } from './Sidebar';
export type { SidebarProps, SidebarItem, DomainId } from './Sidebar';

export { Header } from './Header';
export type { HeaderProps } from './Header';

export { Shell } from './Shell';
export type { ShellProps } from './Shell';
```
