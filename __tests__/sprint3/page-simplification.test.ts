// ============================================================
//  Sprint 3 — Page Simplification Tests
//  Verify page files are thin wrappers that do NOT prop-drill
//  profile/auth data into components. Components should consume
//  context directly via useProfile() / useAuth().
// ============================================================

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT = resolve(__dirname, '../..');

function readSource(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf-8');
}

describe('Sprint 3 — Page simplification (no prop-drilling)', () => {
  it('Dashboard page is a thin wrapper without passing profile/onReset/onLogout props', () => {
    const src = readSource('app/(protected)/dashboard/page.tsx');
    // Should render a component with no prop assignments
    expect(src).toMatch(/<(Dashboard|DashboardClient)\s*\/>/);
    expect(src).not.toMatch(/profile=/);
    expect(src).not.toMatch(/onReset=/);
    expect(src).not.toMatch(/onLogout=/);
  });

  it('Intake page is a thin wrapper without passing onComplete/onLogout/userId props', () => {
    const src = readSource('app/(protected)/intake/page.tsx');
    expect(src).toMatch(/<(ChatIntake|IntakeClient)\s*\/>/);
    expect(src).not.toMatch(/onComplete=/);
    expect(src).not.toMatch(/onLogout=/);
    expect(src).not.toMatch(/userId=/);
  });

  it('Chat page is a thin wrapper without passing profile prop', () => {
    const src = readSource('app/(protected)/chat/page.tsx');
    expect(src).toMatch(/<(PostIntakeChat|ChatClient)\s*\/>/);
    expect(src).not.toMatch(/profile=/);
  });
});
