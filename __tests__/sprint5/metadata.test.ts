// ============================================================
//  Sprint 5 — Per-Route Metadata Tests
//  TDD Red Phase: Verify every page exports correct metadata.
// ============================================================

import { describe, test, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '../..');

function read(rel: string): string {
    return readFileSync(resolve(root, rel), 'utf-8');
}

// ============================================================
//  Each page or layout must export metadata with correct title
// ============================================================

describe('per-route metadata', () => {

    test('app/page.tsx exports metadata and redirects to chat', async () => {
        const mod = await import('../../app/page');
        expect(mod.metadata).toBeDefined();
        expect(mod.metadata.title).toMatch(/Wealthwise/i);
        expect(mod.metadata.description).toBeTruthy();
    });

    test('app/(chat)/intake/page.tsx exports metadata with intake title', async () => {
        const src = read('app/(chat)/intake/page.tsx');
        expect(src).toMatch(/export\s+const\s+metadata/);
        expect(src).toMatch(/Financial Profile|Intake/i);
    });

    test('app/(chat)/chat/page.tsx exports metadata with chat title', async () => {
        const src = read('app/(chat)/chat/page.tsx');
        expect(src).toMatch(/export\s+const\s+metadata/);
        expect(src).toMatch(/Chat|Advisor/i);
    });

    test('app/not-found.tsx exports metadata with "Not Found" title', async () => {
        const src = read('app/not-found.tsx');
        expect(src).toMatch(/export\s+const\s+metadata/);
        expect(src).toMatch(/Not Found/i);
    });
});

// ============================================================
//  Root layout metadata unchanged (already has OG & twitter)
// ============================================================

describe('root layout metadata', () => {

    test('layout.tsx has openGraph and twitter metadata', () => {
        const src = read('app/layout.tsx');
        expect(src).toMatch(/openGraph/);
        expect(src).toMatch(/twitter/);
    });
});
