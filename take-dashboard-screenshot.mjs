import puppeteer from 'puppeteer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function takeScreenshot() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    // Enable request interception to block unwanted redirects
    await page.setRequestInterception(true);
    
    let allowNavigation = true;
    page.on('request', request => {
      const url = request.url();
      
      // Block navigation away from dashboard once we're there
      if (!allowNavigation && url.includes('localhost:3000') && !url.includes('/dashboard')) {
        console.log('Blocking redirect to:', url);
        request.abort();
      } else {
        request.continue();
      }
    });

    // Listen to console messages for debugging
    page.on('console', msg => {
      const text = msg.text();
      if (!text.includes('Performance') && !text.includes('DevTools') && !text.includes('[HMR]') && !text.includes('[Fast Refresh]')) {
        console.log('PAGE LOG:', text);
      }
    });

    console.log('Setting up authentication and profile in localStorage...');
    
    // Navigate to login page first (not home, since home redirects)
    await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
    await sleep(1000);
    
    // Set up a complete user session and profile
    await page.evaluate(() => {
      // Create a test user
      const testUser = {
        id: 'test-user-dashboard-123',
        email: 'dashboard@test.com',
        name: 'Dashboard Test User',
        createdAt: new Date().toISOString(),
        passwordHash: '12345'
      };
      
      // Store user in users list
      localStorage.setItem('wealthwise_users_v1', JSON.stringify([testUser]));
      
      // Store active session (without passwordHash)
      const sessionUser = {
        id: testUser.id,
        email: testUser.email,
        name: testUser.name,
        createdAt: testUser.createdAt
      };
      localStorage.setItem('wealthwise_session_v1', JSON.stringify(sessionUser));
      
      // Create a complete profile
      const mockProfile = {
        userId: testUser.id,
        age: 32,
        income: 85000,
        savings: 35000,
        debt: 15000,
        monthlyExpenses: 3500,
        retirementAge: 65,
        currentRetirementSavings: 25000,
        goals: ['retirement', 'house', 'education'],
        riskTolerance: 'moderate',
        hasEmergencyFund: true,
        dependents: 1,
        employmentStatus: 'full-time',
        housingStatus: 'rent',
        monthlyIncome: 7083,
        monthlyDebtPayment: 500,
        targetRetirementIncome: 60000
      };
      
      // Store profile with CORRECT key format (v3)
      localStorage.setItem(`wealthwise_profile_v3_${testUser.id}`, JSON.stringify(mockProfile));
      // Also set the "done" flag
      localStorage.setItem(`wealthwise_done_v3_${testUser.id}`, 'true');
      
      console.log('✓ User session created');
      console.log('✓ Profile created with v3 keys');
    });
    
    console.log('Navigating to dashboard with redirect blocking...');
    
    // Navigate to dashboard and block redirects
    allowNavigation = true;
    try {
      await page.goto('http://localhost:3000/dashboard', { 
        waitUntil: 'domcontentloaded',
        timeout: 8000 
      });
    } catch (e) {
      console.log('Navigation error (may be expected):', e.message.split('\n')[0]);
    }
    
    // Now block any further navigation attempts
    allowNavigation = false;
    console.log('Redirect blocking enabled');
    
    await sleep(2000);
    
    let currentPath = await page.evaluate(() => window.location.pathname);
    console.log('Current path:', currentPath);
    
    // Wait for dashboard to render
    console.log('Waiting for dashboard to render...');
    await sleep(4000);
    
    // Check what page we're actually on
    const pageInfo = await page.evaluate(() => {
      const session = localStorage.getItem('wealthwise_session_v1');
      const userId = session ? JSON.parse(session).id : null;
      return {
        title: document.title,
        url: window.location.href,
        pathname: window.location.pathname,
        hasAuth: !!session,
        hasProfile: userId ? !!localStorage.getItem(`wealthwise_profile_v3_${userId}`) : false,
        hasDone: userId ? localStorage.getItem(`wealthwise_done_v3_${userId}`) === 'true' : false,
        userId: userId,
        dashboardElements: {
          hasSidebar: !!document.querySelector('[class*="sidebar"], [class*="Sidebar"]'),
          hasShell: !!document.querySelector('[class*="shell"], [class*="Shell"]'),
          hasMain: !!document.querySelector('main'),
          hasDashboard: !!document.querySelector('[class*="dashboard"]'),
          allClasses: Array.from(document.querySelectorAll('[class]')).slice(0, 10).map(el => el.className)
        }
      };
    });
    
    console.log('Page info:', JSON.stringify(pageInfo, null, 2));
    
    // If we're not on dashboard, something is wrong
    if (!pageInfo.pathname.includes('/dashboard')) {
      console.log('WARNING: Not on dashboard page! Current path:', pageInfo.pathname);
    }
    
    // Take full page screenshot
    console.log('Taking full-page screenshot...');
    const screenshotPath = join(__dirname, 'screenshots', 'dashboard-layout-review.png');
    await page.screenshot({
      path: screenshotPath,
      fullPage: true
    });

    console.log(`✓ Screenshot saved to: ${screenshotPath}`);

    // Get detailed page dimensions
    const dimensions = await page.evaluate(() => {
      return {
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        clientWidth: document.documentElement.clientWidth,
        clientHeight: document.documentElement.clientHeight
      };
    });

    console.log('Page dimensions:', dimensions);

  } catch (error) {
    console.error('Error:', error.message);
    
    // Take a screenshot anyway to see what went wrong
    try {
      const errorScreenshotPath = join(__dirname, 'screenshots', 'dashboard-error.png');
      await page.screenshot({ path: errorScreenshotPath, fullPage: true });
      console.log('Error screenshot saved to:', errorScreenshotPath);
    } catch (e) {
      // Ignore screenshot error
    }
    
    throw error;
  } finally {
    await browser.close();
  }
}

takeScreenshot().catch(console.error);
