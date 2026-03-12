// ============================================================
//  src/server/lib/rateLimit.ts — In-memory rate limiter
//  Replaces express-rate-limit for Next.js API routes.
//  30 requests per minute per key (IP-based).
// ============================================================

interface RateLimitEntry {
    count: number;
    resetAt: number;
}

const hits = new Map<string, RateLimitEntry>();

export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
}

/**
 * Check whether a request identified by `key` is within the rate limit.
 * @param key    Unique identifier (typically client IP)
 * @param opts   windowMs and max settings (defaults: 60 000 ms, 30 requests)
 */
export function checkRateLimit(
    key: string,
    opts: { windowMs?: number; max?: number } = {},
): RateLimitResult {
    const windowMs = opts.windowMs ?? 60_000;
    const max = opts.max ?? 30;
    const now = Date.now();

    const entry = hits.get(key);

    // Window expired or first request — start fresh
    if (!entry || now > entry.resetAt) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, remaining: max - 1 };
    }

    entry.count++;

    if (entry.count > max) {
        return { allowed: false, remaining: 0 };
    }

    return { allowed: true, remaining: max - entry.count };
}

/** Reset all rate-limit counters (for testing). */
export function resetRateLimits(): void {
    hits.clear();
}
