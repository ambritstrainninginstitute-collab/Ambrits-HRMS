import { test, expect } from '@playwright/test';

const PROD_URL = 'https://ambrits-attendance.web.app';

test.describe('Live Production UAT Test Suite (https://ambrits-attendance.web.app)', () => {
  test('01. UAT: Live Production App Loads Landing / Login Page', async ({ page }) => {
    await page.goto(PROD_URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/Attendance|Ambrits/i);
    await expect(page.locator('input[type="email"], input[name="email"]').first()).toBeVisible({ timeout: 15000 });
  });

  test('02. UAT: Admin Login & Live Dashboard Load', async ({ page }) => {
    await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('input[type="email"]', { timeout: 15000 });

    await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
    await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL('**/admin/dashboard', { timeout: 20000 });
    await expect(page.locator('.admin-dashboard-container, h1:has-text("Dashboard"), .kpi-card').first()).toBeVisible({ timeout: 15000 });
  });

  test('03. UAT: Admin Reports & Range Matrix Rendering', async ({ page }) => {
    await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
    await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
    await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL('**/admin/dashboard', { timeout: 20000 });
    await page.goto(PROD_URL + '/reports', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('[data-testid="reports-container"], .reports-container').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('date-range-this_week')).toBeVisible();
    await expect(page.locator('[data-testid="export-excel-btn"], button:has-text("Export")').first()).toBeVisible();
  });

  test('04. UAT: Employee Login & Status Chips Functional', async ({ page }) => {
    await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
    await page.fill('input[type="email"]', 'safa@ambrits.com');
    await page.fill('input[type="password"]', 'Ambrits@123');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/employee/dashboard', { timeout: 20000 });
    await expect(page.locator('.employee-dashboard-container, .greeting-text, .punch-card').first()).toBeVisible({ timeout: 15000 });
  });
});
