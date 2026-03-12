// ============================================================
//  Sprint 5 (UI) — Tooling, QA & Screenshot Automation Tests
//  Verifies Lighthouse scripts, visual-diff tooling, baseline,
//  README accuracy, and dead-file cleanup.
// ============================================================

import { describe, test, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(__dirname, '../..');

function read(rel: string): string {
    return readFileSync(resolve(ROOT, rel), 'utf-8');
}

// ============================================================
//  5.3 — Lighthouse Audit Scripts
// ============================================================

describe('Lighthouse audit scripts', () => {

    test('package.json has lighthouse script for landing page', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.scripts.lighthouse).toBeDefined();
        expect(pkg.scripts.lighthouse).toContain('127.0.0.1:4173');
        expect(pkg.scripts.lighthouse).toContain('lighthouse-report.html');
    });

    test('package.json has lighthouse:dashboard script', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.scripts['lighthouse:dashboard']).toBeDefined();
        expect(pkg.scripts['lighthouse:dashboard']).toContain('/dashboard');
        expect(pkg.scripts['lighthouse:dashboard']).toContain('lighthouse-dashboard-report.html');
    });

    test('package.json has lighthouse:login script', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.scripts['lighthouse:login']).toBeDefined();
        expect(pkg.scripts['lighthouse:login']).toContain('/login');
        expect(pkg.scripts['lighthouse:login']).toContain('lighthouse-login-report.html');
    });

    test('package.json has lighthouse:all script that audits all routes', () => {
        const pkg = JSON.parse(read('package.json'));
        const all = pkg.scripts['lighthouse:all'];
        expect(all).toBeDefined();
        // Should hit landing, dashboard, and login
        expect(all).toContain('127.0.0.1:4173 ');
        expect(all).toContain('/dashboard');
        expect(all).toContain('/login');
    });

    test('lighthouse is in devDependencies', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.devDependencies.lighthouse).toBeDefined();
    });
});

// ============================================================
//  5.4 — Visual Regression Baseline
// ============================================================

describe('Visual regression tooling', () => {

    test('visual-diff.mjs script exists', () => {
        expect(existsSync(resolve(ROOT, 'scripts/visual-diff.mjs'))).toBe(true);
    });

    test('visual-diff.mjs imports pixelmatch and pngjs', () => {
        const src = read('scripts/visual-diff.mjs');
        expect(src).toContain('pixelmatch');
        expect(src).toContain('pngjs');
    });

    test('visual-diff.mjs supports --update-baseline flag', () => {
        const src = read('scripts/visual-diff.mjs');
        expect(src).toContain('--update-baseline');
    });

    test('visual-diff.mjs supports --threshold flag', () => {
        const src = read('scripts/visual-diff.mjs');
        expect(src).toContain('--threshold');
    });

    test('visual-diff.mjs writes diff images to screenshots/diff/', () => {
        const src = read('scripts/visual-diff.mjs');
        expect(src).toContain('screenshots/diff');
        expect(src).toContain('diff-');
    });

    test('screenshots/baseline/ directory exists with PNGs', () => {
        const dir = resolve(ROOT, 'screenshots/baseline');
        expect(existsSync(dir)).toBe(true);
        const pngs = readdirSync(dir).filter(f => f.endsWith('.png'));
        expect(pngs.length).toBeGreaterThan(0);
    });

    test('baseline has at least 20 screenshot PNGs', () => {
        const dir = resolve(ROOT, 'screenshots/baseline');
        const pngs = readdirSync(dir).filter(f => f.endsWith('.png'));
        expect(pngs.length).toBeGreaterThanOrEqual(20);
    });

    test('package.json has visual-diff script', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.scripts['visual-diff']).toBeDefined();
        expect(pkg.scripts['visual-diff']).toContain('visual-diff.mjs');
    });

    test('pixelmatch is in devDependencies', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.devDependencies.pixelmatch).toBeDefined();
    });

    test('pngjs is in devDependencies', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.devDependencies.pngjs).toBeDefined();
    });
});

// ============================================================
//  5.5 — Documentation & README
// ============================================================

describe('README documentation', () => {

    test('README has Screenshots section with sample images', () => {
        const readme = read('README.md');
        expect(readme).toContain('## Screenshots');
        expect(readme).toContain('screenshots/landing-full-desktop.png');
        expect(readme).toContain('screenshots/dashboard-full-desktop.png');
    });

    test('README documents all npm scripts including new ones', () => {
        const readme = read('README.md');
        expect(readme).toContain('lighthouse:login');
        expect(readme).toContain('lighthouse:all');
        expect(readme).toContain('visual-diff');
        expect(readme).toContain('screenshots');
    });

    test('README has Architecture section with component tree', () => {
        const readme = read('README.md');
        expect(readme).toContain('## Architecture');
        expect(readme).toContain('DashboardShell');
        expect(readme).toContain('OnboardingTour');
        expect(readme).toContain('AnimatedValue');
    });

    test('README documents visual regression workflow', () => {
        const readme = read('README.md');
        expect(readme).toContain('Visual Regression');
        expect(readme).toContain('--update-baseline');
    });

    test('README does not reference old server/ directory in structure', () => {
        const readme = read('README.md');
        // server/ dir should not be in the project structure section
        expect(readme).not.toContain('server/               Server-side code');
    });

    test('README mentions Next.js (not Vite as build tool)', () => {
        const readme = read('README.md');
        expect(readme).toMatch(/next\.?js/i);
        // "Vite" alone should not appear, but "Vitest" is fine
        expect(readme).not.toMatch(/\bVite\b/);
    });
});

// ============================================================
//  Capture script
// ============================================================

describe('Screenshot capture script', () => {

    test('capture-all.mjs exists', () => {
        expect(existsSync(resolve(ROOT, 'scripts/capture-all.mjs'))).toBe(true);
    });

    test('capture-all.mjs has usage documentation in header comment', () => {
        const src = read('scripts/capture-all.mjs');
        expect(src).toContain('Usage:');
        expect(src).toContain('capture-all.mjs');
    });

    test('package.json has screenshots script', () => {
        const pkg = JSON.parse(read('package.json'));
        expect(pkg.scripts.screenshots).toBeDefined();
        expect(pkg.scripts.screenshots).toContain('capture-all.mjs');
    });
});

// ============================================================
//  Sprint docs completeness
// ============================================================

describe('Sprint documentation', () => {

    const SPRINT_DOCS = [
        'docs/ui-improvement/ui-improvement-overview.md',
        'docs/ui-improvement/sprint-1-component-architecture.md',
        'docs/ui-improvement/sprint-2-responsive-overhaul.md',
        'docs/ui-improvement/sprint-3-data-realism.md',
        'docs/ui-improvement/sprint-4-visual-polish.md',
        'docs/ui-improvement/sprint-5-tooling-qa.md',
    ];

    test.each(SPRINT_DOCS)('%s exists', (doc) => {
        expect(existsSync(resolve(ROOT, doc))).toBe(true);
    });
});
