'use client';
// ============================================================
//  DashboardShell — layout that composes all dashboard sections
// ============================================================

import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import type { UserProfile } from '../../lib/types';
import type { DashboardProjectionModel, NetWorthChartPoint } from '../../lib/dashboardModel';
import type { DashboardLiveDataState } from '../../hooks/useDashboardLiveData';
import { buildDebtCurve, formatDollar } from './shared';
import { ChartDialog } from './shared/ChartDialog';

// Section components
import { MarketBanner } from './MarketBanner';
import { KPIStrip } from './KPIStrip';
import { EmergencyFundCard } from './EmergencyFundCard';
import { ActionPlan } from './ActionPlan';
import { NetWorthChart } from './NetWorthChart';
import { IncomeChart } from './IncomeChart';
import { BudgetChart, BudgetLegend } from './BudgetChart';
import { DebtPayoffChart } from './DebtPayoffChart';
import { SalaryPercentileCard } from './SalaryPercentileCard';
import { TaxBracketCard } from './TaxBracketCard';
import { MilestoneTimeline } from './MilestoneTimeline';
import { FIRETracker } from './FIRETracker';
import { WhatIfPanel } from './WhatIfPanel';
import { PortfolioSection } from './PortfolioSection';
import { AskAICTA } from './AskAICTA';
import { SectionWrapper } from './SectionWrapper';
import { OnboardingTour } from './OnboardingTour';

type ExpandedChart = 'netWorth' | 'income' | 'budget' | 'debt';

export interface DashboardShellProps {
    profile: UserProfile;
    model: DashboardProjectionModel;
    liveData: DashboardLiveDataState;
    onNavigate: (path: string) => void;
    topbar: ReactNode;
    resetConfirmDialog: ReactNode;
    /** Force the onboarding tour to show (replay) */
    showTour?: boolean;
    onTourComplete?: () => void;
}

