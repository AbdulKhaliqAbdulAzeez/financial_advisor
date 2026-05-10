'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useProfile } from '../../contexts/ProfileContext';
import { buildDashboardProjectionModel } from '../../lib/financialModel';
import type { ChatVisualizationType, UserProfile } from '../../lib/types';
import type { HealthScoreFactor } from './visualizations/HealthScore';
import { CashFlowSankey } from './visualizations/CashFlowSankey';
import { DebtPayoffBar, type DebtPayoffPoint } from './visualizations/DebtPayoffBar';
import { FIREGauge } from './visualizations/FIREGauge';
import { HealthScore } from './visualizations/HealthScore';
import { HorizontalTimeline, type Milestone } from './visualizations/HorizontalTimeline';
import { NetWorthHero } from './visualizations/NetWorthHero';
import { RadialBudget } from './visualizations/RadialBudget';
import './visualizations/tokens.css';
import './visualizations/GlassCard.css';
import './visualizations/CashFlowSankey.css';
import './visualizations/DebtPayoffBar.css';
import './visualizations/FIREGauge.css';
import './visualizations/HealthScore.css';
import './visualizations/HorizontalTimeline.css';
import './visualizations/NetWorthHero.css';
import './visualizations/RadialBudget.css';
import './visualizations/charts/CustomTooltip.css';
import './ChatVisualization.css';

interface ChatVisualizationProps {
    type: ChatVisualizationType;
}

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
    const srScore = Math.min(30, Math.round((Math.max(0, savingsRate) / 0.25) * 30));
    const dtiScore = Math.max(0, Math.round((1 - Math.min(debtToIncome, 0.4) / 0.4) * 25));
    const efScore = Math.min(25, Math.round((Math.min(emergencyMonths, 6) / 6) * 25));
    const fpScore = Math.min(20, Math.round((Math.min(firePct, 15) / 15) * 20));

    return {
        total: Math.min(100, srScore + dtiScore + efScore + fpScore),
        factors: [
            { label: 'Savings rate', pts: srScore, max: 30 },
            { label: 'Debt ratio', pts: dtiScore, max: 25 },
            { label: 'Emergency fund', pts: efScore, max: 25 },
            { label: 'FIRE progress', pts: fpScore, max: 20 },
        ],
    };
}

function buildDebtChart(profile: UserProfile, payoff: NonNullable<ReturnType<typeof buildDashboardProjectionModel>['debtPayoff']>): DebtPayoffPoint[] {
    const balance = Math.max(0, profile.debtAmount ?? 0);
    if (balance <= 0) return [];

    const months = Number.isFinite(payoff.payoffMonth) && payoff.payoffMonth > 0
        ? payoff.payoffMonth
        : 120;
    const principalPerMonth = balance / months;
    const interestPerMonth = Math.max(0, payoff.totalInterest) / months;
    const marks = [0.25, 0.5, 0.75, 1];

    return marks.map((mark) => ({
        label: `${Math.max(1, Math.round(months * mark))} mo`,
        principal: Math.round(principalPerMonth * months * mark),
        interest: Math.round(interestPerMonth * months * mark),
    }));
}

function buildTimeline(profile: UserProfile, model: ReturnType<typeof buildDashboardProjectionModel>, currentYear: number): Milestone[] {
    const startAge = profile.age ?? model.assumptions.startAge;

    return model.milestones.timeline.slice(0, 5).map((entry) => ({
        label: entry.label,
        date: `${currentYear + Math.max(0, Math.round(entry.month / 12))}`,
        value: entry.value,
        achieved: entry.month <= 0,
    })).filter((entry) => entry.label && (Number.parseInt(entry.date, 10) >= currentYear || startAge));
}

