'use client';
// ============================================================
//  AnimatedNumber — smoothly counts from 0 to a target value
//  on mount using a spring-driven motion value. Supports
//  currency, percentage, and plain numeric formatting.
// ============================================================

import { useEffect, useRef } from 'react';
import { useMotionValue, useSpring, useTransform, motion } from 'motion/react';

export type NumberFormat = 'currency' | 'percent' | 'decimal' | 'compact';

export interface AnimatedNumberProps {
    /** Target numeric value to animate toward */
    value: number;
    /** Display format */
    format?: NumberFormat;
    /** Number of decimal places (default: 0 for currency/compact, 1 for percent, 2 for decimal) */
    decimals?: number;
    /** CSS class on the wrapping <span> */
    className?: string;
    /** Prefix string rendered before the number (e.g. "$") */
    prefix?: string;
    /** Suffix string rendered after the number (e.g. "%") */
    suffix?: string;
    /** Spring stiffness (default: 80) */
    stiffness?: number;
    /** Spring damping (default: 20) */
    damping?: number;
    /** data-testid */
    'data-testid'?: string;
}

function resolveDecimals(format: NumberFormat, explicit?: number): number {
    if (explicit !== undefined) return explicit;
    switch (format) {
        case 'currency':
            return 0;
        case 'percent':
            return 1;
        case 'compact':
            return 1;
        case 'decimal':
        default:
            return 2;
    }
}

function formatNumber(n: number, format: NumberFormat, decimals: number): string {
    switch (format) {
        case 'currency':
            return n.toLocaleString('en-US', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            });
        case 'percent':
            return n.toFixed(decimals);
        case 'compact': {
            if (Math.abs(n) >= 1_000_000) {
                return (n / 1_000_000).toFixed(decimals) + 'M';
            }
            if (Math.abs(n) >= 1_000) {
                return (n / 1_000).toFixed(decimals) + 'K';
            }
            return n.toFixed(decimals);
        }
        case 'decimal':
        default:
            return n.toLocaleString('en-US', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            });
    }
}

export function AnimatedNumber({
    value,
    format = 'decimal',
    decimals: explicitDecimals,
    className = '',
    prefix = '',
    suffix = '',
    stiffness = 80,
    damping = 20,
    'data-testid': testId,
}: AnimatedNumberProps) {
    const decimals = resolveDecimals(format, explicitDecimals);
    const ref = useRef<HTMLSpanElement>(null);

    const motionVal = useMotionValue(0);
    const spring = useSpring(motionVal, { stiffness, damping });
    const display = useTransform(spring, (v) =>
        `${prefix}${formatNumber(v, format, decimals)}${suffix}`,
    );

    useEffect(() => {
        motionVal.set(value);
    }, [value, motionVal]);

    return (
        <motion.span
            ref={ref}
            className={className}
            data-testid={testId}
        >
            {display}
        </motion.span>
    );
}

AnimatedNumber.displayName = 'AnimatedNumber';
