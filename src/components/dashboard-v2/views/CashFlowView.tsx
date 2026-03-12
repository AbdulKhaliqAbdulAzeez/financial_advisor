'use client';
// ============================================================
//  CashFlowView — assembles the Cash Flow domain view
//  inside the Shell's 12-column bento grid.
//
//  Row 1: 4 KPI cards (3 cols each)
//  Row 2: Income area chart (span 8) + empty placeholder (span 4)
//         — the Income chart now sits beside the pipeline
//  Row 3: Income Pipeline Sankey (span 12, replaces RadialBudget)
//  Row 4: Debt Payoff (span 12, conditional)
// ============================================================

import { useMemo } from 'react';
import type { V2ViewProps } from '../DashboardV2Root';
import { KPICard } from '../KPICard';
import { IncomeAreaChart, type IncomeDataPoint } from '../IncomeAreaChart';
import { DebtPayoffBar, type DebtPayoffPoint } from '../DebtPayoffBar';
import { CashFlowSankey } from '../CashFlowSankey';

/* ── Helpers ───────────────────────────────────────────────── */

function buildIncomeChartData(
    incomeData: { label: string; baseSalary: number }[],
): IncomeDataPoint[] {
    return incomeData.map((d) => ({
        label: d.label,
        income: Math.round(d.baseSalary / 12),
    }));
}

function buildDebtPayoffData(
    principal: number,
    annualRate: number,
    monthlyPayment: number,
    payoffMonth: number,
): DebtPayoffPoint[] {
    if (principal <= 0 || payoffMonth <= 0 || payoffMonth === Infinity) return [];

    const monthlyRate = annualRate / 12;
    let remaining = principal;
    const points: DebtPayoffPoint[] = [];
    let qPrincipal = 0;
    let qInterest = 0;
    const quarters = Math.min(Math.ceil(payoffMonth / 3), 20);

    for (let m = 1; m <= quarters * 3 && remaining > 0; m++) {
        const interest = remaining * monthlyRate;
        const payment = Math.min(monthlyPayment, remaining + interest);
        const princPaid = payment - interest;
        remaining = Math.max(0, remaining - princPaid);
        qPrincipal += princPaid;
        qInterest += interest;

        if (m % 3 === 0 || remaining <= 0) {
            const yr = Math.ceil(m / 12);
            const q = Math.ceil((m % 12 || 12) / 3);
            points.push({
                label: `Y${yr} Q${q}`,
                principal: Math.round(qPrincipal),
                interest: Math.round(qInterest),
            });
            qPrincipal = 0;
            qInterest = 0;
        }
    }
    return points;
}

/* ── Component ─────────────────────────────────────────────── */

export function CashFlowView({ profile, model }: V2ViewProps) {
    const { cashFlow, incomeData, budgetData, debtPayoff, debtRate } = model;

    const incomeChartData = useMemo(
        () => buildIncomeChartData(incomeData.slice(0, 12)),
        [incomeData],
    );

    const debtPayoffData = useMemo(() => {
        if (!debtPayoff || debtPayoff.neverPaidOff) return [];
        return buildDebtPayoffData(
            profile.debtAmount ?? 0,
            debtRate,
            debtPayoff.monthlyPayment,
            debtPayoff.payoffMonth,
        );
    }, [debtPayoff, debtRate, profile.debtAmount]);

    const expenses       = cashFlow.expenses;
    const surplus        = cashFlow.surplus;
    const savingsRatePct = Math.round(cashFlow.savingsRate * 100 * 10) / 10;
    const taxMonthly     = Math.max(cashFlow.grossMonthly - cashFlow.netMonthly, 0);

    /* Pass the full budget breakdown to the Sankey — it categorises internally */
    const sankeyBudgetItems = useMemo(
        () => budgetData.filter(s => s.value > 0).map(s => ({ name: s.name, value: Math.round(s.value) })),
        [budgetData],
    );

    return (
        <div className="v2-cashflow">
            {/* Row 1 — KPI strip */}
            <KPICard
                title="Monthly Income"
                value={Math.round(cashFlow.netMonthly)}
                prefix="$"
                format="currency"
                accent="var(--v2-accent-teal)"
                delta={`$${Math.round(cashFlow.grossMonthly).toLocaleString()} gross`}
                deltaDirection="neutral"
                className="v2-cashflow__kpi"
            />
            <KPICard
                title="Monthly Expenses"
                value={Math.round(expenses)}
                prefix="$"
                format="currency"
                accent="var(--v2-accent-rose)"
                delta={`${Math.round(cashFlow.effectiveTaxRate * 100)}% eff. tax rate`}
                deltaDirection="neutral"
                className="v2-cashflow__kpi"
            />
            <KPICard
                title="Net Cash Flow"
                value={Math.round(surplus)}
                prefix={surplus >= 0 ? '$' : '-$'}
                format="currency"
                accent="var(--v2-accent-blue)"
                delta={surplus >= 0 ? 'Positive' : 'Negative — review budget'}
                deltaDirection={surplus >= 0 ? 'up' : 'down'}
                className="v2-cashflow__kpi"
            />
            <KPICard
                title="Savings Rate"
                value={savingsRatePct}
                suffix="%"
                format="percent"
                accent="var(--v2-accent-amber)"
                delta={savingsRatePct >= 20 ? 'Above target' : savingsRatePct >= 10 ? 'On track' : 'Below target'}
                deltaDirection={savingsRatePct >= 20 ? 'up' : savingsRatePct >= 10 ? 'neutral' : 'down'}
                className="v2-cashflow__kpi"
            />

            {/* Row 2 — Income growth chart (full width) */}
            <IncomeAreaChart
                data={incomeChartData.length > 0 ? incomeChartData : [{ label: 'Now', income: Math.round(cashFlow.netMonthly) }]}
                title="Projected Monthly Income"
                description="Estimated take-home pay over time, reflecting your expected annual raises and career-level salary jumps. Labels show age and calendar year."
                height={280}
                className="v2-cashflow__income"
            />

            {/* Row 3 — Income Pipeline Sankey (full width, replaces RadialBudget) */}
            <CashFlowSankey
                grossMonthly={cashFlow.grossMonthly}
                taxMonthly={taxMonthly}
                netMonthly={cashFlow.netMonthly}
                budgetItems={sankeyBudgetItems}
                title="Income Pipeline"
                description="How each dollar of gross income flows — taxes are deducted first, then your net pay splits into fixed costs, discretionary spending, and savings. Wider bands = larger share."
                className="v2-cashflow__sankey"
            />

            {/* Row 4 — Debt payoff (conditional) */}
            {debtPayoffData.length > 0 && (
                <DebtPayoffBar
                    data={debtPayoffData}
                    title="Debt Payoff Timeline"
                    description="Principal (balance reduction, teal) vs. interest paid (cost of borrowing, rose) each quarter. As your balance shrinks, less goes to interest and more to principal."
                    height={260}
                    className="v2-cashflow__debt"
                />
            )}
        </div>
    );
}

CashFlowView.displayName = 'CashFlowView';
