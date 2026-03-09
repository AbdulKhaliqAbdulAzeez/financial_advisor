// ============================================================
//  Sprint 4 — dashboard.test.tsx (TDD GREEN)
//  Tests for Dashboard UI component + routing
// ============================================================

import { describe, test, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { UserProfile } from '../types';
import { DEFAULT_PROFILE } from '../types';
import { Dashboard } from '../../components/Dashboard';

function fullProfile(): UserProfile {
    return {
        ...DEFAULT_PROFILE,
        age: 22,
        retirementAge: 65,
        career: 'Software Engineering',
        salary: 85000,
        currentCity: 'Austin, TX',
        futureCity: 'Austin, TX',
        moveIntent: false,
        wentToCollege: true,
        pursuingGradSchool: false,
        gradLevel: 'none',
        salaryConfirmed: true,
        housing: 'roommates',
        transport: 'transit',
        food: 'mix',
        debtAmount: 25000,
        savings: 5000,
        riskProfile: 'moderate',
        hobbies: 'tech_gaming',
        conveniences: 'basic_subs',
        emergencyReady: 'card',
        derivedRent: 1200,
        derivedTransportCost: 80,
        derivedGroceryCost: 470,
        derivedHobbyBudget: 125,
        derivedConvenienceCost: 65,
        derivedMonthlyExpenses: 1940,
        colMultiplier: 1.10,
    } as UserProfile;
}

// ============================================================
//  POSITIVE TESTS
// ============================================================

describe('Dashboard — Positive Tests', () => {
    test('Dashboard renders net worth section', () => {
        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={fullProfile()} />
            </MemoryRouter>
        );
        // The "Net Worth" heading is unique in the dash-title element
        expect(container.querySelector('.dash-title')?.textContent).toMatch(/overview/i);
        expect(container.innerHTML).toContain('Net Worth');
    });

    test('Dashboard renders monthly budget section', () => {
        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={fullProfile()} />
            </MemoryRouter>
        );
        expect(container.innerHTML).toContain('Monthly Budget');
    });

    test('Dashboard renders milestone section', () => {
        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={fullProfile()} />
            </MemoryRouter>
        );
        expect(container.innerHTML).toContain('Milestone');
    });

    test('Dashboard correctly labels citations (Source text rendered)', () => {
        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={fullProfile()} />
            </MemoryRouter>
        );
        // Multiple source citations should be present
        const sourceElements = container.querySelectorAll('.dash-source');
        expect(sourceElements.length).toBeGreaterThan(0);
        expect(sourceElements[0].textContent).toMatch(/source/i);
    });

    test('Dashboard renders action plan', () => {
        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={fullProfile()} />
            </MemoryRouter>
        );
        expect(container.innerHTML).toContain('Action Plan');
        expect(container.innerHTML).toContain('emergency');
    });

    test('Dashboard shows profile summary with career and salary', () => {
        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={fullProfile()} />
            </MemoryRouter>
        );
        expect(container.innerHTML).toContain('Software Engineering');
        expect(container.innerHTML).toContain('$85,000');
    });
});

// ============================================================
//  NEGATIVE TESTS
// ============================================================

describe('Dashboard — Negative Tests', () => {
    test('renders fallback UI if profile has missing fields', () => {
        const partial = { ...DEFAULT_PROFILE, salary: 50000, derivedMonthlyExpenses: 2000 } as UserProfile;

        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={partial} />
            </MemoryRouter>
        );

        expect(container.innerHTML.length).toBeGreaterThan(0);
    });

    test('handles zero salary gracefully', () => {
        const zeroSalary = { ...DEFAULT_PROFILE, salary: 0, derivedMonthlyExpenses: 0 } as UserProfile;

        const { container } = render(
            <MemoryRouter>
                <Dashboard profile={zeroSalary} />
            </MemoryRouter>
        );

        expect(container.innerHTML).not.toContain('NaN');
        expect(container.innerHTML).not.toContain('Infinity');
    });
});
