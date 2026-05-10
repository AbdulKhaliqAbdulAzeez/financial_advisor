// ============================================================
//  Sprint 5 — next/image Migration & Dead-File Cleanup
//  TDD Red Phase: These tests must FAIL until the green phase.
// ============================================================

import { describe, test, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '../..');

function read(rel: string): string {
    return readFileSync(resolve(root, rel), 'utf-8');
}

function walk(dir: string): string[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir).flatMap((entry) => {
        const full = resolve(dir, entry);
        if (statSync(full).isDirectory()) return walk(full);
        return full;
    });
}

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
        'app/login',
        'app/(protected)',
        'src/contexts/AuthContext.tsx',
        'src/components/LandingPage.tsx',
        'src/components/auth/LoginPage.tsx',
        'src/components/Dashboard.tsx',
        'src/components/dashboard',
    ];

    test.each(DEAD_FILES)('%s does not exist', (file) => {
        expect(existsSync(resolve(root, file))).toBe(false);
    });

    test('server/ directory does not exist', () => {
        expect(existsSync(resolve(root, 'server'))).toBe(false);
    });
});

describe('chat-only source cleanup', () => {
    test('active app and src files do not import removed auth or page surfaces', () => {
        const files = [
            ...walk(resolve(root, 'app')),
            ...walk(resolve(root, 'src')),
        ].filter((file) => /\.(ts|tsx)$/.test(file));

        const joined = files.map((file) => readFileSync(file, 'utf-8')).join('\n');
        expect(joined).not.toMatch(/next-auth|AuthContext|SessionProvider/);
        expect(joined).not.toMatch(/\/dashboard(?!-v2)|\/login/);
        expect(joined).not.toMatch(/View in Dashboard/);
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
