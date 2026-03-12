// ============================================================
//  Sprint 5 — Landing Page SSR & Font Configuration Tests
//  TDD Red Phase: Verify landing page is split for SSR and
//  fonts are self-hosted via next/font.
// ============================================================

import { describe, test, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '../..');

function read(rel: string): string {
    return readFileSync(resolve(root, rel), 'utf-8');
}

// ============================================================
//  1. Landing page SSR — app/page.tsx is a Server Component
// ============================================================

describe('landing page SSR', () => {

    test('app/page.tsx does NOT have "use client" directive', () => {
        const src = read('app/page.tsx');
        expect(src).not.toMatch(/['"]use client['"]/);
    });

    test('app/page.tsx renders static hero HTML directly (not delegating everything to a client component)', () => {
        const src = read('app/page.tsx');
        // The page should contain actual HTML/JSX content — section, h1, p, etc.
        expect(src).toMatch(/<section|<h1|<h2/);
        // Should import HeroGrowthChart as a client boundary
        expect(src).toMatch(/HeroGrowthChart/);
    });

    test('LandingCTA or nav buttons are in a separate client component', () => {
        const src = read('app/page.tsx');
        // The server page should import a client component for interactive nav/CTA
        expect(src).toMatch(/import.*from.*['"]@\/components\//);
    });

    test('HeroGrowthChart.tsx keeps "use client" directive', () => {
        const src = read('src/components/HeroGrowthChart.tsx');
        expect(src).toMatch(/['"]use client['"]/);
    });
});

// ============================================================
//  2. Font self-hosting via next/font
// ============================================================

describe('font configuration', () => {

    test('layout.tsx imports Inter from next/font/google', () => {
        const src = read('app/layout.tsx');
        expect(src).toMatch(/from\s+['"]next\/font\/google['"]/);
        expect(src).toMatch(/Inter/);
    });

    test('layout.tsx imports Space Grotesk from next/font/google', () => {
        const src = read('app/layout.tsx');
        expect(src).toMatch(/Space_Grotesk/);
    });

    test('layout.tsx applies --font-body and --font-head CSS variables', () => {
        const src = read('app/layout.tsx');
        expect(src).toMatch(/--font-body/);
        expect(src).toMatch(/--font-head/);
    });

    test('no external Google Fonts <link> in layout.tsx', () => {
        const src = read('app/layout.tsx');
        expect(src).not.toMatch(/fonts\.googleapis\.com/);
        expect(src).not.toMatch(/fonts\.gstatic\.com/);
    });

    test('globals.css does not import from fonts.googleapis.com', () => {
        const src = read('app/globals.css');
        expect(src).not.toMatch(/fonts\.googleapis\.com/);
    });
});
