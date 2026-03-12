'use client';
// ============================================================
//  ActionCenterView — assembles the "What to do next" domain
//  view inside the Shell's 12-column bento grid.
//
//  Row 1: ActionCarousel (span 8) + EmergencyFundTracker (span 4)
//  Row 2: AIAdvisorCTA (span 12)
//
//  All data is live — sourced from projection engine.
// ============================================================

import { useMemo } from 'react';
import type { V2ViewProps } from '../DashboardV2Root';
import { ActionCarousel, type ActionStep as CarouselStep } from '../ActionCarousel';
import { EmergencyFundTracker } from '../EmergencyFundTracker';

/* ── Helpers ───────────────────────────────────────────────── */

/**
 * Map the projection engine's ActionStep (title + detail) to
 * the carousel widget's format (id, title, description, priority).
 * Priority is heuristic: first 2 steps = high, next 2 = medium, rest = low.
 */
function mapActionSteps(
    steps: { title: string; detail: string }[],
): CarouselStep[] {
    return steps.map((s, i) => ({
        id: `action-${i}`,
        title: s.title,
        description: s.detail,
        priority: i < 2 ? 'high' : i < 4 ? 'medium' : 'low',
    }));
}

/* ── Component ─────────────────────────────────────────────── */

export function ActionCenterView({ profile, model }: V2ViewProps) {
    const { actionPlan, emergencyGoal, savingsSummary } = model;

    const carouselSteps = useMemo(
        () => mapActionSteps(actionPlan),
        [actionPlan],
    );

    /* Emergency fund metrics */
    const saved = profile.savings ?? 0;
    const target = emergencyGoal;
    const monthlyExpenses = savingsSummary.monthlyExpenses || 1;
    const monthsCovered = Math.round((saved / monthlyExpenses) * 10) / 10;
    /* Target months based on risk profile */
    const targetMonths = (profile.riskProfile === 'aggressive') ? 3
        : (profile.riskProfile === 'conservative') ? 9 : 6;

    return (
        <div className="v2-action-center">
            {/* Row 1 — Action carousel (8 cols) + Emergency fund (4 cols) */}
            <ActionCarousel
                steps={carouselSteps.length > 0 ? carouselSteps : [{
                    id: 'empty',
                    title: 'All caught up!',
                    description: 'No action items right now — your finances are on track.',
                    priority: 'low',
                }]}
                title="Your Action Plan"
                description="Personalized next steps ranked by impact. High-priority items (red) have the biggest effect on your financial health — tackle those first."
                className="v2-action-center__carousel"
            />
            <EmergencyFundTracker
                saved={saved}
                target={target}
                monthsCovered={monthsCovered}
                targetMonths={targetMonths}
                title="Emergency Fund"
                description={`A liquid cash cushion for unexpected events (medical bills, job loss). Target: ${targetMonths} months of expenses, based on your career risk profile.`}
                className="v2-action-center__efund"
            />

        </div>
    );
}

ActionCenterView.displayName = 'ActionCenterView';
