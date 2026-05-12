import type { ChatMessage } from '../lib/types';

export const POST_INTAKE_RECAP_VISUALIZATIONS = [
    { type: 'health-score' },
    { type: 'cash-flow' },
    { type: 'net-worth' },
] satisfies NonNullable<ChatMessage['visualizations']>;

export const POST_INTAKE_RECAP_QUICK_REPLIES = [
    'What should I fix first?',
    'Show my budget',
    'How close am I to retirement?',
    'What should I ask next?',
];

export function buildPostIntakeRecapMessage(id = 'profile-visual-recap'): ChatMessage {
    return {
        id,
        role: 'ai',
        text: 'Your profile is ready. Here are the first three views I would use to understand your plan.',
        visualizations: POST_INTAKE_RECAP_VISUALIZATIONS,
        quickReplies: POST_INTAKE_RECAP_QUICK_REPLIES,
    };
}
