#!/usr/bin/env node
/**
 * Capture dashboard screenshot with proper auth setup
 */
import puppeteer from 'puppeteer';

function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString(36);
}

const BASE = 'http://localhost:3000';
const userId = 'u-demo-user-123';
const email = 'demo@demo.com';
const password = 'demo123';

const PROFILE = {
  age: 28,
  retirementAge: 65,
  currentCity: 'Austin, TX',
  moveIntent: false,
  futureCity: '',
  hasPartner: false,
  relationshipStatus: 'single',
  financeMergeLevel: 'separate',
  marriageTimeline: 'none',
  partnerIncome: 0,
  partnerIncomeConfidence: 'estimated',
  partnerDebtMonthly: 0,
  kidsTimeline: 'none',
  dependentsCount: 0,
  childcareMonthly: 0,
  firstChildTimeline: 'none',
  familySupportMonthly: 0,
  wentToCollege: true,
  pursuingGradSchool: false,
  gradLevel: 'none',
  career: 'Software Engineer',
  salary: 85000,
  salaryConfirmed: true,
  salaryGrowthRate: 'steady',
  sideIncome: 0,
  employer401kMatch: 3,
  hasSigningBonus: false,
  hasRSUs: false,
  hasTuitionReimbursement: false,
  healthInsurance: 'employer',
  commuteMonthly: 150,
  layoffRiskPerception: 'moderate',
  industryVolatility: 'moderate',
  unemploymentBufferMonths: 3,
  sideIncomeStability: 'variable',
  vestingScheduleYears: 0,
  healthInsurancePremium: 200,
  housing: 'solo_rent',
  homeTarget: 0,
  homeTimeline: 'someday',
  housingMonthly: 2000,
  utilitiesMonthly: 150,
  internetMonthly: 60,
  parkingMonthly: 0,
  housingMoveRisk: 'low',
  transport: 'transit',
  transportMode: 'transit',
  carPaymentMonthly: 0,
  carInsuranceMonthly: 0,
  fuelMonthly: 0,
  maintenanceMonthly: 0,
  vehicleReplacementCycleYears: 6,
  leaseTermMonths: 0,
  leaseMileageCap: 0,
  food: 'mix',
  hobbies: 'everything',
  conveniences: 'basic_subs',
  spendingAwareness: 'occasional',
  budgetingStyle: 'loose',
  eatOutMealsPerWeek: 4,
  subscriptionMonthly: 50,
  impulseSpendFrequency: 'rare',
  annualIrregularCosts: 1000,
  debtAmount: 25000,
  debtBreakdown: 'student',
  debtPaymentPhase: 'minimum',
  debtAccounts: [],
  savings: 15000,
  existingAccounts: '401k',
  riskProfile: 'moderate',
  taxStrategyPreference: 'unsure',
  liquidityPreference: 'balanced',
  autoInvestBehavior: 'not_yet',
  shortTermGoal: 'travel',
  shortTermGoalAmount: 5000,
  retirementAgeConfidence: 'flexible',
  downPaymentTarget: 0,
  emergencyFundMonths: 3,
  liquidCash: 5000,
  financialLiteracy: 'basic',
  emergencyReady: 'cash',
};

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

console.log('Navigating to app...');
await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 15000 });

console.log('Setting up localStorage...');
await page.evaluate((userId, email, password, profile) => {
  function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return hash.toString(36);
  }
  
  const passwordHash = simpleHash(password + email);
  const user = {
    id: userId,
    email: email,
    name: 'Demo User',
    createdAt: new Date().toISOString(),
    passwordHash: passwordHash
  };
  
  const { passwordHash: _, ...sessionUser } = user;
  
  // Set up user and session
  localStorage.setItem('wealthwise_users_v1', JSON.stringify([user]));
  localStorage.setItem('wealthwise_session_v1', JSON.stringify(sessionUser));
  
  // Set up profile
  localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
  localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
  
  console.log('LocalStorage configured');
}, userId, email, password, PROFILE);

console.log('Navigating to dashboard...');
await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(e => {
  console.log('Dashboard navigation issue:', e.message);
});

// Wait for content to load
await new Promise(r => setTimeout(r, 5000));

const finalUrl = page.url();
console.log('Final URL:', finalUrl);

console.log('Taking screenshot...');
await page.screenshot({ 
  path: './screenshots/dashboard-layout-review.png', 
  fullPage: true 
});

console.log('✅ Screenshot saved to screenshots/dashboard-layout-review.png');

await browser.close();
