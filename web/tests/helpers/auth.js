import { ADMIN_EMAIL, ADMIN_PASSWORD, EMPLOYEE_EMAIL, EMPLOYEE_PASSWORD } from './credentials.js';

/**
 * Login as Admin and wait for /admin dashboard to load
 */
async function adminLogin(page) {
  await page.goto('/');
  await page.waitForTimeout(1500); // Wait for Firebase session auto-restore

  const currentUrl = page.url();
  if (currentUrl.includes('/admin')) {
    // Already logged in as Admin
    return;
  } else if (currentUrl.includes('/dashboard') || currentUrl.includes('/profile')) {
    // Logged in as Employee, need to logout first
    await logout(page);
    await adminLogin(page);
    return;
  }

  // Not logged in, proceed to login
  const loginEmail = page.locator('#login-email, [data-testid="login-email-input"]');
  await loginEmail.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  
  if (await loginEmail.isVisible()) {
    await loginEmail.fill(ADMIN_EMAIL);
    await page.fill('#login-password, [data-testid="login-password-input"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"], [data-testid="login-submit-btn"]');
    await page.waitForURL(/.*(\/admin|\/dashboard)$/, { timeout: 20000 });
    await page.waitForTimeout(2000);
  }
}

/**
 * Login as Employee and wait for /dashboard to load
 */
async function employeeLogin(page) {
  await page.goto('/');
  await page.waitForTimeout(1500); // Wait for Firebase session auto-restore

  const currentUrl = page.url();
  if (currentUrl.includes('/dashboard')) {
    // Already logged in as Employee
    return;
  } else if (currentUrl.includes('/admin') || currentUrl.includes('/profile')) {
    // Logged in as Admin, need to logout first
    await logout(page);
    await employeeLogin(page);
    return;
  }

  // Not logged in, proceed to login
  const loginEmail = page.locator('#login-email, [data-testid="login-email-input"]');
  await loginEmail.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  
  if (await loginEmail.isVisible()) {
    await loginEmail.fill(EMPLOYEE_EMAIL);
    await page.fill('#login-password, [data-testid="login-password-input"]', EMPLOYEE_PASSWORD);
    await page.click('button[type="submit"], [data-testid="login-submit-btn"]');
    await page.waitForURL(/.*(\/admin|\/dashboard)$/, { timeout: 20000 });
    await page.waitForTimeout(2000);
  }
}

/**
 * Logout from any screen
 */
async function logout(page) {
  page.on('dialog', dialog => dialog.accept().catch(() => {}));
  await page.goto('/profile');
  await page.waitForTimeout(1000);
  const signOutBtn = page.getByTestId('sign-out-btn').or(page.locator('text=Sign Out')).first();
  if (await signOutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await signOutBtn.click();
    const confirmBtn = page.locator('text=Confirm').first();
    if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmBtn.click();
    }
  }
  await page.evaluate(() => {
    try { sessionStorage.clear(); localStorage.clear(); } catch {}
  }).catch(() => {});
  await page.goto('/');
  await page.waitForTimeout(1500);
}

export { adminLogin, employeeLogin, logout };
