/**
 * Sprint 2 — Red Phase: Route protection tests.
 *
 * Verify that the (protected) layout redirects unauthenticated users
 * to /login, and renders children when authenticated.
 * MUST fail until Green-phase implementation.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

/* ── Mock next/navigation ── */
const mockReplace = vi.fn();
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/dashboard',
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
}));

/* ── Mock next/font/google ── */
vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'mock-inter', variable: '--font-body', style: { fontFamily: 'Inter' } }),
  Space_Grotesk: () => ({ className: 'mock-sg', variable: '--font-head', style: { fontFamily: 'Space Grotesk' } }),
}));

/* ── Auth mock helpers ── */
const mockUseAuth = vi.fn();
vi.mock('../../src/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => mockUseAuth(),
}));

/* ── Profile mock helpers ── */
vi.mock('../../src/contexts/ProfileContext', () => ({
  ProfileProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useProfile: () => ({ profile: null, isDone: false, setProfile: vi.fn(), clearProfile: vi.fn() }),
}));

/* ── Imports that WILL FAIL during Red phase (files don't exist yet) ── */
import ProtectedLayout from '../../app/(protected)/layout';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Sprint 2 — Protected layout route guard', () => {
  it('redirects to /login when user is NOT authenticated', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      user: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <ProtectedLayout>
        <p>protected content</p>
      </ProtectedLayout>,
    );

    expect(mockReplace).toHaveBeenCalledWith('/login');
    expect(screen.queryByText('protected content')).not.toBeInTheDocument();
  });

  it('renders children when user IS authenticated', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { id: 'u-1', email: 'a@b.com', name: 'Test', createdAt: '' },
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <ProtectedLayout>
        <p>protected content</p>
      </ProtectedLayout>,
    );

    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText('protected content')).toBeInTheDocument();
  });
});
