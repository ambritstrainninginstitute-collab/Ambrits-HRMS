import { chromium } from '@playwright/test';
import { ADMIN_EMAIL, ADMIN_PASSWORD, EMPLOYEE_EMAIL, EMPLOYEE_PASSWORD, BASE_URL } from './credentials.js';
import path from 'path';
import net from 'net';

// These specs submit real leave requests and punches. 23 "Automated E2E" leave requests ended up in the
// client's live Firestore because the app under test was pointed at it. Refuse to start unless the Firestore
// emulator is up (the app must also be running with `npm run dev:emulator`), or prod was asked for explicitly.
function emulatorUp(host = '127.0.0.1', port = 8080) {
  return new Promise((resolve) => {
    const sock = net.connect({ host, port, timeout: 1500 });
    sock.once('connect', () => { sock.destroy(); resolve(true); });
    sock.once('error', () => resolve(false));
    sock.once('timeout', () => { sock.destroy(); resolve(false); });
  });
}

export default async function globalSetup() {
  if (process.env.PW_TARGET !== 'prod' && !(await emulatorUp())) {
    throw new Error('Firestore emulator is not running on 127.0.0.1:8080. Start it (`npm run emulator` in the repo root) and run the app with `npm run dev:emulator`; refusing to run e2e against live data.');
  }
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
