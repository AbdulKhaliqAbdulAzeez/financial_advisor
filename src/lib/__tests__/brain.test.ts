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
        expect(expenses.total).toBe(
            expenses.rent + expenses.transport + expenses.groceries + expenses.hobbies +
            expenses.conveniences + expenses.healthInsurance + expenses.partnerDebt +
            expenses.childcare + expenses.familySupport + expenses.utilities + expenses.commute
        );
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

// ============================================================
//  Phase 1 — Transport mode expenses
// ============================================================

describe('Brain — Phase 1 transport-mode expense derivation', () => {
    test('transit mode uses transit cost', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Jersey City, NJ',
            transportMode: 'transit',
        }));
        // Transit cost should be modest (city transit pass)
        expect(expenses.transport).toBeLessThan(200);
        expect(expenses.transport).toBeGreaterThan(0);
    });

    test('finance mode with explicit costs uses exact amounts', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Jersey City, NJ',
            transportMode: 'finance',
            carPaymentMonthly: 500,
            carInsuranceMonthly: 170,
            fuelMonthly: 150,
            maintenanceMonthly: 80,
        }));
        expect(expenses.transport).toBe(500 + 170 + 150 + 80);
    });

    test('own_paid mode with zero payment still includes running costs', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Jersey City, NJ',
            transportMode: 'own_paid',
            carPaymentMonthly: 0,
            carInsuranceMonthly: 120,
            fuelMonthly: 100,
            maintenanceMonthly: 50,
        }));
        expect(expenses.transport).toBe(0 + 120 + 100 + 50);
    });

    test('lease mode estimates defaults when no explicit amounts given', () => {
        // Use a sparse profile so carPaymentMonthly etc. are undefined (not 0 from DEFAULT_PROFILE)
        const expenses = deriveMonthlyExpenses({
            currentCity: 'Jersey City, NJ',
            transportMode: 'lease',
        });
        // Should have non-zero transport with estimated values
        expect(expenses.transport).toBeGreaterThan(300);
    });

    test('legacy transport field used as fallback when no transportMode', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            transport: 'own_car',
            transportMode: undefined,
        }));
        expect(expenses.transport).toBeGreaterThan(0);
    });
});

// ============================================================
//  Phase 1 — Spending/subscription expense derivation
// ============================================================

describe('Brain — Phase 1 spending expense derivation', () => {
    test('dining frequency affects grocery cost', () => {
        const lowDining = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            eatOutMealsPerWeek: 1,
        }));
        const highDining = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            eatOutMealsPerWeek: 8,
        }));
        expect(highDining.groceries).toBeGreaterThan(lowDining.groceries);
    });

    test('subscriptionMonthly overrides legacy conveniences calculation', () => {
        const withSub = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            subscriptionMonthly: 120,
            annualIrregularCosts: 0,
            impulseSpendFrequency: 'rare',
        }));
        // 120 sub + 0 irregular + 0 impulse = 120
        expect(withSub.conveniences).toBe(120);
    });

    test('annual irregular costs are amortized monthly', () => {
        const withIrregular = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            subscriptionMonthly: 50,
            annualIrregularCosts: 2400,
            impulseSpendFrequency: 'rare',
        }));
        // 50 sub + 200 (2400/12) irregular = 250
        expect(withIrregular.conveniences).toBe(250);
    });

    test('impulse spend frequency adds to monthly conveniences', () => {
        const monthly = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            subscriptionMonthly: 50,
            annualIrregularCosts: 0,
            impulseSpendFrequency: 'monthly',
        }));
        const weekly = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            subscriptionMonthly: 50,
            annualIrregularCosts: 0,
            impulseSpendFrequency: 'weekly',
        }));
        // monthly adds 40, weekly adds 120
        expect(monthly.conveniences).toBe(50 + 40);
        expect(weekly.conveniences).toBe(50 + 120);
    });

    test('partner debt included when finances are shared', () => {
        const shared = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            hasPartner: true,
            financeMergeLevel: 'split_bills',
            partnerDebtMonthly: 400,
        }));
        expect(shared.partnerDebt).toBe(400);
        expect(shared.total).toBeGreaterThan(0);

        const separate = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            hasPartner: true,
            financeMergeLevel: 'separate',
            partnerDebtMonthly: 400,
        }));
        expect(separate.partnerDebt).toBe(0);
    });

    test('partner debt excluded when no partner', () => {
        const noPartner = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            hasPartner: false,
            partnerDebtMonthly: 400,
        }));
        expect(noPartner.partnerDebt).toBe(0);
    });

    test('total includes partner debt in sum', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            hasPartner: true,
            financeMergeLevel: 'fully_combined',
            partnerDebtMonthly: 300,
        }));
        expect(expenses.total).toBe(
            expenses.rent + expenses.transport + expenses.groceries +
            expenses.hobbies + expenses.conveniences + expenses.healthInsurance +
            expenses.partnerDebt + expenses.childcare + expenses.familySupport +
            expenses.utilities
        );
    });
});

// ============================================================
//  Phase 2 — Housing, Childcare, Family Support, Utilities, Debt
// ============================================================

describe('Brain — Phase 2: Housing Monthly Override', () => {
    test('uses explicit housingMonthly when provided', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            housing: 'solo_rent',
            housingMonthly: 1800,
        }));
        expect(expenses.rent).toBe(1800);
    });

    test('falls back to city estimate when housingMonthly is 0', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            housing: 'solo_rent',
            housingMonthly: 0,
        }));
        expect(expenses.rent).toBeGreaterThan(0);
        expect(expenses.rent).not.toBe(0);
    });

    test('still respects housing type for fallback estimates', () => {
        const roommate = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            housing: 'roommates',
            housingMonthly: 0,
        }));
        const solo = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            housing: 'solo_rent',
            housingMonthly: 0,
        }));
        expect(roommate.rent).toBeLessThan(solo.rent);
    });
});

