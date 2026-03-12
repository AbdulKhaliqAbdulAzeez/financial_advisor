'use client';
// ============================================================
//  FIRETracker — Financial Independence, Retire Early tracker
//  Circular progress ring (SVG) + KPIs + status text
// ============================================================

import type { FIREResult } from '../../lib/projections';
import { formatDollar } from './shared';

export interface FIRETrackerProps {
    fire: FIREResult;
}

const STATUS_CONFIG = {
    'on-track': { label: 'On track', color: '#00f5c4', emoji: '✅' },
    'behind':   { label: 'Behind pace', color: '#ff6b6b', emoji: '⚠️' },
    'ahead':    { label: 'Ahead of schedule', color: '#7c6aff', emoji: '🚀' },
} as const;

export function FIRETracker({ fire }: FIRETrackerProps) {
    const { fireNumber, coastFIREAge, yearsToFIRE, progressPct, status } = fire;

    if (fireNumber <= 0) {
        return (
            <section className="dash-section">
                <h2 className="dash-title">🔥 FIRE Tracker</h2>
                <p className="dash-muted">
                    Complete your expense profile to see your Financial Independence number.
                </p>
            </section>
        );
    }

    const cfg = STATUS_CONFIG[status];
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (Math.min(progressPct, 100) / 100) * circumference;

    return (
        <section className="dash-section">
            <h2 className="dash-title">🔥 FIRE Tracker</h2>

            <div className="fire-layout">
                {/* Circular progress ring */}
                <div className="fire-ring-wrap">
                    <svg viewBox="0 0 128 128" className="fire-ring" aria-hidden="true">
                        <circle cx="64" cy="64" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                        <circle
                            cx="64" cy="64" r={radius}
                            fill="none"
                            stroke={cfg.color}
                            strokeWidth="10"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            transform="rotate(-90 64 64)"
                            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                        />
                    </svg>
                    <span className="fire-ring-pct">{progressPct}%</span>
                </div>

                {/* KPIs */}
                <div className="fire-kpis">
                    <div className="fire-kpi">
                        <span className="fire-kpi-label">FIRE Number</span>
                        <span className="fire-kpi-value">{formatDollar(fireNumber)}</span>
                    </div>
                    {coastFIREAge !== null && (
                        <div className="fire-kpi">
                            <span className="fire-kpi-label">Coast-FIRE Age</span>
                            <span className="fire-kpi-value">{coastFIREAge}</span>
                        </div>
                    )}
                    <div className="fire-kpi">
                        <span className="fire-kpi-label">Years to FIRE</span>
                        <span className="fire-kpi-value">{yearsToFIRE === Infinity ? '∞' : yearsToFIRE}</span>
                    </div>
                    <div className="fire-kpi">
                        <span className="fire-kpi-label">Status</span>
                        <span className="fire-kpi-value" style={{ color: cfg.color }}>
                            {cfg.emoji} {cfg.label}
                        </span>
                    </div>
                </div>
            </div>

            <p className="dash-source">
                FIRE Number = annual expenses × 25 (4% safe withdrawal rule).
                {coastFIREAge !== null && ` Coast-FIRE age = age when current savings alone will compound to your FIRE number by retirement.`}
            </p>
        </section>
    );
}

FIRETracker.displayName = 'FIRETracker';
