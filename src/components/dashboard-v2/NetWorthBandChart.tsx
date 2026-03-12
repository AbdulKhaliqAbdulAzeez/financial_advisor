'use client';
// ============================================================
//  NetWorthBandChart — premium area chart replacing the old
//  Monte Carlo view. Shows P10 / P50 / P90 scenario bands
//  with gradient fills. Zero default Recharts chrome.
// ============================================================

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
} from 'recharts';
import { GlassCard } from './GlassCard';
import { CustomTooltip } from './charts/CustomTooltip';
import {
    V2,
    withAlpha,
    AXIS_TICK,
    CHART_MARGIN,
    fmtDollarCompact,
} from './charts/chart-theme';

/* ── Types ── */

export interface BandDataPoint {
    /** X-axis label (e.g. "2026", "Year 5") */
    year: string;
    /** 10th-percentile (pessimistic) */
    p10: number;
    /** 50th-percentile (expected) */
    p50: number;
    /** 90th-percentile (optimistic) */
    p90: number;
}

export interface NetWorthBandChartProps {
    data: BandDataPoint[];
    /** Card title */
    title?: string;
    /** Short explanatory caption below the title */
    description?: string;
    /** Chart height in px (default: 320) */
    height?: number;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

/* Unique SVG gradient IDs */
const GRAD_P90  = 'v2-band-p90-grad';
const GRAD_P50  = 'v2-band-p50-grad';
const GRAD_P10  = 'v2-band-p10-grad';
const GLOW_FILTER = 'v2-p50-glow';

export function NetWorthBandChart({
    data,
    title = 'Projected Net Worth',
    description = '',
    height = 320,
    className = '',
    'data-testid': testId,
}: NetWorthBandChartProps) {
    return (
        <GlassCard
            className={`v2-band-chart ${className}`}
            data-testid={testId}
        >
            <span className="v2-band-chart__title">{title}</span>
            {description && <p className="v2-chart-description">{description}</p>}

            {/* Legend */}
            <div className="v2-band-chart__legend">
                <span className="v2-band-chart__legend-item">
                    <span className="v2-band-chart__dot" style={{ background: V2.teal }} />
                    Optimistic (P90)
                </span>
                <span className="v2-band-chart__legend-item">
                    <span className="v2-band-chart__dot" style={{ background: V2.purple }} />
                    Expected (P50)
                </span>
                <span className="v2-band-chart__legend-item">
                    <span className="v2-band-chart__dot" style={{ background: V2.amber }} />
                    Conservative (P10)
                </span>
            </div>

            <div className="v2-band-chart__wrapper" style={{ height }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={data}
                        margin={{ ...CHART_MARGIN, left: 8 }}
                    >
                        <defs>
                            {/* P90 gradient — teal */}
                            <linearGradient id={GRAD_P90} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={V2.teal} stopOpacity={0.22} />
                                <stop offset="100%" stopColor={V2.teal} stopOpacity={0.02} />
                            </linearGradient>

                            {/* P50 gradient — purple */}
                            <linearGradient id={GRAD_P50} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={V2.purple} stopOpacity={0.30} />
                                <stop offset="100%" stopColor={V2.purple} stopOpacity={0.03} />
                            </linearGradient>

                            {/* P10 gradient — amber, boosted opacity for readability */}
                            <linearGradient id={GRAD_P10} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={V2.amber} stopOpacity={0.28} />
                                <stop offset="100%" stopColor={V2.amber} stopOpacity={0.04} />
                            </linearGradient>

                            {/* Drop-shadow glow on P50 line */}
                            <filter id={GLOW_FILTER} x="-20%" y="-20%" width="140%" height="140%">
                                <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
                                <feFlood floodColor={V2.purple} floodOpacity="0.5" result="color" />
                                <feComposite in="color" in2="blur" operator="in" result="glow" />
                                <feMerge>
                                    <feMergeNode in="glow" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>
                        </defs>

                        {/* Subtle horizontal grid only — no vertical lines */}
                        <CartesianGrid
                            strokeDasharray="2 6"
                            stroke={withAlpha('#FFFFFF', 0.045)}
                            vertical={false}
                        />

                        <XAxis
                            dataKey="year"
                            tick={AXIS_TICK}
                            axisLine={{ stroke: withAlpha('#FFFFFF', 0.06) }}
                            tickLine={false}
                            tickMargin={10}
                        />

                        {/* Y-axis: visible compact labels */}
                        <YAxis
                            tickFormatter={fmtDollarCompact}
                            tick={AXIS_TICK}
                            axisLine={false}
                            tickLine={false}
                            width={52}
                        />

                        <Tooltip
                            content={
                                <CustomTooltip
                                    valueFormatter={(v) => fmtDollarCompact(v)}
                                />
                            }
                            cursor={{
                                stroke: V2.textMuted,
                                strokeWidth: 1,
                                strokeDasharray: '4 4',
                            }}
                        />

                        {/* P90 band — widest, lightest */}
                        <Area
                            type="monotone"
                            dataKey="p90"
                            name="Optimistic (P90)"
                            stroke={V2.teal}
                            strokeWidth={1.5}
                            fill={`url(#${GRAD_P90})`}
                            fillOpacity={1}
                            dot={false}
                            activeDot={{
                                r: 3,
                                fill: V2.teal,
                                stroke: V2.surface0,
                                strokeWidth: 2,
                            }}
                            isAnimationActive
                            animationDuration={1600}
                            animationBegin={200}
                            animationEasing="ease-out"
                        />

                        {/* P50 — mid band with glow */}
                        <Area
                            type="monotone"
                            dataKey="p50"
                            name="Expected (P50)"
                            stroke={V2.purple}
                            strokeWidth={2.5}
                            fill={`url(#${GRAD_P50})`}
                            fillOpacity={1}
                            dot={false}
                            activeDot={{
                                r: 4,
                                fill: V2.purple,
                                stroke: V2.surface0,
                                strokeWidth: 2,
                            }}
                            style={{ filter: `url(#${GLOW_FILTER})` }}
                            isAnimationActive
                            animationDuration={1600}
                            animationBegin={100}
                            animationEasing="ease-out"
                        />

                        {/* P10 band — lowest; thicker stroke so it stays readable */}
                        <Area
                            type="monotone"
                            dataKey="p10"
                            name="Conservative (P10)"
                            stroke={V2.amber}
                            strokeWidth={2}
                            fill={`url(#${GRAD_P10})`}
                            fillOpacity={1}
                            dot={false}
                            activeDot={{
                                r: 3,
                                fill: V2.amber,
                                stroke: V2.surface0,
                                strokeWidth: 2,
                            }}
                            isAnimationActive
                            animationDuration={1600}
                            animationBegin={300}
                            animationEasing="ease-out"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </GlassCard>
    );
}

NetWorthBandChart.displayName = 'NetWorthBandChart';
