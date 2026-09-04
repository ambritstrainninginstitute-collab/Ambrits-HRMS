import { chromium } from '@playwright/test';

(async () => {
  console.log('Starting Playwright...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  console.log('Going to root...');
  await page.goto('https://ambrits-attendance.web.app/');
  
  console.log('Waiting for network idle or 5 seconds...');
  await page.waitForTimeout(5000);
  console.log('URL after wait:', page.url());
  
  const loginEmail = page.locator('#login-email, [data-testid="login-email-input"]');
  if (await loginEmail.isVisible()) {
    console.log('Filling admin credentials...');
    await loginEmail.fill('ambritstrainninginstitute@gmail.com');
    await page.fill('#login-password, [data-testid="login-password-input"]', 'REDACTED****');
    await page.click('button[type="submit"], [data-testid="login-submit-btn"]');
    
    console.log('Waiting for navigation...');
    try {
      await page.waitForURL(/.*(\/admin|\/dashboard)$/, { timeout: 15000 });
      console.log('Navigated to:', page.url());
    } catch (e) {
      console.log('Navigation timeout. Current URL:', page.url());
    }
  } else {
    console.log('Login email not visible');
  }
  
  await browser.close();
  console.log('Done.');
})();
