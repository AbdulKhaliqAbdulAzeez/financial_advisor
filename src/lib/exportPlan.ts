'use client';
// ============================================================
//  exportPlan.ts — Sprint 1.2: "Download my Plan" utility
//  Generates a clean JSON export of the user's financial plan
//  and triggers a browser download.
// ============================================================

import type { UserProfile } from './types';
import type { CashFlow, Milestones } from './projections';

interface PlanExport {
    exportedAt: string;
    profile: {
        age: number;
        retirementAge: number;
        career: string;
        salary: number;
        city: string;
        housing: string;
        transport: string;
        savings: number;
        debtAmount: number;
        riskProfile: string;
    };
    cashFlow: {
        grossMonthly: number;
        netMonthly: number;
        expenses: number;
        surplus: number;
        savingsRate: number;
        effectiveTaxRate: number;
    };
    milestones: {
        emergencyFundMonth: number;
        debtFreeMonth: number;
        hundredKMonth: number;
        timeline: Array<{ month: number; label: string; value: number }>;
    };
}

/**
 * Builds a clean JSON representation of the user's financial plan
 * and triggers a download as `wealthwise-plan.json`.
 */
export function downloadPlanAsJSON(
    profile: UserProfile,
    milestones: Milestones,
    cashFlow: CashFlow,
): void {
    const plan: PlanExport = {
        exportedAt: new Date().toISOString(),
        profile: {
            age: profile.age,
            retirementAge: profile.retirementAge,
            career: profile.career,
            salary: profile.salary,
            city: profile.futureCity || profile.currentCity || '',
            housing: profile.housing,
            transport: profile.transport,
            savings: profile.savings,
            debtAmount: profile.debtAmount,
            riskProfile: profile.riskProfile,
        },
        cashFlow: {
            grossMonthly: cashFlow.grossMonthly,
            netMonthly: cashFlow.netMonthly,
            expenses: cashFlow.expenses,
            surplus: cashFlow.surplus,
            savingsRate: cashFlow.savingsRate,
            effectiveTaxRate: cashFlow.effectiveTaxRate,
        },
        milestones: {
            emergencyFundMonth: milestones.emergencyFundMonth,
            debtFreeMonth: milestones.debtFreeMonth,
            hundredKMonth: milestones.hundredKMonth,
            timeline: milestones.timeline.map(m => ({
                month: m.month,
                label: m.label,
                value: m.value,
            })),
        },
    };

    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wealthwise-plan.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
