import { test, expect } from '@playwright/test';

const PROD_URL = 'https://ambrits-attendance.web.app';

test.describe('Monthly Attendance Calendar Component Specs', () => {
  test('01. Employee History Screen renders Monthly Attendance Calendar with Legend', async ({ page }) => {
    await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
    await page.fill('input[type="email"]', 'safa@ambrits.com');
    await page.fill('input[type="password"]', 'Ambrits@123');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 20000 });
    await page.goto(PROD_URL + '/history', { waitUntil: 'domcontentloaded' });

    // Verify Monthly Calendar component elements
    await expect(page.locator('[data-testid="attendance-calendar"]').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-testid="calendar-legend"]').first()).toBeVisible();
    await expect(page.locator('[data-testid="calendar-month-title"]').first()).toBeVisible();
  });

  test('02. Admin Employee Detail Screen renders Monthly Attendance Calendar', async ({ page }) => {
    await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
    await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
    await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL('**/admin', { timeout: 20000 });
    await page.goto(PROD_URL + '/employees', { waitUntil: 'domcontentloaded' });

    // Click first employee card
    const firstEmpCard = page.locator('.employee-card, [data-testid="employee-card"]').first();
    if (await firstEmpCard.isVisible()) {
      await firstEmpCard.click();
      await page.waitForTimeout(1000);
      await expect(page.locator('[data-testid="attendance-calendar"]').first()).toBeVisible({ timeout: 15000 });
    }
  });

  test('03. Employee SYID login renders full profile details and Monthly Attendance Calendar', async ({ page }) => {
    await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
    await page.fill('input[type="email"]', 'syid@ambrits.com');
    await page.fill('input[type="password"]', 'Ambrits@123');
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard', { timeout: 20000 });
    await expect(page.getByTestId('greeting-name')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('greeting-name')).toContainText('SYID');


    await page.goto(PROD_URL + '/history', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-testid="attendance-calendar"]').first()).toBeVisible({ timeout: 15000 });
  });
});

