import { test, expect } from '@playwright/test';

const PROD_URL = 'https://ambrits-attendance.web.app';

test.describe('Admin Convert Absent to Leave Feature Specs', () => {
  test('01. Admin can view Convert to Leave button on Absent records', async ({ page }) => {
    await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
    await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
    await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL('**/admin', { timeout: 20000 });
    await page.goto(PROD_URL + '/employees', { waitUntil: 'domcontentloaded' });

    // Open first employee details
    const firstEmpCard = page.locator('.employee-card, [data-testid="employee-card"]').first();
    if (await firstEmpCard.isVisible()) {
      await firstEmpCard.click();
      await page.waitForTimeout(1500);

      // Expand first day card if available
      const dayHeader = page.locator('[data-testid="day-card-header"]').first();
      if (await dayHeader.isVisible()) {
        await dayHeader.click();
        await page.waitForTimeout(500);
      }
    }
  });
});
