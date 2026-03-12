#!/usr/bin/env node
/**
 * capture-all.mjs — Uses the CLI AI Toolkit's screenshot command to capture
 * every page of Wealthwise AI (including auth-protected pages).
 *
 * For auth-protected routes, we use Puppeteer directly to seed localStorage
 * then capture. For public routes, we shell out to the CLI AI Toolkit.
 *
 * Usage:
 *   node scripts/capture-all.mjs [baseUrl] [--mobile-only] [--desktop-only]
 *
 * Requires: The CLI AI Toolkit at ../cli_ai_toolkit (sibling directory)
 *           OR the site server running at the given URL.
 */
import { execSync } from 'node:child_process';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] ?? 'http://localhost:3000';
const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.resolve(ROOT, 'screenshots');
const CLI_TOOLKIT = path.resolve(ROOT, '..', 'cli_ai_toolkit');
const CLI_BIN = path.join(CLI_TOOLKIT, 'bin', 'ai.js');

const mobileOnly = process.argv.includes('--mobile-only');
const desktopOnly = process.argv.includes('--desktop-only');

// ── Viewports ──────────────────────────────────────────────
const DESKTOP = { width: 1400, height: 900, scale: 2, label: 'desktop' };
const MOBILE = { width: 390, height: 844, scale: 3, label: 'mobile' };

const viewports = [];
if (!mobileOnly) viewports.push(DESKTOP);
if (!desktopOnly) viewports.push(MOBILE);

// ── Fake user for auth-protected pages ─────────────────────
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
  hasPartner: false,
  partnerIncome: 0,
  kidsTimeline: 'none',
  wentToCollege: true,
  pursuingGradSchool: false,
  gradLevel: 'none',
  career: 'Software Engineering',
  salary: 85000,
  salaryConfirmed: true,
  salaryGrowthRate: 'steady',
  sideIncome: 0,
  employer401kMatch: 3,
  hasSigningBonus: false,
  hasRSUs: false,
  hasTuitionReimbursement: false,
  healthInsurance: 'employer',
  housing: 'roommates',
  homeTarget: 0,
  homeTimeline: 'someday',
  transport: 'transit',
  food: 'mix',
  hobbies: 'tech_gaming',
  conveniences: 'basic_subs',
  spendingAwareness: 'occasional',
  debtAmount: 25000,
  debtBreakdown: 'student',
  debtPaymentPhase: 'minimum',
  savings: 5000,
  existingAccounts: 'none',
  riskProfile: 'moderate',
  shortTermGoal: 'none',
  financialLiteracy: 'basic',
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

// ── Helpers ────────────────────────────────────────────────
function hasCliToolkit() {
  return fs.existsSync(CLI_BIN);
}

function cliScreenshot(urlPath, vp, desiredName, extraFlags = '') {
  const url = `${BASE}${urlPath}`;
  const fullPageFlag = extraFlags.includes('--no-full-page') ? '--no-full-page' : '--full-page';
  const cleanFlags = extraFlags.replace('--no-full-page', '').trim();

  // Snapshot existing files so we can find the new one
  const before = new Set(fs.readdirSync(OUT).filter(f => f.endsWith('.png')));

  const cmd = [
    `node "${CLI_BIN}" screenshot "${url}"`,
    `--width ${vp.width} --height ${vp.height}`,
    `--device-scale ${vp.scale}`,
    fullPageFlag,
    `--delay 1000`,
    `-o "${OUT}"`,
    '--quiet',
    cleanFlags,
  ].filter(Boolean).join(' ');

  try {
    execSync(cmd, { cwd: CLI_TOOLKIT, stdio: 'pipe', timeout: 60000 });

    // Find the newly created file and rename it
    const after = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
    const newFile = after.find(f => !before.has(f));
    if (newFile && desiredName) {
      const oldPath = path.join(OUT, newFile);
      const newPath = path.join(OUT, desiredName);
      fs.renameSync(oldPath, newPath);
      // Also rename the JSON sidecar if it exists
      const oldJson = oldPath + '.json';
      if (fs.existsSync(oldJson)) fs.unlinkSync(oldJson);
    }
    return true;
  } catch (e) {
    console.error(`  ⚠ CLI capture failed for ${url}: ${e.message?.slice(0, 100)}`);
    return false;
  }
}

async function seedAndCapture(browser, urlPath, vp, filename, opts = {}) {
  const page = await browser.newPage();
  await page.setViewport({
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: vp.scale,
  });

  // Navigate to origin first for localStorage access
  await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 30000 });

  // Seed auth
  await page.evaluate((fakeUser) => {
    localStorage.setItem('wealthwise_users_v1', JSON.stringify([fakeUser]));
    const session = { id: fakeUser.id, email: fakeUser.email, name: fakeUser.name, createdAt: fakeUser.createdAt };
    localStorage.setItem('wealthwise_session_v1', JSON.stringify(session));
  }, FAKE_USER);

  // Seed profile if needed
  if (opts.withProfile) {
    await page.evaluate((profile, userId) => {
      localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
      localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
    }, PROFILE, USER_ID);
  }

  // Navigate to target
  await page.goto(`${BASE}${urlPath}`, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, opts.delay ?? 1500));

  // Wait for specific selector if provided
  if (opts.waitFor) {
    await page.waitForSelector(opts.waitFor, { timeout: 10000 }).catch(() => {});
  }

  // Run beforeCapture hook if provided (e.g. expand internal scroll containers)
  if (typeof opts.beforeCapture === 'function') {
    await opts.beforeCapture(page);
  }

  // Capture
  const filePath = path.join(OUT, filename);
  await page.screenshot({ path: filePath, fullPage: opts.fullPage ?? true });
  const sizeKB = (fs.statSync(filePath).size / 1024).toFixed(1);
  console.log(`  ✅ ${filename} (${sizeKB} KB)`);

  // Section screenshots for dashboard
  if (opts.captureSections) {
    const sections = await page.$$('.dash-section');
    console.log(`  Found ${sections.length} dashboard sections`);
    for (let i = 0; i < sections.length; i++) {
      const sectionTitle = await sections[i].$eval('.dash-title', el => el.textContent).catch(() => `section-${i}`);
      const slug = sectionTitle.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase().slice(0, 50);
      const sectionFilename = `${i}-${slug}-${vp.label}.png`;
      await sections[i].screenshot({ path: path.join(OUT, sectionFilename) });
      console.log(`  ✅ ${sectionFilename}`);
    }
  }

  await page.close();
}

