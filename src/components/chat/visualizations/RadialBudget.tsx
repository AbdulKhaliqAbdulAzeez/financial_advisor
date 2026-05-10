'use client';
// ============================================================
//  RadialBudget — honest horizontal proportional bar chart.
//
//  Replaces the misleading concentric-ring RadialBarChart:
//   - Concentric rings sit at different radii, so equal angular
//     arcs cover different visual areas — the outer (largest)
//     categories look even larger than their share warrants.
//   - Here every bar lives in the same horizontal track.
//     Bar width = category value / total. Equal baseline,
//     honest comparison.
//
//  API is unchanged: same BudgetCategory[] props.
// ============================================================

import { useMemo } from 'react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { PALETTE, fmtDollar, fmtPercent } from './charts/chart-theme';

export interface BudgetCategory {
    name: string;
    value: number;
}

export interface RadialBudgetProps {
    data: BudgetCategory[];
    title?: string;
    className?: string;
    'data-testid'?: string;
}

export function RadialBudget({
    data,
    title = 'Monthly Budget',
    className = '',
    'data-testid': testId,
}: RadialBudgetProps) {
    const { rows, total } = useMemo(() => {
        const filtered = data.filter((d) => d.value > 0);
        const t = filtered.reduce((s, d) => s + d.value, 0);
        const sorted = [...filtered].sort((a, b) => b.value - a.value);
        return {
            rows: sorted.map((d, i) => ({
                ...d,
                color: PALETTE[i % PALETTE.length],
                pct: t > 0 ? (d.value / t) * 100 : 0,
            })),
            total: t,
        };
    }, [data]);

    return (
        <GlassCard className={`v2-radial-budget ${className}`} data-testid={testId}>
            {/* Header */}
            <div className="v2-radial-budget__header">
                <span className="v2-radial-budget__title">{title}</span>
                <span className="v2-radial-budget__total">{fmtDollar(total)}/mo</span>
            </div>

            {/* Proportional bar rows */}
            <div className="v2-budget-bar__list">
                {rows.map((d, i) => (
                    <div key={d.name} className="v2-budget-bar__row">
                        {/* Meta: dot · name · value · pct */}
                        <div className="v2-budget-bar__meta">
                            <span
                                className="v2-budget-bar__dot"
                                style={{ background: d.color }}
                                aria-hidden="true"
                            />
                            <span className="v2-budget-bar__name">{d.name}</span>
                            <span className="v2-budget-bar__value">{fmtDollar(d.value)}</span>
                            <span className="v2-budget-bar__pct">{fmtPercent(d.pct)}</span>
                        </div>

                        {/* Proportional bar — width = share of total */}
                        <div className="v2-budget-bar__track" role="meter" aria-label={`${d.name}: ${fmtPercent(d.pct)} of budget`} aria-valuenow={Math.round(d.pct)} aria-valuemin={0} aria-valuemax={100}>
                            <motion.div
                                className="v2-budget-bar__fill"
                                style={{ background: d.color }}
                                initial={{ width: 0 }}
                                animate={{ width: `${d.pct}%` }}
                                transition={{
                                    duration: 0.8,
                                    delay: i * 0.06,
                                    ease: [0.16, 1, 0.3, 1],
                                }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </GlassCard>
    );
}

RadialBudget.displayName = 'RadialBudget';
