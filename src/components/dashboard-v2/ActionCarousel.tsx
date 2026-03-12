'use client';
// ============================================================
//  ActionCarousel — horizontal card grid for the Personalised
//  Action Plan. Uses AnimatePresence so completed steps
//  smoothly shrink out and the next step slides in.
// ============================================================

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard } from './GlassCard';
import { V2 } from './charts/chart-theme';

/* ── Types ── */

export interface ActionStep {
    id: string;
    /** Short imperative title (e.g. "Open a Roth IRA") */
    title: string;
    /** One-line description */
    description: string;
    /** Priority badge */
    priority: 'high' | 'medium' | 'low';
    /** Whether already completed */
    completed?: boolean;
}

export interface ActionCarouselProps {
    steps: ActionStep[];
    /** Card title above the carousel */
    title?: string;
    /** Short explanatory caption below the title */
    description?: string;
    /** Callback when a step is marked complete */
    onComplete?: (stepId: string) => void;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

/* ── Priority styling map ── */
const PRIORITY_COLOR: Record<ActionStep['priority'], string> = {
    high:   V2.rose,
    medium: V2.amber,
    low:    V2.teal,
};

const PRIORITY_LABEL: Record<ActionStep['priority'], string> = {
    high:   'High',
    medium: 'Medium',
    low:    'Low',
};

/* ── Animation variants ── */
const cardVariants = {
    initial:  { opacity: 0, scale: 0.92, y: 12 },
    animate:  { opacity: 1, scale: 1,    y: 0  },
    exit:     { opacity: 0, scale: 0.85, y: -8, transition: { duration: 0.3 } },
};

export function ActionCarousel({
    steps: initialSteps,
    title = 'Your Action Plan',
    description = '',
    onComplete,
    className = '',
    'data-testid': testId,
}: ActionCarouselProps) {
    const [steps, setSteps] = useState(initialSteps);

    const markComplete = useCallback((id: string) => {
        setSteps((prev) =>
            prev.map((s) => (s.id === id ? { ...s, completed: true } : s)),
        );
        onComplete?.(id);
    }, [onComplete]);

    const pending   = steps.filter((s) => !s.completed);
    const completed = steps.filter((s) => s.completed);

    return (
        <GlassCard className={`v2-action-carousel ${className}`} data-testid={testId}>
            <div className="v2-action-carousel__header">
                <span className="v2-action-carousel__title">{title}</span>
                <span className="v2-action-carousel__count">
                    {completed.length}/{steps.length} done
                </span>
            </div>
            {description && <p className="v2-chart-description">{description}</p>}

            {/* ── Pending steps ── */}
            <div className="v2-action-carousel__track" role="list">
                <AnimatePresence mode="popLayout">
                    {pending.map((step) => (
                        <motion.div
                            key={step.id}
                            className="v2-action-carousel__card"
                            role="listitem"
                            layout
                            variants={cardVariants}
                            initial="initial"
                            animate="animate"
                            exit="exit"
                            transition={{
                                layout: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
                                duration: 0.4,
                                ease: [0.16, 1, 0.3, 1],
                            }}
                        >
                            <span
                                className="v2-action-carousel__priority"
                                style={{ color: PRIORITY_COLOR[step.priority] }}
                            >
                                {PRIORITY_LABEL[step.priority]}
                            </span>
                            <span className="v2-action-carousel__step-title">
                                {step.title}
                            </span>
                            <span className="v2-action-carousel__step-desc">
                                {step.description}
                            </span>
                            <button
                                type="button"
                                className="v2-action-carousel__btn"
                                onClick={() => markComplete(step.id)}
                                aria-label={`Mark "${step.title}" as complete`}
                            >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                                </svg>
                                Mark Complete
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* ── Completed summary ── */}
            {completed.length > 0 && (
                <div className="v2-action-carousel__completed">
                    <span className="v2-action-carousel__completed-label">
                        Completed
                    </span>
                    {completed.map((step) => (
                        <span key={step.id} className="v2-action-carousel__done-chip">
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                                <path d="M2 5.5L4 7.5L8 2.5" stroke={V2.teal} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            {step.title}
                        </span>
                    ))}
                </div>
            )}
        </GlassCard>
    );
}

ActionCarousel.displayName = 'ActionCarousel';
