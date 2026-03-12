/**
 * Sprint 2 — Red Phase: Error boundary tests.
 *
 * Verify app/error.tsx and app/(protected)/dashboard/error.tsx
 * render proper error UI and call the reset function.
 * MUST fail until Green-phase implementation.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

/* ── Mock next/font/google ── */
vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'mock-inter', variable: '--font-body', style: { fontFamily: 'Inter' } }),
  Space_Grotesk: () => ({ className: 'mock-sg', variable: '--font-head', style: { fontFamily: 'Space Grotesk' } }),
}));

/* ── Imports that WILL FAIL during Red phase ── */
import GlobalError from '../../app/error';
import DashboardError from '../../app/(protected)/dashboard/error';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Sprint 2 — Global error boundary (app/error.tsx)', () => {
  it('renders an error message and a retry button', () => {
    const reset = vi.fn();
    render(<GlobalError error={new Error('Test failure')} reset={reset} />);

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('calls reset when retry button is clicked', () => {
    const reset = vi.fn();
    render(<GlobalError error={new Error('Test failure')} reset={reset} />);

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
  });
});

describe('Sprint 2 — Dashboard error boundary', () => {
  it('renders a dashboard-specific error with retry', () => {
    const reset = vi.fn();
    render(<DashboardError error={new Error('Chart crash')} reset={reset} />);

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
