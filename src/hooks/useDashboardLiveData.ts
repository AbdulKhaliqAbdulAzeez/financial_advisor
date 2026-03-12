'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { estimateSalary } from '../lib/brain';
import { fetchToolWithStatus, type ToolFetchResult } from '../lib/dataService';
import type { UserProfile } from '../lib/types';

const STATIC_MARKET_FALLBACK: Record<string, unknown> = {
    symbol: 'SPY',
    price: 572.0,
    marketIndicators: {
        sp500: { level: 5720, ytdReturn: '+4.1%' },
        tenYearYield: '4.42%',
        fedFundsRate: '4.25-4.50%',
        inflation: '2.6% (CPI YoY)',
        hysaAvgAPY: '4.2%',
        vix: 17.4,
    },
    source: 'Reference data (Mar 2026)',
    asOf: '2026-03-02',
};

export type DashboardLiveResourceMode = 'loading' | 'live' | 'fallback' | 'disabled';
export type DashboardLiveDataMode = 'loading' | 'live' | 'partial' | 'fallback';
export type DashboardLiveStatusTone = 'info' | 'success' | 'warning' | 'danger';

export interface DashboardLiveResource<T> {
    data: T | null;
    mode: DashboardLiveResourceMode;
    errorMessage: string | null;
}

export interface DashboardLiveDataState {
    market: DashboardLiveResource<Record<string, unknown>>;
    job: DashboardLiveResource<Record<string, unknown>>;
    isLoading: boolean;
    mode: DashboardLiveDataMode;
    tone: DashboardLiveStatusTone;
    title: string;
    message: string;
    lastUpdated: Date | null;
    refresh: () => Promise<void>;
}

function buildOfflineSalaryData(career: string, city: string, currentSalary: number): Record<string, unknown> {
    const { base } = estimateSalary(career);
    const p25 = Math.round(base * 0.78 / 1000) * 1000;
    const median = base;
    const p75 = Math.round(base * 1.27 / 1000) * 1000;
    const p90 = Math.round(base * 1.58 / 1000) * 1000;

    return {
        career,
        city: city || 'National average',
        salaryRange: { p25, median, p75, p90 },
        projectedGrowth: '+6% over 5yr',
        jobOutlook: 'Moderate',
        comparison: currentSalary > 0 ? {
            currentSalary,
            vsMedian: currentSalary >= median
                ? `+$${(currentSalary - median).toLocaleString()} above median`
                : `-$${(median - currentSalary).toLocaleString()} below median`,
        } : null,
        source: 'BLS OES 2024 estimate (fallback — approximate)',
        _offline: true,
    };
}

function buildFailureMessage<T>(label: string, result: ToolFetchResult<T>): string {
    switch (result.status) {
        case 'config-error':
            return `${label} fallback active: NEXT_PUBLIC_API_BASE is misconfigured.`;
        case 'network-error':
            return `${label} fallback active: the backend could not be reached.`;
        case 'http-error':
            return `${label} fallback active: the backend returned ${result.statusCode ?? 'an error'}.`;
        case 'tool-error':
            return `${label} fallback active: ${result.errorMessage ?? 'the tool call failed'}.`;
        case 'invalid-response':
            return `${label} fallback active: the server response shape was invalid.`;
        case 'success':
        default:
            return `${label} fallback active: live data is currently unavailable.`;
    }
}

