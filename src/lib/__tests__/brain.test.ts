// ============================================================
//  Sprint 1 — brain.test.ts
//  TDD Tests for src/lib/brain.ts (AI message generators + expense calc)
// ============================================================

import { describe, test, expect } from 'vitest';
import type { UserProfile } from '../types';
import { DEFAULT_PROFILE } from '../types';
import {
    estimateSalary,
    adjustSalaryForCity,
    commentOnHorizon,
    salaryWithCOL,
    housingContext,
    riskPersonality,
    debtPaymentEstimate,
    emergencyGoal,
    deriveMonthlyExpenses,
} from '../brain';

// ---- Helpers ----
function profileWith(overrides: Partial<UserProfile>): Partial<UserProfile> {
    return { ...DEFAULT_PROFILE, ...overrides };
}

// ============================================================
//  POSITIVE TESTS
// ============================================================

describe('Brain — Positive Tests (Salary & COL)', () => {
    test('estimates salary correctly for known career fields', () => {
        const sw = estimateSalary('software engineering');
        expect(sw.base).toBeGreaterThanOrEqual(90000);
        expect(sw.label).toMatch(/software/i);

        const nurse = estimateSalary('nursing');
        expect(nurse.base).toBeGreaterThanOrEqual(70000);
        expect(nurse.label).toMatch(/nurse/i);

        const teacher = estimateSalary('teacher');
        expect(teacher.base).toBeGreaterThanOrEqual(45000);
        expect(teacher.label).toMatch(/teacher/i);
    });

    test('adjusts salary for high-COL city correctly', () => {
        const base = 80000;
        // NYC-level COL (1.87) → dampened 60% pass-through → expect > base
        const adjusted = adjustSalaryForCity(base, 1.87);
        expect(adjusted).toBeGreaterThan(base);
        // Should be dampened, not full 87% increase
        expect(adjusted).toBeLessThan(base * 1.87);
    });

    test('calculates correct take-home / expense derivation based on lifestyle', () => {
        const p = profileWith({
            currentCity: 'Austin, TX',
            housing: 'roommates',
            transport: 'transit',
            food: 'strict_groceries',
            hobbies: 'sports_fitness',
            conveniences: 'lean',
        });
        const expenses = deriveMonthlyExpenses(p);

        // All fields should be positive numbers
        expect(expenses.rent).toBeGreaterThan(0);
        expect(expenses.transport).toBeGreaterThan(0);
        expect(expenses.groceries).toBeGreaterThan(0);
        expect(expenses.hobbies).toBe(80); // sports_fitness = $80/mo
        expect(expenses.conveniences).toBe(25); // lean = $25/mo
        expect(expenses.healthInsurance).toBeGreaterThanOrEqual(0);
        expect(expenses.total).toBe(expenses.rent + expenses.transport + expenses.groceries + expenses.hobbies + expenses.conveniences + expenses.healthInsurance);
    });
});

describe('Brain — Positive Tests (Contextual Messages)', () => {
    test('commentOnHorizon generates time-appropriate advice', () => {
        const longHorizon = commentOnHorizon(profileWith({ age: 22, retirementAge: 65 }));
        expect(longHorizon).toContain('43 years');
        expect(longHorizon).toContain('compounding');

        const shortHorizon = commentOnHorizon(profileWith({ age: 50, retirementAge: 60 }));
        expect(shortHorizon).toContain('10 years');
        expect(shortHorizon).toContain('deliberate');
    });

    test('housingContext includes city-specific rent data', () => {
        const msg = housingContext(profileWith({ currentCity: 'New York, NY' }));
        expect(msg).toContain('$'); // includes rent figures
        expect(msg).toContain('/mo'); // monthly format
        expect(msg).toContain('housing'); // asks about housing
    });

    test('debtPaymentEstimate calculates monthly payment correctly', () => {
        const msg = debtPaymentEstimate(profileWith({ debtAmount: 25000 }));
        expect(msg).toContain('$25,000');
        expect(msg).toMatch(/\$\d+\/mo/); // shows monthly payment

        const noDebt = debtPaymentEstimate(profileWith({ debtAmount: 0 }));
        expect(noDebt).toContain('debt-free');
    });

    test('riskPersonality varies by profile and horizon', () => {
        const aggressive = riskPersonality(profileWith({ riskProfile: 'aggressive', age: 22, retirementAge: 65 }));
        expect(aggressive).toContain('aggressive');
        expect(aggressive).toContain('9%');

        const conservative = riskPersonality(profileWith({ riskProfile: 'conservative', age: 22, retirementAge: 65 }));
        expect(conservative).toContain('conservative');
        expect(conservative).toContain('5.5%');
    });
});

// ============================================================
//  NEGATIVE TESTS
// ============================================================

describe('Brain — Negative Tests', () => {
    test('estimateSalary returns a sensible default for unknown career', () => {
        const result = estimateSalary('underwater basket weaving');
        expect(result.base).toBeGreaterThan(0);
        expect(result.base).toBe(58000); // default fallback
        expect(result.label).toBe('underwater basket weaving'); // echoes the input back
    });

    test('adjustSalaryForCity handles zero and sub-zero COL multipliers', () => {
        // COL of 0 (shouldn't happen but should not crash)
        const zero = adjustSalaryForCity(80000, 0);
        expect(zero).toBeGreaterThan(0);
        expect(typeof zero).toBe('number');

        // COL of 1.0 (national avg — no adjustment)
        const national = adjustSalaryForCity(80000, 1.0);
        expect(national).toBe(80000);
    });

    test('deriveMonthlyExpenses handles missing/undefined profile fields', () => {
        // Minimal profile — all defaults
        const expenses = deriveMonthlyExpenses({});
        // Should not throw, should return positive numbers
        expect(expenses.total).toBeGreaterThan(0);
        expect(typeof expenses.rent).toBe('number');
        expect(typeof expenses.transport).toBe('number');
    });

    test('salaryWithCOL generates valid message even with empty profile', () => {
        const msg = salaryWithCOL({});
        expect(typeof msg).toBe('string');
        expect(msg.length).toBeGreaterThan(50); // not empty
        expect(msg).toContain('$'); // includes dollar figures
    });

    test('emergencyGoal handles missing emergencyReady field', () => {
        const msg = emergencyGoal({});
        expect(typeof msg).toBe('string');
        expect(msg).toContain('$'); // includes dollar amount
    });
});
