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
    /** Optional "Back to Legacy" click handler — renders a link at the bottom */
    onLegacySwitch?: () => void;
    /** Sign-out handler */
    onSignOut?: () => void;
    /** Redo-intake handler — navigates back to the intake flow */
    onRedoIntake?: () => void;
    /** Account page handler — navigates to /account */
    onAccount?: () => void;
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

function IconSettings() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 1v2M10 17v2M18.36 5l-1.73 1M3.37 14l-1.73 1M19 10h-2M3 10H1M18.36 15l-1.73-1M3.37 6l-1.73-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    );
}

function IconUser() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="7" r="4" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3 18c0-3.314 3.134-6 7-6s7 2.686 7 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    );
}

function IconRedo() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M3.5 10a6.5 6.5 0 1 0 1.18-3.77" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3.5 5v2.5H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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

function IconLegacy() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M4 4h12v12H4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M4 8h12M8 8v8" stroke="currentColor" strokeWidth="1.5" />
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
];

const BOTTOM_ITEMS: SidebarItem[] = [];

// ---- Component ----

export function Sidebar({
    activeDomain,
    onDomainChange,
    mobileOpen = false,
    onMobileClose,
    onLegacySwitch,
    onSignOut,
    onRedoIntake,
    onAccount,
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
                {onAccount && (
                    <li className="v2-sidebar__item">
                        <button
                            type="button"
                            className="v2-sidebar__btn v2-sidebar__btn--account"
                            aria-label="Account"
                            onClick={onAccount}
                        >
                            <span className="v2-sidebar__icon"><IconUser /></span>
                            <span className="v2-sidebar__label">Account</span>
                        </button>
                    </li>
                )}
                {onRedoIntake && (
                    <li className="v2-sidebar__item">
                        <button
                            type="button"
                            className="v2-sidebar__btn v2-sidebar__btn--redo"
                            aria-label="Redo intake"
                            onClick={onRedoIntake}
                        >
                            <span className="v2-sidebar__icon"><IconRedo /></span>
                            <span className="v2-sidebar__label">Redo Intake</span>
                        </button>
                    </li>
                )}
                <li className="v2-sidebar__item">
                    <button
                        type="button"
                        className="v2-sidebar__btn v2-sidebar__btn--muted"
                        aria-label="Sign out"
                        onClick={onSignOut}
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
                            {onAccount && (
                                <li className="v2-sidebar__item">
                                    <button
                                        type="button"
                                        className="v2-sidebar__btn v2-sidebar__btn--account"
                                        aria-label="Account"
                                        onClick={onAccount}
                                    >
                                        <span className="v2-sidebar__icon"><IconUser /></span>
                                        <span className="v2-sidebar__label">Account</span>
                                    </button>
                                </li>
                            )}
                            {onRedoIntake && (
                                <li className="v2-sidebar__item">
                                    <button
                                        type="button"
                                        className="v2-sidebar__btn v2-sidebar__btn--redo"
                                        aria-label="Redo intake"
                                        onClick={onRedoIntake}
                                    >
                                        <span className="v2-sidebar__icon"><IconRedo /></span>
                                        <span className="v2-sidebar__label">Redo Intake</span>
                                    </button>
                                </li>
                            )}
                            <li className="v2-sidebar__item">
                                <button
                                    type="button"
                                    className="v2-sidebar__btn v2-sidebar__btn--muted"
                                    aria-label="Sign out"
                                    onClick={onSignOut}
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
