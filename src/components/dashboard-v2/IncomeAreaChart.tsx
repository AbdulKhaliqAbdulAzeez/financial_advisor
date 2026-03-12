'use client';
// ============================================================
//  IncomeAreaChart — smooth sweeping area chart showing income
//  growth over time. Stripped of default Recharts chrome:
//  no vertical gridlines, hidden Y-axis line, soft animated
//  gradient fill.
// ============================================================

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import { GlassCard } from './GlassCard';
import { CustomTooltip } from './charts/CustomTooltip';
import {
    V2,
    AXIS_TICK,
    GRID_STROKE,
    GRID_DASH,
    CHART_MARGIN,
    fmtDollar,
    yAxisDollar,
} from './charts/chart-theme';

export interface IncomeDataPoint {
    label: string;
    income: number;
}

export interface IncomeAreaChartProps {
    data: IncomeDataPoint[];
    /** Card title */
    title?: string;
    /** Short explanatory caption below the title */
    description?: string;
    /** Chart height in px (default: 260) */
    height?: number;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

/* Unique gradient ID to avoid SVG collisions */
const GRAD_ID = 'v2-income-area-grad';

export function IncomeAreaChart({
    data,
    title = 'Income Growth',
    description = '',
    height = 260,
    className = '',
    'data-testid': testId,
}: IncomeAreaChartProps) {
    return (
        <GlassCard className={`v2-income-area ${className}`} data-testid={testId}>
            <span className="v2-income-area__title">{title}</span>
            {description && <p className="v2-chart-description">{description}</p>}

            <div className="v2-income-area__chart" style={{ height }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={CHART_MARGIN}>
                        <defs>
                            <linearGradient id={GRAD_ID} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={V2.teal} stopOpacity={0.35} />
                                <stop offset="85%" stopColor={V2.teal} stopOpacity={0.02} />
                            </linearGradient>
                        </defs>

                        {/* Horizontal-only grid (no vertical lines) */}
                        <CartesianGrid
                            stroke={GRID_STROKE}
                            strokeDasharray={GRID_DASH}
                            vertical={false}
                        />

                        <XAxis
                            dataKey="label"
                            tick={AXIS_TICK}
                            axisLine={{ stroke: GRID_STROKE }}
                            tickLine={false}
                            tickMargin={8}
                        />

                        <YAxis
                            tickFormatter={yAxisDollar}
                            tick={AXIS_TICK}
                            axisLine={false}
                            tickLine={false}
                            width={52}
                        />

                        <Tooltip
                            content={
                                <CustomTooltip
                                    valueFormatter={(v) => fmtDollar(v) + '/mo'}
                                />
                            }
                            cursor={{
                                stroke: V2.textMuted,
                                strokeWidth: 1,
                                strokeDasharray: '4 4',
                            }}
                        />

                        <Area
                            type="monotone"
                            dataKey="income"
                            name="Income"
                            stroke={V2.teal}
                            strokeWidth={2}
                            fill={`url(#${GRAD_ID})`}
                            fillOpacity={1}
                            dot={false}
                            activeDot={{
                                r: 4,
                                fill: V2.teal,
                                stroke: V2.surface0,
                                strokeWidth: 2,
                            }}
                            isAnimationActive
                            animationDuration={1400}
                            animationBegin={100}
                            animationEasing="ease-out"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </GlassCard>
    );
}

IncomeAreaChart.displayName = 'IncomeAreaChart';
