import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');
const DEMO_USER_ID = 'mcp-screenshot-user';
const DEMO_USER = { id: DEMO_USER_ID, email: 'demo@wealthwise.ai', name: 'Abdul Khaliq Abdul-Aziz', createdAt: '2025-01-01T00:00:00.000Z', passwordHash: 'unused' };
const MOCK_SESSION = { user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null }, expires: '2099-12-31T23:59:59.999Z' };
const DEMO_PROFILE = { age: 22, retirementAge: 65, currentCity: 'Jersey City, NJ', career: 'Network Engineer', salary: 102000, housing: 'solo_rent', housingMonthly: 2800, homeTimeline: 'someday', transport: 'transit', food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs', spendingAwareness: 'occasional', debtAmount: 38000, debtBreakdown: 'student', debtPaymentPhase: 'aggressive', savings: 2500, existingAccounts: 'none', riskProfile: 'moderate', shortTermGoal: 'none', financialLiteracy: 'basic', emergencyReady: 'card', moveIntent: false, futureCity: 'Jersey City, NJ', hasPartner: false, partnerIncome: 0, kidsTimeline: 'first_5', wentToCollege: true, salaryConfirmed: true, salaryGrowthRate: 'steady', sideIncome: 0, employer401kMatch: 3, healthInsurance: 'employer', derivedRent: 2800, derivedTransportCost: 900, derivedGroceryCost: 880, derivedHobbyBudget: 125, derivedConvenienceCost: 300, derivedMonthlyExpenses: 5950, colMultiplier: 1.25 };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const p = await browser.newPage();
await p.setViewport({ width: 1400, height: 5000, deviceScaleFactor: 2 });
await p.setExtraHTTPHeaders({ 'x-screenshot-bypass': 'wealthwise-dev' });
await p.setRequestInterception(true);
p.on('request', r => { if (r.url().includes('/api/auth/session')) r.respond({ status: 200, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify(MOCK_SESSION) }); else r.continue(); });
await p.goto('http://localhost:3000', { waitUntil: 'networkidle2' });
await p.evaluate((u, pr, uid) => {
  localStorage.setItem('wealthwise_users_v1', JSON.stringify([u]));
  localStorage.setItem('wealthwise_session_v1', JSON.stringify({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt }));
  localStorage.setItem('wealthwise_profile_v3_' + uid, JSON.stringify(pr));
  localStorage.setItem('wealthwise_done_v3_' + uid, 'true');
}, DEMO_USER, DEMO_PROFILE, DEMO_USER_ID);
await p.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 5000));
await p.addStyleTag({ content: '*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }' });
// Profile bar
const barInfo = await p.evaluate(() => { const el = document.querySelector('.v2-profile-bar'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
console.log('Profile bar:', barInfo);
if (barInfo) { await p.screenshot({ path: new URL('../screenshots/final-profile-bar.png', import.meta.url).pathname, clip: { x: barInfo.x, y: barInfo.y, width: barInfo.w, height: barInfo.h + 4 } }); console.log('✅ final-profile-bar.png'); }
// Also get Sankey for high-expense profile
await p.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Cash Flow'))?.click());
await new Promise(r => setTimeout(r, 2000));
await p.evaluate(() => { document.querySelectorAll('[style]').forEach(el => { if (el.style.opacity === '0') el.style.opacity = '1'; }); const shell = document.querySelector('.v2-shell'); if (shell) { shell.style.height = 'auto'; shell.style.overflow = 'visible'; shell.style.maxHeight = 'none'; } });
await new Promise(r => setTimeout(r, 500));
const sankeyInfo = await p.evaluate(() => { const el = document.querySelector('.v2-sankey'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
console.log('Sankey (high-expense):', sankeyInfo);
if (sankeyInfo) { await p.screenshot({ path: new URL('../screenshots/final-sankey-highexp.png', import.meta.url).pathname, clip: { x: sankeyInfo.x, y: sankeyInfo.y, width: sankeyInfo.w, height: sankeyInfo.h } }); console.log('✅ final-sankey-highexp.png'); }
await browser.close();
