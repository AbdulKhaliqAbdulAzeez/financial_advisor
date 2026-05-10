// @vitest-environment node

import { describe, expect, test } from 'vitest';
import { inferQuickReplies } from '../route';

describe('inferQuickReplies', () => {
    test('returns rent-vs-buy clarification options', () => {
        expect(inferQuickReplies('Could you tell me your monthly rent, purchase price, savings, and how long you plan to stay?')).toEqual([
            'Use my current rent',
            'I know the purchase price',
            'Estimate it for my city',
        ]);
    });

    test('returns mortgage affordability options', () => {
        expect(inferQuickReplies('What down payment should I use for your mortgage estimate?')).toEqual([
            'Use 20% down',
            'Use 10% down',
            'I have a target home price',
        ]);
    });

    test('returns no options for a non-question answer', () => {
        expect(inferQuickReplies('Your cash flow looks healthy and your emergency fund is on track.')).toBeUndefined();
    });

    test('caps options at three', () => {
        const options = inferQuickReplies('Could you choose how you want to compare debt payoff and investing?');
        expect(options).toHaveLength(3);
    });
});
