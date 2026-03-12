/**
 * Sprint 2 — Red Phase: Providers & ProfileContext tests.
 *
 * Verify that <Providers> wraps children with AuthProvider and that
 * ProfileContext delivers profile state to consuming components.
 * All tests MUST fail until the Green-phase files are created.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

/* ── Mock next/font/google (layout imports it) ── */
vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'mock-inter', variable: '--font-body', style: { fontFamily: 'Inter' } }),
  Space_Grotesk: () => ({ className: 'mock-sg', variable: '--font-head', style: { fontFamily: 'Space Grotesk' } }),
}));

/* ── These imports WILL FAIL during Red phase ── */
import { Providers } from '../../app/providers';
import { ProfileProvider, useProfile } from '../../src/contexts/ProfileContext';
import { useAuth } from '../../src/contexts/AuthContext';
import type { UserProfile } from '../../src/lib/types';

/* Helper: a component that reads useAuth and shows result */
function AuthProbe() {
  const { isAuthenticated } = useAuth();
  return <span data-testid="auth-probe">{String(isAuthenticated)}</span>;
}

/* Helper: a component that reads useProfile and shows result */
function ProfileProbe() {
  const { profile, setProfile, clearProfile } = useProfile();
  return (
    <div>
      <span data-testid="profile-probe">{profile ? profile.career : 'null'}</span>
      <button onClick={() => setProfile({ career: 'Engineering' } as UserProfile)}>set</button>
      <button onClick={() => clearProfile()}>clear</button>
    </div>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Sprint 2 — Providers component', () => {
  it('renders children', () => {
    render(<Providers><p>child sentinel</p></Providers>);
    expect(screen.getByText('child sentinel')).toBeInTheDocument();
  });

  it('makes useAuth accessible without throwing', () => {
    render(
      <Providers>
        <AuthProbe />
      </Providers>,
    );
    expect(screen.getByTestId('auth-probe')).toBeInTheDocument();
  });
});

describe('Sprint 2 — ProfileContext', () => {
  it('provides null profile initially', () => {
    render(
      <ProfileProvider userId="test-user">
        <ProfileProbe />
      </ProfileProvider>,
    );
    expect(screen.getByTestId('profile-probe').textContent).toBe('null');
  });

  it('updates profile via setProfile', async () => {
    render(
      <ProfileProvider userId="test-user">
        <ProfileProbe />
      </ProfileProvider>,
    );
    await act(() => {
      screen.getByText('set').click();
    });
    expect(screen.getByTestId('profile-probe').textContent).toBe('Engineering');
  });

  it('clears profile via clearProfile', async () => {
    render(
      <ProfileProvider userId="test-user">
        <ProfileProbe />
      </ProfileProvider>,
    );
    // Set then clear
    await act(() => { screen.getByText('set').click(); });
    await act(() => { screen.getByText('clear').click(); });
    expect(screen.getByTestId('profile-probe').textContent).toBe('null');
  });

  it('throws when useProfile is called outside provider', () => {
    /* Silence React error boundary console noise */
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ProfileProbe />)).toThrow();
    spy.mockRestore();
  });
});
