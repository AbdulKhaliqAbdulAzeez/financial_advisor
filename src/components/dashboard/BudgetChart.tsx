'use client';
// ============================================================
//  BudgetChart — pie chart + legend of monthly budget slices
// ============================================================

import {
    ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
} from 'recharts';
import type { BudgetSlice } from '../../lib/dashboardModel';
import { PIE_COLORS, ChartTooltip, formatDollar } from './shared';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export interface BudgetChartProps {
    data: BudgetSlice[];
    height: number;
}

export function BudgetChart({ data, height }: BudgetChartProps) {
    const reducedMotion = useReducedMotion();
    const animActive = !reducedMotion;
    return (
        <ResponsiveContainer width="100%" height={height}>
            <PieChart>
                <Pie
                    data={data}
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={height > 260 ? 88 : 80}
                    paddingAngle={3}
                    dataKey="value"
                    isAnimationActive={animActive}
                    animationDuration={1200}
                    animationBegin={0}
                    startAngle={90}
                    endAngle={-270}
                >
                    {data.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip
                    content={(
                        <ChartTooltip
                            title="Budget category"
                            labelFormatter={value => `Budget category · ${String(value ?? '—')}`}
                            valueFormatter={value => `${formatDollar(value)}/mo`}
                        />
                    )}
                    allowEscapeViewBox={{ x: true, y: true }}
                    wrapperStyle={{ zIndex: 40, pointerEvents: 'none' }}
                />
            </PieChart>
        </ResponsiveContainer>
    );
}

BudgetChart.displayName = 'BudgetChart';

/* ---- Budget Legend ---- */

export interface BudgetLegendProps {
    data: BudgetSlice[];
    budgetedMonthlyTotal: number;
}

export function BudgetLegend({ data, budgetedMonthlyTotal }: BudgetLegendProps) {
    return (
        <div className="budget-legend">
            {data.map((d, i) => (
                <div key={d.name} className="budget-legend-item">
                    <span className="legend-dot" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="legend-label">{d.name}</span>
                    <span className="legend-value">{formatDollar(d.value)}/mo</span>
                </div>
            ))}
            <div className="budget-legend-item budget-legend-total">
                <span className="legend-label">Total Monthly</span>
                <span className="legend-value">{formatDollar(budgetedMonthlyTotal)}/mo</span>
            </div>
        </div>
    );
}

BudgetLegend.displayName = 'BudgetLegend';
