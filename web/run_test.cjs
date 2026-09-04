const { chromium } = require('playwright');
const path = require('path');

async function runTest() {
  console.log('1. Launching Playwright Headless Chromium...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block'
  });
  const page = await context.newPage();

  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('DEBUG') || text.includes('AttendanceService') || text.includes('error') || text.includes('Error')) {
      console.log('BROWSER LOG:', msg.type(), text);
    }
  });

  console.log('2. Navigating to https://ambrits-attendance.web.app...');
  await page.goto(`https://ambrits-attendance.web.app?v=${Date.now()}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  // Login
  const emailInput = page.locator('input[type="email"], input[placeholder*="email" i]');
  if (await emailInput.isVisible()) {
    console.log('3. Logging in as Admin (ambritstrainninginstitute@gmail.com)...');
    await emailInput.fill('ambritstrainninginstitute@gmail.com');
    await page.locator('input[type="password"]').fill('REDACTED****');
    await page.locator('button:has-text("Sign In"), button:has-text("Login"), button[type="submit"]').first().click();
    await page.waitForTimeout(5000);
  }

  console.log('4. Navigating directly to /employees...');
  await page.goto('https://ambrits-attendance.web.app/employees', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.employee-feed-card', { timeout: 15000 });

  console.log('5. Clicking AL HANNAN employee card...');
  const hannanCard = page.locator('.employee-feed-card').filter({ hasText: 'HANNAN' }).first();
  await hannanCard.click();
  
  console.log('6. Waiting on Employee Details page...');
  await page.waitForTimeout(7000);

  console.log('Current URL:', page.url());

  // Extract all rendered day cards text
  const cardElements = await page.locator('.day-card').all();
  console.log(`\n==============================================`);
  console.log(`TOTAL RENDERED CARDS IN DOM: ${cardElements.length}`);
  console.log(`==============================================`);

  for (let i = 0; i < cardElements.length; i++) {
    const txt = await cardElements[i].innerText();
    const cleanTxt = txt.replace(/\n+/g, ' · ');
    console.log(`Card #${i + 1}: ${cleanTxt}`);
  }

  const screenshotPath = path.join(__dirname, 'playwright_hannan_details.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`\nScreenshot saved to: ${screenshotPath}`);

  await browser.close();
}

runTest().catch(console.error);
