'use client';
// ============================================================
//  IntelligenceView — assembles the "Reference Data" domain
//  view inside the Shell's 12-column bento grid.
//
//  Row 1: MarketTicker (span 12)
//  Row 2: TaxBracketCard (span 6) + SalaryPercentileCard (span 6)
//
//  All data is live — sourced from backend APIs + projections.
// ============================================================

import { useMemo } from 'react';
import type { V2ViewProps } from '../DashboardV2Root';
import { MarketTicker, type TickerItem } from '../MarketTicker';
import { TaxBracketCard, type TaxBracket } from '../TaxBracketCard';
import { SalaryPercentileCard, type PercentileMarker } from '../SalaryPercentileCard';

/* ── 2025 Federal Tax Brackets (single filer) ─────────────── */
const FEDERAL_BRACKETS: TaxBracket[] = [
    { rate: 10, min: 0,       max: 11_925 },
    { rate: 12, min: 11_925,  max: 48_475 },
    { rate: 22, min: 48_475,  max: 103_350 },
    { rate: 24, min: 103_350, max: 197_300 },
    { rate: 32, min: 197_300, max: 250_525 },
    { rate: 35, min: 250_525, max: 626_350 },
    { rate: 37, min: 626_350, max: Infinity },
];

/* ── Helpers: parse live market data → TickerItem[] ───────── */

function safeStr(val: unknown): string {
    if (typeof val === 'number') return val.toLocaleString();
    if (typeof val === 'string') return val;
    return '—';
}

function parseMarketTicker(raw: Record<string, unknown> | null): TickerItem[] {
    if (!raw) return [];

    const indicators = raw.marketIndicators as Record<string, unknown> | undefined;
    const items: TickerItem[] = [];

    if (indicators) {
        const sp = indicators.sp500 as Record<string, unknown> | undefined;
        if (sp) {
            const ytd = safeStr(sp.ytdReturn);
            items.push({
                symbol: 'S&P 500',
                value: safeStr(sp.level),
                change: ytd,
                direction: ytd.startsWith('-') ? 'down' : 'up',
            });
        }

        if (indicators.tenYearYield !== undefined) {
            items.push({
                symbol: '10Y Yield',
                value: safeStr(indicators.tenYearYield),
                change: '',
                direction: 'flat',
            });
        }

        if (indicators.fedFundsRate !== undefined) {
            items.push({
                symbol: 'Fed Rate',
                value: safeStr(indicators.fedFundsRate),
                change: '',
                direction: 'flat',
            });
        }

        if (indicators.inflation !== undefined) {
            items.push({
                symbol: 'Inflation',
                value: safeStr(indicators.inflation),
                change: '',
                direction: 'flat',
            });
        }

        if (indicators.hysaAvgAPY !== undefined) {
            items.push({
                symbol: 'HYSA APY',
                value: safeStr(indicators.hysaAvgAPY),
                change: '',
                direction: 'up',
            });
        }

        if (indicators.vix !== undefined) {
            const vixVal = Number(indicators.vix);
            items.push({
                symbol: 'VIX',
                value: safeStr(indicators.vix),
                change: '',
                direction: vixVal > 20 ? 'down' : 'up',
            });
        }
    }

    // If the data has price/symbol directly (SPY quote)
    if (raw.price !== undefined && items.length === 0) {
        items.push({
            symbol: safeStr(raw.symbol),
            value: `$${safeStr(raw.price)}`,
            change: '',
            direction: 'flat',
        });
    }

    return items;
}

/* ── Helpers: parse live job data → salary markers ───────── */

