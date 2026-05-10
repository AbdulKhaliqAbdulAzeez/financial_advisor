import type { ChatVisualization, ChatVisualizationType } from '../../lib/types';

const VALID_TYPES: ChatVisualizationType[] = [
    'health-score',
    'net-worth',
    'cash-flow',
    'fire-gauge',
    'budget',
    'timeline',
    'debt',
];

export const declaration = {
    name: 'show_visualization',
    description: 'Displays a financial visualization in the chat alongside the written answer. Use when a chart would make the advice easier to understand.',
    parameters: {
        type: 'OBJECT',
        properties: {
            type: {
                type: 'STRING',
                description: 'Visualization type: health-score, net-worth, cash-flow, fire-gauge, budget, timeline, or debt.',
                enum: VALID_TYPES,
            },
        },
        required: ['type'],
    },
};

export const summaryDeclaration = {
    name: 'show_financial_summary',
    description: 'Displays the best high-level financial summary visualization in chat. Use for broad summary, recap, or overall financial health requests.',
    parameters: {
        type: 'OBJECT',
        properties: {},
    },
};

function normalizeType(type: unknown): ChatVisualizationType {
    return VALID_TYPES.includes(type as ChatVisualizationType)
        ? type as ChatVisualizationType
        : 'health-score';
}

export async function handler({ type }: { type?: unknown }) {
    return {
        visualization: {
            type: normalizeType(type),
        },
    };
}

export async function summaryHandler() {
    return {
        visualizations: [
            { type: 'health-score' },
            { type: 'cash-flow' },
            { type: 'net-worth' },
        ] satisfies ChatVisualization[],
    };
}
