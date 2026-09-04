const { chromium } = require('playwright');

async function runTest() {
  console.log('1. Launching Playwright Headless Chromium...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => {
    console.log('BROWSER LOG:', msg.type(), msg.text());
  });

  console.log('2. Navigating to https://ambrits-attendance.web.app...');
  await page.goto('https://ambrits-attendance.web.app', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  // Login as Al Hannan
  const emailInput = page.locator('input[type="email"], input[placeholder*="email" i]');
  if (await emailInput.isVisible()) {
    console.log('3. Logging in as Al Hannan (alhannan@ambrits.com)...');
    await emailInput.fill('alhannan@ambrits.com');
    await page.locator('input[type="password"]').fill('REDACTED****');
    await page.locator('button:has-text("Sign In"), button:has-text("Login"), button[type="submit"]').first().click();
    await page.waitForTimeout(5000);
  }

  console.log('4. Navigating to /history (Employee History page)...');
  await page.goto('https://ambrits-attendance.web.app/history', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);

  console.log('Current URL:', page.url());

  const textContent = await page.locator('body').innerText();
  console.log('\nPage Text Content snippet:\n', textContent.substring(0, 800));

  await browser.close();
}

runTest().catch(console.error);
