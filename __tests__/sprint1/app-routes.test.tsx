/**
 * Sprint 1 — App Router route structure tests.
 *
 * Validates that the App Router skeleton exists with the expected
 * layout, loading, and not-found components. Page components that
 * now render real UI are tested via Sprint 2 tests.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

/* ── Mock next/font/google — required by app/layout.tsx ── */
vi.mock('next/font/google', () => ({
  Inter: () => ({
    className: 'mock-inter',
    variable: '--font-body',
    style: { fontFamily: 'Inter, sans-serif' },
  }),
  Space_Grotesk: () => ({
    className: 'mock-space-grotesk',
    variable: '--font-head',
    style: { fontFamily: '"Space Grotesk", sans-serif' },
  }),
}));

/* ── Mock next/navigation — required by page components ── */
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

/* ── Mock auth context for components that need it ── */
vi.mock('../../src/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ isAuthenticated: false, user: null, login: vi.fn(), register: vi.fn(), logout: vi.fn() }),
}));

/* ── Imports ── */
import NotFoundPage from '../../app/not-found';
import Loading from '../../app/loading';
import RootLayout from '../../app/layout';

/* ================================================================== */
/*  Tests                                                              */
/* ================================================================== */

describe('Sprint 1 — App Router skeleton', () => {
  it('renders the custom 404 page with "not found" text', () => {
    render(<NotFoundPage />);
    expect(screen.getByText(/not found/i)).toBeInTheDocument();
  });

  it('renders the global loading fallback', () => {
    render(<Loading />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });
});

describe('Sprint 1 — Root layout accessibility', () => {
  it('renders children inside a <main> landmark with id "main-content"', () => {
    const { container } = render(
      <RootLayout>
        <p>child sentinel</p>
      </RootLayout>,
    );

    const main = container.querySelector('main#main-content');
    expect(main).not.toBeNull();
    expect(main?.textContent).toContain('child sentinel');
  });
});