export function DashboardShell({
    profile,
    model,
    liveData,
    onNavigate,
    topbar,
    resetConfirmDialog,
    showTour = false,
    onTourComplete,
}: DashboardShellProps) {
    const {
        assumptions,
        cashFlow,
        savingsSummary,
        netWorthData,
        milestones,
        debtRate,
        debtPayoff,
        match401k,
        incomeData,
        budgetData,
        actionPlan,
        fire,
        savingsRateTrend,
        emergencyGoal,
    } = model;

    const salary = profile.salary ?? 0;
    const city = profile.futureCity || profile.currentCity || '';

    // ---- Chart state ----
    const [logScale, setLogScale] = useState(false);
    const [fiveYearZoom, setFiveYearZoom] = useState(false);
    const [expandedChart, setExpandedChart] = useState<ExpandedChart | null>(null);

    const chartIdBase = useId().replace(/:/g, '');
    const netWorthTitleId = `${chartIdBase}-net-worth-title`;
    const netWorthDescId = `${chartIdBase}-net-worth-desc`;
    const incomeTitleId = `${chartIdBase}-income-title`;
    const incomeDescId = `${chartIdBase}-income-desc`;
    const budgetTitleId = `${chartIdBase}-budget-title`;
    const budgetDescId = `${chartIdBase}-budget-desc`;
    const debtTitleId = `${chartIdBase}-debt-title`;
    const debtDescId = `${chartIdBase}-debt-desc`;

    // ---- Derived data ----
    const debtData = debtPayoff && !debtPayoff.neverPaidOff
        ? buildDebtCurve(profile.debtAmount ?? 0, debtRate, debtPayoff.monthlyPayment, debtPayoff.payoffMonth)
            .filter((_, i, arr) => {
                if (i === 0 || i === arr.length - 1) return true;
                return i % 12 === 0;
            })
        : null;

    const netWorthChartData: NetWorthChartPoint[] = useMemo(
        () => (fiveYearZoom ? netWorthData.filter(d => d.year <= 5) : netWorthData),
        [fiveYearZoom, netWorthData],
    );

    const debtChartData = useMemo(
        () => debtData?.filter(d => d.month > 0) ?? [],
        [debtData],
    );

    const netWorthHasOnlyPositiveValues = useMemo(
        () => netWorthChartData.length > 0 && netWorthChartData.every(point =>
            point['Best Case'] > 0
            && point.Expected > 0
            && point['Poor Market'] > 0
            && point['US Median Peer'] > 0),
        [netWorthChartData],
    );

    // ---- Description strings (for accessibility) ----
    const netWorthDescription = 'Scenario band comparing your personalized base case with upside, downside, and a US median peer benchmark. Values are shown in nominal future dollars.';
    const incomeDescription = 'Stacked bars showing projected gross annual income by age, including base salary plus any steady side income, partner income, and employer match value.';
    const budgetDescription = 'Current monthly spending mix and monthly surplus based on your present plan. Values are shown in today\'s monthly dollars.';
    const debtDescription = 'Sampled payoff checkpoints showing how each payment shifts from interest cost toward principal reduction over time.';

    // ---- Chart note pills ----
    const netWorthNotes = (
        <div className="chart-note-row">
            <span className="chart-note-pill">Nominal future dollars</span>
            <span className="chart-note-pill">US median peer = national benchmark</span>
            {!netWorthHasOnlyPositiveValues && (
                <span className="chart-note-pill chart-note-pill-warning">Log scale becomes available once every scenario stays above $0.</span>
            )}
        </div>
    );

    const incomeNotes = (
        <div className="chart-note-row">
            <span className="chart-note-pill">Gross annual income</span>
            <span className="chart-note-pill">Nominal dollars</span>
            {(profile.employer401kMatch ?? 0) > 0 && <span className="chart-note-pill">Employer match shown as annual value</span>}
        </div>
    );

    const budgetNotes = (
        <div className="chart-note-row">
            <span className="chart-note-pill">Today&apos;s monthly dollars</span>
            <span className="chart-note-pill">Savings slice = current monthly surplus</span>
        </div>
    );

    const debtNotes = (
        <div className="chart-note-row">
            <span className="chart-note-pill">Sampled payoff checkpoints</span>
            <span className="chart-note-pill">Bars split interest cost vs principal paid</span>
        </div>
    );

    // ---- Effects ----
    useEffect(() => {
        if (logScale && !netWorthHasOnlyPositiveValues) {
            setLogScale(false);
        }
    }, [logScale, netWorthHasOnlyPositiveValues]);

    useEffect(() => {
        if (!expandedChart) return undefined;
        const priorOverflow = document.body.style.overflow;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setExpandedChart(null);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = priorOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [expandedChart]);

    // ---- Expanded chart dialog ----
    const expandedChartDialog = (() => {
        if (expandedChart === 'netWorth') {
            return (
                <ChartDialog
                    title="Net Worth to Retirement — Scenario Band"
                    description={netWorthDescription}
                    onClose={() => setExpandedChart(null)}
                    footer={(
                        <>
                            {netWorthNotes}
                            <p className="dash-source">
                                <strong>Expected scenario</strong> = your personalized base case. <strong>Best case (P90)</strong> and <strong>Poor market (P10)</strong> show return-path sensitivity only.
                                The US median peer line is a national reference benchmark, not a localized peer forecast. Income path uses your {assumptions.salaryGrowthProfile} salary growth,
                                {assumptions.sideIncomeMonthly > 0 ? ' side income,' : ' no side income,'}
                                {assumptions.partnerIncomeAnnual > 0 ? ' partner income,' : ' no partner income,'}
                                {' '}{assumptions.accountMixLabel.toLowerCase()}, employer match, dynamic taxes, {assumptions.debtStrategyLabel.toLowerCase()}, and {assumptions.expenseInflationAnnual * 100}% expense inflation.
                            </p>
                        </>
                    )}
                >
                    <div className="chart-container chart-container-expanded">
                        <NetWorthChart data={netWorthChartData} height={520} variant="expanded" logScale={logScale} hasOnlyPositiveValues={netWorthHasOnlyPositiveValues} idPrefix={chartIdBase} />
                    </div>
                </ChartDialog>
            );
        }
        if (expandedChart === 'income') {
            return (
                <ChartDialog
                    title="Income Growth Trajectory"
                    description={incomeDescription}
                    onClose={() => setExpandedChart(null)}
                    footer={(
                        <>
                            {incomeNotes}
                            <p className="dash-source">
                                Growth rate: {assumptions.salaryGrowthDescription}.
                                {assumptions.sideIncomeMonthly > 0 && ` Side income: ${formatDollar(assumptions.sideIncomeMonthly)}/mo (held constant).`}
                                {assumptions.partnerIncomeAnnual > 0 && ` Partner income: ${formatDollar(assumptions.partnerIncomeAnnual)}/yr (held constant).`}
                                {assumptions.employerMatchRate > 0 && ` Employer match adds ${formatDollar(match401k.yearlyMatch)}/yr today and projects to ${formatDollar(match401k.projected40yr)} by retirement.`}
                            </p>
                        </>
                    )}
                >
                    <div className="chart-container chart-container-expanded">
                        <IncomeChart data={incomeData} height={460} hasSideIncome={(profile.sideIncome ?? 0) > 0} hasPartner={profile.hasPartner && (profile.partnerIncome ?? 0) > 0} hasMatch={(profile.employer401kMatch ?? 0) > 0} />
                    </div>
                </ChartDialog>
            );
        }
        if (expandedChart === 'budget' && budgetData.length > 0) {
            return (
                <ChartDialog
                    title="Monthly Budget Breakdown"
                    description={budgetDescription}
                    onClose={() => setExpandedChart(null)}
                    footer={budgetNotes}
                >
                    <div className="chart-row chart-row-expanded">
                        <div className="budget-chart-wrap chart-container chart-container-expanded">
                            <BudgetChart data={budgetData} height={320} />
                        </div>
                        <BudgetLegend data={budgetData} budgetedMonthlyTotal={savingsSummary.budgetedMonthlyTotal} />
                    </div>
                </ChartDialog>
            );
        }
        if (expandedChart === 'debt' && debtChartData.length > 0) {
            return (
                <ChartDialog
                    title="Debt Payoff Breakdown"
                    description={debtDescription}
                    onClose={() => setExpandedChart(null)}
                    footer={debtNotes}
                >
                    <div className="chart-container chart-container-expanded">
                        <DebtPayoffChart data={debtChartData} height={420} />
                    </div>
                </ChartDialog>
            );
        }
        return null;
    })();

    return (
        <>
            <div className="app-bg">
                <div className="blob blob-teal" /><div className="blob blob-purple" /><div className="blob blob-mid" />
            </div>
            <div className="app-shell">
                {resetConfirmDialog}
                {expandedChartDialog}
                <OnboardingTour forceShow={showTour} onComplete={onTourComplete} />
                {topbar}

                <div className="dashboard-scroll">

                    {/* ══ ROW 1: LIVE MARKET BANNER ══ */}
                    <SectionWrapper className="bento-6">
                        <MarketBanner
                            marketData={liveData.market.data}
                            loading={liveData.isLoading}
                            lastUpdated={liveData.lastUpdated}
                            mode={liveData.mode}
                            tone={liveData.tone}
                            statusTitle={liveData.title}
                            statusMessage={liveData.message}
                            marketMode={liveData.market.mode}
                            marketErrorMessage={liveData.market.errorMessage}
                            onRefresh={liveData.refresh}
                            onAskAI={(q) => { sessionStorage.setItem('chat_prefill', q); onNavigate('/chat'); }}
                        />
                    </SectionWrapper>

                    {/* ══ ROW 2: KPI STRIP ══ */}
                    <SectionWrapper className="bento-6">
                        <KPIStrip savingsSummary={savingsSummary} cashFlow={cashFlow} assumptions={assumptions} profile={profile} savingsRateTrend={savingsRateTrend} />
                    </SectionWrapper>

                    {/* ══ ROW 2b: EMERGENCY FUND ══ */}
                    <SectionWrapper className="bento-3">
                        <EmergencyFundCard
                            currentSavings={profile.savings ?? 0}
                            emergencyGoal={emergencyGoal}
                            monthlyExpenses={savingsSummary.monthlyExpenses}
                        />
                    </SectionWrapper>

                    {/* ══ ROW 2c: FIRE TRACKER ══ */}
                    <SectionWrapper className="bento-3">
                        <FIRETracker fire={fire} />
                    </SectionWrapper>

                    {/* ══ ROW 3: ACTION PLAN ══ */}
                    <SectionWrapper className="bento-6">
                        <ActionPlan actionPlan={actionPlan} />
                    </SectionWrapper>

                    {/* ══ ROW 4: NET WORTH CHART ══ */}
                    <SectionWrapper className="bento-6">
                        <section className="dash-section chart-section">
                            <div className="chart-head">
                                <div className="chart-heading-copy">
                                    <h2 id={netWorthTitleId} className="dash-title" style={{ margin: 0 }}>📈 Net Worth to Retirement (Age {profile.retirementAge ?? 65}) — Scenario Band</h2>
                                    <p id={netWorthDescId} className="chart-description">{netWorthDescription}</p>
                                </div>
                                <div className="chart-toolbar">
                                    <div className="chart-toolbar-group" role="group" aria-label="Projection time range">
                                        <button type="button" className={`chart-toggle${!fiveYearZoom ? ' chart-toggle-active' : ''}`} aria-pressed={!fiveYearZoom} onClick={() => setFiveYearZoom(false)}>
                                            Full timeline
                                        </button>
                                        <button type="button" className={`chart-toggle${fiveYearZoom ? ' chart-toggle-active chart-toggle-accent' : ''}`} aria-pressed={fiveYearZoom} onClick={() => setFiveYearZoom(true)}>
                                            Next 5 years
                                        </button>
                                    </div>
                                    <div className="chart-toolbar-group" role="group" aria-label="Projection value scale">
                                        <button type="button" className={`chart-toggle${!logScale ? ' chart-toggle-active' : ''}`} aria-pressed={!logScale} onClick={() => setLogScale(false)}>
                                            Linear scale
                                        </button>
                                        <button
                                            type="button"
                                            className={`chart-toggle${logScale ? ' chart-toggle-active' : ''}`}
                                            aria-pressed={logScale}
                                            onClick={() => setLogScale(true)}
                                            disabled={!netWorthHasOnlyPositiveValues}
                                            title={!netWorthHasOnlyPositiveValues ? 'Log scale becomes available once every scenario stays above $0.' : 'Switch to logarithmic scale'}
                                        >
                                            Log scale
                                        </button>
                                    </div>
                                    <button type="button" className="chart-expand-btn" onClick={() => setExpandedChart('netWorth')} aria-label="Open the net worth chart in full screen">
                                        ⤢ Full screen
                                    </button>
                                </div>
                            </div>
                            <figure className="chart-figure">
                                <div className="chart-container" role="img" aria-labelledby={netWorthTitleId} aria-describedby={netWorthDescId} tabIndex={0}>
                                    <NetWorthChart data={netWorthChartData} height={380} variant="inline" logScale={logScale} hasOnlyPositiveValues={netWorthHasOnlyPositiveValues} idPrefix={chartIdBase} />
                                </div>
                                <figcaption>{netWorthNotes}</figcaption>
                            </figure>
                            <p className="dash-source">
                                <strong>Expected scenario</strong> = your personalized base case. <strong>Best case (P90)</strong> and <strong>Poor market (P10)</strong> show return-path sensitivity only.
                                The US median peer line is a national reference benchmark, not a localized peer forecast. Income path uses your {assumptions.salaryGrowthProfile} salary growth,
                                {assumptions.sideIncomeMonthly > 0 ? ' side income,' : ' no side income,'}
                                {assumptions.partnerIncomeAnnual > 0 ? ' partner income,' : ' no partner income,'}
                                {' '}{assumptions.accountMixLabel.toLowerCase()}, employer match, dynamic taxes, {assumptions.debtStrategyLabel.toLowerCase()}, and {assumptions.expenseInflationAnnual * 100}% expense inflation.
                            </p>
                        </section>
                    </SectionWrapper>

                    {/* ══ ROW 5: SALARY PERCENTILE + TAX BRACKET ══ */}
                    {profile.career && (
                        <SectionWrapper className="bento-3">
                            <SalaryPercentileCard
                                jobData={liveData.job.data}
                                loading={liveData.job.mode === 'loading'}
                                resourceMode={liveData.job.mode}
                                errorMessage={liveData.job.errorMessage}
                                career={profile.career}
                                salary={salary}
                                city={city}
                                onRefresh={liveData.refresh}
                            />
                        </SectionWrapper>
                    )}
                    <SectionWrapper className={profile.career ? 'bento-3' : 'bento-6'}>
                        <TaxBracketCard profile={profile} salary={salary} />
                    </SectionWrapper>

                    {/* ══ ROW 6: INCOME GROWTH ══ */}
                    <SectionWrapper className="bento-6">
                        <section className="dash-section chart-section">
                            <div className="chart-head">
                                <div className="chart-heading-copy">
                                    <h2 id={incomeTitleId} className="dash-title" style={{ margin: 0 }}>📈 Income Growth Trajectory ({assumptions.salaryGrowthLabel} Growth)</h2>
                                    <p id={incomeDescId} className="chart-description">{incomeDescription}</p>
                                </div>
                                <div className="chart-toolbar">
                                    <button type="button" className="chart-expand-btn" onClick={() => setExpandedChart('income')} aria-label="Open the income growth chart in full screen">
                                        ⤢ Full screen
                                    </button>
                                </div>
                            </div>
                            <figure className="chart-figure">
                                <div className="chart-container" role="img" aria-labelledby={incomeTitleId} aria-describedby={incomeDescId} tabIndex={0}>
                                    <IncomeChart data={incomeData} height={300} hasSideIncome={(profile.sideIncome ?? 0) > 0} hasPartner={profile.hasPartner && (profile.partnerIncome ?? 0) > 0} hasMatch={(profile.employer401kMatch ?? 0) > 0} />
                                </div>
                                <figcaption>{incomeNotes}</figcaption>
                            </figure>
                            <p className="dash-source">
                                Growth rate: {assumptions.salaryGrowthDescription}.
                                {assumptions.sideIncomeMonthly > 0 && ` Side income: ${formatDollar(assumptions.sideIncomeMonthly)}/mo (held constant).`}
                                {assumptions.partnerIncomeAnnual > 0 && ` Partner income: ${formatDollar(assumptions.partnerIncomeAnnual)}/yr (held constant).`}
                                {assumptions.employerMatchRate > 0 && ` Employer match adds ${formatDollar(match401k.yearlyMatch)}/yr today and projects to ${formatDollar(match401k.projected40yr)} by retirement.`}
                            </p>
                        </section>
                    </SectionWrapper>

                    {/* ══ ROW 7: BUDGET PIE + DEBT PAYOFF ══ */}
                    <SectionWrapper className={debtPayoff ? 'bento-3' : 'bento-6'}>
                        <section className="dash-section chart-section">
                            <div className="chart-head">
                                <div className="chart-heading-copy">
                                    <h2 id={budgetTitleId} className="dash-title" style={{ margin: 0 }}>🥧 Monthly Budget Breakdown</h2>
                                    <p id={budgetDescId} className="chart-description">{budgetDescription}</p>
                                </div>
                                {budgetData.length > 0 && (
                                    <div className="chart-toolbar">
                                        <button type="button" className="chart-expand-btn" onClick={() => setExpandedChart('budget')} aria-label="Open the budget chart in full screen">
                                            ⤢ Full screen
                                        </button>
                                    </div>
                                )}
                            </div>
                            {budgetData.length === 0 ? (
                                <p className="dash-source" style={{ textAlign: 'center', padding: '30px 0' }}>Complete your intake profile to see your budget breakdown.</p>
                            ) : (
                                <figure className="chart-figure">
                                    <div className="chart-row">
                                        <div className="budget-chart-wrap chart-container" role="img" aria-labelledby={budgetTitleId} aria-describedby={budgetDescId} tabIndex={0}>
                                            <BudgetChart data={budgetData} height={220} />
                                        </div>
                                        <BudgetLegend data={budgetData} budgetedMonthlyTotal={savingsSummary.budgetedMonthlyTotal} />
                                    </div>
                                    <figcaption>{budgetNotes}</figcaption>
                                </figure>
                            )}
                            {profile.healthInsurance === 'parents' && (
                                <div className="alert-box alert-info">
                                    ⚠️ At age 26, you'll need your own health insurance plan. Budget an additional <strong>{formatDollar(250)}–{formatDollar(350)}/mo</strong> starting age 26.
                                </div>
                            )}
                        </section>
                    </SectionWrapper>
                    {debtPayoff && (
                        <SectionWrapper className="bento-3">
                            <section className="dash-section chart-section">
                                <div className="chart-head">
                                    <div className="chart-heading-copy">
                                        <h2 id={debtTitleId} className="dash-title" style={{ margin: 0 }}>💳 Debt Payoff — {
                                            profile.debtBreakdown === 'credit_card' ? 'Credit Card (24% APR)' :
                                                profile.debtBreakdown === 'car' ? 'Auto Loan (6.5% APR)' :
                                                    profile.debtBreakdown === 'mixed' ? 'Mixed Debt (12% blended APR)' :
                                                        'Student Loans (5.5% APR)'
                                        }</h2>
                                        <p id={debtDescId} className="chart-description">{debtDescription}</p>
                                    </div>
                                    {debtChartData.length > 0 && (
                                        <div className="chart-toolbar">
                                            <button type="button" className="chart-expand-btn" onClick={() => setExpandedChart('debt')} aria-label="Open the debt payoff chart in full screen">
                                                ⤢ Full screen
                                            </button>
                                        </div>
                                    )}
                                </div>
                                {debtPayoff.neverPaidOff ? (
                                    <div className="alert-box alert-warning">
                                        ⚠️ Your current payment of {formatDollar(debtPayoff.monthlyPayment)}/mo doesn't cover the monthly interest.
                                        Increase payments to at least {formatDollar(Math.ceil((profile.debtAmount! * debtRate / 12) * 1.1))}/mo.
                                    </div>
                                ) : debtData && (
                                    <>
                                        <figure className="chart-figure">
                                            <div className="chart-container" role="img" aria-labelledby={debtTitleId} aria-describedby={debtDescId} tabIndex={0}>
                                                <DebtPayoffChart data={debtChartData} height={220} />
                                            </div>
                                            <figcaption>{debtNotes}</figcaption>
                                        </figure>
                                        <p className="dash-source">
                                            Debt-free in <strong>{debtPayoff.payoffMonth < 12
                                                ? `${debtPayoff.payoffMonth} month${debtPayoff.payoffMonth !== 1 ? 's' : ''}`
                                                : `${(debtPayoff.payoffMonth / 12).toFixed(1)} years`}</strong> ·
                                            Total interest: {formatDollar(debtPayoff.totalInterest)} ·
                                            Payment: {formatDollar(debtPayoff.monthlyPayment)}/mo
                                            {profile.debtBreakdown === 'credit_card' && (
                                                <> · <strong style={{ color: '#ff6b6b' }}>⚠️ Credit card rates are 4× student loan rates — prioritize this debt!</strong></>
                                            )}
                                        </p>
                                    </>
                                )}
                            </section>
                        </SectionWrapper>
                    )}

                    {/* ══ ROW 8: MILESTONES ══ */}
                    <SectionWrapper className="bento-6">
                        <MilestoneTimeline milestones={milestones} profile={profile} />
                    </SectionWrapper>

                    {/* ══ ROW 9: WHAT-IF SLIDERS ══ */}
                    <SectionWrapper className="bento-6">
                        <WhatIfPanel profile={profile} cashFlow={cashFlow} />
                    </SectionWrapper>

                    {/* ══ ROW 10: PORTFOLIO ALLOCATION ══ */}
                    <SectionWrapper className="bento-6">
                        <PortfolioSection profile={profile} surplus={savingsSummary.monthlySurplus} />
                    </SectionWrapper>

                    {/* ══ ROW 11: ASK AI CTA ══ */}
                    <SectionWrapper className="bento-6">
                        <AskAICTA onAskAI={() => onNavigate('/chat')} />
                    </SectionWrapper>

                </div>
            </div>
        </>
    );
}

DashboardShell.displayName = 'DashboardShell';
