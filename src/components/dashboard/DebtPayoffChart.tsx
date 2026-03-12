'use client';
// ============================================================
//  DebtPayoffChart — stacked bar of interest vs principal
// ============================================================

import {
    ResponsiveContainer, BarChart, Bar,
    XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import { COLORS, ChartTooltip, yAxisDollar, getTickInterval } from './shared';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export interface DebtDataPoint {
    month: number;
    label: string;
    Remaining: number;
    Principal: number;
    Interest: number;
}

export interface DebtPayoffChartProps {
    data: DebtDataPoint[];
    height: number;
}

export function DebtPayoffChart({ data, height }: DebtPayoffChartProps) {
    const reducedMotion = useReducedMotion();
    const animActive = !reducedMotion;
    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 5, right: height > 420 ? 28 : 20, left: 10, bottom: height > 420 ? 18 : 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis
                    dataKey="label"
                    tick={{ fill: COLORS.muted, fontSize: 11 }}
                    interval={getTickInterval(data.length, height > 420 ? 12 : 7)}
                    minTickGap={12}
                    tickMargin={8}
                    label={{ value: 'Payoff checkpoint', position: 'insideBottom', offset: height > 420 ? -8 : -4, fill: COLORS.muted, fontSize: 11 }}
                />
                <YAxis
                    tickFormatter={yAxisDollar}
                    tick={{ fill: COLORS.muted, fontSize: 11 }}
                    width={60}
                    label={{ value: 'Payment split ($)', angle: -90, position: 'insideLeft', fill: COLORS.muted, fontSize: 11, dx: -2 }}
                />
                <Tooltip
                    content={<ChartTooltip title="Payoff checkpoint" labelFormatter={value => `Payoff checkpoint · ${String(value ?? '—')}`} />}
                    allowEscapeViewBox={{ x: true, y: true }}
                    wrapperStyle={{ zIndex: 40, pointerEvents: 'none' }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                <Bar dataKey="Interest" name="Interest cost" stackId="pay" fill={COLORS.pink} isAnimationActive={animActive} animationDuration={1200} animationBegin={0} />
                <Bar dataKey="Principal" name="Principal paid" stackId="pay" fill={COLORS.teal} radius={[4, 4, 0, 0]} isAnimationActive={animActive} animationDuration={1200} animationBegin={50} />
            </BarChart>
        </ResponsiveContainer>
    );
}

DebtPayoffChart.displayName = 'DebtPayoffChart';
