'use client';
// ============================================================
//  EmergencyFundCard — progress bar showing emergency fund status
//  Colour-coded: red (<33%), yellow (33-66%), green (>66%)
// ============================================================

import { formatDollar } from './shared';

export interface EmergencyFundCardProps {
    currentSavings: number;
    emergencyGoal: number;
    monthlyExpenses: number;
}

function getBarColor(pct: number): string {
    if (pct < 33) return '#ff6b6b';
    if (pct < 66) return '#ffb347';
    return '#00f5c4';
}

function getStatusBadge(pct: number): { emoji: string; label: string } {
    if (pct < 33) return { emoji: '🚨', label: 'Critical' };
    if (pct < 66) return { emoji: '⚠️', label: 'Building' };
    return { emoji: '✅', label: 'Funded' };
}

export function EmergencyFundCard({ currentSavings, emergencyGoal, monthlyExpenses }: EmergencyFundCardProps) {
    const progressPct = emergencyGoal > 0
        ? Math.min(100, Math.round((currentSavings / emergencyGoal) * 100))
        : 0;
    const monthsOfRunway = monthlyExpenses > 0
        ? Math.round((currentSavings / monthlyExpenses) * 10) / 10
        : 0;
    const barColor = getBarColor(progressPct);
    const badge = getStatusBadge(progressPct);

    return (
        <section className="dash-section">
            <h2 className="dash-title">🛡️ Emergency Fund</h2>

            <div className="efund-status-row">
                <span className="efund-badge" style={{ color: barColor }}>
                    {badge.emoji} {badge.label}
                </span>
                <span className="efund-runway">
                    {monthsOfRunway} month{monthsOfRunway !== 1 ? 's' : ''} of runway
                </span>
            </div>

            {/* Progress bar */}
            <div className="efund-bar-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Emergency fund progress">
                <div
                    className="efund-bar-fill"
                    style={{ width: `${progressPct}%`, backgroundColor: barColor, transition: 'width 0.6s ease' }}
                />
            </div>

            <div className="efund-amounts">
                <span>Current: <strong>{formatDollar(currentSavings)}</strong></span>
                <span>Target: <strong>{formatDollar(emergencyGoal)}</strong></span>
            </div>

            <p className="dash-source">
                Target = {emergencyGoal > 0 && monthlyExpenses > 0 ? Math.round(emergencyGoal / monthlyExpenses) : 0} months × {formatDollar(monthlyExpenses)}/mo expenses.
            </p>
        </section>
    );
}

EmergencyFundCard.displayName = 'EmergencyFundCard';