function summarizeState(
    market: DashboardLiveResource<Record<string, unknown>>,
    job: DashboardLiveResource<Record<string, unknown>>,
    includeJob: boolean,
    isLoading: boolean,
    lastUpdated: Date | null,
): Pick<DashboardLiveDataState, 'mode' | 'tone' | 'title' | 'message'> {
    const activeResources = [market, ...(includeJob ? [job] : [])].filter(resource => resource.mode !== 'disabled');
    const liveCount = activeResources.filter(resource => resource.mode === 'live').length;
    const fallbackCount = activeResources.filter(resource => resource.mode === 'fallback').length;

    if (isLoading && !lastUpdated) {
        return {
            mode: 'loading',
            tone: 'info',
            title: 'Loading live data',
            message: includeJob
                ? 'Pulling market metrics and salary benchmarks from the backend.'
                : 'Pulling live market metrics from the backend.',
        };
    }

    if (isLoading && lastUpdated) {
        return {
            mode: fallbackCount > 0 ? (liveCount > 0 ? 'partial' : 'fallback') : 'live',
            tone: 'info',
            title: 'Refreshing live data',
            message: 'Keeping your current values on screen while the dashboard reloads the backend.',
        };
    }

    if (fallbackCount === 0) {
        return {
            mode: 'live',
            tone: 'success',
            title: 'Live data connected',
            message: includeJob
                ? 'Market and salary cards are using live backend data.'
                : 'Market cards are using live backend data.',
        };
    }

    if (liveCount > 0) {
        return {
            mode: 'partial',
            tone: 'warning',
            title: 'Partial live data',
            message: 'Some cards are live, but fallback estimates are being shown wherever the API failed.',
        };
    }

    return {
        mode: 'fallback',
        tone: 'danger',
        title: 'API unavailable',
        message: 'The dashboard could not reach the backend. Fallback reference data is being shown where possible.',
    };
}

export function useDashboardLiveData(profile: UserProfile): DashboardLiveDataState {
    const city = profile.futureCity || profile.currentCity || '';
    const hasCareer = Boolean(profile.career);

    const [market, setMarket] = useState<DashboardLiveResource<Record<string, unknown>>>({
        data: null,
        mode: 'loading',
        errorMessage: null,
    });
    const [job, setJob] = useState<DashboardLiveResource<Record<string, unknown>>>({
        data: null,
        mode: hasCareer ? 'loading' : 'disabled',
        errorMessage: null,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    const refresh = useCallback(async () => {
        setIsLoading(true);

        if (!market.data) {
            setMarket(prev => ({ ...prev, mode: 'loading' }));
        }

        if (hasCareer) {
            if (!job.data) {
                setJob(prev => ({ ...prev, mode: 'loading' }));
            }
        } else {
            setJob({ data: null, mode: 'disabled', errorMessage: null });
        }

        const [marketResult, jobResult] = await Promise.all([
            fetchToolWithStatus<Record<string, unknown>>('get_market_data', {}),
            hasCareer
                ? fetchToolWithStatus<Record<string, unknown>>('get_job_market_data', {
                    career: profile.career ?? '',
                    city,
                    currentSalary: profile.salary ?? 0,
                })
                : Promise.resolve(null),
        ]);

        setMarket(
            marketResult.ok
                ? {
                    data: marketResult.data,
                    mode: 'live',
                    errorMessage: null,
                }
                : {
                    data: STATIC_MARKET_FALLBACK,
                    mode: 'fallback',
                    errorMessage: buildFailureMessage('Market data', marketResult),
                },
        );

        if (!hasCareer) {
            setJob({ data: null, mode: 'disabled', errorMessage: null });
        } else if (jobResult?.ok) {
            setJob({
                data: jobResult.data,
                mode: 'live',
                errorMessage: null,
            });
        } else {
            setJob({
                data: buildOfflineSalaryData(profile.career ?? '', city, profile.salary ?? 0),
                mode: 'fallback',
                errorMessage: buildFailureMessage('Salary benchmarks', jobResult ?? {
                    ok: false,
                    data: null,
                    status: 'network-error',
                    errorMessage: 'backend unavailable',
                    fromCache: false,
                }),
            });
        }

        setLastUpdated(new Date());
        setIsLoading(false);
    }, [city, hasCareer, profile.career, profile.salary]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    const summary = useMemo(
        () => summarizeState(market, job, hasCareer, isLoading, lastUpdated),
        [market, job, hasCareer, isLoading, lastUpdated],
    );

    return {
        market,
        job,
        isLoading,
        lastUpdated,
        refresh,
        ...summary,
    };
}
