/**
 * Sprint 1 — Red Phase: Metadata migration tests.
 *
 * Verifies that the exported `metadata` object from `app/layout.tsx`
 * contains all SEO / OG / Twitter / icon fields previously defined in
 * `index.html`.  Tests MUST fail until layout.tsx is created.
 */
import { describe, it, expect, vi } from 'vitest';
import type { Metadata } from 'next';

/* Mock next/font/google so layout.tsx can be parsed */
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

/* This import will fail in Red phase — file doesn't exist yet */
import { metadata } from '../../app/layout';

/* Type-guard: narrow the imported value to Metadata */
const meta = metadata as Metadata;

describe('Sprint 1 — Root layout metadata (SEO migration)', () => {
  it('title contains "Wealthwise AI"', () => {
    expect(typeof meta.title === 'string' || (meta.title && typeof meta.title === 'object')).toBe(true);
    const titleStr = typeof meta.title === 'string'
      ? meta.title
      : (meta.title as { default: string }).default ?? '';
    expect(titleStr).toContain('Wealthwise AI');
  });

  it('description is a non-empty string', () => {
    expect(typeof meta.description).toBe('string');
    expect((meta.description as string).length).toBeGreaterThan(20);
  });

  it('openGraph includes title, description, and type "website"', () => {
    const og = meta.openGraph as Record<string, unknown> | undefined;
    expect(og).toBeDefined();
    expect(og?.title).toBeTruthy();
    expect(og?.description).toBeTruthy();
    expect(og?.type).toBe('website');
  });

  it('twitter card is "summary_large_image" with title and description', () => {
    const tw = meta.twitter as Record<string, unknown> | undefined;
    expect(tw).toBeDefined();
    expect(tw?.card).toBe('summary_large_image');
    expect(tw?.title).toBeTruthy();
    expect(tw?.description).toBeTruthy();
  });

  it('icons includes favicon and apple-touch-icon', () => {
    const icons = meta.icons as Record<string, unknown> | undefined;
    expect(icons).toBeDefined();
    expect(icons?.icon).toBeTruthy();
    expect(icons?.apple).toBeTruthy();
  });

  it('theme color is set to #07080f', () => {
    /* Next.js Metadata supports themeColor at the top level */
    expect(meta.other).toBeDefined();
    const other = meta.other as Record<string, string>;
    expect(other['theme-color']).toBe('#07080f');
  });
});
