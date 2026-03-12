'use client';
// ============================================================
//  NetWorthChart — scenario band area chart
// ============================================================

import {
    ResponsiveContainer, AreaChart, Area,
    XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import type { NetWorthChartPoint } from '../../lib/dashboardModel';
import { COLORS, ChartTooltip, yAxisDollar, getTickInterval } from './shared';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export interface NetWorthChartProps {
    data: NetWorthChartPoint[];
    height: number;
    variant?: 'inline' | 'expanded';
    logScale?: boolean;
    hasOnlyPositiveValues?: boolean;
    fiveYearZoom?: boolean;
    idPrefix?: string;
}

export function NetWorthChart({
    data,
    height,
    variant = 'inline',
    logScale = false,
    hasOnlyPositiveValues = true,
    idPrefix = 'nw',
}: NetWorthChartProps) {
    const maxTicks = height > 420 ? 12 : 8;
    const useAngledTicks = data.length > maxTicks;
    const gradientPrefix = `${idPrefix}-${variant}-net-worth`;
    const reducedMotion = useReducedMotion();
    const animActive = !reducedMotion;
    const animDuration = 1200;

    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 10, right: height > 420 ? 28 : 20, left: 10, bottom: height > 420 ? 18 : 8 }}>
                <defs>
                    <linearGradient id={`${gradientPrefix}-p90`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id={`${gradientPrefix}-p50`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.purple} stopOpacity={0.30} />
                        <stop offset="95%" stopColor={COLORS.purple} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id={`${gradientPrefix}-p10`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.pink} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={COLORS.pink} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis
                    dataKey="label"
                    tick={{ fill: COLORS.muted, fontSize: 11 }}
                    interval={getTickInterval(data.length, maxTicks)}
                    angle={useAngledTicks ? -35 : 0}
                    textAnchor={useAngledTicks ? 'end' : 'middle'}
                    tickMargin={10}
                    minTickGap={14}
                    height={useAngledTicks ? 60 : 36}
                    label={{ value: 'Projection age', position: 'insideBottom', offset: height > 420 ? -8 : -4, fill: COLORS.muted, fontSize: 11 }}
                />
                <YAxis
                    tickFormatter={yAxisDollar}
                    tick={{ fill: COLORS.muted, fontSize: 11 }}
                    width={76}
                    scale={logScale && hasOnlyPositiveValues ? 'log' : 'auto'}
                    domain={logScale && hasOnlyPositiveValues ? [1000, 'auto'] : ['auto', 'auto']}
                    allowDataOverflow
                    label={{ value: 'Net worth (nominal $)', angle: -90, position: 'insideLeft', fill: COLORS.muted, fontSize: 11, dx: -2 }}
                />
                <Tooltip
                    content={<ChartTooltip title="Projection age" labelFormatter={value => `Projection age · ${String(value ?? '—')}`} />}
                    allowEscapeViewBox={{ x: true, y: true }}
                    wrapperStyle={{ zIndex: 40, pointerEvents: 'none' }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                <Area type="monotone" dataKey="Best Case" name="Best case (P90)" stroke={COLORS.teal} fill={`url(#${gradientPrefix}-p90)`} strokeWidth={1.5} strokeDasharray="6 3" isAnimationActive={animActive} animationDuration={animDuration} />
                <Area type="monotone" dataKey="Expected" name="Expected scenario" stroke={COLORS.purple} fill={`url(#${gradientPrefix}-p50)`} strokeWidth={2.5} isAnimationActive={animActive} animationDuration={animDuration} />
                <Area type="monotone" dataKey="Poor Market" name="Poor market (P10)" stroke={COLORS.pink} fill={`url(#${gradientPrefix}-p10)`} strokeWidth={1.5} strokeDasharray="4 3" isAnimationActive={animActive} animationDuration={animDuration} />
                <Area type="monotone" dataKey="US Median Peer" name="US median peer benchmark" stroke={COLORS.muted} fill="none" strokeWidth={1.5} strokeDasharray="3 4" dot={false} isAnimationActive={animActive} animationDuration={animDuration} />
            </AreaChart>
        </ResponsiveContainer>
    );
}

NetWorthChart.displayName = 'NetWorthChart';
