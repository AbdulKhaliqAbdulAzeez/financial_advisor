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

describe('PostIntakeChat refreshed experience', () => {
    beforeEach(() => {
        mockPush.mockReset();
        mockClearProfile.mockReset();
        mockGenerateFreeformResponse.mockReset().mockResolvedValue({
            message: 'Here is the answer.',
            source: 'gemini',
        });
        sessionStorage.clear();
    });

    test('renders the hero title and product message', () => {
        render(<PostIntakeChat />);

        expect(screen.getByRole('heading', { name: /build a financial plan you can actually use/i })).toBeInTheDocument();
        expect(screen.getByText(/turns your profile into projections/i)).toBeInTheDocument();
    });

    test('Ask the advisor focuses the message input', () => {
        render(<PostIntakeChat />);

        fireEvent.click(screen.getByRole('button', { name: /ask the advisor/i }));

        expect(screen.getByLabelText(/message input/i)).toHaveFocus();
    });

    test('Reset Plan opens confirmation and confirm clears profile', () => {
        render(<PostIntakeChat />);

        fireEvent.click(screen.getByRole('button', { name: /reset plan/i }));
        expect(screen.getByRole('dialog', { name: /reset your plan/i })).toBeInTheDocument();

        fireEvent.click(screen.getAllByRole('button', { name: /reset plan/i }).at(-1)!);

        expect(mockClearProfile).toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith('/intake');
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
