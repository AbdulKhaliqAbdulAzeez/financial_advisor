// ============================================================
//  Sprint 4 — Server Migration Structure Tests
//  TDD Red Phase: Verifies file moves, deletions, and dep cleanup
// ============================================================

import { describe, test, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(__dirname, '../..');

// ============================================================
//  New server modules must exist under src/server/
// ============================================================

describe('Sprint 4 — Server code migrated to src/server/', () => {

    test('src/server/tools/ contains all 9 tool files + index', () => {
        const toolFiles = [
            'index.ts',
            'financialEducation.ts',
            'housingPrices.ts',
            'insuranceQuotes.ts',
            'jobMarketData.ts',
            'marketData.ts',
            'marketNews.ts',
            'mortgageRates.ts',
            'rentVsBuy.ts',
            'taxCalculator.ts',
        ];
        for (const file of toolFiles) {
            expect(
                existsSync(resolve(ROOT, 'src/server/tools', file)),
                `src/server/tools/${file} should exist`,
            ).toBe(true);
        }
    });

    test('src/server/data/ contains taxBrackets.ts and occupationMap.ts', () => {
        expect(existsSync(resolve(ROOT, 'src/server/data/taxBrackets.ts'))).toBe(true);
        expect(existsSync(resolve(ROOT, 'src/server/data/occupationMap.ts'))).toBe(true);
    });

    test('src/server/lib/rateLimit.ts exists', () => {
        expect(existsSync(resolve(ROOT, 'src/server/lib/rateLimit.ts'))).toBe(true);
    });
});

// ============================================================
//  Next.js API route handlers must exist
// ============================================================

describe('Sprint 4 — API route handler files exist', () => {

    test('app/api/health/route.ts', () => {
        expect(existsSync(resolve(ROOT, 'app/api/health/route.ts'))).toBe(true);
    });

    test('app/api/lookup/route.ts', () => {
        expect(existsSync(resolve(ROOT, 'app/api/lookup/route.ts'))).toBe(true);
    });

    test('app/api/tools/[toolName]/route.ts', () => {
        expect(existsSync(resolve(ROOT, 'app/api/tools/[toolName]/route.ts'))).toBe(true);
    });

    test('app/api/chat/route.ts', () => {
        expect(existsSync(resolve(ROOT, 'app/api/chat/route.ts'))).toBe(true);
    });
});

// ============================================================
//  Old Express server files must be deleted
// ============================================================

describe('Sprint 4 — Express server removed', () => {

    test('server/ directory no longer exists', () => {
        expect(existsSync(resolve(ROOT, 'server'))).toBe(false);
    });

    test('start.sh references Next.js (not Express/Vite)', () => {
        if (!existsSync(resolve(ROOT, 'start.sh'))) return; // deleted is also fine
        const content = readFileSync(resolve(ROOT, 'start.sh'), 'utf-8');
        expect(content).not.toMatch(/dev:all/);
        expect(content).not.toMatch(/localhost:5174/);
    });

    test('package.json has no Express-era dependencies', () => {
        const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'));
        const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };

        const removed = ['express', 'cors', 'express-rate-limit', 'supertest', '@types/express', '@types/cors', '@types/supertest'];
        for (const dep of removed) {
            expect(allDeps, `${dep} should be removed from package.json`).not.toHaveProperty(dep);
        }
    });

    test('package.json has no Express-era scripts', () => {
        const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'));
        expect(pkg.scripts).not.toHaveProperty('server');
        expect(pkg.scripts).not.toHaveProperty('dev:server');
        expect(pkg.scripts).not.toHaveProperty('dev:all');
    });
});
