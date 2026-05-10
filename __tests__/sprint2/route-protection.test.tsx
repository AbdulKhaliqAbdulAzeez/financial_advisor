import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/chat',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('../../src/contexts/ProfileContext', () => ({
  useProfile: () => ({
    profile: {
      age: 30,
      retirementAge: 65,
      currentCity: 'Jersey City',
      salary: 100000,
      savings: 25000,
      debtAmount: 0,
      riskProfile: 'moderate',
    },
    setProfile: vi.fn(),
    clearProfile: vi.fn(),
  }),
}));

vi.mock('../../src/lib/geminiService', () => ({
  generateFreeformResponse: vi.fn(),
}));

import ChatClient from '../../app/(chat)/chat/ChatClient';

describe('Sprint 2 — Chat-only guest routing', () => {
  it('renders chat for a guest profile without auth redirects', () => {
    render(<ChatClient />);

    expect(screen.getByRole('heading', { name: /build a financial plan you can actually use/i })).toBeInTheDocument();
    expect(screen.getByText(/local plan/i)).toBeInTheDocument();
  });
});
