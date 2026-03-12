'use client';
// ============================================================
//  SalaryPercentileCard — typography-focused glass card
//  showing where the user's salary falls within national
//  averages. Uses a horizontal position indicator bar.
// ============================================================

import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { V2, fmtDollarCompact } from './charts/chart-theme';

export interface PercentileMarker {
    label: string;       // e.g. "25th", "50th", "75th"
    value: number;       // Dollar value at this percentile
    position: number;    // 0–100 horizontal position
}

export interface SalaryPercentileCardProps {
    /** User's annual salary */
    salary: number;
    /** User's percentile (0–100) */
    percentile: number;
    /** Occupation / job title */
    occupation: string;
    /** Reference markers on the scale */
    markers: PercentileMarker[];
    /** Card title */
    title?: string;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

function percentileColor(pct: number): string {
    if (pct >= 75) return V2.teal;
    if (pct >= 50) return V2.blue;
    if (pct >= 25) return V2.amber;
    return V2.rose;
}

export function SalaryPercentileCard({
    salary,
    percentile,
    occupation,
    markers,
    title = 'Salary Percentile',
    className = '',
    'data-testid': testId,
}: SalaryPercentileCardProps) {
    const color = percentileColor(percentile);

    return (
        <GlassCard className={`v2-salary-pct ${className}`} data-testid={testId}>
            <span className="v2-salary-pct__title">{title}</span>

            {/* ── Headline ── */}
            <div className="v2-salary-pct__hero">
                <span className="v2-salary-pct__ordinal" style={{ color }}>
                    {Math.round(percentile)}th
                </span>
                <span className="v2-salary-pct__pct-label">percentile</span>
            </div>
            <span className="v2-salary-pct__occupation">{occupation}</span>
            <span className="v2-salary-pct__salary">{fmtDollarCompact(salary)}/yr</span>

            {/* ── Horizontal position bar ── */}
            <div className="v2-salary-pct__bar-area">
                <div className="v2-salary-pct__bar-track">
                    {/* Filled portion */}
                    <motion.div
                        className="v2-salary-pct__bar-fill"
                        style={{ background: color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${percentile}%` }}
                        transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
                    />
                    {/* User marker */}
                    <motion.div
                        className="v2-salary-pct__user-dot"
                        style={{
                            background: color,
                            boxShadow: `0 0 8px ${color}60`,
                        }}
                        initial={{ left: '0%', opacity: 0 }}
                        animate={{ left: `${percentile}%`, opacity: 1 }}
                        transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
                    />
                </div>

                {/* Reference markers below the bar */}
                <div className="v2-salary-pct__markers">
                    {markers.map((m) => (
                        <div
                            key={m.label}
                            className="v2-salary-pct__marker"
                            style={{ left: `${m.position}%` }}
                        >
                            <span className="v2-salary-pct__marker-label">{m.label}</span>
                            <span className="v2-salary-pct__marker-value">{fmtDollarCompact(m.value)}</span>
                        </div>
                    ))}
                </div>
            </div>
        </GlassCard>
    );
}

SalaryPercentileCard.displayName = 'SalaryPercentileCard';
