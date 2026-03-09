// ============================================================
//  portfolioAllocation.ts — Recommended Investment Allocation
//  Given a UserProfile → returns allocation percentages across
//  Emergency Fund, 401(k), Roth IRA, Brokerage, etc.
// ============================================================

import type { UserProfile } from './types';

export interface AllocationSlice {
    name: string;
    emoji: string;
    pct: number;
    monthlyAmount: number;
    color: string;
    note: string;
}

/**
 * Returns recommended investment allocation based on profile.
 * Allocates monthly surplus across account types based on age,
 * income, existing accounts, risk profile, and debt situation.
 */
export function calcPortfolioAllocation(
    profile: UserProfile,
    monthlySurplus: number,
): AllocationSlice[] {
    const surplus = Math.max(0, monthlySurplus);
    const age = profile.age ?? 22;
    const hasDebt = (profile.debtAmount ?? 0) > 0;
    const has401k = profile.employer401kMatch && profile.employer401kMatch > 0;
    const hasEmergency = (profile.savings ?? 0) >= (profile.derivedMonthlyExpenses ?? 2000) * 3;
    const risk = profile.riskProfile ?? 'moderate';

    const slices: AllocationSlice[] = [];
    let remaining = 100; // percentage points to allocate

    // Priority 1: Emergency Fund (if not funded)
    if (!hasEmergency) {
        const emPct = hasDebt ? 15 : 25;
        slices.push({
            name: 'Emergency Fund (HYSA)',
            emoji: '🏦',
            pct: emPct,
            monthlyAmount: Math.round(surplus * emPct / 100),
            color: '#4fc3f7',
            note: `4.5% APY — build to $${Math.round((profile.derivedMonthlyExpenses ?? 2000) * 3).toLocaleString()}`,
        });
        remaining -= emPct;
    }

    // Priority 2: Debt payoff (if high-interest)
    if (hasDebt) {
        const debtType = profile.debtBreakdown ?? 'student';
        const debtPct = debtType === 'credit_card' ? 30 : debtType === 'mixed' ? 20 : 10;
        slices.push({
            name: 'Extra Debt Payments',
            emoji: '💳',
            pct: Math.min(debtPct, remaining),
            monthlyAmount: Math.round(surplus * Math.min(debtPct, remaining) / 100),
            color: '#ff6b6b',
            note: debtType === 'credit_card'
                ? 'At 24% APR, every extra dollar saved is huge'
                : 'Pay above minimum to save on interest',
        });
        remaining -= Math.min(debtPct, remaining);
    }

    // Priority 3: 401(k) up to match
    if (has401k) {
        const matchPct = Math.min(20, remaining);
        slices.push({
            name: '401(k) to Match',
            emoji: '🏛️',
            pct: matchPct,
            monthlyAmount: Math.round(surplus * matchPct / 100),
            color: '#7c6aff',
            note: `${Math.round((profile.employer401kMatch ?? 0) * 100)}% employer match = free money!`,
        });
        remaining -= matchPct;
    }

    // Priority 4: Roth IRA (if under income limit and age-appropriate)
    if (remaining > 0 && (profile.salary ?? 0) < 161000) {
        const rothPct = Math.min(age < 30 ? 25 : 20, remaining);
        slices.push({
            name: 'Roth IRA',
            emoji: '🌱',
            pct: rothPct,
            monthlyAmount: Math.round(surplus * rothPct / 100),
            color: '#00f5c4',
            note: 'Tax-free growth + withdrawals — max $7,000/yr',
        });
        remaining -= rothPct;
    }

    // Priority 5: Taxable Brokerage
    if (remaining > 0) {
        const brokerPct = Math.min(remaining, 30);
        const allocation = risk === 'aggressive' ? 'VTI/VXUS (90/10 stocks)'
            : risk === 'conservative' ? 'VTI/BND (60/40 blend)'
                : 'VTI/VXUS/BND (80/20 blend)';
        slices.push({
            name: 'Brokerage (Index Funds)',
            emoji: '📈',
            pct: brokerPct,
            monthlyAmount: Math.round(surplus * brokerPct / 100),
            color: '#ffb347',
            note: allocation,
        });
        remaining -= brokerPct;
    }

    // Priority 6: Fun / Goals
    if (remaining > 0) {
        slices.push({
            name: 'Goals & Fun Money',
            emoji: '🎯',
            pct: remaining,
            monthlyAmount: Math.round(surplus * remaining / 100),
            color: '#ff6b9d',
            note: profile.shortTermGoal === 'travel' ? 'Travel fund'
                : profile.shortTermGoal === 'wedding' ? 'Wedding fund'
                    : 'Short-term savings for life goals',
        });
    }

    return slices;
}
