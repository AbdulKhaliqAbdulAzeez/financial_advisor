import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const mockReplace = vi.fn();
const mockRedirect = vi.fn();
const mockUseProfile = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace, back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/chat',
  useSearchParams: () => new URLSearchParams(),
  redirect: (...args: unknown[]) => mockRedirect(...args),
}));

vi.mock('../../src/contexts/ProfileContext', () => ({
  useProfile: () => mockUseProfile(),
}));

vi.mock('../../src/lib/geminiService', () => ({
  generateFreeformResponse: vi.fn(),
  generateAIResponse: vi.fn().mockResolvedValue({ message: 'Next question' }),
}));

vi.mock('../../src/components/chat/ChatVisualization', () => ({
  ChatVisualization: ({ type }: { type: string }) => (
    <div data-testid="chat-visualization">{type}</div>
  ),
}));

import ChatClient from '../../app/(chat)/chat/ChatClient';
import IntakePage from '../../app/(chat)/intake/page';

const completeProfile = {
  age: 30,
  retirementAge: 65,
  currentCity: 'Jersey City',
  salary: 100000,
  savings: 25000,
  debtAmount: 0,
  riskProfile: 'moderate',
};

describe('Sprint 2 — Chat-only guest routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
  });

  it('renders /chat hero and inline intake when no profile exists', async () => {
    mockUseProfile.mockReturnValue({
      profile: null,
      isDone: false,
      hasLoaded: true,
      setProfile: vi.fn(),
      clearProfile: vi.fn(),
    });

    render(<ChatClient />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /build a financial plan you can actually use/i })).toBeInTheDocument();
      expect(screen.getByText(/welcome to/i)).toBeInTheDocument();
    }, { timeout: 1200 });
    expect(screen.queryByRole('button', { name: /open advisor chat/i })).not.toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('renders inline intake when profile exists but intake is incomplete', async () => {
    mockUseProfile.mockReturnValue({
      profile: completeProfile,
      isDone: false,
      hasLoaded: true,
      setProfile: vi.fn(),
      clearProfile: vi.fn(),
    });

    render(<ChatClient />);

    await waitFor(() => {
      expect(screen.getByText(/welcome to/i)).toBeInTheDocument();
    }, { timeout: 1200 });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('renders completed profile state as the main advisor chat', () => {
    mockUseProfile.mockReturnValue({
      profile: completeProfile,
      isDone: true,
      hasLoaded: true,
      setProfile: vi.fn(),
      clearProfile: vi.fn(),
    });

    render(<ChatClient />);

    expect(screen.getByRole('heading', { name: /build a financial plan you can actually use/i })).toBeInTheDocument();
    expect(screen.getByText(/your profile is ready/i)).toBeInTheDocument();
    expect(screen.queryByText(/your financial profile is ready/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/profile complete/i)).not.toBeInTheDocument();
    expect(screen.getAllByTestId('chat-visualization')).toHaveLength(3);
    expect(screen.getByText('health-score')).toBeInTheDocument();
    expect(screen.getByText('cash-flow')).toBeInTheDocument();
    expect(screen.getByText('net-worth')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /open advisor chat/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/message input/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /show financial visuals/i })).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects /intake to /chat', () => {
    IntakePage();
    expect(mockRedirect).toHaveBeenCalledWith('/chat');
  });
});
