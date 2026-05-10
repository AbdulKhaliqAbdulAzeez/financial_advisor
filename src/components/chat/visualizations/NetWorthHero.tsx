'use client';
// ============================================================
//  NetWorthHero — primary "hero" metric card showing Net Worth
//  with animated counting and a placeholder sparkline area.
// ============================================================

import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { AnimatedNumber } from './AnimatedNumber';

export interface NetWorthHeroProps {
    /** Primary label above the number (default: "Total Net Worth") */
    label?: string;
    /** Total net worth value */
    netWorth: number;
    /** Month-over-month delta string (e.g. "+$4,230") */
    delta?: string;
    /** Direction of change */
    deltaDirection?: 'up' | 'down' | 'neutral';
    /** Additional line of context (e.g. "as of Mar 2026") */
    subtitle?: string;
    /** Slot where a Recharts sparkline will eventually render */
    chartSlot?: ReactNode;
    /** Extra className for grid placement */
    className?: string;
    id?: string;
    'data-testid'?: string;
}

export function NetWorthHero({
    label = 'Total Net Worth',
    netWorth,
    delta,
    deltaDirection = 'up',
    subtitle,
    chartSlot,
    className = '',
    id,
    'data-testid': testId,
}: NetWorthHeroProps) {
    return (
        <GlassCard
            className={`v2-net-worth-hero ${className}`}
            variant="elevated"
            data-testid={testId}
            id={id}
        >
            {/* Text content */}
            <div className="v2-net-worth-hero__content">
                <span className="v2-net-worth-hero__label">{label}</span>

                <div className="v2-net-worth-hero__value-row">
                    <AnimatedNumber
                        value={netWorth}
                        format="currency"
                        prefix="$"
                        decimals={0}
                        className="v2-net-worth-hero__value"
                        stiffness={50}
                        damping={16}
                    />
                    {delta && (
                        <motion.span
                            className={`v2-net-worth-hero__delta v2-net-worth-hero__delta--${deltaDirection}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        >
                            {deltaDirection === 'up' && (
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                    <path d="M7 2v10M4 5l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            )}
                            {deltaDirection === 'down' && (
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                    <path d="M7 12V2M4 9l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            )}
                            {delta}
                        </motion.span>
                    )}
                </div>

                {subtitle && (
                    <span className="v2-net-worth-hero__subtitle">{subtitle}</span>
                )}
            </div>

            {/* Chart placeholder */}
            <div className="v2-net-worth-hero__chart">
                {chartSlot ?? (
                    <div className="v2-net-worth-hero__chart-placeholder" aria-hidden="true">
                        {/* Decorative placeholder gradient line */}
                        <svg
                            className="v2-net-worth-hero__placeholder-svg"
                            viewBox="0 0 400 80"
                            preserveAspectRatio="none"
                        >
                            <defs>
                                <linearGradient id="nw-placeholder-grad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="var(--v2-accent-teal)" stopOpacity="0.25" />
                                    <stop offset="100%" stopColor="var(--v2-accent-teal)" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            <motion.path
                                d="M0 60 C60 55, 100 30, 160 35 S260 10, 320 20 S380 15, 400 8"
                                fill="none"
                                stroke="var(--v2-accent-teal)"
                                strokeWidth="2"
                                strokeLinecap="round"
                                initial={{ pathLength: 0, opacity: 0.3 }}
                                animate={{ pathLength: 1, opacity: 0.6 }}
                                transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                            />
                            <path
                                d="M0 60 C60 55, 100 30, 160 35 S260 10, 320 20 S380 15, 400 8 L400 80 L0 80 Z"
                                fill="url(#nw-placeholder-grad)"
                                opacity="0.5"
                            />
                        </svg>
                    </div>
                )}
            </div>
        </GlassCard>
    );
}

NetWorthHero.displayName = 'NetWorthHero';
