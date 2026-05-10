import puppeteer from 'puppeteer';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  try {
    console.log('Navigating to login page...');
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2', timeout: 15000 });
    
    // Wait for the page to load
    await sleep(2000);
    
    // Check if we need to switch to register tab
    console.log('Switching to register tab...');
    const tabs = await page.$$('.v2-auth__tab');
    if (tabs.length >= 2) {
      console.log('Found tabs, clicking second one (Create Account)');
      await tabs[1].click();
      await sleep(1000);
    }
    
    // Fill in registration form
    console.log('Filling registration form...');
    const timestamp = Date.now();
    const email = `test${timestamp}@test.com`;
    const password = 'password123';
    const name = 'Test User';
    
    // Wait for and fill name field (only visible in register mode)
    try {
      await page.waitForSelector('#auth-name', { timeout: 2000 });
      await page.type('#auth-name', name, { delay: 50 });
    } catch (e) {
      console.log('Name field not found, might already be on login');
    }
    
    await page.type('#auth-email', email, { delay: 50 });
    await page.type('#auth-password', password, { delay: 50 });
    
    console.log('Submitting registration...');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 20000 }).catch(e => {
        console.log('Navigation after registration:', e.message);
      }),
      page.click('button[type="submit"]')
    ]);
    
    await sleep(2000);
    
    let currentUrl = page.url();
    console.log('After registration, URL:', currentUrl);
    
    // If we're on intake, we need to complete it or skip to dashboard
    if (currentUrl.includes('/intake')) {
      console.log('On intake page, navigating directly to dashboard...');
      // Try to navigate directly to dashboard
      await page.goto('http://localhost:3000/dashboard', { 
        waitUntil: 'domcontentloaded',
        timeout: 15000 
      }).catch(e => {
        console.log('Dashboard navigation error:', e.message);
      });
      
      await sleep(3000);
      currentUrl = page.url();
      console.log('After dashboard navigation, URL:', currentUrl);
    }
    
    // If still not on dashboard, try one more time
    if (!currentUrl.includes('/dashboard')) {
      console.log('Still not on dashboard, trying again...');
      await page.goto('http://localhost:3000/dashboard', { 
        waitUntil: 'domcontentloaded',
        timeout: 15000 
      }).catch(e => {
        console.log('Second dashboard navigation error:', e.message);
      });
      
      await sleep(3000);
      currentUrl = page.url();
    }
    
    console.log('Final URL:', currentUrl);
    
    console.log('Taking full-page screenshot...');
    await page.screenshot({
      path: '/home/kepler/Documents/Spring2026/IS219/financial_advisorV2/screenshots/dashboard-layout-review.png',
      fullPage: true
    });
    
    console.log('Screenshot saved successfully!');
    
  } catch (error) {
    console.error('Error during automation:', error.message);
    
    // Take a screenshot of where we are for debugging
    try {
      console.log('Taking error screenshot...');
      await page.screenshot({
        path: '/home/kepler/Documents/Spring2026/IS219/financial_advisorV2/screenshots/error-state.png',
        fullPage: true
      });
      console.log('Current URL:', page.url());
    } catch (e) {
      console.error('Could not take error screenshot:', e.message);
    }
  } finally {
    await browser.close();
  }
})();
