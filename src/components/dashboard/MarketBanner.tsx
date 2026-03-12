'use client';
// ============================================================
//  MarketBanner — live market pulse section
// ============================================================

import type {
    DashboardLiveDataMode,
    DashboardLiveResourceMode,
    DashboardLiveStatusTone,
} from '../../hooks/useDashboardLiveData';

export interface MarketBannerProps {
    marketData: Record<string, unknown> | null;
    loading: boolean;
    lastUpdated: Date | null;
    mode: DashboardLiveDataMode;
    tone: DashboardLiveStatusTone;
    statusTitle: string;
    statusMessage: string;
    marketMode: DashboardLiveResourceMode;
    marketErrorMessage: string | null;
    onRefresh: () => void;
    onAskAI: (q: string) => void;
}

function getStatusBannerStyle(tone: DashboardLiveStatusTone) {
    if (tone === 'success') {
        return {
            background: 'rgba(102, 187, 106, 0.08)',
            border: '1px solid rgba(102, 187, 106, 0.28)',
            color: '#66bb6a',
        };
    }
    if (tone === 'danger') {
        return {
            background: 'rgba(255, 107, 107, 0.08)',
            border: '1px solid rgba(255, 107, 107, 0.28)',
            color: '#ff6b6b',
        };
    }
    return undefined;
}

export function MarketBanner({
    marketData,
    loading,
    lastUpdated,
    mode,
    tone,
    statusTitle,
    statusMessage,
    marketMode,
    marketErrorMessage,
    onRefresh,
    onAskAI,
}: MarketBannerProps) {
    const minutesAgo = lastUpdated
        ? Math.floor((Date.now() - lastUpdated.getTime()) / 60000)
        : null;

    const badges: Array<{ label: string; key: string; suffix?: string; prompt: string }> = [
        { label: 'S&P 500', key: 'sp500', suffix: '', prompt: 'How is the S&P 500 performing right now and what does it mean for my portfolio?' },
        { label: 'Fed Funds', key: 'fedFundsRate', suffix: '%', prompt: 'What is the current Fed Funds Rate and how does it affect savings accounts and loans?' },
        { label: '10-Yr Yield', key: 'tenYearYield', suffix: '%', prompt: 'Explain the current 10-year Treasury yield and its impact on mortgages.' },
        { label: 'HYSA APY', key: 'hysaAvgAPY', suffix: '%', prompt: 'What are the best High Yield Savings Account rates right now?' },
        { label: 'VIX', key: 'vix', suffix: '', prompt: 'What does the current VIX level mean for market volatility and my investments?' },
        { label: 'CPI (YoY)', key: 'inflation', suffix: '%', prompt: 'How does the current CPI inflation rate affect my purchasing power and investments?' },
    ];

    const getValue = (key: string) => {
        if (!marketData) return null;
        const data = marketData as Record<string, unknown>;
        const indicators = (data.marketIndicators as Record<string, unknown>) ?? {};
        const val = data[key] ?? (data.data as Record<string, unknown>)?.[key] ?? indicators[key] ?? null;
        if (val === null || val === undefined) return null;
        if (typeof val === 'object') {
            const nested = (val as Record<string, unknown>).level ?? (val as Record<string, unknown>).value ?? null;
            return nested !== null ? Number(nested) : null;
        }
        const n = parseFloat(String(val));
        return isNaN(n) ? null : n;
    };

    return (
        <section className="dash-section market-banner-section">
            <div className="market-banner-header">
                <h2 className="dash-title" style={{ marginBottom: 0 }}>📡 Live Market Pulse</h2>
                <div className="market-banner-meta">
                    {minutesAgo !== null && (
                        <span className="market-banner-time">
                            Updated {minutesAgo === 0 ? 'just now' : `${minutesAgo}m ago`}
                        </span>
                    )}
                    <button type="button" className="market-refresh-btn" onClick={onRefresh} disabled={loading} aria-label={loading ? 'Refreshing live market data' : 'Refresh live market data'}>
                        {loading ? '⏳' : '🔄'} Refresh
                    </button>
                </div>
            </div>
            <div
                className={`alert-box ${tone === 'info' ? 'alert-info' : tone === 'warning' ? 'alert-warning' : ''}`}
                style={{ marginTop: 0, marginBottom: 14, ...getStatusBannerStyle(tone) }}
                role="status"
                aria-live="polite"
            >
                <strong>{statusTitle}</strong> — {statusMessage}
            </div>
            <div className="market-badges-row">
                {badges.map((b) => {
                    const val = getValue(b.key);
                    const isDisabled = loading || val === null;
                    return (
                        <button
                            type="button"
                            key={b.key}
                            className={`market-badge${isDisabled ? ' market-badge-skeleton' : ''}`}
                            onClick={() => onAskAI(b.prompt)}
                            title={isDisabled ? undefined : 'Ask AI about this metric'}
                            disabled={isDisabled}
                            aria-label={isDisabled
                                ? `${b.label} is unavailable right now`
                                : `Ask AI about ${b.label}. Current value ${val.toLocaleString()}${b.suffix ?? ''}`}
                        >
                            <span className="market-badge-label">{b.label}</span>
                            <span className="market-badge-value">
                                {val !== null ? `${val.toLocaleString()}${b.suffix}` : '—'}
                            </span>
                        </button>
                    );
                })}
            </div>
            <p className="dash-source">
                Click any metric to ask AI for context.{' '}
                {mode === 'loading' && !marketData
                    ? 'Loading live market metrics from the backend.'
                    : marketMode === 'live' && marketData
                        ? (marketData as Record<string, unknown>).source === 'Yahoo Finance (live)'
                            ? `Live data via Yahoo Finance · as of ${(marketData as Record<string, unknown>).asOf ?? 'today'}.`
                            : `Live API connected · ${(marketData as Record<string, unknown>).source ?? 'current backend data'}.`
                        : marketData
                            ? `${marketErrorMessage ?? 'Live market data failed.'} Showing reference data as of ${(marketData as Record<string, unknown>).asOf ?? 'Mar 2026'}.`
                            : 'API unavailable and no market fallback data is available.'}
            </p>
        </section>
    );
}

MarketBanner.displayName = 'MarketBanner';
