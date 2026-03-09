// ============================================================
//  dataService.ts — Frontend API client for the Wealthwise backend
//  Fetches real salary / housing / tax data with graceful fallback
// ============================================================

import { getCached, setCached } from './toolCache';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://localhost:3001';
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
        const res = await fetchWithTimeout(`${API_BASE}/api/lookup?${params}`);
        if (!res.ok) return null;
        const data: LookupResult = await res.json();
        return data;
    } catch {
        // Network error, timeout, or server offline — silent fallback
        return null;
    }
}

/**
 * Quick health-check to see if the backend is running.
 * Used to display a subtle indicator in the UI.
 */
export async function checkBackendHealth(): Promise<boolean> {
    try {
        const res = await fetchWithTimeout(`${API_BASE}/api/health`);
        return res.ok;
    } catch {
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
export async function fetchTool<T = unknown>(
    toolName: string,
    params: Record<string, unknown> = {},
): Promise<T | null> {
    const cached = getCached<T>(toolName, params);
    if (cached !== null) return cached;

    try {
        const paramStr = encodeURIComponent(JSON.stringify(params));
        const url = `${API_BASE}/api/tools/${toolName}?params=${paramStr}`;
        const res = await fetchWithTimeout(url);
        if (!res.ok) return null;
        const data: T = await res.json();
        if ((data as Record<string, unknown>)?.error) return null;
        setCached(toolName, params, data);
        return data;
    } catch {
        return null;
    }
}
