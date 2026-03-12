// ============================================================
//  Sprint 3 — "use client" Boundary Tests
//  Verify every file that needs 'use client' has it placed
//  BEFORE the first import statement (Next.js requirement).
// ============================================================

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(__dirname, '../..');

/** Return true when 'use client' appears before the first import line. */
function hasUseClientBeforeImports(relPath: string): boolean {
  const src = readFileSync(resolve(ROOT, relPath), 'utf-8');
  const lines = src.split('\n');
  let foundUseClient = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) continue;
    if (/^['"]use client['"];?$/.test(trimmed)) {
      foundUseClient = true;
      continue;
    }
    if (trimmed.startsWith('import ')) {
      return foundUseClient; // first import — 'use client' must already appear
    }
  }
  return foundUseClient;
}

describe('Sprint 3 — "use client" boundaries', () => {
  const FILES_NEEDING_DIRECTIVE = [
    'src/hooks/useProfileState.ts',
    'src/hooks/useDashboardLiveData.ts',
    'src/components/ErrorBoundary.tsx',
    'src/components/chat/QuickReplies.tsx',
    'src/lib/geminiService.ts',
    'src/lib/dataService.ts',
    'src/lib/exportPlan.ts',
    'src/lib/apiConfig.ts',
  ];

  it.each(FILES_NEEDING_DIRECTIVE)(
    '%s has "use client" before first import',
    (filePath) => {
      expect(hasUseClientBeforeImports(filePath)).toBe(true);
    },
  );
});
