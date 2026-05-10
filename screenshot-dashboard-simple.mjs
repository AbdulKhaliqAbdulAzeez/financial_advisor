import puppeteer from 'puppeteer';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Simple hash function matching the AuthContext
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
  
  try {
    console.log('Step 1: Navigate to home page to set localStorage...');
    await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
    
    // Pre-create a user in localStorage before any navigation
    const email = 'test@test.com';
    const password = 'password123';
    const name = 'Test User';
    const userId = 'u-test-fixed-id';
    const passwordHash = simpleHash(password + email);
    
    console.log('Step 2: Setting up user in localStorage...');
    await page.evaluate((userId, email, name, passwordHash) => {
      const user = {
        id: userId,
        email: email,
        name: name,
        createdAt: new Date().toISOString(),
        passwordHash: passwordHash
      };
      
      const { passwordHash: _, ...sessionUser } = user;
      
      // Save user
      localStorage.setItem('wealthwise_users_v1', JSON.stringify([user]));
      
      // Save session
      localStorage.setItem('wealthwise_session_v1', JSON.stringify(sessionUser));
      
      // Create minimal profile
      const profile = {
        age: 28,
        retirementAge: 65,
        currentCity: 'New York, NY',
        moveIntent: false,
        futureCity: '',
        hasPartner: false,
        salary: 85000,
        savings: 15000,
        debtAmount: 25000,
        career: 'Software Engineer',
        housing: 'solo_rent',
        housingMonthly: 2000
      };
      
      localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
      localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
      
      return 'OK';
    }, userId, email, name, passwordHash);
    
    console.log('Step 3: LocalStorage set, now navigating to dashboard...');
    
    // Now try to go to dashboard
    await page.goto('http://localhost:3000/dashboard', { 
      waitUntil: 'domcontentloaded',
      timeout: 10000 
    }).catch(e => console.log('Dashboard nav error:', e.message));
    
    // Wait for any redirects to settle
    await sleep(3000);
    
    const url = page.url();
    console.log('Current URL:', url);
    
    // Take screenshot regardless of where we ended up
    console.log('Taking screenshot...');
    await page.screenshot({
      path: '/home/kepler/Documents/Spring2026/IS219/financial_advisorV2/screenshots/dashboard-layout-review.png',
      fullPage: true
    });
    
    console.log('Screenshot saved!');
    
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
