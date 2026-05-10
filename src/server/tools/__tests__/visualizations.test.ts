import { describe, expect, test } from 'vitest';
import { handler, summaryHandler } from '../visualizations';

describe('visualization tools', () => {
    test('accepts a supported visualization type', async () => {
        await expect(handler({ type: 'cash-flow' })).resolves.toEqual({
            visualization: { type: 'cash-flow' },
        });
    });

    test('falls back to health-score for invalid visualization types', async () => {
        await expect(handler({ type: 'unknown-chart' })).resolves.toEqual({
            visualization: { type: 'health-score' },
        });
    });

    test('returns the default financial summary bundle', async () => {
        await expect(summaryHandler()).resolves.toEqual({
            visualizations: [
                { type: 'health-score' },
                { type: 'cash-flow' },
                { type: 'net-worth' },
            ],
        });
    });
});
