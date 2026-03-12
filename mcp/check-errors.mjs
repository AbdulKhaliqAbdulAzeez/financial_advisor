import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const DEMO_USER_ID = 'mcp-screenshot-user';
const DEMO_USER = { id: DEMO_USER_ID, email: 'demo@wealthwise.ai', name: 'Demo User', createdAt: '2025-01-01T00:00:00.000Z', passwordHash: 'unused' };
const MOCK_SESSION = { user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null }, expires: '2099-12-31T23:59:59.999Z' };
const DEMO_PROFILE = { age: 24, retirementAge: 62, currentCity: 'Austin, TX', career: 'Software Engineer', salary: 85000, housing: 'solo_rent', housingMonthly: 1400, homeTimeline: 'someday', transport: 'transit', food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs', spendingAwareness: 'occasional', debtAmount: 25000, debtBreakdown: 'student', debtPaymentPhase: 'minimum', savings: 8000, existingAccounts: 'none', riskProfile: 'moderate', shortTermGoal: 'none', financialLiteracy: 'basic', emergencyReady: 'card', moveIntent: false, futureCity: 'Austin, TX', hasPartner: false, partnerIncome: 0, kidsTimeline: 'first_5', wentToCollege: true, pursuingGradSchool: false, gradLevel: 'none', salaryConfirmed: true, salaryGrowthRate: 'steady', sideIncome: 0, employer401kMatch: 3, hasSigningBonus: false, hasRSUs: false, hasTuitionReimbursement: false, healthInsurance: 'employer', derivedRent: 1400, derivedTransportCost: 80, derivedGroceryCost: 470, derivedHobbyBudget: 125, derivedConvenienceCost: 65, derivedMonthlyExpenses: 2140, colMultiplier: 1.10 };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 5000, deviceScaleFactor: 2 });
await page.setExtraHTTPHeaders({ 'x-screenshot-bypass': 'wealthwise-dev' });
await page.setRequestInterception(true);
page.on('request', req => {
  if (req.url().includes('/api/auth/session')) {
    req.respond({ status: 200, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify(MOCK_SESSION) });
  } else { req.continue(); }
});

// Capture all console errors
const errors = [];
page.on('console', msg => {
  if (msg.type() === 'error') errors.push(msg.text());
});
page.on('pageerror', err => errors.push('PAGE ERROR: ' + err.message));

await page.goto('http://localhost:3000', { waitUntil: 'networkidle2' });
await page.evaluate((u, p, uid) => {
  localStorage.setItem('wealthwise_users_v1', JSON.stringify([u]));
  localStorage.setItem('wealthwise_session_v1', JSON.stringify({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt }));
  localStorage.setItem('wealthwise_profile_v3_' + uid, JSON.stringify(p));
  localStorage.setItem('wealthwise_done_v3_' + uid, 'true');
}, DEMO_USER, DEMO_PROFILE, DEMO_USER_ID);

await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 5000));

const btns = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map(b => b.textContent?.trim()).filter(Boolean));
console.log('Buttons found:', btns.length, '→', btns.slice(0, 10).join(' | '));
console.log('Cards:', await page.evaluate(() => document.querySelectorAll('.v2-glass-card').length));
console.log('Errors:', errors.length > 0 ? errors : 'none');

// Click Cash Flow if found
const cfBtn = btns.find(b => b.toLowerCase().includes('cash'));
if (cfBtn) {
  await page.evaluate((text) => {
    Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === text)?.click();
  }, cfBtn);
  await new Promise(r => setTimeout(r, 2000));
  console.log('Sankey found:', await page.evaluate(() => !!document.querySelector('.v2-sankey')));
  console.log('New errors after nav:', errors.slice(-5));
} else {
  console.log('No Cash Flow button found');
}

// Take a screenshot to see what's visible
await page.addStyleTag({ content: '*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }' });
await page.evaluate(() => {
  document.querySelectorAll('[style]').forEach(el => {
    if (el.style.opacity === '0') el.style.opacity = '1';
    if (el.style.transform?.includes('scaleY(0)')) el.style.transform = el.style.transform.replace('scaleY(0)', 'scaleY(1)');
  });
  const shell = document.querySelector('.v2-shell');
  if (shell) { shell.style.height = 'auto'; shell.style.overflow = 'visible'; shell.style.maxHeight = 'none'; }
});
await new Promise(r => setTimeout(r, 500));
await page.screenshot({ path: '../screenshots/check-state.png', fullPage: false });
console.log('Screenshot saved');

await browser.close();
