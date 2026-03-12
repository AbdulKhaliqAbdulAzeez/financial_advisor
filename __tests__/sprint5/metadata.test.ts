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

    test('app/page.tsx exports metadata with landing page title', async () => {
        const mod = await import('../../app/page');
        expect(mod.metadata).toBeDefined();
        expect(mod.metadata.title).toMatch(/Wealthwise/i);
        expect(mod.metadata.description).toBeTruthy();
    });

    test('app/login/page.tsx exports metadata with "Log In" title', async () => {
        const mod = await import('../../app/login/page');
        expect(mod.metadata).toBeDefined();
        expect(mod.metadata.title).toMatch(/Log In/i);
    });

    test('app/(protected)/intake/page.tsx exports metadata with intake title', async () => {
        const src = read('app/(protected)/intake/page.tsx');
        expect(src).toMatch(/export\s+const\s+metadata/);
        expect(src).toMatch(/Financial Profile|Intake/i);
    });

    test('app/(protected)/dashboard/page.tsx exports metadata with dashboard title', async () => {
        const src = read('app/(protected)/dashboard/page.tsx');
        expect(src).toMatch(/export\s+const\s+metadata/);
        expect(src).toMatch(/Dashboard/i);
    });

    test('app/(protected)/chat/page.tsx exports metadata with chat title', async () => {
        const src = read('app/(protected)/chat/page.tsx');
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
