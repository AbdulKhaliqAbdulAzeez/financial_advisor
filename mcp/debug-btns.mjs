import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 1400, height: 900 });
await p.setExtraHTTPHeaders({ 'x-screenshot-bypass': 'wealthwise-dev' });
await p.setRequestInterception(true);
p.on('request', r => {
  if (r.url().includes('/api/auth/session'))
    r.respond({ status: 200, contentType: 'application/json', headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify({ user: { id: 'u1', email: 't@t.com', name: 'Test' }, expires: '2099-01-01' }) });
  else r.continue();
});
await p.goto('http://localhost:3000', { waitUntil: 'networkidle2' });
await p.evaluate(() => {
  localStorage.setItem('wealthwise_users_v1', JSON.stringify([{ id: 'u1', email: 't@t.com', name: 'Test', createdAt: '2025-01-01', passwordHash: 'x' }]));
  localStorage.setItem('wealthwise_session_v1', JSON.stringify({ id: 'u1', email: 't@t.com', name: 'Test', createdAt: '2025-01-01' }));
  localStorage.setItem('wealthwise_profile_v3_u1', JSON.stringify({ age: 24, retirementAge: 62, currentCity: 'Austin, TX', career: 'Software Engineer', salary: 85000, housing: 'solo_rent', housingMonthly: 1400, food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs', transport: 'transit', debtAmount: 25000, debtBreakdown: 'student', debtPaymentPhase: 'minimum', savings: 8000, riskProfile: 'moderate', shortTermGoal: 'none', salaryGrowthRate: 'steady', sideIncome: 0, employer401kMatch: 3, kidsTimeline: 'first_5' }));
  localStorage.setItem('wealthwise_done_v3_u1', 'true');
});
await p.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 4000));
const btns = await p.evaluate(() => Array.from(document.querySelectorAll('button')).map(b => b.textContent?.trim()).filter(Boolean));
console.log('Buttons:', btns.join(' | '));

const cashFlowNav = btns.find(b => b.toLowerCase().includes('cash') || b.toLowerCase().includes('flow'));
console.log('Cash Flow btn:', cashFlowNav);

// Click cash flow
await p.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const b = btns.find(b => b.textContent?.toLowerCase().includes('cash') || b.textContent?.toLowerCase().includes('flow'));
  if (b) { console.log('Clicking:', b.textContent); b.click(); }
  else console.log('Not found cash flow btn');
});
await new Promise(r => setTimeout(r, 2000));

const elements = await p.evaluate(() => {
  return {
    sankey: !!document.querySelector('.v2-sankey'),
    timeline: !!document.querySelector('.v2-timeline'),
    allCards: Array.from(document.querySelectorAll('.v2-glass-card')).length,
  };
});
console.log('Elements:', elements);
await b.close();
