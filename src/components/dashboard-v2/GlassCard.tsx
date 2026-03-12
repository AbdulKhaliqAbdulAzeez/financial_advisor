'use client';
// ============================================================
//  GlassCard — unified wrapper with backdrop blur, border,
//  and subtle hover lift. Every dashboard-v2 widget lives
//  inside one of these.
// ============================================================

import { type ReactNode, type HTMLAttributes } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

export interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
    /** Card content */
    children: ReactNode;
    /** Visual emphasis level — `default` or `elevated` (stronger shadow) */
    variant?: 'default' | 'elevated';
    /** When true, disables the hover lift animation */
    disableHover?: boolean;
    /** Optional CSS class appended to the root */
    className?: string;
    /** Optional data-testid for testing */
    'data-testid'?: string;
}

const hoverDefault = {
    y: -1,
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
};

const hoverElevated = {
    y: -2,
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
};

export function GlassCard({
    children,
    variant = 'default',
    disableHover = false,
    className = '',
    'data-testid': testId,
    ...motionProps
}: GlassCardProps) {
    const classes = [
        'v2-glass-card',
        variant === 'elevated' ? 'v2-glass-card--elevated' : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <motion.div
            className={classes}
            whileHover={disableHover ? undefined : (variant === 'elevated' ? hoverElevated : hoverDefault)}
            data-testid={testId}
            {...motionProps}
        >
            {children}
        </motion.div>
    );
}

GlassCard.displayName = 'GlassCard';
