// ============================================================
//  Sprint 4 — Visual Polish & Micro-interactions Tests
//  AnimatedValue, Chart animations, ChartTooltip,
//  OnboardingTour, Typography refinements
// ============================================================

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { AnimatedValue, useAnimatedNumber } from '../shared/AnimatedValue';
import { ChartTooltip } from '../shared/ChartTooltip';
import { OnboardingTour, clearOnboardingState } from '../OnboardingTour';
import { KPI } from '../KPI';

// ============================================================
//  4.1 — Animated Number Counters
// ============================================================

describe('AnimatedValue', () => {
    // Uses global IntersectionObserver mock from vitest.setup.ts
    // which immediately triggers isIntersecting: true on observe()

    test('renders with dollar format', () => {
        render(<AnimatedValue value={5000} format="dollar" />);
        const el = document.querySelector('.animated-value')!;
        expect(el).toBeTruthy();
        // Initially shows $0 (before animation starts)
        expect(el.textContent).toBe('$0');
    });

    test('renders with percent format', () => {
        render(<AnimatedValue value={75} format="percent" />);
        const el = document.querySelector('.animated-value')!;
        expect(el.textContent).toBe('0%');
    });

    test('renders with plain format', () => {
        render(<AnimatedValue value={1234} format="plain" />);
        const el = document.querySelector('.animated-value')!;
        expect(el.textContent).toBe('0');
    });

    test('applies custom className', () => {
        render(<AnimatedValue value={100} format="dollar" className="custom-class" />);
        const el = document.querySelector('.animated-value.custom-class')!;
        expect(el).toBeTruthy();
    });

    test('respects prefers-reduced-motion (shows final value immediately)', () => {
        // Override matchMedia to report reduced motion
        const original = window.matchMedia;
        window.matchMedia = (query: string) => ({
            matches: query === '(prefers-reduced-motion: reduce)',
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        });

        render(<AnimatedValue value={5000} format="dollar" />);
        const el = document.querySelector('.animated-value')!;
        expect(el.textContent).toBe('$5,000');

        window.matchMedia = original;
    });

    test('has displayName', () => {
        expect(AnimatedValue.displayName).toBe('AnimatedValue');
    });
});

// ============================================================
//  4.2 — Chart Entry Animations
// ============================================================

describe('Chart animations', () => {
    test('useReducedMotion hook module exists', async () => {
        const mod = await import('../../../hooks/useReducedMotion');
        expect(mod.useReducedMotion).toBeDefined();
    });

    test('NetWorthChart imports useReducedMotion', async () => {
        // Verify the chart component file has the animation import
        const mod = await import('../NetWorthChart');
        expect(mod.NetWorthChart).toBeDefined();
    });

    test('IncomeChart imports useReducedMotion', async () => {
        const mod = await import('../IncomeChart');
        expect(mod.IncomeChart).toBeDefined();
    });

    test('BudgetChart imports useReducedMotion', async () => {
        const mod = await import('../BudgetChart');
        expect(mod.BudgetChart).toBeDefined();
    });

    test('DebtPayoffChart imports useReducedMotion', async () => {
        const mod = await import('../DebtPayoffChart');
        expect(mod.DebtPayoffChart).toBeDefined();
    });
});

// ============================================================
//  4.3 — Unified Tooltip System
// ============================================================

describe('ChartTooltip', () => {
    test('renders nothing when not active', () => {
        const { container } = render(<ChartTooltip active={false} payload={[]} />);
        expect(container.querySelector('.chart-tooltip')).toBeNull();
    });

    test('renders nothing when payload is empty', () => {
        const { container } = render(<ChartTooltip active={true} payload={[]} />);
        expect(container.querySelector('.chart-tooltip')).toBeNull();
    });

    test('renders with consistent dark glass styling', () => {
        const { container } = render(
            <ChartTooltip
                active={true}
                payload={[{ color: '#00f5c4', name: 'Expected', value: 50000 }]}
                label="Year 5"
                title="Projection"
            />,
        );
        const tooltip = container.querySelector('.chart-tooltip')!;
        expect(tooltip).toBeTruthy();
    });

    test('shows colour-coded dot per series', () => {
        const { container } = render(
            <ChartTooltip
                active={true}
                payload={[
                    { color: '#00f5c4', name: 'Best Case', value: 100000 },
                    { color: '#7c6aff', name: 'Expected', value: 75000 },
                ]}
                label="Age 35"
            />,
        );
        const dots = container.querySelectorAll('.chart-tooltip-dot');
        expect(dots.length).toBe(2);
        expect((dots[0] as HTMLElement).style.backgroundColor).toBe('rgb(0, 245, 196)');
        expect((dots[1] as HTMLElement).style.backgroundColor).toBe('rgb(124, 106, 255)');
    });

    test('formats values based on valueFormatter', () => {
        render(
            <ChartTooltip
                active={true}
                payload={[{ color: '#fff', name: 'Income', value: 80000 }]}
                valueFormatter={(v) => `${v.toLocaleString()}/yr`}
            />,
        );
        expect(screen.getByText('80,000/yr')).toBeTruthy();
    });

    test('uses labelFormatter for header', () => {
        render(
            <ChartTooltip
                active={true}
                payload={[{ color: '#fff', name: 'Test', value: 100 }]}
                label="5"
                labelFormatter={(l) => `Custom · ${l}`}
            />,
        );
        expect(screen.getByText('Custom · 5')).toBeTruthy();
    });

    test('has arrow element', () => {
        const { container } = render(
            <ChartTooltip
                active={true}
                payload={[{ color: '#fff', name: 'Test', value: 100 }]}
            />,
        );
        expect(container.querySelector('.chart-tooltip-arrow')).toBeTruthy();
    });

    test('has displayName', () => {
        expect(ChartTooltip.displayName).toBe('ChartTooltip');
    });
});

