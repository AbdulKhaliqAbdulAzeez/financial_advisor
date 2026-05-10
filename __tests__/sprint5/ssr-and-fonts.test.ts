// ============================================================
//  Sprint 5 — Root Redirect & Font Configuration Tests
// ============================================================

import { describe, test, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '../..');

function read(rel: string): string {
    return readFileSync(resolve(root, rel), 'utf-8');
}

// ============================================================
//  1. Root page — app/page.tsx redirects to chat
// ============================================================

describe('root page redirect', () => {

    test('app/page.tsx does NOT have "use client" directive', () => {
        const src = read('app/page.tsx');
        expect(src).not.toMatch(/['"]use client['"]/);
    });

    test('app/page.tsx redirects to /chat', () => {
        const src = read('app/page.tsx');
        expect(src).toMatch(/redirect\(['"]\/chat['"]\)/);
    });
});

// ============================================================
//  2. Font configuration without build-time network fetches
// ============================================================

describe('font configuration', () => {

    test('layout.tsx does not import Google font helpers', () => {
        const src = read('app/layout.tsx');
        expect(src).not.toMatch(/from\s+['"]next\/font\/google['"]/);
    });

    test('globals.css defines deterministic font fallbacks', () => {
        const src = read('app/globals.css');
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
