// ============================================================
//  Sprint 4 — Rate Limiter Unit Tests
//  TDD Red Phase: Custom in-memory rate limiter replacing
//  express-rate-limit (same 30 req/min per key).
// ============================================================
// @vitest-environment node

import { describe, test, expect, vi, afterEach } from 'vitest';

// Will fail during Red phase — module does not exist yet
import { checkRateLimit, resetRateLimits } from '../../src/server/lib/rateLimit';

afterEach(() => {
    resetRateLimits();
    vi.useRealTimers();
});

describe('In-memory rate limiter', () => {

    test('allows requests up to the max', () => {
        for (let i = 0; i < 30; i++) {
            const result = checkRateLimit('ip-1', { windowMs: 60_000, max: 30 });
            expect(result.allowed).toBe(true);
        }
    });

    test('reports correct remaining count', () => {
        const first = checkRateLimit('ip-2', { windowMs: 60_000, max: 5 });
        expect(first.remaining).toBe(4);

        checkRateLimit('ip-2', { windowMs: 60_000, max: 5 });
        const third = checkRateLimit('ip-2', { windowMs: 60_000, max: 5 });
        expect(third.remaining).toBe(2);
    });

    test('blocks requests after exceeding max', () => {
        for (let i = 0; i < 5; i++) {
            checkRateLimit('ip-3', { windowMs: 60_000, max: 5 });
        }
        const blocked = checkRateLimit('ip-3', { windowMs: 60_000, max: 5 });
        expect(blocked.allowed).toBe(false);
        expect(blocked.remaining).toBe(0);
    });

    test('resets counters after the window expires', () => {
        vi.useFakeTimers();

        for (let i = 0; i < 5; i++) {
            checkRateLimit('ip-4', { windowMs: 60_000, max: 5 });
        }
        // Blocked now
        expect(checkRateLimit('ip-4', { windowMs: 60_000, max: 5 }).allowed).toBe(false);

        // Advance past the window
        vi.advanceTimersByTime(61_000);

        // Should be allowed again
        const fresh = checkRateLimit('ip-4', { windowMs: 60_000, max: 5 });
        expect(fresh.allowed).toBe(true);
        expect(fresh.remaining).toBe(4);
    });
});
