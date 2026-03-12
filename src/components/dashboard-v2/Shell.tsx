'use client';

import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar, type DomainId } from './Sidebar';
import { SECTION_IDS } from './DashboardV2Root';
import './v2-styles.css';

/* ── Props ─────────────────────────────────────────────────── */
export interface ShellProps {
    /** Optional callback to switch back to the legacy dashboard. */
    onLegacySwitch?: () => void;
    /** Sign-out handler */
    onSignOut?: () => void;
    /** Redo-intake handler — clears profile then routes to /intake */
    onRedoIntake?: () => void;
    /** Account page handler — routes to /account */
    onAccount?: () => void;
    /** Main content area (all sections rendered inline). */
    children?: ReactNode;
}

/* ── Ordered section keys for IntersectionObserver ── */
const DOMAIN_ORDER: Exclude<DomainId, 'advisor'>[] = [
    'overview', 'cashflow', 'wealth', 'actions', 'intelligence',
];

/* ── Component ─────────────────────────────────────────────── */
export function Shell({
    onLegacySwitch,
    onSignOut,
    onRedoIntake,
    onAccount,
    children,
}: ShellProps) {
    const [activeDomain, setActiveDomain] = useState<DomainId>('overview');
    const [mobileOpen, setMobileOpen] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    /* ── Scroll-spy: watch section dividers entering viewport ── */
    useEffect(() => {
        const root = scrollContainerRef.current;
        if (!root) return;

        const ids = DOMAIN_ORDER.map((d) => SECTION_IDS[d]);
        const elements = ids
            .map((id) => root.querySelector<HTMLElement>(`#${id}`))
            .filter(Boolean) as HTMLElement[];

        if (elements.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                /* Find the topmost visible section */
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

                if (visible.length > 0) {
                    const id = visible[0].target.id;
                    const domain = DOMAIN_ORDER.find((d) => SECTION_IDS[d] === id);
                    if (domain) setActiveDomain(domain);
                }
            },
            {
                root,
                rootMargin: '-10% 0px -70% 0px',
                threshold: 0,
            },
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [children]); // re-run when children change (sections mount)

    /* ── Scroll-to-section on nav click ── */
    const handleDomainChange = useCallback((domain: DomainId) => {
        if (domain === 'advisor') {
            router.push('/chat');
            return;
        }
        const sectionId = SECTION_IDS[domain as Exclude<DomainId, 'advisor'>];
        const el = scrollContainerRef.current?.querySelector<HTMLElement>(`#${sectionId}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        setActiveDomain(domain);
        setMobileOpen(false);
    }, [router]);

    return (
        <div className="dash-v2 v2-shell" ref={scrollContainerRef}>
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
                onLegacySwitch={onLegacySwitch}
                onSignOut={onSignOut}
                onRedoIntake={onRedoIntake}
                onAccount={onAccount}
            />

            {/* Mobile-only nav bar — hamburger + wordmark, hidden on desktop */}
            <div className="v2-shell__mobile-bar" aria-label="Mobile navigation">
                <button
                    className="v2-shell__mobile-ham"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
                    aria-expanded={mobileOpen}
                >
                    <span className="v2-shell__mobile-ham-bar" />
                    <span className="v2-shell__mobile-ham-bar" />
                    <span className="v2-shell__mobile-ham-bar" />
                </button>
                <span className="v2-shell__mobile-wordmark">Advisor</span>
            </div>

            {/* Main content: all sections inline, scrollable */}
            <main className="v2-shell__main">
                <div className="v2-shell__grid">
                    {children}
                </div>
            </main>
        </div>
    );
}
