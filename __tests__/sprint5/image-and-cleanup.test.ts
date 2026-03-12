// ============================================================
//  Sprint 5 — next/image Migration & Dead-File Cleanup
//  TDD Red Phase: These tests must FAIL until the green phase.
// ============================================================

import { describe, test, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '../..');

function read(rel: string): string {
    return readFileSync(resolve(root, rel), 'utf-8');
}

// ============================================================
//  1. next/image adoption — all <img> tags replaced
// ============================================================

describe('next/image migration', () => {

    const IMAGE_FILES = [
        'src/components/LandingPage.tsx',
        'src/components/auth/LoginPage.tsx',
        'src/components/layout/Topbar.tsx',
    ];

    test.each(IMAGE_FILES)('%s uses next/image instead of <img>', (file) => {
        const src = read(file);
        // Must not contain raw <img tags
        expect(src).not.toMatch(/<img\s/);
        // Must import Image from next/image
        expect(src).toMatch(/import\s+Image\s+from\s+['"]next\/image['"]/);
    });
});

// ============================================================
//  2. Dead file cleanup — Vite-era files removed
// ============================================================

describe('dead file cleanup', () => {

    const DEAD_FILES = [
        'index.html',
        'src/main.tsx',
        'src/App.tsx',
        'vite.config.ts',
        // start.sh retained as Next.js launcher
        'tsconfig.app.json',
        'tsconfig.node.json',
        'public/vite.svg',
    ];

    test.each(DEAD_FILES)('%s does not exist', (file) => {
        expect(existsSync(resolve(root, file))).toBe(false);
    });

    test('server/ directory does not exist', () => {
        expect(existsSync(resolve(root, 'server'))).toBe(false);
    });
});

// ============================================================
//  3. README accurately describes Next.js setup
// ============================================================

describe('README documentation', () => {

    test('README mentions Next.js (not Vite)', () => {
        const readme = read('README.md');
        expect(readme).toMatch(/next\.?js/i);
        // Should not describe Vite-based workflow (but allow "Vitest")
        expect(readme).not.toMatch(/\bVite\b/);
    });

    test('README documents "npm run dev" as single dev command', () => {
        const readme = read('README.md');
        expect(readme).toMatch(/npm run dev/);
        // No more dev:all or dev:server commands
        expect(readme).not.toMatch(/dev:all/);
        expect(readme).not.toMatch(/dev:server/);
    });

    test('README does not reference Express server', () => {
        const readme = read('README.md');
        expect(readme).not.toMatch(/Express/i);
        expect(readme).not.toMatch(/Supertest/i);
    });
});
