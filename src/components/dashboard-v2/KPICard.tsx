'use client';
// ============================================================
//  KPICard — standard metric tile with animated value,
//  accent colour, and optional delta/trend indicator.
// ============================================================

import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { AnimatedNumber, type NumberFormat } from './AnimatedNumber';

export interface KPICardProps {
    /** Metric label (e.g. "Monthly Savings") */
    title: string;
    /** Numeric value */
    value: number;
    /** How to format the value */
    format?: NumberFormat;
    /** Prefix for AnimatedNumber (e.g. "$") */
    prefix?: string;
    /** Suffix for AnimatedNumber (e.g. "%") */
    suffix?: string;
    /** Accent colour — maps to a CSS variable name or raw colour */
    accent?: string;
    /** Optional delta string (e.g. "+12.4%") */
    delta?: string;
    /** Delta direction: positive = green, negative = red */
    deltaDirection?: 'up' | 'down' | 'neutral';
    /** Icon slot rendered to the left of the title */
    icon?: ReactNode;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

export function KPICard({
    title,
    value,
    format = 'currency',
    prefix,
    suffix,
    accent = 'var(--v2-accent-teal)',
    delta,
    deltaDirection = 'neutral',
    icon,
    className = '',
    'data-testid': testId,
}: KPICardProps) {
    return (
        <GlassCard className={`v2-kpi-card ${className}`} data-testid={testId}>
            {/* Accent bar */}
            <span
                className="v2-kpi-card__accent"
                style={{ background: accent }}
                aria-hidden="true"
            />

            <div className="v2-kpi-card__header">
                {icon && <span className="v2-kpi-card__icon">{icon}</span>}
                <span className="v2-kpi-card__title">{title}</span>
            </div>

            <div className="v2-kpi-card__body">
                <AnimatedNumber
                    value={value}
                    format={format}
                    prefix={prefix}
                    suffix={suffix}
                    className="v2-kpi-card__value"
                />
                {delta && (
                    <motion.span
                        className={`v2-kpi-card__delta v2-kpi-card__delta--${deltaDirection}`}
                        initial={{ opacity: 0, x: -4 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    >
                        {deltaDirection === 'up' && (
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                <path d="M6 2v8M3 5l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                        {deltaDirection === 'down' && (
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                <path d="M6 10V2M3 7l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                        {delta}
                    </motion.span>
                )}
            </div>
        </GlassCard>
    );
}

KPICard.displayName = 'KPICard';