// ══════════════════════════════════════════════════════════════
//  Main
// ══════════════════════════════════════════════════════════════
console.log(`\n📸 Wealthwise AI — Screenshot Capture`);
console.log(`   Base URL: ${BASE}`);
console.log(`   Output:   ${OUT}`);
console.log(`   CLI Toolkit: ${hasCliToolkit() ? '✅ found' : '⚠ not found (using Puppeteer fallback)'}\n`);

// ── Public pages (via CLI toolkit) ─────────────────────────
const PUBLIC_PAGES = [
  { path: '/', label: 'Landing (full)', name: 'landing-full' },
  { path: '/', label: 'Landing (hero)', name: 'landing-hero', flags: '--no-full-page' },
  { path: '/login', label: 'Login', name: 'login' },
];

for (const vp of viewports) {
  console.log(`\n─── ${vp.label.toUpperCase()} (${vp.width}×${vp.height} @${vp.scale}x) ───`);

  if (hasCliToolkit()) {
    console.log('\n  Public pages (CLI AI Toolkit):');
    for (const pg of PUBLIC_PAGES) {
      process.stdout.write(`  📷 ${pg.label}... `);
      const filename = `${pg.name}-${vp.label}.png`;
      const ok = cliScreenshot(pg.path, vp, filename, pg.flags ?? '');
      if (ok) console.log('✅');
    }
  }

  // ── Auth-protected pages (Puppeteer with seeded localStorage) ──
  console.log('\n  Auth-protected pages (Puppeteer + seeded auth):');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    // If CLI toolkit wasn't available, also capture public pages via Puppeteer
    if (!hasCliToolkit()) {
      console.log('  (Falling back to Puppeteer for public pages too)');
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: vp.scale });
      await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(r => setTimeout(r, 1000));
      await page.screenshot({ path: path.join(OUT, `landing-full-${vp.label}.png`), fullPage: true });
      console.log(`  ✅ landing-full-${vp.label}.png`);
      await page.screenshot({ path: path.join(OUT, `landing-hero-${vp.label}.png`), fullPage: false });
      console.log(`  ✅ landing-hero-${vp.label}.png`);
      await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(OUT, `login-${vp.label}.png`), fullPage: true });
      console.log(`  ✅ login-${vp.label}.png`);
      await page.close();
    }

    // Intake (auth only, no profile)
    await seedAndCapture(browser, '/intake', vp, `intake-full-${vp.label}.png`, {
      withProfile: false,
      delay: 1200,
      waitFor: '.chat-container',
    });

    // Dashboard (auth + full profile)
    await seedAndCapture(browser, '/dashboard', vp, `dashboard-full-${vp.label}.png`, {
      withProfile: true,
      delay: 2500,
      waitFor: '.dash-section',
      captureSections: vp.label === 'desktop', // only section shots on desktop
    });

    // V2 Dashboard (auth + full profile + ?v2=true feature flag)
    await seedAndCapture(browser, '/dashboard?v2=true', vp, `dashboard-v2-full-${vp.label}.png`, {
      withProfile: true,
      delay: 3000,
      waitFor: '.dash-v2',
      // V2 uses internal scroll container (.v2-shell), expand it before capture
      beforeCapture: async (page) => {
        await page.evaluate(() => {
          const shell = document.querySelector('.v2-shell');
          if (shell) {
            shell.style.height = 'auto';
            shell.style.overflow = 'visible';
          }
        });
        // Small delay for reflow
        await new Promise(r => setTimeout(r, 500));
      },
    });

    // Chat (auth + profile + prefilled question)
    const chatPage = await browser.newPage();
    await chatPage.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: vp.scale });
    await chatPage.goto(BASE, { waitUntil: 'networkidle2', timeout: 30000 });
    await chatPage.evaluate((fakeUser, profile, userId) => {
      localStorage.setItem('wealthwise_users_v1', JSON.stringify([fakeUser]));
      const session = { id: fakeUser.id, email: fakeUser.email, name: fakeUser.name, createdAt: fakeUser.createdAt };
      localStorage.setItem('wealthwise_session_v1', JSON.stringify(session));
      localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
      localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
    }, FAKE_USER, PROFILE, USER_ID);
    await chatPage.goto(`${BASE}/chat`, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 1500));
    await chatPage.screenshot({ path: path.join(OUT, `chat-full-${vp.label}.png`), fullPage: true });
    const chatSize = (fs.statSync(path.join(OUT, `chat-full-${vp.label}.png`)).size / 1024).toFixed(1);
    console.log(`  ✅ chat-full-${vp.label}.png (${chatSize} KB)`);
    await chatPage.close();

  } finally {
    await browser.close();
  }
}

// ══════════════════════════════════════════════════════════════
//  Summary
// ══════════════════════════════════════════════════════════════
const files = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
console.log(`\n═══════════════════════════════════════════════`);
console.log(`✅ Done! ${files.length} screenshots in ${OUT}`);
console.log(`═══════════════════════════════════════════════\n`);
