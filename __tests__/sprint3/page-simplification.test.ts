// ============================================================
//  Sprint 3 — Page Simplification Tests
//  Verify page files are thin wrappers that do NOT prop-drill
//  profile/auth data into components. Components should consume
//  context directly via useProfile().
// ============================================================

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(__dirname, '../..');

function readSource(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf-8');
}

describe('Sprint 3 — Page simplification (no prop-drilling)', () => {
  it('Intake page redirects to the canonical chat flow without prop-drilling', () => {
    const src = readSource('app/(chat)/intake/page.tsx');
    expect(src).toMatch(/redirect\(['"]\/chat['"]\)/);
    expect(src).not.toMatch(/onComplete=/);
    expect(src).not.toMatch(/onLogout=/);
    expect(src).not.toMatch(/userId=/);
  });

  it('Chat page is a thin wrapper without passing profile prop', () => {
    const src = readSource('app/(chat)/chat/page.tsx');
    expect(src).toMatch(/<(PostIntakeChat|ChatClient)\s*\/>/);
    expect(src).not.toMatch(/profile=/);
  });

  it('Chat intake no longer renders the deprecated completion summary', () => {
    const src = readSource('src/components/ChatIntake.tsx');
    expect(src).not.toMatch(/Here's a summary of what I learned/);
    expect(src).not.toMatch(/buildSummary/);
    expect(src).not.toMatch(/intake-summary/);
  });

  it('Chat landing renders the embedded post-intake chat without popup handoff', () => {
    const src = readSource('src/components/ChatLandingPage.tsx');
    expect(src).toMatch(/<PostIntakeChat\s+mode=["']embedded["']/);
    expect(src).not.toMatch(/FloatingAdvisorChat/);
    expect(src).not.toMatch(/advisorOpen/);
    expect(src).not.toMatch(/chat_prefill/);
  });
});