export function ChatVisualization({ type }: ChatVisualizationProps) {
    const { profile } = useProfile();
    const [currentYear, setCurrentYear] = useState<number>(() => new Date().getFullYear());

    // Stabilize year on client to match server if possible, or just avoid render mismatch
    useEffect(() => {
        setCurrentYear(new Date().getFullYear());
    }, []);

    const model = useMemo(() => {
        if (!profile) return null;
        return buildDashboardProjectionModel(profile);
    }, [profile]);

    const derived = useMemo(() => {
        if (!profile || !model) return null;

        const projectedRetirement = model.scenarioProjection.length > 0
            ? Math.round(model.scenarioProjection[model.scenarioProjection.length - 1].p50)
            : 0;
        const todayBalance = (profile.savings ?? 0) - (profile.debtAmount ?? 0);
        const retirementYear = currentYear + (model.assumptions.retirementAge - (profile.age ?? 22));
        const grossMonthly = model.cashFlow.grossMonthly || 1;
        const dtiRatio = profile.debtAmount ? ((model.debtPayoff?.monthlyPayment ?? 0) / grossMonthly) : 0;
        const monthlyExpenses = model.savingsSummary.monthlyExpenses || 1;
        const emergencyMonths = Math.round(((profile.savings ?? 0) / monthlyExpenses) * 10) / 10;
        const health = computeHealthScore(model.cashFlow.savingsRate, dtiRatio, emergencyMonths, model.fire.progressPct);
        const monthlySurplus = Math.max(0, model.cashFlow.surplus);

        return {
            projectedRetirement,
            todayBalance,
            retirementYear,
            health,
            monthlySurplus,
            debtData: model.debtPayoff ? buildDebtChart(profile, model.debtPayoff) : [],
            timeline: buildTimeline(profile, model, currentYear),
        };
    }, [model, profile, currentYear]);

    if (!profile || !model || !derived) {
        return (
            <div className="chat-viz chat-viz--empty" role="status">
                Preparing visualization...
            </div>
        );
    }

    const taxMonthly = Math.max(model.cashFlow.grossMonthly - model.cashFlow.netMonthly, 0);
    const targetYear = Number.isFinite(model.fire.yearsToFIRE)
        ? currentYear + model.fire.yearsToFIRE
        : undefined;

    return (
        <motion.div
            className="chat-viz dash-v2"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
            <div className="chat-viz__frame">
                {type === 'health-score' && (
                    <HealthScore
                        score={derived.health.total}
                        factors={derived.health.factors}
                        className="chat-viz__card chat-viz__card--health"
                    />
                )}

                {type === 'net-worth' && (
                    <NetWorthHero
                        label="Projected Retirement Wealth"
                        netWorth={derived.projectedRetirement}
                        delta={derived.monthlySurplus > 0 ? `+$${Math.round(derived.monthlySurplus).toLocaleString()}/mo` : undefined}
                        deltaDirection={derived.monthlySurplus > 0 ? 'up' : 'neutral'}
                        subtitle={`Age ${model.assumptions.retirementAge} (${derived.retirementYear}) · today: $${derived.todayBalance.toLocaleString()}`}
                        className="chat-viz__card chat-viz__card--net-worth"
                    />
                )}

                {type === 'cash-flow' && (
                    <CashFlowSankey
                        title="Cash Flow"
                        grossMonthly={model.cashFlow.grossMonthly}
                        taxMonthly={taxMonthly}
                        netMonthly={model.cashFlow.netMonthly}
                        budgetItems={model.budgetData}
                        className="chat-viz__card chat-viz__card--sankey"
                    />
                )}

                {type === 'fire-gauge' && (
                    <FIREGauge
                        progress={model.fire.progressPct}
                        currentValue={Math.max(0, profile.savings ?? 0)}
                        targetValue={model.fire.fireNumber}
                        targetYear={targetYear}
                        className="chat-viz__card chat-viz__card--fire"
                    />
                )}

                {type === 'budget' && (
                    <RadialBudget
                        title="Monthly Budget"
                        data={model.budgetData}
                        className="chat-viz__card chat-viz__card--budget"
                    />
                )}

                {type === 'timeline' && (
                    <HorizontalTimeline
                        title="Milestone Timeline"
                        milestones={derived.timeline}
                        className="chat-viz__card chat-viz__card--timeline"
                    />
                )}

                {type === 'debt' && (
                    derived.debtData.length > 0 ? (
                        <DebtPayoffBar
                            title="Debt Payoff"
                            data={derived.debtData}
                            height={210}
                            className="chat-viz__card chat-viz__card--debt"
                        />
                    ) : (
                        <div className="chat-viz__no-data">No debt payoff chart needed. Your profile does not list active debt.</div>
                    )
                )}

                <div className="chat-viz__footer">
                    <div className="chat-viz__caption">Generated from your chat profile</div>
                </div>
            </div>
        </motion.div>
    );
}

ChatVisualization.displayName = 'ChatVisualization';
