/**
 * Sprint 1 — Red Phase: apiConfig.ts migration tests.
 *
 * Verifies that `src/lib/apiConfig.ts` no longer references Vite's
 * `import.meta.env` and instead reads from `process.env`.
 * Each test dynamically imports apiConfig to get a fresh module
 * instance (avoids cross-test state leaks from the `loggedMessages` Set).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

beforeEach(() => {
  vi.resetModules();
  delete process.env.NEXT_PUBLIC_API_BASE;
  process.env.NODE_ENV = 'test';
});

describe('Sprint 1 — apiConfig environment variable migration', () => {
  it('getApiBase() returns NEXT_PUBLIC_API_BASE when set', async () => {
    process.env.NEXT_PUBLIC_API_BASE = 'https://api.example.com';

    const { getApiBase } = await import('../../src/lib/apiConfig');
    expect(getApiBase()).toBe('https://api.example.com');
  });

  it('getApiBase() returns empty string (same-origin) fallback in development', async () => {
    process.env.NODE_ENV = 'development';

    const { getApiBase } = await import('../../src/lib/apiConfig');
    expect(getApiBase()).toBe('');
  });

  it('getApiBase() throws in production with no API base configured', async () => {
    process.env.NODE_ENV = 'production';

    const { getApiBase } = await import('../../src/lib/apiConfig');
    expect(() => getApiBase()).toThrow(/production/i);
  });

  it('getApiBase() throws in production when pointing to localhost', async () => {
    process.env.NODE_ENV = 'production';
    process.env.NEXT_PUBLIC_API_BASE = 'http://localhost:3001';

    const { getApiBase } = await import('../../src/lib/apiConfig');
    expect(() => getApiBase()).toThrow(/production/i);
  });

  it('buildApiUrl() composes base + path correctly', async () => {
    process.env.NEXT_PUBLIC_API_BASE = 'https://api.example.com';

    const { buildApiUrl } = await import('../../src/lib/apiConfig');
    expect(buildApiUrl('/api/health')).toBe('https://api.example.com/api/health');
  });

  it('source code contains no import.meta.env references', () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/apiConfig.ts'),
      'utf-8',
    );
    expect(source).not.toMatch(/import\.meta\.env/);
  });
});
