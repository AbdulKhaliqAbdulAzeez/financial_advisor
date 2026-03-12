'use client';
// ============================================================
//  IncomeChart — stacked bar chart of projected income
// ============================================================

import {
    ResponsiveContainer, BarChart, Bar,
    XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import type { IncomeYearData } from '../../lib/projections';
import { COLORS, ChartTooltip, yAxisDollar, getTickInterval, formatDollar } from './shared';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export interface IncomeChartProps {
    data: IncomeYearData[];
    height: number;
    hasSideIncome?: boolean;
    hasPartner?: boolean;
    hasMatch?: boolean;
}

export function IncomeChart({
    data,
    height,
    hasSideIncome = false,
    hasPartner = false,
    hasMatch = false,
}: IncomeChartProps) {
    const reducedMotion = useReducedMotion();
    const animActive = !reducedMotion;
    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 10, right: height > 420 ? 28 : 20, left: 10, bottom: height > 420 ? 18 : 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis
                    dataKey="label"
                    tick={{ fill: COLORS.muted, fontSize: 11 }}
                    interval={getTickInterval(data.length, height > 420 ? 12 : 8)}
                    minTickGap={14}
                    tickMargin={8}
                    label={{ value: 'Projection age', position: 'insideBottom', offset: height > 420 ? -8 : -4, fill: COLORS.muted, fontSize: 11 }}
                />
                <YAxis
                    tickFormatter={yAxisDollar}
                    tick={{ fill: COLORS.muted, fontSize: 11 }}
                    width={72}
                    label={{ value: 'Gross annual income (nominal $)', angle: -90, position: 'insideLeft', fill: COLORS.muted, fontSize: 11, dx: -2 }}
                />
                <Tooltip
                    content={(
                        <ChartTooltip
                            title="Projection age"
                            labelFormatter={value => `Projection age · ${String(value ?? '—')}`}
                            valueFormatter={value => `${formatDollar(value)}/yr`}
                        />
                    )}
                    allowEscapeViewBox={{ x: true, y: true }}
                    wrapperStyle={{ zIndex: 40, pointerEvents: 'none' }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                <Bar dataKey="baseSalary" name="Base salary" stackId="income" fill={COLORS.teal} radius={[0, 0, 0, 0]} isAnimationActive={animActive} animationDuration={1200} animationBegin={0} />
                {hasSideIncome && (
                    <Bar dataKey="sideIncome" name="Side income" stackId="income" fill={COLORS.amber} isAnimationActive={animActive} animationDuration={1200} animationBegin={50} />
                )}
                {hasPartner && (
                    <Bar dataKey="partnerIncome" name="Partner income" stackId="income" fill={COLORS.blue} isAnimationActive={animActive} animationDuration={1200} animationBegin={100} />
                )}
                {hasMatch && (
                    <Bar dataKey="matchValue" name="401(k) employer match" stackId="income" fill={COLORS.purple} radius={[4, 4, 0, 0]} isAnimationActive={animActive} animationDuration={1200} animationBegin={150} />
                )}
            </BarChart>
        </ResponsiveContainer>
    );
}

IncomeChart.displayName = 'IncomeChart';
