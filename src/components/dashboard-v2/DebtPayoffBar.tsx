'use client';
// ============================================================
//  DebtPayoffBar — horizontal stacked bar chart showing
//  principal vs. interest payoff over time. Fully reskinned
//  for the Resonant Stark design system.
// ============================================================

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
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

export interface DebtPayoffPoint {
    label: string;
    principal: number;
    interest: number;
}

export interface DebtPayoffBarProps {
    data: DebtPayoffPoint[];
    /** Card heading */
    title?: string;
    /** Short explanatory caption below the header */
    description?: string;
    /** Chart height in px (default: 260) */
    height?: number;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

/* Custom Legend renderer matching our aesthetic */
function DebtLegend() {
    return (
        <div className="v2-debt-legend">
            <span className="v2-debt-legend__item">
                <span className="v2-debt-legend__dot" style={{ background: V2.teal }} />
                Principal
            </span>
            <span className="v2-debt-legend__item">
                <span className="v2-debt-legend__dot" style={{ background: V2.rose }} />
                Interest
            </span>
        </div>
    );
}

export function DebtPayoffBar({
    data,
    title = 'Debt Payoff Timeline',
    description = '',
    height = 260,
    className = '',
    'data-testid': testId,
}: DebtPayoffBarProps) {
    return (
        <GlassCard className={`v2-debt-bar ${className}`} data-testid={testId}>
            <div className="v2-debt-bar__header">
                <span className="v2-debt-bar__title">{title}</span>
                <DebtLegend />
            </div>
            {description && <p className="v2-chart-description">{description}</p>}

            <div className="v2-debt-bar__chart" style={{ height }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={data}
                        layout="horizontal"
                        margin={{ ...CHART_MARGIN, bottom: 8 }}
                    >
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
                                    valueFormatter={(v) => fmtDollar(v)}
                                />
                            }
                            cursor={{
                                fill: 'rgba(255, 255, 255, 0.03)',
                                radius: 4,
                            }}
                        />

                        <Bar
                            dataKey="interest"
                            name="Interest"
                            stackId="debt"
                            fill={V2.rose}
                            radius={[0, 0, 0, 0]}
                            isAnimationActive
                            animationDuration={1200}
                            animationBegin={0}
                        />
                        <Bar
                            dataKey="principal"
                            name="Principal"
                            stackId="debt"
                            fill={V2.teal}
                            radius={[4, 4, 0, 0]}
                            isAnimationActive
                            animationDuration={1200}
                            animationBegin={80}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </GlassCard>
    );
}

DebtPayoffBar.displayName = 'DebtPayoffBar';
