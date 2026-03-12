// ============================================================
//  Sprint 2 — Mobile Navigation & Responsive Tests
//  Tests for MobileNav, useMediaQuery, Topbar integration
// ============================================================

import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MobileNav } from '../MobileNav';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { renderHook } from '@testing-library/react';

// ============================================================
//  MobileNav — hamburger button
// ============================================================

describe('MobileNav', () => {
    afterEach(() => {
        document.body.style.overflow = '';
    });

    test('renders hamburger toggle button', () => {
        render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        const toggle = screen.getByRole('button', { name: /open navigation menu/i });
        expect(toggle).toBeTruthy();
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
    });

    test('opens drawer on hamburger click', () => {
        render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        const toggle = screen.getByRole('button', { name: /open navigation menu/i });
        fireEvent.click(toggle);

        // Drawer should appear
        const drawer = screen.getByRole('dialog');
        expect(drawer).toBeTruthy();
        expect(drawer.getAttribute('aria-modal')).toBe('true');
    });

    test('closes drawer on close button click', () => {
        const { container } = render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
        expect(screen.getByRole('dialog')).toBeTruthy();

        // Click the close (✕) button inside the drawer
        const closeBtn = container.querySelector('.mobile-nav-close') as HTMLElement;
        fireEvent.click(closeBtn);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    test('closes drawer when Escape key is pressed', () => {
        render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
        expect(screen.getByRole('dialog')).toBeTruthy();

        fireEvent.keyDown(window, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    test('closes drawer when backdrop is clicked', () => {
        render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
        expect(screen.getByRole('dialog')).toBeTruthy();

        // The backdrop has role="presentation"
        const backdrop = document.querySelector('.mobile-nav-backdrop');
        expect(backdrop).toBeTruthy();
        fireEvent.click(backdrop!);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    test('renders children inside the drawer', () => {
        render(
            <MobileNav>
                <button>My Action</button>
                <a href="/about">About</a>
            </MobileNav>,
        );
        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));

        expect(screen.getByText('My Action')).toBeTruthy();
        expect(screen.getByText('About')).toBeTruthy();
    });

    test('locks body scroll when drawer is open', () => {
        const { container } = render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        expect(document.body.style.overflow).toBe('');

        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
        expect(document.body.style.overflow).toBe('hidden');

        // Use the ✕ close button inside the drawer
        const closeBtn = container.querySelector('.mobile-nav-close') as HTMLElement;
        fireEvent.click(closeBtn);
        expect(document.body.style.overflow).toBe('');
    });

    test('hamburger aria-expanded toggles correctly', () => {
        const { container } = render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        const toggle = container.querySelector('.mobile-nav-toggle') as HTMLElement;
        expect(toggle.getAttribute('aria-expanded')).toBe('false');

        fireEvent.click(toggle);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
    });

    test('closes drawer when nav link inside is clicked', () => {
        render(
            <MobileNav>
                <a href="/test">Test Link</a>
            </MobileNav>,
        );
        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
        expect(screen.getByRole('dialog')).toBeTruthy();

        // Click the link inside the nav — the nav onClick should close
        fireEvent.click(screen.getByText('Test Link'));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    test('hamburger icon has three spans for the bar animation', () => {
        const { container } = render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        const icon = container.querySelector('.hamburger-icon');
        expect(icon).toBeTruthy();
        expect(icon!.querySelectorAll('span').length).toBe(3);
    });

    test('hamburger icon gets hamburger-open class when drawer is open', () => {
        const { container } = render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        const icon = container.querySelector('.hamburger-icon');
        expect(icon!.classList.contains('hamburger-open')).toBe(false);

        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
        expect(icon!.classList.contains('hamburger-open')).toBe(true);
    });
});

// ============================================================
//  useMediaQuery hook
// ============================================================

describe('useMediaQuery', () => {
    let listeners: Map<string, ((e: MediaQueryListEvent) => void)>;
    let matchStates: Map<string, boolean>;

    beforeEach(() => {
        listeners = new Map();
        matchStates = new Map();
        window.matchMedia = vi.fn((query: string) => {
            const matches = matchStates.get(query) ?? false;
            return {
                matches,
                media: query,
                addEventListener: (_event: string, fn: (e: MediaQueryListEvent) => void) => {
                    listeners.set(query, fn);
                },
                removeEventListener: vi.fn(),
                addListener: vi.fn(),
                removeListener: vi.fn(),
                onchange: null,
                dispatchEvent: vi.fn(),
            } as unknown as MediaQueryList;
        });
    });

    test('returns false initially (SSR-safe default)', () => {
        const { result } = renderHook(() => useMediaQuery('(max-width: 768px)'));
        // The initial state before effect runs is false, but after effect matchMedia is called
        // Since our mock returns false by default, result is false
        expect(result.current).toBe(false);
    });

    test('returns true when media query matches', () => {
        matchStates.set('(max-width: 768px)', true);
        const { result } = renderHook(() => useMediaQuery('(max-width: 768px)'));
        expect(result.current).toBe(true);
    });

    test('updates when media query changes', () => {
        matchStates.set('(max-width: 768px)', false);
        const { result } = renderHook(() => useMediaQuery('(max-width: 768px)'));
        expect(result.current).toBe(false);

        // Simulate a media query change
        act(() => {
            const handler = listeners.get('(max-width: 768px)');
            if (handler) {
                handler({ matches: true } as MediaQueryListEvent);
            }
        });
        expect(result.current).toBe(true);
    });
});

// ============================================================
//  CSS class assertions — responsive grid & touch targets
// ============================================================

describe('Responsive CSS classes exist', () => {
    // These tests verify that our CSS classes are referenced correctly
    // by the components (structural smoke tests)

    test('MobileNav uses correct CSS class names', () => {
        const { container } = render(
            <MobileNav>
                <button>Action</button>
            </MobileNav>,
        );
        // Hamburger toggle uses .mobile-nav-toggle
        expect(container.querySelector('.mobile-nav-toggle')).toBeTruthy();
        // Hamburger icon uses .hamburger-icon
        expect(container.querySelector('.hamburger-icon')).toBeTruthy();
    });

    test('Drawer uses correct CSS class names when open', () => {
        const { container } = render(
            <MobileNav>
                <button className="mobile-nav-btn">Action</button>
            </MobileNav>,
        );
        fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));

        expect(container.querySelector('.mobile-nav-backdrop')).toBeTruthy();
        expect(container.querySelector('.mobile-nav-drawer')).toBeTruthy();
        expect(container.querySelector('.mobile-nav-close')).toBeTruthy();
        expect(container.querySelector('.mobile-nav-links')).toBeTruthy();
        expect(container.querySelector('.mobile-nav-btn')).toBeTruthy();
    });
});
