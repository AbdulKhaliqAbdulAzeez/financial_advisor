// @vitest-environment node

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mockGenerateContent = vi.fn();
const mockExecuteTool = vi.fn();

vi.mock('@google/genai', () => ({
    GoogleGenAI: vi.fn().mockImplementation(function MockGoogleGenAI() {
        return {
            models: {
                generateContent: mockGenerateContent,
            },
        };
    }),
}));

vi.mock('@/server/tools', () => ({
    toolDeclarations: [
        { name: 'show_visualization', parameters: { type: 'OBJECT', properties: {} } },
        { name: 'show_financial_summary', parameters: { type: 'OBJECT', properties: {} } },
    ],
    executeTool: mockExecuteTool,
}));

async function postChat(ip: string) {
    const { POST } = await import('../route');
    return POST(new Request('http://localhost/api/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-forwarded-for': ip,
        },
        body: JSON.stringify({
            userMessage: 'How am I doing?',
            profile: { age: 25, salary: 90000, savings: 12000, debtAmount: 0 },
            mode: 'freeform',
            history: [],
        }),
    }));
}

describe('POST /api/chat visualization metadata', () => {
    beforeEach(() => {
        vi.resetModules();
        process.env.GEMINI_API_KEY = 'test-key';
        mockGenerateContent.mockReset();
        mockExecuteTool.mockReset();
    });

    afterEach(() => {
        delete process.env.GEMINI_API_KEY;
    });

    test('returns single visualization metadata from a tool call', async () => {
        mockGenerateContent
            .mockResolvedValueOnce({
                functionCalls: [{ name: 'show_visualization', args: { type: 'cash-flow' } }],
                candidates: [{ content: { role: 'model', parts: [{ text: 'tool call' }] } }],
            })
            .mockResolvedValueOnce({ text: 'Here is your cash flow.' });
        mockExecuteTool.mockResolvedValueOnce({ visualization: { type: 'cash-flow' } });

        const res = await postChat('visualization-single-test');
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json.visualization).toEqual({ type: 'cash-flow' });
        expect(json.visualizations).toBeUndefined();
        expect(json.toolsUsed).toEqual(['show_visualization']);
    });

    test('returns summary visualization metadata from a tool call', async () => {
        const summary = [
            { type: 'health-score' },
            { type: 'cash-flow' },
            { type: 'net-worth' },
        ];

        mockGenerateContent
            .mockResolvedValueOnce({
                functionCalls: [{ name: 'show_financial_summary', args: {} }],
                candidates: [{ content: { role: 'model', parts: [{ text: 'tool call' }] } }],
            })
            .mockResolvedValueOnce({ text: 'Here is your financial summary.' });
        mockExecuteTool.mockResolvedValueOnce({ visualizations: summary });

        const res = await postChat('visualization-summary-test');
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json.visualization).toBeUndefined();
        expect(json.visualizations).toEqual(summary);
        expect(json.toolsUsed).toEqual(['show_financial_summary']);
    });
});
