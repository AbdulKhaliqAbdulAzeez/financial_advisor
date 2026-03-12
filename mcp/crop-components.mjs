import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const BASE_URL = 'http://localhost:3000';
const DEMO_USER_ID = 'mcp-screenshot-user';
const DEMO_USER = { id: DEMO_USER_ID, email: 'demo@wealthwise.ai', name: 'Demo User', createdAt: '2025-01-01T00:00:00.000Z', passwordHash: 'unused' };
const MOCK_SESSION = { user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null }, expires: '2099-12-31T23:59:59.999Z' };
const DEMO_PROFILE = { age: 24, retirementAge: 62, currentCity: 'Austin, TX', career: 'Software Engineer', salary: 85000, housing: 'solo_rent', housingMonthly: 1400, homeTimeline: 'someday', transport: 'transit', food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs', spendingAwareness: 'occasional', debtAmount: 25000, debtBreakdown: 'student', debtPaymentPhase: 'minimum', savings: 8000, existingAccounts: 'none', riskProfile: 'moderate', shortTermGoal: 'none', financialLiteracy: 'basic', emergencyReady: 'card', moveIntent: false, futureCity: 'Austin, TX', hasPartner: false, partnerIncome: 0, kidsTimeline: 'none', wentToCollege: true, pursuingGradSchool: false, gradLevel: 'none', salaryConfirmed: true, salaryGrowthRate: 'steady', sideIncome: 0, employer401kMatch: 3, hasSigningBonus: false, hasRSUs: false, hasTuitionReimbursement: false, healthInsurance: 'employer', derivedRent: 1400, derivedTransportCost: 80, derivedGroceryCost: 470, derivedHobbyBudget: 125, derivedConvenienceCost: 65, derivedMonthlyExpenses: 2140, colMultiplier: 1.10 };

async function setupPage() {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 });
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
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; } [data-motion], [class*="motion"] { opacity: 1 !important; transform: none !important; }' });
}

async function captureSelector(page, selector, outFile, pad = 16) {
  await page.evaluate(sel => document.querySelector(sel)?.scrollIntoView({ block: 'nearest', behavior: 'instant' }), selector);
  await new Promise(r => setTimeout(r, 600));
  const el = await page.$(selector);
  if (!el) { console.log('Not found:', selector); return false; }
  const box = await el.boundingBox();
  console.log(`  ${selector}: y=${Math.round(box.y)} h=${Math.round(box.h || box.height)}`);
  await page.screenshot({
    path: outFile,
    clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + pad*2, height: (box.h || box.height) + pad*2 },
  });
  console.log(`  ✅ ${outFile}`);
  return true;
}

const browser = await (async () => {
  // ── Sankey ──
  const { browser: b1, page: p1 } = await setupPage();
  await p1.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 3500));
  await disableMotion(p1);
  // expand shell so off-screen content is accessible
  await p1.evaluate(() => {
    const s = document.querySelector('.v2-shell');
    if (s) { s.style.height = 'auto'; s.style.overflow = 'visible'; s.style.maxHeight = 'none'; }
  });
  // click Cash Flow
  await p1.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Cash Flow'))?.click());
  await new Promise(r => setTimeout(r, 2000));
  await captureSelector(p1, '.v2-sankey', '../screenshots/final-sankey.png', 16);
  await b1.close();

  // ── Timeline ──
  const { browser: b2, page: p2 } = await setupPage();
  await p2.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 3500));
  await disableMotion(p2);
  await p2.evaluate(() => {
    const s = document.querySelector('.v2-shell');
    if (s) { s.style.height = 'auto'; s.style.overflow = 'visible'; s.style.maxHeight = 'none'; }
  });
  await p2.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Wealth'))?.click());
  await new Promise(r => setTimeout(r, 2000));
  await captureSelector(p2, '.v2-timeline', '../screenshots/final-timeline.png', 16);
  await b2.close();

  return null;
})();

console.log('Done');
