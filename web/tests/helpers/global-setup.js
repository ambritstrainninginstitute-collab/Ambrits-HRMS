import { chromium } from '@playwright/test';
import { ADMIN_EMAIL, ADMIN_PASSWORD, EMPLOYEE_EMAIL, EMPLOYEE_PASSWORD, BASE_URL } from './credentials.js';
import path from 'path';

export default async function globalSetup() {
  console.log('🚀 Running global setup: Pre-authenticating Admin and Employee sessions...');

  const browser = await chromium.launch({ headless: true });

  // 1. Authenticate Admin
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.goto(BASE_URL + '/', { waitUntil: 'domcontentloaded' });

  await adminPage.waitForTimeout(3000);

  if (!adminPage.url().includes('/admin')) {
    const emailInput = adminPage.locator('#login-email, [data-testid="login-email-input"]');
    if (await emailInput.isVisible({ timeout: 5000 }).catch(() => false)) {
      await emailInput.fill(ADMIN_EMAIL);
      await adminPage.fill('#login-password, [data-testid="login-password-input"]', ADMIN_PASSWORD);
      await adminPage.click('button[type="submit"], [data-testid="login-submit-btn"]');
      await adminPage.waitForURL(/.*\/admin/, { timeout: 20000 });
      await adminPage.waitForTimeout(2000);
    }
  }
  await adminContext.storageState({ path: path.join(process.cwd(), 'tests', 'helpers', 'adminStorageState.json') });
  await adminContext.close();
  console.log('✅ Admin session state saved to adminStorageState.json');

  // 2. Authenticate Employee
  const empContext = await browser.newContext();
  const empPage = await empContext.newPage();
  await empPage.goto(BASE_URL + '/');
  await empPage.waitForTimeout(3000);

  if (!empPage.url().includes('/dashboard')) {
    const emailInput = empPage.locator('#login-email, [data-testid="login-email-input"]');
    if (await emailInput.isVisible({ timeout: 5000 }).catch(() => false)) {
      await emailInput.fill(EMPLOYEE_EMAIL);
      await empPage.fill('#login-password, [data-testid="login-password-input"]', EMPLOYEE_PASSWORD);
      await empPage.click('button[type="submit"], [data-testid="login-submit-btn"]');
      await empPage.waitForURL(/.*\/dashboard/, { timeout: 20000 });
      await empPage.waitForTimeout(2000);
    }
  }
  await empContext.storageState({ path: path.join(process.cwd(), 'tests', 'helpers', 'employeeStorageState.json') });
  await empContext.close();
  console.log('✅ Employee session state saved to employeeStorageState.json');

  await browser.close();
}
