/**
 * Sprint 2 — Red Phase: Navigation cleanup & react-router-dom removal.
 *
 * Audits source files to ensure no react-router-dom imports remain,
 * App.tsx is deleted, and package.json is clean.
 * MUST fail until the Green-phase migration is done.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

/** Recursively collect all .ts/.tsx files under a directory */
function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
      results.push(...collectTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('Sprint 2 — react-router-dom fully removed', () => {
  it('no source file in src/ imports from react-router-dom', () => {
    const files = collectTsFiles(path.join(ROOT, 'src'));
    const offenders: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      if (/from\s+['"]react-router-dom['"]/.test(content)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it('no source file in app/ imports from react-router-dom', () => {
    const files = collectTsFiles(path.join(ROOT, 'app'));
    const offenders: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      if (/from\s+['"]react-router-dom['"]/.test(content)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it('react-router-dom is not in package.json dependencies', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'),
    ) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(allDeps).not.toHaveProperty('react-router-dom');
  });

  it('src/App.tsx no longer exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'src', 'App.tsx'))).toBe(false);
  });
});
