/**
 * Uses a 5000px-tall viewport so there's no scroll offset —
 * getBoundingClientRect().top == absolute page y coordinate.
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const BASE_URL = 'http://localhost:3000';
const DEMO_USER_ID = 'mcp-screenshot-user';
const DEMO_USER = { id: DEMO_USER_ID, email: 'demo@wealthwise.ai', name: 'Demo User', createdAt: '2025-01-01T00:00:00.000Z', passwordHash: 'unused' };
const MOCK_SESSION = { user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null }, expires: '2099-12-31T23:59:59.999Z' };
const DEMO_PROFILE = { age: 24, retirementAge: 62, currentCity: 'Austin, TX', career: 'Software Engineer', salary: 85000, housing: 'solo_rent', housingMonthly: 1400, homeTimeline: 'someday', transport: 'transit', food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs', spendingAwareness: 'occasional', debtAmount: 25000, debtBreakdown: 'student', debtPaymentPhase: 'minimum', savings: 8000, existingAccounts: 'none', riskProfile: 'moderate', shortTermGoal: 'none', financialLiteracy: 'basic', emergencyReady: 'card', moveIntent: false, futureCity: 'Austin, TX', hasPartner: false, partnerIncome: 0, kidsTimeline: 'none', wentToCollege: true, pursuingGradSchool: false, gradLevel: 'none', salaryConfirmed: true, salaryGrowthRate: 'steady', sideIncome: 0, employer401kMatch: 3, hasSigningBonus: false, hasRSUs: false, hasTuitionReimbursement: false, healthInsurance: 'employer', derivedRent: 1400, derivedTransportCost: 80, derivedGroceryCost: 470, derivedHobbyBudget: 125, derivedConvenienceCost: 65, derivedMonthlyExpenses: 2140, colMultiplier: 1.10 };

async function setup(tall = 5000) {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: tall, deviceScaleFactor: 2 });
  await page.setExtraHTTPHeaders({ 'x-screenshot-bypass': 'wealthwise-dev' });
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.url().includes('/api/auth/session')) {
      req.respond({ status: 200, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify(MOCK_SESSION) });
    } else { req.continue(); }
  });
  await page.goto(BASE_URL, { waitUntil: 'networkidle2' });
  await page.evaluate((u, p, uid) => {
    localStorage.setItem('wealthwise_users_v1', JSON.stringify([u]));
    localStorage.setItem('wealthwise_session_v1', JSON.stringify({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt }));
    localStorage.setItem('wealthwise_profile_v3_' + uid, JSON.stringify(p));
    localStorage.setItem('wealthwise_done_v3_' + uid, 'true');
  }, DEMO_USER, DEMO_PROFILE, DEMO_USER_ID);
  return { browser, page };
}

// Force all motion elements to their final visible state
async function revealAll(page) {
  await page.addStyleTag({ content: `
    *, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }
  ` });
  await page.evaluate(() => {
    document.querySelectorAll('[style]').forEach(el => {
      const s = el.style;
      if (s.opacity === '0') s.opacity = '1';
      if (s.transform?.includes('scaleY(0)')) s.transform = s.transform.replace('scaleY(0)', 'scaleY(1)');
      if (s.transform?.includes('scale(0)')) s.transform = s.transform.replace('scale(0)', 'scale(1)');
    });
    // Also expand shell
    const shell = document.querySelector('.v2-shell');
    if (shell) { shell.style.height = 'auto'; shell.style.overflow = 'visible'; shell.style.maxHeight = 'none'; }
  });
  await new Promise(r => setTimeout(r, 400));
}

async function captureEl(page, selector, outFile, pad = 12) {
  const info = await page.evaluate(sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }, selector);
  if (!info) { console.log('Not found:', selector); return; }
  console.log(`  ${selector}: x=${Math.round(info.x)} y=${Math.round(info.y)} ${Math.round(info.w)}×${Math.round(info.h)}`);
  await page.screenshot({
    path: outFile,
    clip: { x: Math.max(0, info.x - pad), y: Math.max(0, info.y - pad), width: info.w + pad*2, height: info.h + pad*2 },
  });
  console.log(`  ✅ ${outFile}`);
}

// ── Sankey ──
const { browser: b1, page: p1 } = await setup(5000);
await p1.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 4000));
await revealAll(p1);
await p1.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Cash Flow'))?.click());
await new Promise(r => setTimeout(r, 2500));
await revealAll(p1);
await captureEl(p1, '.v2-sankey', '../screenshots/final-sankey.png');
await b1.close();

// ── Timeline ──
const { browser: b2, page: p2 } = await setup(5000);
await p2.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 4000));
await revealAll(p2);
await p2.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Wealth'))?.click());
await new Promise(r => setTimeout(r, 2500));
await revealAll(p2);
await captureEl(p2, '.v2-timeline', '../screenshots/final-timeline.png');
await b2.close();

console.log('Done');
