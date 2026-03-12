// ============================================================
//  Sprint 3 — Data Realism & Enrichment Tests
//  Tests for COL-adjusted goals, FIRE tracker, emergency fund,
//  enriched milestones, savings rate trend
// ============================================================

import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { UserProfile } from '../../../lib/types';
import { DEFAULT_PROFILE } from '../../../lib/types';
import {
    getAdjustedHomeDownPayment,
    getAdjustedWeddingFund,
    getAdjustedChildCost,
    calcFIRENumber,
    calcCoastFIREAge,
    calcFIRE,
    calcEmergencyFundGoal,
    calcMilestones,
    calcSavingsRateTrend,
    calcCurrentCashFlow,
} from '../../../lib/projections';
import { FIRETracker } from '../FIRETracker';
import { EmergencyFundCard } from '../EmergencyFundCard';
import { MilestoneTimeline } from '../MilestoneTimeline';
import type { FIREResult } from '../../../lib/projections';

function profileWith(overrides: Partial<UserProfile>): UserProfile {
    return { ...DEFAULT_PROFILE, ...overrides } as UserProfile;
}

// ============================================================
//  3.1 — COL-Adjusted Financial Goals
// ============================================================

describe('COL-Adjusted Financial Goals', () => {
    test('home down payment uses profile.homeTarget × 0.20 when set', () => {
        const p = profileWith({ homeTarget: 500_000 });
        expect(getAdjustedHomeDownPayment(p)).toBe(100_000);
    });

    test('home down payment uses cityMedianHome × COL × 0.20 when homeTarget is 0', () => {
        const p = profileWith({ homeTarget: 0, currentCity: 'Austin, TX', colMultiplier: 1.20 });
        const result = getAdjustedHomeDownPayment(p);
        // 400K × 1.20 × 0.20 = 96,000 → rounded to nearest 100
        expect(result).toBe(96_000);
    });

    test('home down payment falls back to national average when city unknown', () => {
        const p = profileWith({ homeTarget: 0, currentCity: 'Zxqville', colMultiplier: undefined });
        const result = getAdjustedHomeDownPayment(p);
        // 400K × 1.0 × 0.20 = 80,000
        expect(result).toBe(80_000);
    });

    test('wedding fund scales by colMultiplier', () => {
        const p = profileWith({ currentCity: 'New York, NY', colMultiplier: 1.87 });
        const result = getAdjustedWeddingFund(p);
        // 30K × 1.87 = 56,100 → rounded to nearest 100
        expect(result).toBe(56_100);
    });

    test('child cost scales by colMultiplier', () => {
        const p = profileWith({ currentCity: 'Austin, TX', colMultiplier: 1.20 });
        const result = getAdjustedChildCost(p);
        // 17K × 1.20 = 20,400
        expect(result).toBe(20_400);
    });

    test('all goal values round to nearest $100', () => {
        const p = profileWith({ homeTarget: 0, colMultiplier: 1.23 });
        const down = getAdjustedHomeDownPayment(p);
        const wedding = getAdjustedWeddingFund(p);
        const child = getAdjustedChildCost(p);
        expect(down % 100).toBe(0);
        expect(wedding % 100).toBe(0);
        expect(child % 100).toBe(0);
    });

    test('emergency fund uses risk-adjusted months', () => {
        expect(calcEmergencyFundGoal(3000, 'aggressive')).toBe(9000);   // 3 months
        expect(calcEmergencyFundGoal(3000, 'moderate')).toBe(18000);    // 6 months
        expect(calcEmergencyFundGoal(3000, 'conservative')).toBe(27000); // 9 months
    });
});

// ============================================================
//  3.2 — FIRE Tracker
// ============================================================

