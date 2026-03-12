'use client';
// ============================================================
//  OverviewView — default landing view for the V2 dashboard.
//  Assembles NetWorthHero, HealthScore and KPICards into
//  the 12-column bento grid.
//
//  All data is live — sourced from profile + projections.
// ============================================================

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { V2ViewProps } from '../DashboardV2Root';
import { NetWorthHero } from '../NetWorthHero';
import { HealthScore, type HealthScoreFactor } from '../HealthScore';
import { KPICard } from '../KPICard';
import { AIAdvisorCTA } from '../AIAdvisorCTA';
import { ProfileIdentityBar } from '../ProfileIdentityBar';

/* ── Health Score derivation (0–100) ─────────────────────── */
interface HealthScoreBreakdown {
    total: number;
    factors: HealthScoreFactor[];
}

function computeHealthScore(
    savingsRate: number,
    debtToIncome: number,
    emergencyMonths: number,
    firePct: number,
): HealthScoreBreakdown {
    const srScore  = Math.min(30, Math.round((Math.max(0, savingsRate) / 0.25) * 30));
    const dtiScore = Math.max(0, Math.round((1 - Math.min(debtToIncome, 0.4) / 0.4) * 25));
    const efScore  = Math.min(25, Math.round((Math.min(emergencyMonths, 6) / 6) * 25));
    const fpScore  = Math.min(20, Math.round((Math.min(firePct, 15) / 15) * 20));

    return {
        total: Math.min(100, srScore + dtiScore + efScore + fpScore),
        factors: [
            { label: 'Savings rate',   pts: srScore,  max: 30 },
            { label: 'Debt ratio',     pts: dtiScore, max: 25 },
            { label: 'Emergency fund', pts: efScore,  max: 25 },
            { label: 'FIRE progress',  pts: fpScore,  max: 20 },
        ],
    };
}

/* ── Component ─────────────────────────────────────────────── */
export function OverviewView({ profile, model }: V2ViewProps) {
    const router = useRouter();
    const { cashFlow, savingsSummary, fire, scenarioProjection } = model;
    const retirementAge = model.assumptions.retirementAge;
    const now = new Date();
    const retirementYear = now.getFullYear() + (retirementAge - (profile.age ?? 22));

    /* P50 terminal value at retirement — the main hero number */
    const projectedRetirement = useMemo(() => {
        if (scenarioProjection.length === 0) return 0;
        return Math.round(scenarioProjection[scenarioProjection.length - 1].p50);
    }, [scenarioProjection]);

    /* Current net worth today (starting point) */
    const todayBalance = (profile.savings ?? 0) - (profile.debtAmount ?? 0);

    /* Monthly contribution drives the projection */
    const monthlySurplus = Math.max(0, cashFlow.surplus);
    const monthlyDelta = monthlySurplus > 0
        ? `+$${Math.round(monthlySurplus).toLocaleString()}/mo contribution`
        : undefined;
    const deltaDirection: 'up' | 'down' | 'neutral' = monthlySurplus > 0 ? 'up' : 'neutral';

    /* Subtitle: anchor the projection in time + show today's balance */
    const heroSubtitle = todayBalance > 0
        ? `projected by age ${retirementAge} (${retirementYear}) · today: $${todayBalance.toLocaleString()}`
        : `projected by age ${retirementAge} (${retirementYear}) · P50 expected`;

    /* Debt-to-income ratio */
    const grossMonthly = cashFlow.grossMonthly || 1;
    const dtiRatio = profile.debtAmount
        ? ((model.debtPayoff?.monthlyPayment ?? 0) / grossMonthly)
        : 0;
    const dtiPercent = Math.round(dtiRatio * 1000) / 10;

    /* Emergency fund months covered */
    const monthlyExpenses = savingsSummary.monthlyExpenses || 1;
    const efMonths = Math.round(((profile.savings ?? 0) / monthlyExpenses) * 10) / 10;

    /* Health score */
    const healthBreakdown = useMemo(
        () => computeHealthScore(cashFlow.savingsRate, dtiRatio, efMonths, fire.progressPct),
        [cashFlow.savingsRate, dtiRatio, efMonths, fire.progressPct],
    );
    const healthScore = healthBreakdown.total;

    /* Investment returns estimate (cumulative year-1 growth from projection) */
    const investReturns = useMemo(() => {
        if (scenarioProjection.length >= 13) {
            return scenarioProjection[12].p50 - scenarioProjection[0].p50 - (cashFlow.surplus * 12);
        }
        return 0;
    }, [scenarioProjection, cashFlow.surplus]);

    return (
        <div className="v2-overview">
            {/* Row 0: Profile identity strip (full width) */}
            <ProfileIdentityBar profile={profile} className="v2-overview__profile-bar" />

            {/* Row 1: Net Worth (8 cols) + Health Score (4 cols) */}
            <NetWorthHero
                label="Projected Retirement Wealth"
                netWorth={projectedRetirement}
                delta={monthlyDelta}
                deltaDirection={deltaDirection}
                subtitle={heroSubtitle}
                className="v2-overview__net-worth"
            />
            <HealthScore
                score={healthScore}
                factors={healthBreakdown.factors}
                className="v2-overview__health"
            />

            {/* Row 2: Four KPI cards (3 cols each) */}
            <KPICard
                title="Monthly Savings"
                value={Math.max(0, cashFlow.surplus)}
                prefix="$"
                format="currency"
                accent="var(--v2-accent-teal)"
                delta={`${Math.round(cashFlow.savingsRate * 100)}% savings rate`}
                deltaDirection={cashFlow.savingsRate >= 0.15 ? 'up' : cashFlow.savingsRate > 0 ? 'neutral' : 'down'}
                className="v2-overview__kpi"
            />
            <KPICard
                title="Debt-to-Income"
                value={dtiPercent}
                suffix="%"
                format="percent"
                accent="var(--v2-accent-purple)"
                delta={dtiPercent <= 20 ? 'Healthy' : dtiPercent <= 36 ? 'Manageable' : 'High'}
                deltaDirection={dtiPercent <= 20 ? 'up' : dtiPercent <= 36 ? 'neutral' : 'down'}
                className="v2-overview__kpi"
            />
            <KPICard
                title="Investment Returns"
                value={Math.round(investReturns)}
                prefix="$"
                format="currency"
                accent="var(--v2-accent-blue)"
                delta="Projected year-1"
                deltaDirection={investReturns >= 0 ? 'up' : 'down'}
                className="v2-overview__kpi"
            />
            <KPICard
                title="Emergency Fund"
                value={efMonths}
                suffix=" mo"
                format="decimal"
                accent="var(--v2-accent-amber)"
                delta={
                    efMonths >= 6 ? 'Fully funded'  :
                    efMonths >= 3 ? 'On track'       :
                    efMonths > 0  ? 'Build up'       :
                                    'Start building'
                }
                deltaDirection={efMonths >= 6 ? 'up' : efMonths > 0 ? 'neutral' : 'neutral'}
                className="v2-overview__kpi"
            />

            {/* Row 3 — AI Advisor inline CTA (full width) */}
            <AIAdvisorCTA
                onChat={() => router.push('/chat')}
                className="v2-overview__cta"
            />
        </div>
    );
}

OverviewView.displayName = 'OverviewView';
