'use client';
// ============================================================
//  HorizontalTimeline — horizontal milestone timeline with
//  Motion-animated connecting line (left→right draw) and
//  sequential dot pop-in. Replaces old vertical milestone
//  cards.
// ============================================================

import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { V2, fmtDollarCompact } from './charts/chart-theme';

export interface Milestone {
    /** Short label (e.g. "Emergency Fund") */
    label: string;
    /** Target date or timeframe (e.g. "2027") */
    date: string;
    /** Dollar value at milestone (optional) */
    value?: number;
    /** Accent colour override — defaults to teal */
    color?: string;
    /** Whether this milestone is already achieved */
    achieved?: boolean;
}

export interface HorizontalTimelineProps {
    milestones: Milestone[];
    /** Card title */
    title?: string;
    /** Short explanatory caption below the title */
    description?: string;
    /** Extra className for grid placement */
    className?: string;
    id?: string;
    'data-testid'?: string;
}

/* ── Animation variants ── */
const LINE_TRANSITION = {
    duration: 1.4,
    ease: [0.16, 1, 0.3, 1] as const,
    delay: 0.2,
};

const dotVariants = {
    hidden: { scale: 0, opacity: 0 },
    visible: (i: number) => ({
        scale: 1,
        opacity: 1,
        transition: {
            duration: 0.45,
            ease: [0.16, 1, 0.3, 1] as const,
            delay: 0.4 + i * 0.18,   // sequential pop-in
        },
    }),
};

const labelVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: (i: number) => ({
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.4,
            ease: 'easeOut' as const,
            delay: 0.55 + i * 0.18,
        },
    }),
};

/* ── Collision-avoidance: spread dots apart, then always alternate labels ──
   1. spreadPositions uses a forward pass (push right) + backward pass
      (pull left) to resolve ALL clustered positions in one shot, even when
      three or more milestones fall in the same year.
   2. assignSides always alternates: even index → below, odd index → above.
      This deterministically keeps every pair of adjacent nodes on opposite
      sides of the line.                                                     */
const MIN_DOT_SEP = 14;  // % — minimum horizontal gap between dot centres

function spreadPositions(positions: number[]): number[] {
    if (positions.length <= 1) return [...positions];
    const sp = [...positions];

    // Forward pass — push each dot at least MIN_DOT_SEP right of the previous
    for (let i = 1; i < sp.length; i++) {
        if (sp[i] - sp[i - 1] < MIN_DOT_SEP) {
            sp[i] = sp[i - 1] + MIN_DOT_SEP;
        }
        sp[i] = Math.min(96, sp[i]);
    }

    // Backward pass — if a rightward push compressed the end, pull left too
    for (let i = sp.length - 2; i >= 0; i--) {
        if (sp[i + 1] - sp[i] < MIN_DOT_SEP) {
            sp[i] = sp[i + 1] - MIN_DOT_SEP;
        }
        sp[i] = Math.max(4, sp[i]);
    }

    return sp;
}

function assignSides(positions: number[]): ('above' | 'below')[] {
    /* Always alternate: even index → below, odd index → above.
       Guarantees adjacent milestones are never on the same side. */
    return positions.map((_, i) => (i % 2 === 0 ? 'below' : 'above'));
}

