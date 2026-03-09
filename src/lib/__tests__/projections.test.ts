// ============================================================
//  Sprint 3 — projections.test.ts (TDD RED first)
//  Tests for the Financial Projection Engine
// ============================================================

import { describe, test, expect } from 'vitest';
import type { UserProfile } from '../types';
import { DEFAULT_PROFILE } from '../types';
import {
    projectNetWorth,
    calcDebtPayoff,
    calcMonthlyCashFlow,
    calcEmergencyFundGoal,
    calcMilestones,
} from '../projections';

function profileWith(overrides: Partial<UserProfile>): UserProfile {
    return { ...DEFAULT_PROFILE, ...overrides } as UserProfile;
}

// ============================================================
//  POSITIVE TESTS
// ============================================================

describe('Projections — Positive Tests', () => {
    test('calculates 10-year net worth trajectory', () => {
        const profile = profileWith({
            salary: 65000,
            derivedMonthlyExpenses: 3000,
            savings: 5000,
            debtAmount: 0,
            riskProfile: 'moderate', // 7% annual return
            age: 22,
            retirementAge: 65,
        });

        const trajectory = projectNetWorth(profile, 10);

        // Should return 120 monthly snapshots + initial = 121
        expect(trajectory.length).toBe(121);

        // First snapshot = starting state
        expect(trajectory[0].month).toBe(0);
        expect(trajectory[0].netWorth).toBeCloseTo(5000, -2);

        // Net worth should grow over time (salary > expenses → savings + compound)
        const finalNetWorth = trajectory[trajectory.length - 1].netWorth;
        expect(finalNetWorth).toBeGreaterThan(5000);
        // With $65k salary, ~$3k/mo expenses, 7% growth → expect >$100K after 10yr
        expect(finalNetWorth).toBeGreaterThan(100000);

        // Each snapshot should have required fields
        const sample = trajectory[12]; // month 12
        expect(sample).toHaveProperty('month');
        expect(sample).toHaveProperty('netWorth');
        expect(sample).toHaveProperty('totalSaved');
        expect(sample).toHaveProperty('totalInvested');
        expect(sample).toHaveProperty('debtRemaining');
    });

    test('calculates debt payoff date', () => {
        // $25k debt at 5.5%, standard 10-year plan
        const result = calcDebtPayoff(25000, 0.055, 400);

        // Should have a payoff month
        expect(result.payoffMonth).toBeGreaterThan(0);
        expect(result.payoffMonth).toBeLessThanOrEqual(120); // at most 10 years at $400/mo

        // Total paid > principal (interest adds up)
        expect(result.totalPaid).toBeGreaterThan(25000);

        // Total interest = totalPaid - principal
        expect(result.totalInterest).toBeCloseTo(result.totalPaid - 25000, 0);

        // Monthly payment matches what was provided
        expect(result.monthlyPayment).toBe(400);
    });

    test('adjusts growth based on risk profile', () => {
        const base = {
            salary: 65000,
            derivedMonthlyExpenses: 3000,
            savings: 5000,
            debtAmount: 0,
            age: 22,
            retirementAge: 65,
        };

        const conservative = projectNetWorth(profileWith({ ...base, riskProfile: 'conservative' }), 10);
        const moderate = projectNetWorth(profileWith({ ...base, riskProfile: 'moderate' }), 10);
        const aggressive = projectNetWorth(profileWith({ ...base, riskProfile: 'aggressive' }), 10);

        const cFinal = conservative[conservative.length - 1].netWorth;
        const mFinal = moderate[moderate.length - 1].netWorth;
        const aFinal = aggressive[aggressive.length - 1].netWorth;

        // Aggressive > Moderate > Conservative
        expect(aFinal).toBeGreaterThan(mFinal);
        expect(mFinal).toBeGreaterThan(cFinal);
    });

    test('calculates monthly cash flow correctly', () => {
        const cashFlow = calcMonthlyCashFlow(65000, 0.27, 3000);

        // Gross monthly
        expect(cashFlow.grossMonthly).toBeCloseTo(65000 / 12, 0);

        // Net monthly = gross - taxes
        expect(cashFlow.netMonthly).toBeLessThan(cashFlow.grossMonthly);

        // Surplus = net - expenses
        expect(cashFlow.surplus).toBe(cashFlow.netMonthly - cashFlow.expenses);

        // Savings rate = surplus / net
        expect(cashFlow.savingsRate).toBeGreaterThan(0);
        expect(cashFlow.savingsRate).toBeLessThan(1);
    });

    test('calculates emergency fund goal', () => {
        const goal = calcEmergencyFundGoal(3000); // $3k monthly expenses
        expect(goal).toBe(9000); // 3 months
    });

    test('calculates milestones correctly', () => {
        const profile = profileWith({
            salary: 75000,
            derivedMonthlyExpenses: 3200,
            savings: 2000,
            debtAmount: 20000,
            riskProfile: 'moderate',
            age: 23,
            retirementAge: 65,
        });

        const milestones = calcMilestones(profile);

        // Emergency fund milestone
        expect(milestones.emergencyFundMonth).toBeGreaterThan(0);

        // Debt-free milestone
        expect(milestones.debtFreeMonth).toBeGreaterThan(0);

        // $100K milestone
        expect(milestones.hundredKMonth).toBeGreaterThan(0);
        // Net worth milestones can come before debt payoff (investments grow faster than debt balance)
        expect(milestones.hundredKMonth).toBeGreaterThan(milestones.emergencyFundMonth);

        // All milestones have labels
        expect(milestones.timeline.length).toBeGreaterThanOrEqual(3);
        milestones.timeline.forEach(m => {
            expect(m).toHaveProperty('month');
            expect(m).toHaveProperty('label');
            expect(m).toHaveProperty('value');
        });
    });
});

