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

    console.log('Creating mock user session...');
    
    // Navigate to a page that won't redirect
    await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
    
    // Inject a complete user session and profile into localStorage
    await page.evaluateOnNewDocument(() => {
      const testUser = {
        id: 'screenshot-user-123',
        email: 'screenshot@test.com',
        name: 'Screenshot User',
        createdAt: new Date().toISOString(),
        passwordHash: 'test123'
      };
      
      const sessionUser = {
        id: testUser.id,
        email: testUser.email,
        name: testUser.name,
        createdAt: testUser.createdAt
      };
      
      const mockProfile = {
        userId: testUser.id,
        age: 35,
        income: 95000,
        savings: 45000,
        debt: 20000,
        monthlyExpenses: 4000,
        retirementAge: 67,
        currentRetirementSavings: 35000,
        goals: ['retirement', 'house'],
        riskTolerance: 'moderate',
        hasEmergencyFund: true,
        dependents: 2,
        employmentStatus: 'full-time',
        housingStatus: 'rent'
      };
      
      localStorage.setItem('wealthwise_users_v1', JSON.stringify([testUser]));
      localStorage.setItem('wealthwise_session_v1', JSON.stringify(sessionUser));
      localStorage.setItem(`wealthwise_profile_v3_${testUser.id}`, JSON.stringify(mockProfile));
      localStorage.setItem(`wealthwise_done_v3_${testUser.id}`, 'true');
    });
    
    console.log('Navigating directly to dashboard...');
    await page.goto('http://localhost:3000/dashboard', { 
      waitUntil: 'load',
      timeout: 30000 
    });
    
    console.log('Waiting for content to render...');
    await sleep(5000);
    
    const pageInfo = await page.evaluate(() => ({
      title: document.title,
      url: window.location.href,
      pathname: window.location.pathname
    }));
    
    console.log('Page info:', pageInfo);
    
    console.log('Taking screenshot...');
    const screenshotPath = join(__dirname, 'screenshots', 'dashboard-layout-review.png');
    await page.screenshot({
      path: screenshotPath,
      fullPage: true
    });

    console.log(`✓ Screenshot saved to: ${screenshotPath}`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
}

takeScreenshot().catch(console.error);
