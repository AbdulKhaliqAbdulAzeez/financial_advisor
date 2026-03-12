import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const BASE_URL = 'http://localhost:3000';
const DEMO_USER_ID = 'mcp-screenshot-user';
const DEMO_USER = { id: DEMO_USER_ID, email: 'demo@wealthwise.ai', name: 'Demo User', createdAt: '2025-01-01T00:00:00.000Z', passwordHash: 'unused' };
const MOCK_SESSION = { user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null }, expires: '2099-12-31T23:59:59.999Z' };
const DEMO_PROFILE = { age: 24, retirementAge: 62, currentCity: 'Austin, TX', career: 'Software Engineer', salary: 85000, housing: 'solo_rent', housingMonthly: 1400, homeTimeline: 'someday', transport: 'transit', food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs', spendingAwareness: 'occasional', debtAmount: 25000, debtBreakdown: 'student', debtPaymentPhase: 'minimum', savings: 8000, existingAccounts: 'none', riskProfile: 'moderate', shortTermGoal: 'none', financialLiteracy: 'basic', emergencyReady: 'card', moveIntent: false, futureCity: 'Austin, TX', hasPartner: false, partnerIncome: 0, kidsTimeline: 'none', wentToCollege: true, pursuingGradSchool: false, gradLevel: 'none', salaryConfirmed: true, salaryGrowthRate: 'steady', sideIncome: 0, employer401kMatch: 3, hasSigningBonus: false, hasRSUs: false, hasTuitionReimbursement: false, healthInsurance: 'employer', derivedRent: 1400, derivedTransportCost: 80, derivedGroceryCost: 470, derivedHobbyBudget: 125, derivedConvenienceCost: 65, derivedMonthlyExpenses: 2140, colMultiplier: 1.10 };

async function setup(page) {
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
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

// ── Sankey ──
const p1 = await browser.newPage();
await setup(p1);
await p1.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 3500));
// navigate to cash flow section
await p1.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const cf = btns.find(b => b.textContent && b.textContent.includes('Cash Flow'));
  if (cf) cf.click();
});
await new Promise(r => setTimeout(r, 2000));
// get all class names with sankey
const sankeyClasses = await p1.evaluate(() =>
  Array.from(document.querySelectorAll('[class]'))
    .map(e => e.className)
    .filter(c => typeof c === 'string' && c.toLowerCase().includes('sankey'))
    .slice(0, 10)
);
console.log('Sankey classes:', sankeyClasses);
const sankeyEl = await p1.$('[class*="sankey"]');
if (sankeyEl) {
  const box = await sankeyEl.boundingBox();
  console.log('Sankey box:', box);
  await p1.screenshot({ path: '../screenshots/current-sankey.png', clip: { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: box.width + 16, height: box.height + 16 } });
  console.log('Sankey screenshot saved');
} else {
  await p1.screenshot({ path: '../screenshots/current-cashflow.png', fullPage: false });
  console.log('Saved full cashflow page instead');
}
await p1.close();

// ── Timeline ──
const p2 = await browser.newPage();
await setup(p2);
await p2.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 3500));
await p2.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const wp = btns.find(b => b.textContent && (b.textContent.includes('Wealth') || b.textContent.includes('Plan')));
  if (wp) wp.click();
});
await new Promise(r => setTimeout(r, 2000));
const timelineEl = await p2.$('[class*="timeline"]');
if (timelineEl) {
  const box = await timelineEl.boundingBox();
  console.log('Timeline box:', box);
  await p2.screenshot({ path: '../screenshots/current-timeline.png', clip: { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 32), width: box.width + 16, height: box.height + 64 } });
  console.log('Timeline screenshot saved');
} else {
  await p2.screenshot({ path: '../screenshots/current-wealthplan.png', fullPage: false });
  console.log('Saved full wealth plan page instead');
}
await p2.close();

await browser.close();
console.log('Done');
