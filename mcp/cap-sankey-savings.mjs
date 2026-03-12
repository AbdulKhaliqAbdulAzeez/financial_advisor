import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const DEMO_USER_ID = 'mcp-savings-test';
const DEMO_USER = { id: DEMO_USER_ID, email: 'test@wealthwise.ai', name: 'Test User', createdAt: '2025-01-01T00:00:00.000Z', passwordHash: 'unused' };
const MOCK_SESSION = { user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null }, expires: '2099-12-31T23:59:59.999Z' };

// Profile with a clear positive surplus (~14% savings rate)
// Salary $75k, modest expenses → net ~$4,375/mo, expenses ~$3,750/mo, surplus ~$625/mo (14.3%)
const DEMO_PROFILE = {
    age: 28, retirementAge: 65, currentCity: 'Austin, TX',
    career: 'Software Developer', salary: 75000,
    housing: 'solo_rent', housingMonthly: 1600, homeTimeline: 'someday',
    transport: 'car_own', food: 'mix', hobbies: 'fitness',
    conveniences: 'basic_subs', spendingAwareness: 'tracking',
    debtAmount: 0, debtBreakdown: 'none', debtPaymentPhase: 'none',
    savings: 5000, existingAccounts: 'checking', riskProfile: 'moderate',
    shortTermGoal: 'emergency', financialLiteracy: 'basic',
    emergencyReady: 'partial', moveIntent: false, futureCity: 'Austin, TX',
    hasPartner: false, partnerIncome: 0, kidsTimeline: 'none',
    wentToCollege: true, salaryConfirmed: true, salaryGrowthRate: 'steady',
    sideIncome: 0, employer401kMatch: 3, healthInsurance: 'employer',
    derivedRent: 1600, derivedTransportCost: 500,
    derivedGroceryCost: 600, derivedHobbyBudget: 150,
    derivedConvenienceCost: 200, derivedMonthlyExpenses: 3050,
    colMultiplier: 1.05,
};

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const p = await browser.newPage();
await p.setViewport({ width: 1400, height: 5000, deviceScaleFactor: 2 });
await p.setExtraHTTPHeaders({ 'x-screenshot-bypass': 'wealthwise-dev' });
await p.setRequestInterception(true);
p.on('request', r => {
    if (r.url().includes('/api/auth/session'))
        r.respond({ status: 200, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify(MOCK_SESSION) });
    else r.continue();
});

await p.goto('http://localhost:3000', { waitUntil: 'networkidle2' });
await p.evaluate((u, pr, uid) => {
    localStorage.setItem('wealthwise_users_v1', JSON.stringify([u]));
    localStorage.setItem('wealthwise_session_v1', JSON.stringify({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt }));
    localStorage.setItem('wealthwise_profile_v3_' + uid, JSON.stringify(pr));
    localStorage.setItem('wealthwise_done_v3_' + uid, 'true');
}, DEMO_USER, DEMO_PROFILE, DEMO_USER_ID);

await p.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 4000));
await p.addStyleTag({ content: '*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }' });

// Navigate to Cash Flow tab
await p.evaluate(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Cash Flow'))?.click());
await new Promise(r => setTimeout(r, 2000));

const sankeyInfo = await p.evaluate(() => {
    const el = document.querySelector('.v2-sankey');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
});
console.log('Sankey bounds:', sankeyInfo);
if (sankeyInfo) {
    await p.screenshot({
        path: new URL('../screenshots/sankey-savings-test.png', import.meta.url).pathname,
        clip: { x: sankeyInfo.x, y: sankeyInfo.y, width: sankeyInfo.w, height: sankeyInfo.h }
    });
    console.log('✅ sankey-savings-test.png');
}
await browser.close();
