'use client';
// ============================================================
//  HealthScore — animated SVG arc gauge with a centred score.
//  The arc draws itself on mount via pathLength; the number
//  counts up with AnimatedNumber.
// ============================================================

import { GlassCard } from './GlassCard';
import { AnimatedNumber } from './AnimatedNumber';
import { motion } from 'motion/react';

export interface HealthScoreFactor {
    label: string;
    /** Earned points */
    pts: number;
    /** Max points for this factor */
    max: number;
}

export interface HealthScoreProps {
    /** Score from 0–100 */
    score: number;
    /** Label below the number (default: "Financial Health") */
    label?: string;
    /** Up to 4 scoring factors rendered as a compact 2×2 breakdown */
    factors?: HealthScoreFactor[];
    /** Optional grid placement class */
    className?: string;
    id?: string;
    'data-testid'?: string;
}

/* Arc geometry — 240° sweep, centered at 90,90, radius 72 */
const RADIUS = 72;
const CX = 90;
const CY = 90;
const START_ANGLE = 150;   // degrees, bottom-left
const SWEEP = 240;         // degrees of total arc

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

const ARC_PATH = describeArc(CX, CY, RADIUS, START_ANGLE, START_ANGLE + SWEEP);

function scoreColor(score: number): string {
    if (score >= 80) return 'var(--v2-accent-teal)';
    if (score >= 60) return 'var(--v2-accent-amber)';
    return 'var(--v2-accent-rose)';
}

function scoreLabel(score: number): string {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Work';
}

export function HealthScore({
    score,
    label = 'Financial Health',
    factors,
    className = '',
    id,
    'data-testid': testId,
}: HealthScoreProps) {
    const pct = Math.min(Math.max(score, 0), 100) / 100;
    const color = scoreColor(score);

    return (
        <GlassCard
            className={`v2-health-score ${className}`}
            data-testid={testId}
            id={id}
            variant="elevated"
        >
            <svg
                className="v2-health-score__svg"
                viewBox="0 0 180 180"
                aria-hidden="true"
            >
                {/* Track */}
                <path
                    className="v2-health-score__track"
                    d={ARC_PATH}
                    fill="none"
                    strokeWidth="10"
                    strokeLinecap="round"
                />
                {/* Filled arc */}
                <motion.path
                    className="v2-health-score__fill"
                    d={ARC_PATH}
                    fill="none"
                    stroke={color}
                    strokeWidth="10"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: pct }}
                    transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                />
            </svg>

            <div className="v2-health-score__content">
                <AnimatedNumber
                    value={score}
                    format="decimal"
                    decimals={0}
                    className="v2-health-score__number"
                    stiffness={60}
                    damping={18}
                />
                <span className="v2-health-score__grade" style={{ color }}>
                    {scoreLabel(score)}
                </span>
                <span className="v2-health-score__label">{label}</span>
            </div>

            {factors && factors.length > 0 && (
                <div className="v2-health-score__factors" aria-label="Score breakdown">
                    {factors.map((f) => (
                        <div key={f.label} className="v2-health-score__factor">
                            <span className="v2-health-score__factor-label">{f.label}</span>
                            <span className="v2-health-score__factor-pts" style={{ color: f.pts >= f.max * 0.7 ? 'var(--v2-accent-teal)' : f.pts >= f.max * 0.4 ? 'var(--v2-accent-amber)' : 'var(--v2-accent-rose)' }}>
                                {f.pts}<span className="v2-health-score__factor-max">/{f.max}</span>
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </GlassCard>
    );
}

HealthScore.displayName = 'HealthScore';
