'use client';
// ============================================================
//  Topbar.tsx — Shared top navigation bar
//  Renders brand logo + name on the left, custom actions on right.
//  On mobile (< 768px), actions collapse into a hamburger drawer.
// ============================================================

import Image from 'next/image';
import type { ReactNode } from 'react';
import { MobileNav } from './MobileNav';

interface TopbarProps {
  /** Optional action buttons / badges rendered on the right side */
  actions?: ReactNode;
}

export function Topbar({ actions }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="topbar-logo">
          <Image src="/logo.png" alt="Wealthwise AI" width={36} height={36} />
        </div>
        <span className="topbar-name">Wealth<span>wise</span> AI</span>
      </div>
      {actions && (
        <>
          {/* Desktop: inline action buttons */}
          <div className="topbar-actions topbar-actions-desktop">{actions}</div>
          {/* Mobile: hamburger → slide-in drawer */}
          <MobileNav>{actions}</MobileNav>
        </>
      )}
    </header>
  );
}
