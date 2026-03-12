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

                {/* Domain navigation — scroll-to-section links */}
                <nav className="v2-header__tabs" aria-label="Dashboard sections">
                    <div className="v2-header__tab-list" role="list">
                        {TABS.map((tab) => {
                            const isActive = tab.id === activeDomain;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="listitem"
                                    className={`v2-header__tab ${isActive ? 'v2-header__tab--active' : ''}`}
                                    aria-current={isActive ? 'true' : undefined}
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
