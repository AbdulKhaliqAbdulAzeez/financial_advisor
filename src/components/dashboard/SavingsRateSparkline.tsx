'use client';
// ============================================================
//  SavingsRateSparkline — miniature 12-month savings rate trend
//  Inline with KPI strip, 80px tall, red if rate drops below 10%
// ============================================================

import { AreaChart, Area, YAxis, ResponsiveContainer } from 'recharts';
import type { SavingsRateTrendPoint } from '../../lib/projections';

export interface SavingsRateSparklineProps {
    data: SavingsRateTrendPoint[];
}

export function SavingsRateSparkline({ data }: SavingsRateSparklineProps) {
    if (!data || data.length === 0) return null;

    // Check if any point drops below 10%
    const hasWarning = data.some(p => p.savingsRate < 0.10);
    const color = hasWarning ? '#ff6b6b' : '#00f5c4';

    // Convert to percentage for display
    const chartData = data.map(p => ({ month: p.month, rate: Math.round(p.savingsRate * 100) }));

    return (
        <div className="sparkline-wrap" title="12-month savings rate trend">
            <span className="sparkline-label">12mo Trend</span>
            <div className="sparkline-chart">
                <ResponsiveContainer width="100%" height={48}>
                    <AreaChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
                        <YAxis domain={[0, 50]} hide />
                        <defs>
                            <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                            </linearGradient>
                        </defs>
                        <Area
                            type="monotone"
                            dataKey="rate"
                            stroke={color}
                            strokeWidth={1.5}
                            fill="url(#sparkGrad)"
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

SavingsRateSparkline.displayName = 'SavingsRateSparkline';
