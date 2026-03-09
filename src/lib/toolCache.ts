// ============================================================
//  toolCache.ts — Client-side MCP tool result cache
//  30-minute TTL keyed on toolName + serialised params.
//  Prevents redundant network calls when the user navigates
//  between the dashboard, chat, and back.
// ============================================================

interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

const DEFAULT_TTL_MS = 30 * 60 * 1000; // 30 minutes

const cache = new Map<string, CacheEntry<unknown>>();

function makeKey(toolName: string, params: Record<string, unknown>): string {
    return `${toolName}::${JSON.stringify(params, Object.keys(params).sort())}`;
}

/** Retrieve a cached result. Returns null if missing or expired. */
export function getCached<T>(toolName: string, params: Record<string, unknown>, ttlMs = DEFAULT_TTL_MS): T | null {
    const key = makeKey(toolName, params);
    const entry = cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;
    if (Date.now() - entry.timestamp > ttlMs) {
        cache.delete(key);
        return null;
    }
    return entry.data;
}

/** Store a tool result in the cache. */
export function setCached<T>(toolName: string, params: Record<string, unknown>, data: T): void {
    const key = makeKey(toolName, params);
    cache.set(key, { data, timestamp: Date.now() });
}

/** Manually invalidate a cached entry (e.g., on "Refresh" click). */
export function invalidate(toolName: string, params: Record<string, unknown>): void {
    cache.delete(makeKey(toolName, params));
}

/** Wipe the entire cache (e.g., after profile reset). */
export function clearAll(): void {
    cache.clear();
}