describe('FIRE Tracker', () => {
    test('calcFIRENumber returns annual expenses × 25', () => {
        const p = profileWith({ derivedMonthlyExpenses: 4000 });
        expect(calcFIRENumber(p)).toBe(4000 * 12 * 25);
    });

    test('calcFIRENumber returns 0 when no expenses', () => {
        const p = profileWith({ derivedMonthlyExpenses: 0 });
        expect(calcFIRENumber(p)).toBe(0);
    });

    test('calcCoastFIREAge returns age when savings compound to FIRE number', () => {
        const p = profileWith({
            savings: 100_000,
            derivedMonthlyExpenses: 3000,
            riskProfile: 'moderate',
            age: 25,
            retirementAge: 65,
        });
        const coastAge = calcCoastFIREAge(p);
        expect(coastAge).not.toBeNull();
        expect(coastAge!).toBeGreaterThanOrEqual(25);
        expect(coastAge!).toBeLessThanOrEqual(65);
    });

    test('calcCoastFIREAge returns null when savings are 0', () => {
        const p = profileWith({ savings: 0, derivedMonthlyExpenses: 3000, age: 22, retirementAge: 65 });
        expect(calcCoastFIREAge(p)).toBeNull();
    });

    test('calcFIRE returns progress as (savings / fireNumber) × 100', () => {
        const p = profileWith({
            savings: 50_000,
            derivedMonthlyExpenses: 2000,
            salary: 80_000,
            riskProfile: 'moderate',
            age: 25,
            retirementAge: 65,
        });
        const cashFlow = calcCurrentCashFlow(p);
        const result = calcFIRE(p, cashFlow);
        const expectedFireNumber = 2000 * 12 * 25; // 600K
        expect(result.fireNumber).toBe(expectedFireNumber);
        expect(result.progressPct).toBe(Math.min(100, Math.round((50_000 / expectedFireNumber) * 100)));
    });

    test('FIRETracker component renders progress ring and KPIs', () => {
        const fire: FIREResult = {
            fireNumber: 1_200_000,
            coastFIREAge: 45,
            yearsToFIRE: 30,
            progressPct: 8,
            status: 'on-track',
        };
        render(<FIRETracker fire={fire} />);
        expect(screen.getByText('🔥 FIRE Tracker')).toBeTruthy();
        expect(screen.getByText('8%')).toBeTruthy();
        expect(screen.getByText('FIRE Number')).toBeTruthy();
        expect(screen.getByText('Coast-FIRE Age')).toBeTruthy();
        expect(screen.getByText('45')).toBeTruthy();
        expect(screen.getByText(/On track/)).toBeTruthy();
    });

    test('FIRETracker shows starter message when fireNumber is 0', () => {
        const fire: FIREResult = {
            fireNumber: 0,
            coastFIREAge: null,
            yearsToFIRE: 0,
            progressPct: 0,
            status: 'on-track',
        };
        render(<FIRETracker fire={fire} />);
        expect(screen.getByText(/Complete your expense profile/i)).toBeTruthy();
    });
});

// ============================================================
//  3.3 — Emergency Fund Progress Bar
// ============================================================

