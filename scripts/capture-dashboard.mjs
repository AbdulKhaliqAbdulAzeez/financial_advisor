#!/usr/bin/env node
/**
 * Seed auth + a completed profile into localStorage and capture
 * per-section screenshots of the Dashboard for visual QA.
 */
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] ?? 'http://localhost:5175';
const OUT  = path.resolve('screenshots');

// ── Fake user seeded into localStorage ───────────────────────────────────────
const USER_ID = 'screenshot-user-01';
const FAKE_USER = {
  id: USER_ID,
  email: 'demo@wealthwise.ai',
  name: 'Demo User',
  createdAt: '2025-01-01T00:00:00.000Z',
  passwordHash: 'unused',
};

const PROFILE = {
  age: 22,
  retirementAge: 65,
  currentCity: 'Austin, TX',
  moveIntent: false,
  futureCity: 'Austin, TX',
  wentToCollege: true,
  pursuingGradSchool: false,
  gradLevel: 'none',
  career: 'Software Engineering',
  salary: 85000,
  salaryConfirmed: true,
  housing: 'roommates',
  transport: 'transit',
  food: 'mix',
  debtAmount: 25000,
  savings: 5000,
  riskProfile: 'moderate',
  hobbies: 'tech_gaming',
  conveniences: 'basic_subs',
  emergencyReady: 'card',
  derivedRent: 1200,
  derivedTransportCost: 80,
  derivedGroceryCost: 470,
  derivedHobbyBudget: 125,
  derivedConvenienceCost: 65,
  derivedMonthlyExpenses: 1940,
  colMultiplier: 1.10,
};

fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 });

// ── 1. Landing page (unauthenticated) ───────────────────────────────────────
await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 30000 });
await new Promise(r => setTimeout(r, 800));
await page.screenshot({ path: path.join(OUT, 'landing-full.png'), fullPage: true });
console.log('✅ Saved landing-full.png');

// Viewport-height above-the-fold hero shot
await page.screenshot({ path: path.join(OUT, 'landing-hero.png'), fullPage: false });
console.log('✅ Saved landing-hero.png');

// ── 2. Seed auth only (no completed profile) for the intake chat ─────────────
await page.evaluate((fakeUser) => {
  localStorage.setItem('wealthwise_users_v1', JSON.stringify([fakeUser]));
  const session = { id: fakeUser.id, email: fakeUser.email, name: fakeUser.name, createdAt: fakeUser.createdAt };
  localStorage.setItem('wealthwise_session_v1', JSON.stringify(session));
}, FAKE_USER);

await page.goto(`${BASE}/intake`, { waitUntil: 'networkidle2', timeout: 30000 });
await new Promise(r => setTimeout(r, 1200));
await page.screenshot({ path: path.join(OUT, 'chat-intake-full.png'), fullPage: true });
console.log('✅ Saved chat-intake-full.png');
await page.screenshot({ path: path.join(OUT, 'chat-intake-viewport.png'), fullPage: false });
console.log('✅ Saved chat-intake-viewport.png');

// ── 3. Seed completed profile and capture dashboard ──────────────────────────
await page.evaluate((profile, userId) => {
  localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
  localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
}, PROFILE, USER_ID);

await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle2', timeout: 30000 });

// Wait for charts to render
await new Promise(r => setTimeout(r, 2500));

// Full-page screenshot
await page.screenshot({ path: path.join(OUT, 'dashboard-full.png'), fullPage: true });
console.log('✅ Saved dashboard-full.png');

// Capture each section individually
const sections = await page.$$('.dash-section');
console.log(`Found ${sections.length} sections`);
for (let i = 0; i < sections.length; i++) {
  const sectionTitle = await sections[i].$eval('.dash-title', el => el.textContent).catch(() => `section-${i}`);
  const slug = sectionTitle.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase().slice(0, 50);
  await sections[i].screenshot({ path: path.join(OUT, `${i}--${slug}.png`) });
  console.log(`✅ Saved ${i}--${slug}.png`);
}

await browser.close();
console.log(`\nAll screenshots saved to ${OUT}/`);
