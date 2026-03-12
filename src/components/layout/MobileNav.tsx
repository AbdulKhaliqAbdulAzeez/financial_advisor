'use client';
// ============================================================
//  MobileNav — slide-in drawer for mobile navigation
//  Shows a hamburger toggle at < 768 px and a right-side drawer.
// ============================================================

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export interface MobileNavProps {
    /** Action buttons rendered inside the drawer */
    children: ReactNode;
}

export function MobileNav({ children }: MobileNavProps) {
    const [open, setOpen] = useState(false);
    const drawerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const close = useCallback(() => {
        setOpen(false);
        // Return focus to the hamburger button
        setTimeout(() => triggerRef.current?.focus(), 0);
    }, []);

    // Escape key closes the drawer
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, close]);

    // Focus trap: keep Tab key within the drawer
    useEffect(() => {
        if (!open) return;
        const drawer = drawerRef.current;
        if (!drawer) return;

        const focusable = drawer.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        // Focus the close button on open
        first.focus();

        const onTab = (e: KeyboardEvent) => {
            if (e.key !== 'Tab') return;
            if (e.shiftKey) {
                if (document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };
        window.addEventListener('keydown', onTab);
        return () => window.removeEventListener('keydown', onTab);
    }, [open]);

    // Lock body scroll when open
    useEffect(() => {
        if (open) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [open]);

    return (
        <>
            {/* Hamburger button — visible only via CSS at < 768px */}
            <button
                ref={triggerRef}
                type="button"
                className="mobile-nav-toggle"
                aria-expanded={open}
                aria-controls="mobile-nav-drawer"
                aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setOpen(prev => !prev)}
            >
                <span className={`hamburger-icon${open ? ' hamburger-open' : ''}`} aria-hidden="true">
                    <span /><span /><span />
                </span>
            </button>

            {/* Backdrop + Drawer */}
            {open && (
                <div className="mobile-nav-backdrop" role="presentation" onClick={close}>
                    <div
                        ref={drawerRef}
                        id="mobile-nav-drawer"
                        className="mobile-nav-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Navigation menu"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Close button */}
                        <button
                            type="button"
                            className="mobile-nav-close"
                            onClick={close}
                            aria-label="Close navigation menu"
                        >
                            ✕
                        </button>

                        <nav className="mobile-nav-links" onClick={close}>
                            {children}
                        </nav>
                    </div>
                </div>
            )}
        </>
    );
}

MobileNav.displayName = 'MobileNav';
