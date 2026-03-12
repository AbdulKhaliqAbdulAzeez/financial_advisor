'use client';
// ============================================================
//  dataService.ts — Frontend API client for the Wealthwise backend
//  Fetches real salary / housing / tax data with graceful fallback
// ============================================================

import { getCached, setCached } from './toolCache';
import { buildApiUrl, logApiError, logApiHttpError } from './apiConfig';

const TIMEOUT_MS = 5000;

// ---- Types matching server response shape ----

export interface SalaryData {
    median: number;
    lo: number;
    hi: number;
    label: string;
    colFactor: number;
    source: string;
    isEstimated: boolean;
}

export interface HousingData {
    rent1BR: number;
    rent2BR: number;
    roommateShare: number;
    source: string;
}

export interface TaxData {
    stateAbbr: string;
    stateName: string;
    stateType: 'flat' | 'graduated' | 'none';
    topMarginalRate: number;
    stateEffectiveRate: number;
    federalEffectiveRate: number;
    totalEffectiveRate: number;
    takeHomePct: number;
    notes: string;
    source: string;
}

export interface LookupResult {
    salary: SalaryData;
    housing: HousingData;
    taxes: TaxData | null;
}

export type ToolFetchStatus = 'success' | 'http-error' | 'network-error' | 'config-error' | 'tool-error' | 'invalid-response';

export interface ToolFetchResult<T> {
    ok: boolean;
    data: T | null;
    status: ToolFetchStatus;
    errorMessage?: string;
    statusCode?: number;
    fromCache: boolean;
}

// ---- Fetch with timeout ----
async function fetchWithTimeout(url: string): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const res = await fetch(url, { signal: controller.signal });
        return res;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Fetches salary, housing, and tax data for a given career + city.
 * Returns `null` if the backend is unreachable — callers fall back to brain.ts estimates.
 */
export async function fetchLookup(career: string, city: string): Promise<LookupResult | null> {
    if (!career.trim()) return null;
    try {
        const params = new URLSearchParams({ career, city });
        const res = await fetchWithTimeout(buildApiUrl(`/api/lookup?${params}`));
        if (!res.ok) {
            logApiHttpError('GET /api/lookup', res);
            return null;
        }
        const data: LookupResult = await res.json();
        return data;
    } catch (err) {
        logApiError('GET /api/lookup', err);
        return null;
    }
}

/**
 * Quick health-check to see if the backend is running.
 * Used to display a subtle indicator in the UI.
 */
export async function checkBackendHealth(): Promise<boolean> {
    try {
        const res = await fetchWithTimeout(buildApiUrl('/api/health'));
        if (!res.ok) {
            logApiHttpError('GET /api/health', res);
            return false;
        }
        return res.ok;
    } catch (err) {
        logApiError('GET /api/health', err);
        return false;
    }
}

// ---- Formatting helpers ----

/** Formats a salary range for display in a chat message */
export function formatSalaryRange(data: SalaryData): string {
    const lo = `$${Math.round(data.lo / 1000)}K`;
    const hi = `$${Math.round(data.hi / 1000)}K`;
    return `${lo} – ${hi}`;
}

/** Generates the tax note string for the salary confirmation step */
export function formatTaxNote(taxes: TaxData | null): string {
    if (!taxes) return '';
    const { stateName, stateType, topMarginalRate, notes, stateEffectiveRate, federalEffectiveRate } = taxes;

    if (stateType === 'none') {
        return `✅ *${stateName} has **no state income tax** — more of your paycheck stays with you.*`;
    }
    const effectivePct = Math.round((stateEffectiveRate + federalEffectiveRate) * 100);
    const topPct = (topMarginalRate * 100).toFixed(1);
    const typeLabel = stateType === 'flat' ? `flat ${topPct}% rate` : `graduated rates up to ${topPct}%`;
    return `⚠️ *${stateName} has a ${typeLabel}. Combined with federal, expect ~${effectivePct}% effective rate on this salary.${notes ? ' ' + notes + '.' : ''}*`;
}

// ---- Direct MCP tool fetcher (uses /api/tools/:name) ----

/**
 * Calls a single MCP tool by name, bypassing Gemini AI inference.
 * Results are cached for 30 minutes per (toolName, params) pair.
 * Returns null on error or timeout — callers should handle gracefully.
 */
export async function fetchToolWithStatus<T = unknown>(
    toolName: string,
    params: Record<string, unknown> = {},
): Promise<ToolFetchResult<T>> {
    const cached = getCached<T>(toolName, params);
    if (cached !== null) {
        return {
            ok: true,
            data: cached,
            status: 'success',
            fromCache: true,
        };
    }

    try {
        const paramStr = encodeURIComponent(JSON.stringify(params));
        const url = buildApiUrl(`/api/tools/${toolName}?params=${paramStr}`);
        const res = await fetchWithTimeout(url);
        if (!res.ok) {
            logApiHttpError(`GET /api/tools/${toolName}`, res);
            return {
                ok: false,
                data: null,
                status: 'http-error',
                statusCode: res.status,
                errorMessage: `${res.status} ${res.statusText}`,
                fromCache: false,
            };
        }
        const data: T = await res.json();
        if ((data as Record<string, unknown>)?.error) {
            logApiError(`GET /api/tools/${toolName}`, (data as Record<string, unknown>).error);
            return {
                ok: false,
                data: null,
                status: 'tool-error',
                errorMessage: String((data as Record<string, unknown>).error),
                fromCache: false,
            };
        }
        setCached(toolName, params, data);
        return {
            ok: true,
            data,
            status: 'success',
            fromCache: false,
        };
    } catch (err) {
        logApiError(`GET /api/tools/${toolName}`, err);
        const message = err instanceof Error ? err.message : String(err);
        return {
            ok: false,
            data: null,
            status: message.includes('Production API misconfiguration') || message.includes('NEXT_PUBLIC_API_BASE')
                ? 'config-error'
                : 'network-error',
            errorMessage: message,
            fromCache: false,
        };
    }
}

export async function fetchTool<T = unknown>(
    toolName: string,
    params: Record<string, unknown> = {},
): Promise<T | null> {
    const result = await fetchToolWithStatus<T>(toolName, params);
    return result.ok ? result.data : null;
}
