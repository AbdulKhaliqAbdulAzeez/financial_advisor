// ============================================================
//  Dashboard shared chart utilities
// ============================================================

import { formatDollar } from '../../../lib/parser';

/** Format a dollar value for Y-axis labels (compact: $1K, $1.5M, etc.) */
export function yAxisDollar(v: number): string {
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
    return `${sign}$${Math.round(abs)}`;
}

/** Calculate a sensible tick interval so we don't overcrowd the X axis */
export function getTickInterval(length: number, maxTicks: number): number {
    return Math.max(0, Math.ceil(length / maxTicks) - 1);
}

/** Build debt amortisation data for the debt payoff chart */
export function buildDebtCurve(
    principal: number,
    rate: number,
    payment: number,
    months: number,
): Array<{ month: number; label: string; Remaining: number; Principal: number; Interest: number }> {
    const r = rate / 12;
    let remaining = principal;
    return Array.from({ length: Math.min(months + 1, 601) }, (_, m) => {
        let intPaid = 0;
        let princPaid = 0;
        if (m > 0) {
            intPaid = remaining * r;
            princPaid = Math.min(Math.max(payment - intPaid, 0), remaining);
            remaining = Math.max(0, remaining - princPaid);
        }
        return {
            month: m,
            label: m < 12 ? `${m}mo` : `Y${(m / 12).toFixed(1)}`,
            Remaining: Math.round(remaining),
            Principal: Math.round(princPaid),
            Interest: Math.round(intPaid),
        };
    });
}

// Re-export formatDollar for convenience from components
export { formatDollar };
