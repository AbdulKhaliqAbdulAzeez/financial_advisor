// ============================================================
//  Sprint 3 — Topbar Extraction Tests
//  Verify the shared Topbar component renders brand + actions.
// ============================================================

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Topbar } from '@/components/layout/Topbar';

describe('Sprint 3 — Topbar component', () => {
  it('renders brand logo with correct alt text', () => {
    render(<Topbar />);
    const logo = screen.getByAltText('Wealthwise AI');
    expect(logo).toBeInTheDocument();
    expect(logo.tagName).toBe('IMG');
  });

  it('renders brand name "Wealthwise AI"', () => {
    render(<Topbar />);
    expect(screen.getByText(/Wealth/)).toBeInTheDocument();
    expect(screen.getByText(/wise/)).toBeInTheDocument();
  });

  it('renders custom actions passed via the actions prop', () => {
    render(
      <Topbar actions={<button>Test Action</button>} />,
    );
    expect(screen.getByRole('button', { name: 'Test Action' })).toBeInTheDocument();
  });

  it('renders a semantic <header> with className "topbar"', () => {
    const { container } = render(<Topbar />);
    const header = container.querySelector('header.topbar');
    expect(header).toBeInTheDocument();
  });
});