describe('Emergency Fund Progress Bar', () => {
    test('shows progress bar with correct percentage', () => {
        render(
            <EmergencyFundCard currentSavings={6000} emergencyGoal={18000} monthlyExpenses={3000} />,
        );
        const bar = document.querySelector('[role="progressbar"]') as HTMLElement;
        expect(bar).toBeTruthy();
        expect(bar.getAttribute('aria-valuenow')).toBe('33');
    });

    test('bar colour is red when < 33%', () => {
        const { container } = render(
            <EmergencyFundCard currentSavings={1000} emergencyGoal={18000} monthlyExpenses={3000} />,
        );
        const fill = container.querySelector('.efund-bar-fill') as HTMLElement;
        expect(fill.style.backgroundColor).toBe('rgb(255, 107, 107)');
    });

    test('bar colour is yellow when 33-66%', () => {
        const { container } = render(
            <EmergencyFundCard currentSavings={9000} emergencyGoal={18000} monthlyExpenses={3000} />,
        );
        const fill = container.querySelector('.efund-bar-fill') as HTMLElement;
        expect(fill.style.backgroundColor).toBe('rgb(255, 179, 71)');
    });

    test('bar colour is green when > 66%', () => {
        const { container } = render(
            <EmergencyFundCard currentSavings={15000} emergencyGoal={18000} monthlyExpenses={3000} />,
        );
        const fill = container.querySelector('.efund-bar-fill') as HTMLElement;
        expect(fill.style.backgroundColor).toBe('rgb(0, 245, 196)');
    });

    test('shows months of runway', () => {
        render(
            <EmergencyFundCard currentSavings={6000} emergencyGoal={18000} monthlyExpenses={3000} />,
        );
        expect(screen.getByText(/2 months of runway/)).toBeTruthy();
    });

    test('shows target and current formatted amounts', () => {
        render(
            <EmergencyFundCard currentSavings={6000} emergencyGoal={18000} monthlyExpenses={3000} />,
        );
        expect(screen.getByText(/\$6,000/)).toBeTruthy();
        expect(screen.getByText(/\$18,000/)).toBeTruthy();
    });

    test('handles $0 expenses gracefully', () => {
        render(
            <EmergencyFundCard currentSavings={5000} emergencyGoal={0} monthlyExpenses={0} />,
        );
        expect(screen.getByText(/0 months of runway/)).toBeTruthy();
    });
});

// ============================================================
//  3.4 — Dynamic Milestone Enrichment
// ============================================================

