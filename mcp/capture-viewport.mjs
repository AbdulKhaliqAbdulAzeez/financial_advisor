import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const BASE_URL = 'http://localhost:3000';
const DEMO_USER_ID = 'mcp-screenshot-user';
const DEMO_USER = { id: DEMO_USER_ID, email: 'demo@wealthwise.ai', name: 'Demo User', createdAt: '2025-01-01T00:00:00.000Z', passwordHash: 'unused' };
const MOCK_SESSION = { user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null }, expires: '2099-12-31T23:59:59.999Z' };
const DEMO_PROFILE = { age: 24, retirementAge: 62, currentCity: 'Austin, TX', career: 'Software Engineer', salary: 85000, housing: 'solo_rent', housingMonthly: 1400, homeTimeline: 'someday', transport: 'transit', food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs', spendingAwareness: 'occasional', debtAmount: 25000, debtBreakdown: 'student', debtPaymentPhase: 'minimum', savings: 8000, existingAccounts: 'none', riskProfile: 'moderate', shortTermGoal: 'none', financialLiteracy: 'basic', emergencyReady: 'card', moveIntent: false, futureCity: 'Austin, TX', hasPartner: false, partnerIncome: 0, kidsTimeline: 'none', wentToCollege: true, pursuingGradSchool: false, gradLevel: 'none', salaryConfirmed: true, salaryGrowthRate: 'steady', sideIncome: 0, employer401kMatch: 3, hasSigningBonus: false, hasRSUs: false, hasTuitionReimbursement: false, healthInsurance: 'employer', derivedRent: 1400, derivedTransportCost: 80, derivedGroceryCost: 470, derivedHobbyBudget: 125, derivedConvenienceCost: 65, derivedMonthlyExpenses: 2140, colMultiplier: 1.10 };

async function setupPage(tall = false) {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  // Taller viewport to capture more content
  await page.setViewport({ width: 1400, height: tall ? 2400 : 900, deviceScaleFactor: 2 });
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

async function disableMotion(page) {
  await page.addStyleTag({ content: `
    *, *::before, *::after { transition: none !important; animation-duration: 0s !important; }
    /* Force framer-motion elements to their final state */
    [style*="opacity: 0"] { opacity: 1 !important; }
    [style*="transform: scaleY(0)"] { transform: scaleY(1) !important; }
    [style*="scaleY(0)"] { transform: scaleY(1) !important; }
  ` });
}

// Capture Cash Flow: use a very tall viewport so the whole section is visible
const { browser: b1, page: p1 } = await setupPage(true);
await p1.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 4000));
await disableMotion(p1);

// Expand shell
await p1.evaluate(() => {
  const s = document.querySelector('.v2-shell');
  if (s) { s.style.height = 'auto'; s.style.overflow = 'visible'; s.style.maxHeight = 'none'; }
});

// Click Cash Flow nav
await p1.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Cash Flow'))?.click());
await new Promise(r => setTimeout(r, 2500));

// Force all SVG path elements to be visible (bypass motion opacity 0)
await p1.evaluate(() => {
  document.querySelectorAll('path, rect, line, circle').forEach(el => {
    el.style.opacity = '1';
    el.style.transform = el.style.transform?.includes('scaleY(0)') ? 'scaleY(1)' : (el.style.transform || '');
  });
});
await new Promise(r => setTimeout(r, 500));

// Get the Sankey element position
const sankeyInfo = await p1.evaluate(() => {
  const el = document.querySelector('.v2-sankey');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height, scrollY: window.scrollY };
});
console.log('Sankey info:', sankeyInfo);

// Scroll the shell so Sankey is in view
await p1.evaluate(() => {
  const sankey = document.querySelector('.v2-sankey');
  const shell = document.querySelector('.v2-shell');
  if (sankey && shell) {
    sankey.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
});
await new Promise(r => setTimeout(r, 800));

const sankeyInfo2 = await p1.evaluate(() => {
  const el = document.querySelector('.v2-sankey');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
});
console.log('Sankey after scroll:', sankeyInfo2);

// Screenshot using viewport-relative clip
if (sankeyInfo2) {
  const pad = 0;
  await p1.screenshot({
    path: '../screenshots/final-sankey.png',
    clip: {
      x: Math.max(0, sankeyInfo2.left - pad),
      y: Math.max(0, sankeyInfo2.top - pad),
      width: sankeyInfo2.width + pad * 2,
      height: Math.min(sankeyInfo2.height + pad * 2, 2400),
    },
  });
  console.log('✅ final-sankey.png');
}
await b1.close();

// ── Timeline ──
const { browser: b2, page: p2 } = await setupPage(true);
await p2.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 4000));
await disableMotion(p2);
await p2.evaluate(() => {
  const s = document.querySelector('.v2-shell');
  if (s) { s.style.height = 'auto'; s.style.overflow = 'visible'; s.style.maxHeight = 'none'; }
});
await p2.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Wealth'))?.click());
await new Promise(r => setTimeout(r, 2500));

await p2.evaluate(() => {
  document.querySelectorAll('path, rect, line, circle').forEach(el => { el.style.opacity = '1'; });
  // make timeline dots visible
  document.querySelectorAll('.v2-timeline__dot').forEach(el => { el.style.opacity = '1'; el.style.transform = 'scale(1)'; });
  document.querySelectorAll('.v2-timeline__label-group, .v2-timeline__label-group--above').forEach(el => { el.style.opacity = '1'; el.style.transform = 'none'; });
});

await p2.evaluate(() => {
  const el = document.querySelector('.v2-timeline');
  if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
});
await new Promise(r => setTimeout(r, 600));

const timelineInfo = await p2.evaluate(() => {
  const el = document.querySelector('.v2-timeline');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
});
console.log('Timeline info:', timelineInfo);
if (timelineInfo) {
  await p2.screenshot({
    path: '../screenshots/final-timeline.png',
    clip: {
      x: Math.max(0, timelineInfo.left),
      y: Math.max(0, timelineInfo.top),
      width: timelineInfo.width,
      height: timelineInfo.height,
    },
  });
  console.log('✅ final-timeline.png');
}
await b2.close();
console.log('Done');