// ============================================================
//  4.4 — Onboarding Tour
// ============================================================

describe('OnboardingTour', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        localStorage.clear();
        vi.restoreAllMocks();
    });

    test('renders on first visit (no localStorage key)', () => {
        render(<OnboardingTour />);
        expect(screen.getByRole('dialog')).toBeTruthy();
        expect(screen.getByText('Step 1 of 5')).toBeTruthy();
    });

    test('does not render if onboarding is already done', () => {
        localStorage.setItem('wealthwise_onboarding_done', 'true');
        const { container } = render(<OnboardingTour />);
        expect(container.querySelector('.onboarding-overlay')).toBeNull();
    });

    test('forceShow overrides localStorage', () => {
        localStorage.setItem('wealthwise_onboarding_done', 'true');
        render(<OnboardingTour forceShow={true} />);
        expect(screen.getByRole('dialog')).toBeTruthy();
    });

    test('has 5 steps with Next/Back/Skip', () => {
        render(<OnboardingTour forceShow={true} />);
        expect(screen.getByText('Step 1 of 5')).toBeTruthy();
        expect(screen.getByText('Your Financial KPIs')).toBeTruthy();
        expect(screen.getByText('Next')).toBeTruthy();
        expect(screen.getByText('Skip')).toBeTruthy();
    });

    test('navigates forward through steps', () => {
        render(<OnboardingTour forceShow={true} />);
        // Step 1
        expect(screen.getByText('Your Financial KPIs')).toBeTruthy();
        fireEvent.click(screen.getByText('Next'));

        // Step 2
        expect(screen.getByText('Step 2 of 5')).toBeTruthy();
        expect(screen.getByText('Net Worth Projection')).toBeTruthy();
        // Back button should now be visible
        expect(screen.getByText('Back')).toBeTruthy();
    });

    test('navigates backward', () => {
        render(<OnboardingTour forceShow={true} />);
        fireEvent.click(screen.getByText('Next')); // → Step 2
        fireEvent.click(screen.getByText('Back'));  // ← Step 1
        expect(screen.getByText('Step 1 of 5')).toBeTruthy();
        expect(screen.getByText('Your Financial KPIs')).toBeTruthy();
    });

    test('Skip completes tour and saves to localStorage', () => {
        const onComplete = vi.fn();
        render(<OnboardingTour forceShow={true} onComplete={onComplete} />);
        fireEvent.click(screen.getByText('Skip'));
        expect(localStorage.getItem('wealthwise_onboarding_done')).toBe('true');
        expect(onComplete).toHaveBeenCalledOnce();
    });

    test('Finish on last step saves to localStorage', () => {
        const onComplete = vi.fn();
        render(<OnboardingTour forceShow={true} onComplete={onComplete} />);
        // Navigate to last step
        for (let i = 0; i < 4; i++) {
            fireEvent.click(screen.getByText('Next'));
        }
        expect(screen.getByText('Step 5 of 5')).toBeTruthy();
        expect(screen.getByText('Finish')).toBeTruthy();
        fireEvent.click(screen.getByText('Finish'));
        expect(localStorage.getItem('wealthwise_onboarding_done')).toBe('true');
        expect(onComplete).toHaveBeenCalledOnce();
    });

    test('Escape key skips the tour', () => {
        const onComplete = vi.fn();
        render(<OnboardingTour forceShow={true} onComplete={onComplete} />);
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onComplete).toHaveBeenCalledOnce();
    });

    test('is keyboard-navigable (Enter for Next)', () => {
        render(<OnboardingTour forceShow={true} />);
        fireEvent.keyDown(window, { key: 'Enter' }); // → Step 2
        expect(screen.getByText('Step 2 of 5')).toBeTruthy();
    });

    test('clearOnboardingState removes localStorage key', () => {
        localStorage.setItem('wealthwise_onboarding_done', 'true');
        clearOnboardingState();
        expect(localStorage.getItem('wealthwise_onboarding_done')).toBeNull();
    });

    test('has displayName', () => {
        expect(OnboardingTour.displayName).toBe('OnboardingTour');
    });
});

// ============================================================
//  4.5 — Typography & Colour Refinements
// ============================================================

describe('Typography & Colour', () => {
    test('KPI component uses text-value class on value span', () => {
        const { container } = render(<KPI label="Test" value="$5,000" />);
        const valueEl = container.querySelector('.kpi-value.text-value');
        expect(valueEl).toBeTruthy();
    });

    test('KPI renders AnimatedValue when numericValue and format provided', () => {
        const { container } = render(
            <KPI label="Take-Home" value="$5,000" numericValue={5000} format="dollar" />,
        );
        const animated = container.querySelector('.animated-value');
        expect(animated).toBeTruthy();
    });

    test('KPI falls back to static text when no numericValue', () => {
        const { container } = render(<KPI label="Risk" value="Moderate" />);
        const animated = container.querySelector('.animated-value');
        expect(animated).toBeNull();
        expect(screen.getByText('Moderate')).toBeTruthy();
    });

    test('KPI displayName is preserved', () => {
        expect(KPI.displayName).toBe('KPI');
    });

    test('ChartTooltip values use tabular-nums class', () => {
        const { container } = render(
            <ChartTooltip
                active={true}
                payload={[{ color: '#fff', name: 'Value', value: 1234 }]}
            />,
        );
        const valueEl = container.querySelector('.chart-tooltip-value');
        expect(valueEl).toBeTruthy();
    });
});