// ============================================================
//  NEGATIVE TESTS
// ============================================================

describe('Projections — Negative Tests', () => {
    test('handles zero savings rate without division by zero errors', () => {
        // Expenses exactly equal take-home → zero savings rate
        const profile = profileWith({
            salary: 36000, // $3k/mo gross, ~$2.2k net
            derivedMonthlyExpenses: 2200, // basically net = expenses
            savings: 0,
            debtAmount: 0,
            riskProfile: 'moderate',
            age: 22,
            retirementAge: 65,
        });

        // Should not throw
        const trajectory = projectNetWorth(profile, 5);
        expect(trajectory.length).toBe(61); // 5 years + initial month
        // Net worth may be near zero but no NaN or Infinity
        trajectory.forEach(snap => {
            expect(isFinite(snap.netWorth)).toBe(true);
            expect(isNaN(snap.netWorth)).toBe(false);
        });
    });

    test('handles debt growth if payment is less than interest', () => {
        // $50k debt at 8%, only $100/mo payment (interest alone = ~$333/mo)
        const result = calcDebtPayoff(50000, 0.08, 100);

        // Should flag that the debt will never be paid off
        expect(result.neverPaidOff).toBe(true);
        expect(result.payoffMonth).toBe(Infinity);
    });

    test('handles negative monthly cash flow', () => {
        const profile = profileWith({
            salary: 30000,             // very low salary
            derivedMonthlyExpenses: 4000, // high expenses
            savings: 1000,
            debtAmount: 0,
            riskProfile: 'moderate',
            age: 22,
            retirementAge: 65,
        });

        const trajectory = projectNetWorth(profile, 5);

        // Net worth should shrink over time
        const finalNetWorth = trajectory[trajectory.length - 1].netWorth;
        expect(finalNetWorth).toBeLessThan(1000);

        // Cash flow is negative
        const cashFlow = calcMonthlyCashFlow(30000, 0.22, 4000);
        expect(cashFlow.surplus).toBeLessThan(0);
        expect(cashFlow.isNegative).toBe(true);
    });

    test('handles zero debt gracefully in payoff calc', () => {
        const result = calcDebtPayoff(0, 0, 0);
        expect(result.payoffMonth).toBe(0);
        expect(result.totalPaid).toBe(0);
        expect(result.neverPaidOff).toBe(false);
    });

    test('projectNetWorth handles zero years', () => {
        const profile = profileWith({ savings: 5000 });
        const trajectory = projectNetWorth(profile, 0);
        expect(trajectory.length).toBe(1); // just the initial snapshot
        expect(trajectory[0].netWorth).toBe(5000);
    });

    test('projectNetWorth does not produce NaN with missing derived fields', () => {
        // Profile without derived expenses → use 0 as default
        const profile = profileWith({ salary: 65000, savings: 5000 });
        delete (profile as any).derivedMonthlyExpenses;

        const trajectory = projectNetWorth(profile, 5);
        trajectory.forEach(snap => {
            expect(isFinite(snap.netWorth)).toBe(true);
        });
    });
});
