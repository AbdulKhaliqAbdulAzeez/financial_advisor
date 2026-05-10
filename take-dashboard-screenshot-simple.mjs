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

    console.log('Step 1: Navigate to login page');
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
    
    console.log('Step 2: Switch to Create Account tab');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const createBtn = buttons.find(btn => btn.textContent.includes('Create Account'));
      if (createBtn) createBtn.click();
    });
    await sleep(1000);
    
    console.log('Step 3: Fill in registration form');
    await page.waitForSelector('#auth-name');
    await page.click('#auth-name');
    await page.keyboard.type('Dashboard User');
    await page.click('#auth-email');
    await page.keyboard.type('dashuser@test.com');
    await page.click('#auth-password');
    await page.keyboard.type('password123');
    await sleep(500);
    
    console.log('Step 4: Submit registration');
    await page.click('button[type="submit"]');
    await sleep(2000); // Wait for registration to process
    
    // Check for errors
    const error = await page.evaluate(() => {
      const errorEl = document.querySelector('.v2-auth__error');
      return errorEl ? errorEl.textContent : null;
    });
    
    if (error) {
      console.log('Registration error:', error);
    }
    
    await sleep(2000);
    
    let currentUrl = page.url();
    console.log('Current URL after registration:', currentUrl);
    
    // Check if we have auth
    const hasAuth = await page.evaluate(() => {
      return !!localStorage.getItem('wealthwise_session_v1');
    });
    console.log('Has auth:', hasAuth);
    
    // If we have a callback URL, navigate to it
    if (currentUrl.includes('callbackUrl')) {
      const callbackUrl = new URL(currentUrl).searchParams.get('callbackUrl');
      console.log('Following callback URL:', callbackUrl);
      if (callbackUrl) {
        await page.goto(callbackUrl, { waitUntil: 'networkidle2', timeout: 10000 }).catch(e => {
          console.log('Callback navigation failed:', e.message);
        });
        await sleep(2000);
        currentUrl = page.url();
        console.log('URL after callback:', currentUrl);
      }
    }
    
    // If we're on intake, complete it
    if (currentUrl.includes('/intake')) {
      console.log('Step 5: Complete intake form');
      
      // Complete intake by clicking through options
      for (let i = 0; i < 20; i++) {
        await sleep(800);
        
        // Try to click an option
        const clicked = await page.evaluate(() => {
          const options = document.querySelectorAll('button[data-option], .option-button, button[role="radio"], button[class*="option"]');
          if (options.length > 0) {
            options[0].click();
            return true;
          }
          return false;
        });
        
        if (clicked) await sleep(400);
        
        // Try to click next/continue
        const nextClicked = await page.evaluate(() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const nextBtn = buttons.find(b => 
            b.textContent.match(/Next|Continue|Submit|Get Started|Finish/i) && 
            !b.disabled
          );
          if (nextBtn) {
            nextBtn.click();
            return true;
          }
          return false;
        });
        
        if (nextClicked) await sleep(800);
        
        // Check if we reached dashboard
        if (page.url().includes('/dashboard')) {
          console.log('✓ Reached dashboard!');
          break;
        }
        
        // If no progress, break
        if (!clicked && !nextClicked) {
          console.log('No more options to click, step', i);
          break;
        }
      }
    }
    
    // Check final URL
    const finalUrl = page.url();
    console.log('Final URL:', finalUrl);
    
    if (!finalUrl.includes('/dashboard')) {
      console.log('Not on dashboard, attempting direct navigation...');
      await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle2', timeout: 10000 }).catch(e => {
        console.log('Direct navigation failed:', e.message);
      });
    }
    
    // Wait for dashboard to fully load
    console.log('Step 6: Waiting for dashboard to render...');
    await sleep(5000);
    
    // Take screenshot
    console.log('Step 7: Taking screenshot...');
    const screenshotPath = join(__dirname, 'screenshots', 'dashboard-layout-review.png');
    await page.screenshot({
      path: screenshotPath,
      fullPage: true
    });

    console.log(`✓ Screenshot saved to: ${screenshotPath}`);
    
    // Get page info
    const pageInfo = await page.evaluate(() => ({
      title: document.title,
      url: window.location.href,
      pathname: window.location.pathname
    }));
    
    console.log('Page info:', pageInfo);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
}

takeScreenshot().catch(console.error);