function parseSalaryData(raw: Record<string, unknown> | null): {
    markers: PercentileMarker[];
    occupation: string;
    percentile: number;
    median: number;
} {
    const fallback = {
        markers: [] as PercentileMarker[],
        occupation: '',
        percentile: 50,
        median: 0,
    };

    if (!raw) return fallback;

    const range = raw.salaryRange as Record<string, number> | undefined;
    if (!range) return fallback;

    const p25 = range.p25 ?? 0;
    const median = range.median ?? 0;
    const p75 = range.p75 ?? 0;
    const p90 = range.p90 ?? 0;

    const markers: PercentileMarker[] = [
        { label: '25th', value: p25, position: 25 },
        { label: '50th', value: median, position: 50 },
        { label: '75th', value: p75, position: 75 },
        { label: '90th', value: p90, position: 90 },
    ];

    return {
        markers,
        occupation: safeStr(raw.career),
        percentile: 50, // will be overridden below
        median,
    };
}

function computePercentile(salary: number, markers: PercentileMarker[]): number {
    if (markers.length === 0) return 50;
    // Linear interpolation between markers
    for (let i = 0; i < markers.length - 1; i++) {
        const lo = markers[i];
        const hi = markers[i + 1];
        if (salary >= lo.value && salary <= hi.value) {
            const t = (salary - lo.value) / (hi.value - lo.value || 1);
            return Math.round(lo.position + t * (hi.position - lo.position));
        }
    }
    if (salary < markers[0].value) return Math.max(5, markers[0].position - 10);
    return Math.min(99, markers[markers.length - 1].position + 5);
}

/* ── Component ─────────────────────────────────────────────── */

export function IntelligenceView({ profile, model, liveData }: V2ViewProps) {
    const { cashFlow } = model;

    /* Market ticker */
    const tickerItems = useMemo(
        () => parseMarketTicker(liveData.market.data),
        [liveData.market.data],
    );

    /* Tax bracket */
    const taxableIncome = profile.salary ?? 0;
    const effectiveRate = Math.round(cashFlow.effectiveTaxRate * 100 * 10) / 10;

    /* Salary percentile */
    const { markers, occupation: jobOccupation } = useMemo(
        () => parseSalaryData(liveData.job.data),
        [liveData.job.data],
    );
    const occupation = jobOccupation || profile.career || 'Your Career';
    const percentile = useMemo(
        () => computePercentile(profile.salary ?? 0, markers),
        [profile.salary, markers],
    );

    /* Fallback ticker items if API returns nothing */
    const displayTicker = tickerItems.length > 0
        ? tickerItems
        : [{ symbol: 'Market data', value: 'Unavailable', change: '', direction: 'flat' as const }];

    /* Fallback salary markers */
    const displayMarkers = markers.length > 0
        ? markers
        : [
            { label: '25th', value: Math.round((profile.salary ?? 65000) * 0.7), position: 25 },
            { label: '50th', value: Math.round((profile.salary ?? 65000) * 1.0), position: 50 },
            { label: '75th', value: Math.round((profile.salary ?? 65000) * 1.35), position: 75 },
            { label: '90th', value: Math.round((profile.salary ?? 65000) * 1.7), position: 90 },
        ];

    return (
        <div className="v2-intelligence">
            {/* Row 1 — Market ticker (full width) */}
            <MarketTicker
                items={displayTicker}
                title={liveData.market.mode === 'live' ? 'Market Snapshot (Live)' : 'Market Snapshot (Reference)'}
                className="v2-intelligence__ticker"
            />

            {/* Row 2 — Tax bracket (6 cols) + Salary percentile (6 cols) */}
            <TaxBracketCard
                income={taxableIncome}
                filingStatus="Single"
                brackets={FEDERAL_BRACKETS}
                effectiveRate={effectiveRate}
                title="Federal Tax Bracket"
                className="v2-intelligence__tax"
            />
            <SalaryPercentileCard
                salary={profile.salary ?? 0}
                percentile={percentile}
                occupation={occupation}
                markers={displayMarkers}
                title={liveData.job.mode === 'live' ? 'Salary Percentile (Live)' : 'Salary Percentile'}
                className="v2-intelligence__salary"
            />
        </div>
    );
}

IntelligenceView.displayName = 'IntelligenceView';
