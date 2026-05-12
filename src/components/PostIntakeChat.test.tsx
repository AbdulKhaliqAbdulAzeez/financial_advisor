import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, test, vi, beforeEach } from 'vitest';
import { PostIntakeChat } from './PostIntakeChat';
import { DEFAULT_PROFILE } from '../lib/types';

const mockPush = vi.fn();
const mockClearProfile = vi.fn();
const mockGenerateFreeformResponse = vi.fn();

vi.mock('next/navigation', () => ({
    usePathname: () => '/chat',
    useRouter: () => ({ push: mockPush }),
}));

vi.mock('../contexts/ProfileContext', () => ({
    useProfile: () => ({
        profile: DEFAULT_PROFILE,
        clearProfile: mockClearProfile,
    }),
}));

vi.mock('../lib/geminiService', () => ({
    generateFreeformResponse: (...args: unknown[]) => mockGenerateFreeformResponse(...args),
}));

vi.mock('./chat/ChatVisualization', () => ({
    ChatVisualization: ({ type }: { type: string }) => (
        <div data-testid="chat-visualization">{type}</div>
    ),
}));

describe('PostIntakeChat refreshed experience', () => {
    beforeEach(() => {
        mockPush.mockReset();
        mockClearProfile.mockReset();
        mockGenerateFreeformResponse.mockReset().mockResolvedValue({
            message: 'Here is the answer.',
            source: 'gemini',
        });
        sessionStorage.clear();
        localStorage.clear();
        window.scrollTo = vi.fn();
    });

    test('renders the hero title and product message', () => {
        render(<PostIntakeChat />);

        expect(screen.getByRole('heading', { name: /build a financial plan you can actually use/i })).toBeInTheDocument();
        expect(screen.getByText(/turns your profile into projections/i)).toBeInTheDocument();
    });

    test('Start chatting scrolls to the message area', () => {
        const scrollIntoView = vi.fn();
        const querySelectorSpy = vi.spyOn(document, 'querySelector').mockReturnValue({
            scrollIntoView,
        } as unknown as Element);

        render(<PostIntakeChat />);

        fireEvent.click(screen.getByRole('button', { name: /scroll to profile intake/i }));

        expect(querySelectorSpy).toHaveBeenCalledWith('.chat-page-intake-section');
        expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
        querySelectorSpy.mockRestore();
    });

    test('Reset Plan opens confirmation and confirm clears profile and intake draft', () => {
        sessionStorage.setItem('chat_prefill', 'prefill');
        localStorage.setItem('wealthwise_draft_v1_guest', JSON.stringify({ step: 'career_field', profile: {} }));
        render(<PostIntakeChat />);

        fireEvent.click(screen.getByRole('button', { name: /reset plan/i }));
        expect(screen.getByRole('dialog', { name: /reset your plan/i })).toBeInTheDocument();

        fireEvent.click(screen.getAllByRole('button', { name: /reset plan/i }).at(-1)!);

        expect(mockClearProfile).toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith('/chat');
        expect(sessionStorage.getItem('chat_prefill')).toBeNull();
        expect(localStorage.getItem('wealthwise_draft_v1_guest')).toBeNull();
    });

    test('embedded mode renders main chat controls and visual recap', () => {
        render(<PostIntakeChat mode="embedded" />);

        expect(screen.getByRole('heading', { name: /wealthwise advisor/i })).toBeInTheDocument();
        expect(screen.getByText(/your profile is ready/i)).toBeInTheDocument();
        expect(screen.getAllByTestId('chat-visualization')).toHaveLength(3);
        expect(screen.getByRole('button', { name: /show financial visuals/i })).toBeInTheDocument();
        expect(screen.getByLabelText(/message input/i)).toBeInTheDocument();
    });

    test('embedded mode sends a freeform message and renders the AI response', async () => {
        render(<PostIntakeChat mode="embedded" />);

        fireEvent.change(screen.getByLabelText(/message input/i), {
            target: { value: 'Show my budget' },
        });
        fireEvent.click(screen.getByRole('button', { name: /send message/i }));

        await waitFor(() => {
            expect(screen.getByText('Show my budget')).toBeInTheDocument();
            expect(screen.getByText('Here is the answer.')).toBeInTheDocument();
        });
        expect(mockGenerateFreeformResponse).toHaveBeenCalledWith(
            'Show my budget',
            DEFAULT_PROFILE,
            expect.any(Array),
        );
    });

    test('quick reply under the visual recap sends into the main chat', async () => {
        render(<PostIntakeChat mode="embedded" />);

        fireEvent.click(screen.getByRole('button', { name: /choose quick reply: show my budget/i }));

        await waitFor(() => {
            expect(screen.getByText('Show my budget')).toBeInTheDocument();
            expect(screen.getByText('Here is the answer.')).toBeInTheDocument();
        });
        expect(mockGenerateFreeformResponse).toHaveBeenCalledWith(
            'Show my budget',
            DEFAULT_PROFILE,
            expect.any(Array),
        );
    });

    test('show visuals opens, focuses chat, and closes the financial visual drawer', async () => {
        render(<PostIntakeChat mode="embedded" />);

        fireEvent.click(screen.getByRole('button', { name: /show financial visuals/i }));
        expect(screen.getByRole('dialog', { name: /financial visuals/i })).toBeInTheDocument();
        expect(screen.getByLabelText(/ask about these visuals/i)).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.getByLabelText(/ask about these visuals/i)).toHaveFocus();
        });

        fireEvent.click(screen.getByRole('button', { name: /close financial visuals/i }));
        expect(screen.queryByRole('dialog', { name: /financial visuals/i })).not.toBeInTheDocument();
    });

    test('visual drawer question sends into the main chat', async () => {
        render(<PostIntakeChat mode="embedded" />);

        fireEvent.click(screen.getByRole('button', { name: /show financial visuals/i }));
        fireEvent.change(screen.getByLabelText(/ask about these visuals/i), {
            target: { value: 'What does my cash flow mean?' },
        });
        fireEvent.click(screen.getByRole('button', { name: /send visual question/i }));

        await waitFor(() => {
            expect(screen.queryByRole('dialog', { name: /financial visuals/i })).not.toBeInTheDocument();
            expect(screen.getByText('What does my cash flow mean?')).toBeInTheDocument();
            expect(screen.getByText('Here is the answer.')).toBeInTheDocument();
        });
        expect(mockGenerateFreeformResponse).toHaveBeenCalledWith(
            'What does my cash flow mean?',
            DEFAULT_PROFILE,
            expect.any(Array),
        );
    });

    test('clicking a suggested question renders it as a user message', async () => {
        render(<PostIntakeChat />);

        fireEvent.click(screen.getByRole('button', { name: /should i rent or buy in my city/i }));

        await waitFor(() => {
            expect(screen.getByText('Should I rent or buy in my city?')).toBeInTheDocument();
        });
        expect(mockGenerateFreeformResponse).toHaveBeenCalledWith(
            'Should I rent or buy in my city?',
            DEFAULT_PROFILE,
            expect.any(Array),
        );
    });
});
