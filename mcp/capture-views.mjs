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

// Disable framer-motion animations so screenshot captures final state
async function disableAnimations(page) {
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
}

// Navigate to dashboard, click a nav section, capture viewport
async function captureSection(sectionText, outFile, extraWait = 2000) {
  const { browser, page } = await setupPage();
  await page.goto(BASE_URL + '/dashboard', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 3500));
  await disableAnimations(page);

  // Click section nav button
  const clicked = await page.evaluate((text) => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find(b => b.textContent?.trim().includes(text));
    if (btn) { btn.click(); return true; }
    // Log available buttons for debugging
    return btns.map(b => b.textContent?.trim()).join(' | ');
  }, sectionText);
  console.log(`  Nav click result for "${sectionText}":`, clicked);

  await new Promise(r => setTimeout(r, extraWait));

  // Expand shell and capture full page
  await page.evaluate(() => {
    const s = document.querySelector('.v2-shell');
    if (s) { s.style.height = 'auto'; s.style.overflow = 'visible'; s.style.maxHeight = 'none'; }
  });
  await new Promise(r => setTimeout(r, 500));

  await page.screenshot({ path: outFile, fullPage: true });
  console.log(`✅ ${outFile}`);
  await browser.close();
}

// Run both
await captureSection('Cash Flow', '../screenshots/fixed-cashflow-view.png');
await captureSection('Wealth', '../screenshots/fixed-wealthplan-view.png');
console.log('Done');
