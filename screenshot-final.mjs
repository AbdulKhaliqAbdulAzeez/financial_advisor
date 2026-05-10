import puppeteer from 'puppeteer';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString(36);
}

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  // Enable request interception to see what's happening
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (request.url().includes('/api/auth')) {
      console.log('Auth API call:', request.url());
    }
    request.continue();
  });
  
  try {
    // First, create a user account via localStorage
    console.log('Creating user account in localStorage...');
    await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
    
    const email = 'test@test.com';
    const password = 'password123';
    const userId = 'u-test-123';
    
    await page.evaluate((userId, email, password) => {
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
        name: 'Test User',
        createdAt: new Date().toISOString(),
        passwordHash: passwordHash
      };
      
      localStorage.setItem('wealthwise_users_v1', JSON.stringify([user]));
      
      // Also create a complete profile
      const profile = {
        age: 28, retirementAge: 65, currentCity: 'New York, NY', moveIntent: false,
        futureCity: '', hasPartner: false, relationshipStatus: 'single',
        financeMergeLevel: 'separate', marriageTimeline: 'none', partnerIncome: 0,
        partnerIncomeConfidence: 'estimated', partnerDebtMonthly: 0, kidsTimeline: 'none',
        dependentsCount: 0, childcareMonthly: 0, firstChildTimeline: 'none',
        familySupportMonthly: 0, wentToCollege: true, pursuingGradSchool: false,
        gradLevel: 'none', career: 'Software Engineer', salary: 85000,
        salaryConfirmed: true, salaryGrowthRate: 'steady', sideIncome: 0,
        employer401kMatch: 3, hasSigningBonus: false, hasRSUs: false,
        hasTuitionReimbursement: false, healthInsurance: 'employer',
        commuteMonthly: 150, layoffRiskPerception: 'moderate',
        industryVolatility: 'moderate', unemploymentBufferMonths: 3,
        sideIncomeStability: 'variable', vestingScheduleYears: 0,
        healthInsurancePremium: 200, housing: 'solo_rent', homeTarget: 0,
        homeTimeline: 'someday', housingMonthly: 2000, utilitiesMonthly: 150,
        internetMonthly: 60, parkingMonthly: 0, housingMoveRisk: 'low',
        transport: 'transit', transportMode: 'transit', carPaymentMonthly: 0,
        carInsuranceMonthly: 0, fuelMonthly: 0, maintenanceMonthly: 0,
        vehicleReplacementCycleYears: 6, leaseTermMonths: 0, leaseMileageCap: 0,
        food: 'mix', hobbies: 'everything', conveniences: 'basic_subs',
        spendingAwareness: 'occasional', budgetingStyle: 'loose',
        eatOutMealsPerWeek: 4, subscriptionMonthly: 50, impulseSpendFrequency: 'rare',
        annualIrregularCosts: 1000, debtAmount: 25000, debtBreakdown: 'student',
        debtPaymentPhase: 'minimum', debtAccounts: [], savings: 15000,
        existingAccounts: '401k', riskProfile: 'moderate',
        taxStrategyPreference: 'unsure', liquidityPreference: 'balanced',
        autoInvestBehavior: 'not_yet', shortTermGoal: 'travel',
        shortTermGoalAmount: 5000, retirementAgeConfidence: 'flexible',
        downPaymentTarget: 0, emergencyFundMonths: 3, liquidCash: 5000,
        financialLiteracy: 'basic', emergencyReady: 'cash'
      };
      
      localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
      localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
      
    }, userId, email, password);
    
    console.log('User created. Now logging in...');
    
    // Navigate to login page
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
    await sleep(1000);
    
    // Fill in login form
    await page.waitForSelector('#auth-email');
    await page.type('#auth-email', email);
    await page.type('#auth-password', password);
    
    console.log('Submitting login form...');
    
    // Click submit and wait
    await page.click('button[type="submit"]');
    await sleep(3000);
    
    const afterLoginUrl = page.url();
    console.log('After login URL:', afterLoginUrl);
    
    // If we're on intake, try to go to dashboard
    if (afterLoginUrl.includes('/intake') || afterLoginUrl.includes('/login')) {
      console.log('Navigating to dashboard...');
      await page.goto('http://localhost:3000/dashboard', { 
        waitUntil: 'domcontentloaded',
        timeout: 10000 
      }).catch(e => console.log('Nav error:', e.message));
      await sleep(3000);
    }
    
    const finalUrl = page.url();
    console.log('Final URL:', finalUrl);
    
    // Take screenshot
    await page.screenshot({
      path: '/home/kepler/Documents/Spring2026/IS219/financial_advisorV2/screenshots/dashboard-layout-review.png',
      fullPage: true
    });
    
    console.log('Screenshot saved to dashboard-layout-review.png');
    
  } catch (error) {
    console.error('Error:', error.message);
    await page.screenshot({
      path: '/home/kepler/Documents/Spring2026/IS219/financial_advisorV2/screenshots/error-state.png',
      fullPage: true
    });
  } finally {
    await browser.close();
  }
})();
