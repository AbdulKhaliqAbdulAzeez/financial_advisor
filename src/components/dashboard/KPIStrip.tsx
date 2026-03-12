'use client';
// ============================================================
//  KPIStrip — row of financial overview KPI cards + sparkline
// ============================================================

import type { CashFlow, SavingsRateTrendPoint } from '../../lib/projections';
import type { SavingsInvestingSummary, DashboardProjectionAssumptions } from '../../lib/dashboardModel';
import type { UserProfile } from '../../lib/types';
import { formatDollar } from './shared';
import { KPI } from './KPI';
import { SavingsRateSparkline } from './SavingsRateSparkline';

export interface KPIStripProps {
    savingsSummary: SavingsInvestingSummary;
    cashFlow: CashFlow;
    assumptions: DashboardProjectionAssumptions;
    profile: UserProfile;
    savingsRateTrend?: SavingsRateTrendPoint[];
}

export function KPIStrip({ savingsSummary, cashFlow, assumptions, profile, savingsRateTrend }: KPIStripProps) {
    return (
        <section className="dash-section">
            <h2 className="dash-title">📊 Your Financial Overview</h2>
            <div className="kpi-row">
                <KPI label="Take-Home/mo" value={formatDollar(savingsSummary.takeHomeMonthly)} numericValue={savingsSummary.takeHomeMonthly} format="dollar" />
                <KPI label="Monthly Surplus" value={formatDollar(savingsSummary.monthlySurplus)} numericValue={savingsSummary.monthlySurplus} format="dollar" highlight={cashFlow.isNegative ? 'red' : 'green'} />
                <KPI label="Savings Rate" value={`${Math.round(savingsSummary.savingsRate * 100)}%`} numericValue={Math.round(savingsSummary.savingsRate * 100)} format="percent" />
                {savingsRateTrend && savingsRateTrend.length > 0 && (
                    <SavingsRateSparkline data={savingsRateTrend} />
                )}
                <KPI label="Risk Profile" value={assumptions.riskLabel} />
                {(profile.sideIncome ?? 0) > 0 && (
                    <KPI label="Side Income" value={formatDollar(profile.sideIncome!) + '/mo'} numericValue={profile.sideIncome!} format="dollar" highlight="green" />
                )}
                {profile.hasPartner && (profile.partnerIncome ?? 0) > 0 && (
                    <KPI label="Partner Income" value={formatDollar(profile.partnerIncome!) + '/yr'} numericValue={profile.partnerIncome!} format="dollar" highlight="green" />
                )}
            </div>
            {cashFlow.isNegative && (
                <div className="alert-box alert-warning">
                    ⚠️ Your estimated expenses exceed your take-home pay. Consider reducing costs or increasing income before investing.
                </div>
            )}
            <p className="dash-source">Source: BLS OES 2024 salary data, IRS Rev. Proc. 2024-61 (2025 tax brackets)</p>
        </section>
    );
}

KPIStrip.displayName = 'KPIStrip';
