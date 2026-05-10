'use client';
// ============================================================
//  FIREGauge — full-width gradient arc gauge showing progress
//  toward Financial Independence (FIRE). The arc transitions
//  through rose → amber → teal as progress increases.
//  Animated with Motion pathLength.
// ============================================================

import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { AnimatedNumber } from './AnimatedNumber';
import { V2, fmtDollarCompact } from './charts/chart-theme';

export interface FIREGaugeProps {
    /** Progress 0–100 toward FIRE target */
    progress: number;
    /** Current portfolio value */
    currentValue: number;
    /** FIRE target value */
    targetValue: number;
    /** Estimated calendar year to reach FIRE (optional — adds target context) */
    targetYear?: number;
    /** Card title */
    title?: string;
    /** Short explanatory caption below the title */
    description?: string;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

/* ── Arc geometry ──
   Wide 180° arc (semi-circle) for a "full-width" gauge feel.
   viewBox is 400×200 so it stretches nicely.
*/
const ARC_WIDTH = 400;
const ARC_HEIGHT = 210;
const CX = 200;
const CY = 190;
const RADIUS = 160;

/**
 * Describe a 180° arc from left to right (9 o'clock → 3 o'clock).
 */
function describeArc180(cx: number, cy: number, r: number): string {
    const startX = cx - r; // left
    const endX   = cx + r; // right
    return `M ${startX} ${cy} A ${r} ${r} 0 0 1 ${endX} ${cy}`;
}

const ARC_PATH = describeArc180(CX, CY, RADIUS);
const GRAD_ID        = 'v2-fire-arc-grad';
const TRACK_GRAD_ID  = 'v2-fire-track-grad';

/* Start point of the arc (left end, 9 o'clock) */
const ARC_START_X = CX - RADIUS;
const ARC_START_Y = CY;

function progressLabel(pct: number): string {
    if (pct >= 100) return 'FIRE Achieved!';
    if (pct >= 75) return 'Almost There';
    if (pct >= 50) return 'Halfway';
    if (pct >= 25) return 'Building';
    return 'Getting Started';
}

export function FIREGauge({
    progress,
    currentValue,
    targetValue,
    targetYear,
    title = 'FIRE Progress',
    description = '',
    className = '',
    'data-testid': testId,
}: FIREGaugeProps) {
    const pct = Math.min(Math.max(progress, 0), 100) / 100;

    return (
        <GlassCard
            className={`v2-fire-gauge ${className}`}
            data-testid={testId}
        >
            <span className="v2-fire-gauge__title">{title}</span>
            {description && <p className="v2-chart-description">{description}</p>}

            <div className="v2-fire-gauge__arc-wrapper">
                <svg
                    className="v2-fire-gauge__svg"
                    viewBox={`0 0 ${ARC_WIDTH} ${ARC_HEIGHT}`}
                    preserveAspectRatio="xMidYMid meet"
                    aria-hidden="true"
                >
                    <defs>
                        {/* Gradient: rose → amber → teal, left-to-right */}
                        <linearGradient id={GRAD_ID} x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%"   stopColor={V2.rose} />
                            <stop offset="40%"  stopColor={V2.amber} />
                            <stop offset="100%" stopColor={V2.teal} />
                        </linearGradient>
                        {/* Track gradient: subtle directional hint on the background arc */}
                        <linearGradient id={TRACK_GRAD_ID} x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%"   stopColor={V2.rose}  stopOpacity="0.18" />
                            <stop offset="50%"  stopColor={V2.amber} stopOpacity="0.10" />
                            <stop offset="100%" stopColor={V2.teal}  stopOpacity="0.18" />
                        </linearGradient>
                    </defs>

                    {/* Track: solid base */}
                    <path
                        d={ARC_PATH}
                        fill="none"
                        stroke={V2.surface2}
                        strokeWidth="14"
                        strokeLinecap="round"
                    />
                    {/* Track: tinted direction hint */}
                    <path
                        className="v2-fire-gauge__track"
                        d={ARC_PATH}
                        fill="none"
                        stroke={`url(#${TRACK_GRAD_ID})`}
                        strokeWidth="14"
                        strokeLinecap="round"
                    />

                    {/* Filled arc — animated via pathLength */}
                    <motion.path
                        className="v2-fire-gauge__fill"
                        d={ARC_PATH}
                        fill="none"
                        stroke={`url(#${GRAD_ID})`}
                        strokeWidth="14"
                        strokeLinecap="round"
                        pathLength={1}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: pct }}
                        transition={{
                            duration: 1.6,
                            ease: [0.16, 1, 0.3, 1],
                            delay: 0.25,
                        }}
                        style={{
                            strokeDasharray: 1,
                            strokeDashoffset: 0,
                        }}
                    />

                    {/* Start-position marker — always visible so gauge feels live at 0% */}
                    <motion.circle
                        cx={ARC_START_X}
                        cy={ARC_START_Y}
                        r={pct > 0.02 ? 0 : 7}
                        fill={V2.rose}
                        opacity={pct > 0.02 ? 0 : 0.85}
                        style={{ filter: `drop-shadow(0 0 6px ${V2.rose})` }}
                        initial={{ r: 0, opacity: 0 }}
                        animate={{
                            r:       pct > 0.02 ? 0 : 7,
                            opacity: pct > 0.02 ? 0 : 0.85,
                        }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                    />

                    {/* Scale labels at 0%, 50%, 100% */}
                    <text x={CX - RADIUS - 4} y={CY + 22} className="v2-fire-gauge__scale" textAnchor="middle">0%</text>
                    <text x={CX}              y={CY - RADIUS - 12} className="v2-fire-gauge__scale" textAnchor="middle">50%</text>
                    <text x={CX + RADIUS + 4} y={CY + 22} className="v2-fire-gauge__scale" textAnchor="middle">100%</text>
                </svg>

                {/* Centre content overlaid on the arc */}
                <div className="v2-fire-gauge__content">
                    <AnimatedNumber
                        value={progress}
                        format="decimal"
                        decimals={1}
                        className="v2-fire-gauge__number"
                        stiffness={50}
                        damping={18}
                    />
                    <span className="v2-fire-gauge__pct">%</span>
                    <span className="v2-fire-gauge__status">{progressLabel(progress)}</span>
                    {targetValue > 0 && (
                        <span className="v2-fire-gauge__target">
                            {fmtDollarCompact(targetValue)}
                            {targetYear ? ` · ${targetYear}` : ''}
                        </span>
                    )}
                </div>
            </div>

            {/* Bottom stat row */}
            <div className="v2-fire-gauge__stats">
                <div className="v2-fire-gauge__stat">
                    <span className="v2-fire-gauge__stat-label">Current</span>
                    <AnimatedNumber
                        value={currentValue}
                        format="currency"
                        className="v2-fire-gauge__stat-value"
                        stiffness={40}
                        damping={20}
                    />
                </div>
                <div className="v2-fire-gauge__stat v2-fire-gauge__stat--target">
                    <span className="v2-fire-gauge__stat-label">FIRE Target</span>
                    <AnimatedNumber
                        value={targetValue}
                        format="currency"
                        className="v2-fire-gauge__stat-value"
                        stiffness={40}
                        damping={20}
                    />
                </div>
            </div>
        </GlassCard>
    );
}

FIREGauge.displayName = 'FIREGauge';
