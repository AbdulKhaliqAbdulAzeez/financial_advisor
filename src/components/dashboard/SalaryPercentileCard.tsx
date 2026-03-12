'use client';
// ============================================================
//  SalaryPercentileCard — salary market position visualizer
// ============================================================

import { useId, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { DashboardLiveResourceMode } from '../../hooks/useDashboardLiveData';
import { formatDollar } from './shared';

export interface SalaryPercentileCardProps {
    jobData: Record<string, unknown> | null;
    loading: boolean;
    resourceMode: DashboardLiveResourceMode;
    errorMessage: string | null;
    career: string;
    salary: number;
    city: string;
    onRefresh?: () => void;
}

export function SalaryPercentileCard({
    jobData,
    loading,
    resourceMode,
    errorMessage,
    career,
    salary,
    city,
    onRefresh,
}: SalaryPercentileCardProps) {
    const router = useRouter();
    const salaryCardId = useId();
    const salaryChartTitleId = `${salaryCardId}-salary-title`;
    const salaryChartDescId = `${salaryCardId}-salary-desc`;

    const percentiles = useMemo(() => {
        if (!jobData) return null;
        const raw = jobData as Record<string, unknown>;
        const d = (raw.salaryRange as Record<string, unknown>)
            ?? (raw.data as Record<string, unknown>)
            ?? raw;
        const p25 = Number(d.p25 ?? d.percentile_25 ?? 0);
        const p50 = Number(d.median ?? d.p50 ?? d.percentile_50 ?? 0);
        const p75 = Number(d.p75 ?? d.percentile_75 ?? 0);
        const p90 = Number(d.p90 ?? d.percentile_90 ?? 0);
        if (!p25 && !p50) return null;
        return { p25, p50, p75, p90 };
    }, [jobData]);

    const userPct = useMemo(() => {
        if (!percentiles || !salary) return null;
        const { p25, p50, p75, p90 } = percentiles;
        if (salary <= p25) return Math.round((salary / p25) * 25);
        if (salary <= p50) return Math.round(25 + ((salary - p25) / (p50 - p25)) * 25);
        if (salary <= p75) return Math.round(50 + ((salary - p50) / (p75 - p50)) * 25);
        if (salary <= p90) return Math.round(75 + ((salary - p75) / (p90 - p75)) * 15);
        return 95;
    }, [percentiles, salary]);

    const barColor = userPct !== null
        ? userPct < 50 ? '#ff6b6b' : userPct >= 75 ? '#00f5c4' : '#f0c040'
        : '#7c6aff';

    if (loading) {
        return (
            <section className="dash-section">
                <h2 id={salaryChartTitleId} className="dash-title">💼 Salary Market Position</h2>
                <div className="salary-skeleton-bar" />
            </section>
        );
    }

    if (!percentiles) {
        return (
            <section className="dash-section">
                <h2 id={salaryChartTitleId} className="dash-title">💼 Salary Market Position</h2>
                <p className="dash-source">Could not load salary benchmarks for <strong>{career}</strong>. {errorMessage ?? 'The backend did not return usable salary data.'} <button type="button" className="link-btn" onClick={onRefresh} aria-label={`Retry loading salary benchmarks for ${career}`}>Retry</button></p>
            </section>
        );
    }

    const { p25, p50, p75, p90 } = percentiles;
    const trackMax = p90 * 1.05;
    const toX = (v: number) => Math.min(100, (v / trackMax) * 100);

    return (
        <section className="dash-section">
            <h2 id={salaryChartTitleId} className="dash-title">💼 Salary Market Position</h2>
            <p id={salaryChartDescId} style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: 13 }}>
                How your <strong style={{ color: '#00f5c4' }}>{formatDollar(salary)}/yr</strong> salary compares to {career} roles{city ? ` in ${city}` : ''} (BLS OES 2024).
            </p>
            <div className="salary-bar-wrap" role="img" aria-labelledby={salaryChartTitleId} aria-describedby={salaryChartDescId} tabIndex={0}>
                <div className="salary-bar-track">
                    <div
                        className="salary-band"
                        style={{ left: `${toX(p25)}%`, width: `${toX(p75) - toX(p25)}%` }}
                    />
                    {[p25, p50, p75, p90].map((v, i) => (
                        <div key={i} className="salary-tick" style={{ left: `${toX(v)}%` }}>
                            <div className="salary-tick-line" />
                            <div className="salary-tick-label">{['P25', 'Med', 'P75', 'P90'][i]}<br />{formatDollar(v)}</div>
                        </div>
                    ))}
                    {userPct !== null && (
                        <div
                            className="salary-user-dot"
                            style={{ left: `${toX(salary)}%`, background: barColor }}
                            title={`Your salary: ${formatDollar(salary)}`}
                            aria-hidden="true"
                        />
                    )}
                </div>
            </div>
            <div className="salary-result-row">
                <span style={{ color: barColor, fontWeight: 700, fontSize: 15 }}>
                    {userPct !== null ? `You're at the ${userPct}th percentile` : '—'}
                </span>
                {userPct !== null && userPct < 50 && (
                    <span className="salary-cta">
                        💬 <button type="button" className="link-btn" onClick={() => { sessionStorage.setItem('chat_prefill', `How can I negotiate my ${career} salary above the market median of ${formatDollar(p50)}/yr?`); router.push('/chat'); }} aria-label={`Ask AI how to negotiate above the ${career} market median`}>
                            Ask AI how to negotiate above median
                        </button>
                    </span>
                )}
                {userPct !== null && userPct >= 75 && (
                    <span className="salary-cta" style={{ color: '#00f5c4' }}>
                        🏆 Top quartile — maximize your 401(k) and Roth IRA now!
                    </span>
                )}
            </div>
            <p className="dash-source">
                {resourceMode === 'fallback' || (jobData as Record<string, unknown>)?._offline
                    ? `⚠️ Fallback estimate — ${errorMessage ?? 'live salary data is unavailable.'} Showing approximate BLS ranges until the API recovers.`
                    : 'Source: BLS Occupational Employment Statistics 2024. P25/Median/P75/P90 shown for your career category.'}
            </p>
        </section>
    );
}

SalaryPercentileCard.displayName = 'SalaryPercentileCard';