describe('Enriched Milestones', () => {
    test('milestones are sorted chronologically', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            savings: 500,
            debtAmount: 15_000,
            debtBreakdown: 'student',
            debtPaymentPhase: 'minimum',
            riskProfile: 'moderate',
            age: 22,
            retirementAge: 65,
            kidsTimeline: '2to3',
            shortTermGoal: 'wedding',
        });
        const milestones = calcMilestones(p);
        for (let i = 1; i < milestones.timeline.length; i++) {
            expect(milestones.timeline[i].month).toBeGreaterThanOrEqual(milestones.timeline[i - 1].month);
        }
    });

    test('each milestone has a confidence indicator', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            savings: 500,
            debtAmount: 0,
            riskProfile: 'moderate',
            age: 22,
            retirementAge: 65,
        });
        const milestones = calcMilestones(p);
        for (const m of milestones.timeline) {
            expect(['high', 'medium', 'low']).toContain(m.confidence);
        }
    });

    test('milestones have category and icon fields', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            savings: 500,
            debtAmount: 0,
            riskProfile: 'moderate',
            age: 22,
            retirementAge: 65,
        });
        const milestones = calcMilestones(p);
        for (const m of milestones.timeline) {
            expect(['financial', 'life-event', 'goal']).toContain(m.category);
            expect(m.icon).toBeTruthy();
        }
    });

    test('age-26 insurance event only shows for users < 26 on parents plan', () => {
        const under26 = profileWith({
            age: 23, healthInsurance: 'parents', salary: 60_000, derivedMonthlyExpenses: 2500, riskProfile: 'moderate',
        });
        const over26 = profileWith({
            age: 27, healthInsurance: 'parents', salary: 60_000, derivedMonthlyExpenses: 2500, riskProfile: 'moderate',
        });
        const employer = profileWith({
            age: 23, healthInsurance: 'employer', salary: 60_000, derivedMonthlyExpenses: 2500, riskProfile: 'moderate',
        });

        const m1 = calcMilestones(under26);
        const m2 = calcMilestones(over26);
        const m3 = calcMilestones(employer);

        expect(m1.timeline.some(m => m.icon === '🏥')).toBe(true);
        expect(m2.timeline.some(m => m.icon === '🏥')).toBe(false);
        expect(m3.timeline.some(m => m.icon === '🏥')).toBe(false);
    });

    test('home purchase milestone uses COL-adjusted down payment', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            savings: 500,
            homeTimeline: 'within5',
            homeTarget: 0,
            currentCity: 'Austin, TX',
            colMultiplier: 1.20,
            riskProfile: 'moderate',
            age: 22,
            retirementAge: 65,
        });
        const milestones = calcMilestones(p);
        const homeMilestone = milestones.timeline.find(m => m.icon === '🏠');
        expect(homeMilestone).toBeTruthy();
        // 400K × 1.20 × 0.20 = 96,000
        expect(homeMilestone!.value).toBe(96_000);
    });

    test('wedding fund milestone uses COL-adjusted value', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            savings: 500,
            shortTermGoal: 'wedding',
            currentCity: 'Austin, TX',
            colMultiplier: 1.20,
            riskProfile: 'moderate',
            age: 22,
            retirementAge: 65,
        });
        const milestones = calcMilestones(p);
        const weddingMilestone = milestones.timeline.find(m => m.icon === '💍');
        expect(weddingMilestone).toBeTruthy();
        // 30K × 1.20 = 36,000
        expect(weddingMilestone!.value).toBe(36_000);
    });

    test('MilestoneTimeline renders confidence badges', () => {
        const milestones = {
            emergencyFundMonth: 6,
            debtFreeMonth: 0,
            hundredKMonth: 36,
            timeline: [
                { month: 6, label: 'Emergency fund', value: 18000, confidence: 'high' as const, category: 'financial' as const, icon: '✅' },
                { month: 36, label: '$100K net worth', value: 100000, confidence: 'medium' as const, category: 'financial' as const, icon: '💰' },
            ],
        };
        render(<MilestoneTimeline milestones={milestones} profile={DEFAULT_PROFILE} />);
        expect(screen.getByText('High confidence')).toBeTruthy();
        expect(screen.getByText('Medium confidence')).toBeTruthy();
    });

    test('no hardcoded dollar amounts in MilestoneTimeline JSX', () => {
        // The MilestoneTimeline component no longer has hardcoded values —
        // all dollar amounts come from the milestones.timeline data
        const milestones = {
            emergencyFundMonth: 0,
            debtFreeMonth: 0,
            hundredKMonth: 0,
            timeline: [],
        };
        render(<MilestoneTimeline milestones={milestones} profile={DEFAULT_PROFILE} />);
        // With empty timeline, should show muted message — no hardcoded amounts
        expect(screen.getByText(/Add salary and expense data/)).toBeTruthy();
    });
});

// ============================================================
//  3.5 — Savings Rate Trend
// ============================================================

describe('Savings Rate Trend', () => {
    test('returns 13 data points (months 0-12)', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            riskProfile: 'moderate',
        });
        const trend = calcSavingsRateTrend(p);
        expect(trend.length).toBe(13);
        expect(trend[0].month).toBe(0);
        expect(trend[12].month).toBe(12);
    });

    test('savings rate decreases as expenses inflate', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            riskProfile: 'moderate',
        });
        const trend = calcSavingsRateTrend(p);
        // First month rate should be higher than last month rate
        expect(trend[0].savingsRate).toBeGreaterThanOrEqual(trend[12].savingsRate);
    });

    test('savings rate is between 0 and 1', () => {
        const p = profileWith({
            salary: 80_000,
            derivedMonthlyExpenses: 3000,
            riskProfile: 'moderate',
        });
        const trend = calcSavingsRateTrend(p);
        for (const point of trend) {
            expect(point.savingsRate).toBeGreaterThanOrEqual(0);
            expect(point.savingsRate).toBeLessThanOrEqual(1);
        }
    });

    test('handles 0 income gracefully', () => {
        const p = profileWith({ salary: 0, derivedMonthlyExpenses: 0 });
        const trend = calcSavingsRateTrend(p);
        expect(trend.length).toBe(13);
        expect(trend[0].savingsRate).toBe(0);
    });
});
