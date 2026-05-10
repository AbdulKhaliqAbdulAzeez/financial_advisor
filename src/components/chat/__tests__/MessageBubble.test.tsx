import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { MessageBubble } from '../MessageBubble';
import type { ChatVisualizationType } from '../../../lib/types';

vi.mock('../ChatVisualization', () => ({
    ChatVisualization: ({ type }: { type: ChatVisualizationType }) => (
        <div data-testid="chat-visualization">{type}</div>
    ),
}));

const noop = () => {};

describe('MessageBubble visualizations', () => {
    test('renders a single AI visualization', () => {
        render(
            <MessageBubble
                message={{ id: 'ai-1', role: 'ai', text: 'Here is your chart.', visualization: { type: 'cash-flow' } }}
                onQuickReply={noop}
                chipsDisabled={false}
            />,
        );

        expect(screen.getByTestId('chat-visualization')).toHaveTextContent('cash-flow');
    });

    test('renders multiple AI visualizations', () => {
        render(
            <MessageBubble
                message={{
                    id: 'ai-2',
                    role: 'ai',
                    text: 'Here is your summary.',
                    visualizations: [
                        { type: 'health-score' },
                        { type: 'cash-flow' },
                        { type: 'net-worth' },
                    ],
                }}
                onQuickReply={noop}
                chipsDisabled={false}
            />,
        );

        expect(screen.getAllByTestId('chat-visualization')).toHaveLength(3);
        expect(screen.getByText('health-score')).toBeInTheDocument();
        expect(screen.getByText('cash-flow')).toBeInTheDocument();
        expect(screen.getByText('net-worth')).toBeInTheDocument();
    });

    test('does not render visualizations for user messages', () => {
        render(
            <MessageBubble
                message={{ id: 'u-1', role: 'user', text: 'Show my chart.', visualization: { type: 'cash-flow' } }}
                onQuickReply={noop}
                chipsDisabled={false}
            />,
        );

        expect(screen.queryByTestId('chat-visualization')).not.toBeInTheDocument();
    });

    test('renders AI quick replies and passes clicked text to the handler', () => {
        const onQuickReply = vi.fn();
        render(
            <MessageBubble
                message={{ id: 'ai-3', role: 'ai', text: 'Choose one.', quickReplies: ['Compare both', 'Prioritize debt payoff'] }}
                onQuickReply={onQuickReply}
                chipsDisabled={false}
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: /choose quick reply: compare both/i }));

        expect(onQuickReply).toHaveBeenCalledWith('Compare both');
    });

    test('does not render quick replies for user messages', () => {
        render(
            <MessageBubble
                message={{ id: 'u-2', role: 'user', text: 'Compare both', quickReplies: ['Compare both'] }}
                onQuickReply={noop}
                chipsDisabled={false}
            />,
        );

        expect(screen.queryByRole('button', { name: /choose quick reply/i })).not.toBeInTheDocument();
    });
});
