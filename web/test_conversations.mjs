import { chromium } from '@playwright/test';

(async () => {
  console.log('Starting Playwright...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  console.log('Going to root...');
  await page.goto('https://ambrits-attendance.web.app/');
  
  await page.waitForTimeout(4000);
  
  const loginEmail = page.locator('#login-email, [data-testid="login-email-input"]');
  if (await loginEmail.isVisible()) {
    console.log('Filling admin credentials...');
    await loginEmail.fill('ambritstrainninginstitute@gmail.com');
    await page.fill('#login-password, [data-testid="login-password-input"]', 'REDACTED****');
    await page.click('button[type="submit"], [data-testid="login-submit-btn"]');
    await page.waitForURL(/.*(\/admin|\/dashboard)$/, { timeout: 15000 });
    console.log('Navigated to:', page.url());
  }
  
  console.log('Going to /conversations...');
  await page.goto('https://ambrits-attendance.web.app/conversations');
  await page.waitForTimeout(4000);
  console.log('URL is now:', page.url());
  
  await page.screenshot({ path: 'test-screenshot.png' });
  console.log('Screenshot saved to test-screenshot.png');
  
  await browser.close();
  console.log('Done.');
})();