describe('Brain — Phase 2: Childcare Costs', () => {
    test('includes childcare in total when > 0', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            childcareMonthly: 1300,
        }));
        expect(expenses.childcare).toBe(1300);
        expect(expenses.total).toBeGreaterThanOrEqual(1300);
    });

    test('childcare is 0 when not provided', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
        }));
        expect(expenses.childcare).toBe(0);
    });
});

describe('Brain — Phase 2: Family Support', () => {
    test('includes family support in total when > 0', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            familySupportMonthly: 500,
        }));
        expect(expenses.familySupport).toBe(500);
        expect(expenses.total).toBeGreaterThanOrEqual(500);
    });

    test('family support is 0 when not provided', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
        }));
        expect(expenses.familySupport).toBe(0);
    });
});

describe('Brain — Phase 2: Utilities', () => {
    test('uses explicit utility amounts when provided', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            utilitiesMonthly: 120,
            internetMonthly: 65,
            parkingMonthly: 30,
        }));
        expect(expenses.utilities).toBe(215);
    });

    test('falls back to COL-adjusted estimate when utilities are 0', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            utilitiesMonthly: 0,
            internetMonthly: 0,
            parkingMonthly: 0,
        }));
        expect(expenses.utilities).toBeGreaterThan(0);
    });

    test('total includes all Phase 2 cost categories', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            housingMonthly: 1500,
            utilitiesMonthly: 100,
            internetMonthly: 60,
            parkingMonthly: 0,
            childcareMonthly: 1200,
            familySupportMonthly: 300,
            hasPartner: true,
            financeMergeLevel: 'fully_combined',
            partnerDebtMonthly: 200,
        }));
        expect(expenses.rent).toBe(1500);
        expect(expenses.childcare).toBe(1200);
        expect(expenses.familySupport).toBe(300);
        expect(expenses.utilities).toBe(160);
        expect(expenses.partnerDebt).toBe(200);
        expect(expenses.total).toBe(
            expenses.rent + expenses.transport + expenses.groceries +
            expenses.hobbies + expenses.conveniences + expenses.healthInsurance +
            expenses.partnerDebt + expenses.childcare + expenses.familySupport +
            expenses.utilities + expenses.commute
        );
    });
});

// ============================================================
//  Phase 3 — Brain Tests
// ============================================================

describe('Brain — Phase 3: Commute Costs', () => {
    test('includes commute cost in total when > 0', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            commuteMonthly: 280,
        }));
        expect(expenses.commute).toBe(280);
        expect(expenses.total).toBeGreaterThanOrEqual(280);
    });

    test('commute is 0 when remote or not set', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            commuteMonthly: 0,
        }));
        expect(expenses.commute).toBe(0);
    });
});

describe('Brain — Phase 3: Health Insurance Premium Override', () => {
    test('uses explicit premium when set', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            healthInsurance: 'marketplace',
            healthInsurancePremium: 420,
        }));
        expect(expenses.healthInsurance).toBe(420);
    });

    test('falls back to category estimate when premium is 0', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            healthInsurance: 'marketplace',
            healthInsurancePremium: 0,
        }));
        expect(expenses.healthInsurance).toBe(350);
    });
});

describe('Brain — Phase 3: Emergency Goal with Career Risk', () => {
    test('emergency goal uses unemployment buffer months', () => {
        const msg = emergencyGoal(profileWith({
            currentCity: 'Austin, TX',
            emergencyReady: 'card',
            unemploymentBufferMonths: 6,
        }));
        expect(msg).toContain('6 months');
    });

    test('emergency goal mentions career risk for high-risk users', () => {
        const msg = emergencyGoal(profileWith({
            currentCity: 'Austin, TX',
            emergencyReady: 'cash',
            unemploymentBufferMonths: 9,
            layoffRiskPerception: 'high',
        }));
        expect(msg).toContain('9-month');
        expect(msg).toContain('career risk');
    });

    test('total includes all Phase 3 cost categories', () => {
        const expenses = deriveMonthlyExpenses(profileWith({
            currentCity: 'Austin, TX',
            housingMonthly: 1500,
            utilitiesMonthly: 100,
            internetMonthly: 60,
            parkingMonthly: 0,
            childcareMonthly: 1200,
            familySupportMonthly: 300,
            commuteMonthly: 200,
            healthInsurancePremium: 350,
            hasPartner: true,
            financeMergeLevel: 'fully_combined',
            partnerDebtMonthly: 200,
        }));
        expect(expenses.rent).toBe(1500);
        expect(expenses.childcare).toBe(1200);
        expect(expenses.familySupport).toBe(300);
        expect(expenses.utilities).toBe(160);
        expect(expenses.commute).toBe(200);
        expect(expenses.healthInsurance).toBe(350);
        expect(expenses.partnerDebt).toBe(200);
        expect(expenses.total).toBe(
            expenses.rent + expenses.transport + expenses.groceries +
            expenses.hobbies + expenses.conveniences + expenses.healthInsurance +
            expenses.partnerDebt + expenses.childcare + expenses.familySupport +
            expenses.utilities + expenses.commute
        );
    });
});
