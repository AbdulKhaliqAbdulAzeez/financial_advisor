'use client';
// ============================================================
//  EmergencyFundTracker — focused progress card with
//  AnimatedNumber for the saved amount and an animated
//  linear progress bar (not circular, for variety).
// ============================================================

import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { AnimatedNumber } from './AnimatedNumber';
import { V2, fmtDollarCompact } from './charts/chart-theme';

export interface EmergencyFundTrackerProps {
    /** Amount currently saved */
    saved: number;
    /** Target emergency fund amount */
    target: number;
    /** Months of expenses this covers */
    monthsCovered: number;
    /** Target months (e.g. 6) */
    targetMonths: number;
    /** Card title */
    title?: string;
    /** Short explanatory caption below the title */
    description?: string;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

function barColor(pct: number): string {
    if (pct >= 0.9) return V2.teal;
    if (pct >= 0.5) return V2.amber;
    return V2.rose;
}

export function EmergencyFundTracker({
    saved,
    target,
    monthsCovered,
    targetMonths,
    title = 'Emergency Fund',
    description = '',
    className = '',
    'data-testid': testId,
}: EmergencyFundTrackerProps) {
    const pct = Math.min(saved / (target || 1), 1);
    const color = barColor(pct);

    return (
        <GlassCard className={`v2-efund ${className}`} data-testid={testId}>
            <span className="v2-efund__title">{title}</span>
            {description && <p className="v2-chart-description">{description}</p>}

            {/* ── Headline numbers ── */}
            <div className="v2-efund__hero">
                <AnimatedNumber
                    value={saved}
                    format="currency"
                    prefix="$"
                    className="v2-efund__saved"
                    stiffness={60}
                    damping={18}
                />
                <span className="v2-efund__of">
                    of {fmtDollarCompact(target)}
                </span>
            </div>

            {/* ── Progress bar ── */}
            <div className="v2-efund__bar-track" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
                <motion.div
                    className="v2-efund__bar-fill"
                    style={{ background: color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct * 100}%` }}
                    transition={{
                        duration: 1.2,
                        ease: [0.16, 1, 0.3, 1],
                        delay: 0.15,
                    }}
                />
            </div>

            {/* ── Stat row ── */}
            <div className="v2-efund__stats">
                <div className="v2-efund__stat">
                    <span className="v2-efund__stat-value" style={{ color }}>
                        {Math.round(pct * 100)}%
                    </span>
                    <span className="v2-efund__stat-label">Funded</span>
                </div>
                <div className="v2-efund__stat">
                    <span className="v2-efund__stat-value">
                        {monthsCovered}
                    </span>
                    <span className="v2-efund__stat-label">
                        of {targetMonths} mo covered
                    </span>
                </div>
                <div className="v2-efund__stat v2-efund__stat--right">
                    <span className="v2-efund__stat-value">
                        {fmtDollarCompact(target - saved > 0 ? target - saved : 0)}
                    </span>
                    <span className="v2-efund__stat-label">Remaining</span>
                </div>
            </div>
        </GlassCard>
    );
}

EmergencyFundTracker.displayName = 'EmergencyFundTracker';
