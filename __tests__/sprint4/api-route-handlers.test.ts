// ============================================================
//  Sprint 4 — API Route Handler Unit Tests
//  TDD Red Phase: Imports Next.js route handlers and tests them
//  with constructed Request objects (no Express / no Supertest).
// ============================================================
// @vitest-environment node

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock executeTool for the tools route handler tests
const mockExecuteTool = vi.fn();
vi.mock('../../src/server/tools', () => ({
    executeTool: mockExecuteTool,
    toolDeclarations: [],
    toolHandlers: {},
}));

// Mock fetch to prevent real BLS / Census / Alpha Vantage calls
const mockFetch = vi.fn().mockRejectedValue(new Error('Network mocked'));

beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch);
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    mockExecuteTool.mockReset();
    mockFetch.mockReset().mockRejectedValue(new Error('Network mocked'));
});

// ============================================================
//  GET /api/health
// ============================================================

describe('GET /api/health', () => {

    test('returns 200 with status "ok"', async () => {
        const { GET } = await import('../../app/api/health/route');
        const res = await GET(new Request('http://localhost/api/health'));

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.status).toBe('ok');
    });

    test('includes gemini flag and timestamp', async () => {
        const { GET } = await import('../../app/api/health/route');
        const res = await GET(new Request('http://localhost/api/health'));
        const json = await res.json();

        expect(json).toHaveProperty('gemini');
        expect(typeof json.gemini).toBe('boolean');
        expect(json).toHaveProperty('timestamp');
    });
});

// ============================================================
//  GET /api/lookup
// ============================================================

describe('GET /api/lookup', () => {

    test('returns 400 when career param is missing', async () => {
        const { GET } = await import('../../app/api/lookup/route');
        const req = new Request('http://localhost/api/lookup?city=Austin,+TX');
        const res = await GET(req);

        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json).toHaveProperty('error');
    });

    test('returns salary + housing + taxes for valid career and city', async () => {
        const { GET } = await import('../../app/api/lookup/route');
        const req = new Request(
            'http://localhost/api/lookup?career=software+engineer&city=Austin,+TX',
        );
        const res = await GET(req);

        expect(res.status).toBe(200);
        const json = await res.json();

        // Salary structure
        expect(json).toHaveProperty('salary');
        expect(json.salary.median).toBeGreaterThan(40_000);
        expect(json.salary).toHaveProperty('lo');
        expect(json.salary).toHaveProperty('hi');
        expect(json.salary).toHaveProperty('source');

        // Housing structure
        expect(json).toHaveProperty('housing');
        expect(json.housing.rent1BR).toBeGreaterThan(0);
        expect(json.housing).toHaveProperty('roommateShare');

        // Texas has no state income tax
        expect(json).toHaveProperty('taxes');
        expect(json.taxes.stateType).toBe('none');
        expect(json.taxes.topMarginalRate).toBe(0);
    });

    test('returns national-avg fallback for unknown city', async () => {
        const { GET } = await import('../../app/api/lookup/route');
        const req = new Request(
            'http://localhost/api/lookup?career=software+engineer&city=Zephyrvale,+XX',
        );
        const res = await GET(req);

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.salary.median).toBeGreaterThan(0);
        expect(json.housing.source).toMatch(/national/i);
        // Unknown state → null taxes
        expect(json.taxes).toBeNull();
    });
});

// ============================================================
//  GET /api/tools/[toolName]
// ============================================================

describe('GET /api/tools/[toolName]', () => {

    test('returns 200 for successful tool call', async () => {
        mockExecuteTool.mockResolvedValue({ ok: true, source: 'test' });

        const { GET } = await import('../../app/api/tools/[toolName]/route');
        const req = new Request('http://localhost/api/tools/get_market_data');
        const res = await GET(req, { params: Promise.resolve({ toolName: 'get_market_data' }) });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(mockExecuteTool).toHaveBeenCalledWith('get_market_data', {});
    });

    test('returns 404 for unknown tool', async () => {
        mockExecuteTool.mockResolvedValue({ code: 'unknown_tool', error: 'Unknown tool: nope' });

        const { GET } = await import('../../app/api/tools/[toolName]/route');
        const req = new Request('http://localhost/api/tools/nope');
        const res = await GET(req, { params: Promise.resolve({ toolName: 'nope' }) });

        expect(res.status).toBe(404);
        const json = await res.json();
        expect(json.code).toBe('unknown_tool');
    });

    test('returns 400 for invalid params JSON', async () => {
        const { GET } = await import('../../app/api/tools/[toolName]/route');
        const req = new Request('http://localhost/api/tools/get_market_data?params={bad-json');
        const res = await GET(req, { params: Promise.resolve({ toolName: 'get_market_data' }) });

        expect(res.status).toBe(400);
        expect(mockExecuteTool).not.toHaveBeenCalled();
    });
});

// ============================================================
//  POST /api/chat
// ============================================================

describe('POST /api/chat', () => {

    test('returns template response when Gemini is unavailable', async () => {
        // No GEMINI_API_KEY → template fallback
        delete process.env.GEMINI_API_KEY;

        const { POST } = await import('../../app/api/chat/route');
        const req = new Request('http://localhost/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                stepId: 'age',
                userMessage: 'I am 25',
                templateMessage: 'How old are you?',
                profile: {},
                mode: 'intake',
            }),
        });

        const res = await POST(req);
        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.message).toBeTruthy();
        expect(json.source).toBe('template');
    });

    test('returns 429 when rate limited', async () => {
        delete process.env.GEMINI_API_KEY;

        const { POST } = await import('../../app/api/chat/route');
        const body = JSON.stringify({
            stepId: 'age',
            userMessage: 'test',
            templateMessage: 'Hello',
            profile: {},
            mode: 'intake',
        });

        // Exhaust the rate limit (30 requests)
        for (let i = 0; i < 30; i++) {
            await POST(
                new Request('http://localhost/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': 'rate-limit-test-ip' },
                    body,
                }),
            );
        }

        // 31st request should be rate limited
        const res = await POST(
            new Request('http://localhost/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-forwarded-for': 'rate-limit-test-ip' },
                body,
            }),
        );
        expect(res.status).toBe(429);
    });
});