export function HorizontalTimeline({
    milestones,
    title = 'Milestone Timeline',
    description = '',
    className = '',
    id,
    'data-testid': testId,
}: HorizontalTimelineProps) {
    /* ── Time-proportional positioning ──
       Parse the year from each milestone's `date` field and map
       it linearly to a [4%, 96%] range so edge labels don't clip.
       Falls back to even spacing if date is not a 4-digit year.
    */
    const parsedYears = milestones.map((ms) => {
        const y = parseInt(ms.date, 10);
        return isNaN(y) ? null : y;
    });
    const validYears = parsedYears.filter((y): y is number => y !== null);
    const minYear    = validYears.length ? Math.min(...validYears) : 0;
    const maxYear    = validYears.length ? Math.max(...validYears) : milestones.length - 1;
    const yearRange  = Math.max(maxYear - minYear, 1);

    const toLeftPct = (i: number): number => {
        const y = parsedYears[i];
        if (y === null) {
            /* fallback: even spacing */
            return 4 + (i / Math.max(milestones.length - 1, 1)) * 92;
        }
        /* Map year → 4% … 96% so edge labels don't get cropped */
        return 4 + ((y - minYear) / yearRange) * 92;
    };

    /* Pre-compute positions: spread overlapping dots, then assign sides */
    const rawPositions = milestones.map((_, i) => toLeftPct(i));
    const positions    = spreadPositions(rawPositions);
    const sides        = assignSides(positions);

    /* Nodes near the left/right edges: nudge so the label doesn't clip the card. */
    const nodeTransform = (pct: number): string => {
        if (pct <= 6)  return 'translateX(0%)';
        if (pct >= 94) return 'translateX(-100%)';
        return 'translateX(-50%)';
    };

    return (
        <GlassCard
            className={`v2-timeline ${className}`}
            data-testid={testId}
            id={id}
        >
            <span className="v2-timeline__title">{title}</span>
            {description && <p className="v2-chart-description">{description}</p>}

            <div className="v2-timeline__track v2-timeline__track--dual">
                {/* Animated connecting line */}
                <svg
                    className="v2-timeline__line-svg"
                    viewBox="0 0 1000 4"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    {/* Background track */}
                    <line
                        x1="0" y1="2" x2="1000" y2="2"
                        stroke={V2.surface2}
                        strokeWidth="2"
                    />
                    {/* Animated draw line */}
                    <motion.line
                        x1="0" y1="2" x2="1000" y2="2"
                        stroke={V2.teal}
                        strokeWidth="2"
                        pathLength={1}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={LINE_TRANSITION}
                        style={{
                            strokeDasharray: 1,
                            strokeDashoffset: 0,
                        }}
                    />
                </svg>

                {/* Milestone nodes — time-proportional horizontal positions */}
                <div className="v2-timeline__nodes">
                    {milestones.map((ms, i) => {
                        const color   = ms.color ?? V2.teal;
                        const leftPct = positions[i];
                        const side    = sides[i];
                        return (
                            <div
                                key={ms.label}
                                className={`v2-timeline__node v2-timeline__node--${side}`}
                                style={{
                                    left: `${leftPct}%`,
                                    transform: nodeTransform(leftPct),
                                }}
                            >
                                {/* Label group — above-side nodes render label FIRST (above dot) */}
                                {side === 'above' && (
                                    <motion.div
                                        className="v2-timeline__label-group v2-timeline__label-group--above"
                                        custom={i}
                                        initial="hidden"
                                        animate="visible"
                                        variants={labelVariants}
                                    >
                                        {ms.value != null && (
                                            <span
                                                className="v2-timeline__value"
                                                style={{ color }}
                                            >
                                                {fmtDollarCompact(ms.value)}
                                            </span>
                                        )}
                                        <span className="v2-timeline__date">{ms.date}</span>
                                        <span className="v2-timeline__label">{ms.label}</span>
                                    </motion.div>
                                )}

                                {/* Dot */}
                                <motion.div
                                    className="v2-timeline__dot"
                                    custom={i}
                                    initial="hidden"
                                    animate="visible"
                                    variants={dotVariants}
                                    style={{
                                        background: ms.achieved ? color : V2.surface1,
                                        borderColor: color,
                                        boxShadow: ms.achieved
                                            ? `0 0 10px ${color}40`
                                            : 'none',
                                    }}
                                />

                                {/* Label group — below-side nodes render label AFTER dot */}
                                {side === 'below' && (
                                    <motion.div
                                        className="v2-timeline__label-group"
                                        custom={i}
                                        initial="hidden"
                                        animate="visible"
                                        variants={labelVariants}
                                    >
                                        <span className="v2-timeline__label">{ms.label}</span>
                                        <span className="v2-timeline__date">{ms.date}</span>
                                        {ms.value != null && (
                                            <span
                                                className="v2-timeline__value"
                                                style={{ color }}
                                            >
                                                {fmtDollarCompact(ms.value)}
                                            </span>
                                        )}
                                    </motion.div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </GlassCard>
    );
}

HorizontalTimeline.displayName = 'HorizontalTimeline';
