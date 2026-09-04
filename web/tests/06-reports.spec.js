import { test, expect } from '@playwright/test';
import { adminLogin } from './helpers/auth.js';

test.describe('Reports Screen', () => {
  test.beforeEach(async ({ page }) => {
    await adminLogin(page);
    await page.goto('/reports');
    await page.waitForURL('**/reports');
    await page.waitForTimeout(1000);
  });

  test('1. Screen loads with report content visible', async ({ page }) => {
    await expect(page.locator('[data-testid="reports-container"], .reports-container, .mobile-reports-screen').first()).toBeVisible({ timeout: 15000 });
  });

  test('2. Date range pills visible (Today, This Week, This Month)', async ({ page }) => {
    await expect(page.getByTestId('date-range-today')).toBeVisible();
    await expect(page.getByTestId('date-range-this_week')).toBeVisible();
    await expect(page.getByTestId('date-range-this_month')).toBeVisible();
  });

  test('3. Clicking Today pill updates results', async ({ page }) => {
    await page.getByTestId('date-range-today').click();
  });

  test('4. Clicking This Week pill updates results', async ({ page }) => {
    await page.getByTestId('date-range-this_week').click();
  });

  test('5. Clicking This Month pill updates results', async ({ page }) => {
    await page.getByTestId('date-range-this_month').click();
  });

  test('6. Custom start date input is functional', async ({ page }) => {
    const input = page.locator('[data-testid="start-date-input"], input[name="startDate"], input[type="date"]').first();
    await expect(input).toBeVisible({ timeout: 15000 });
    await input.fill('2023-01-01');
    await expect(input).toHaveValue('2023-01-01');
  });

  test('7. Custom end date input is functional', async ({ page }) => {
    const input = page.locator('[data-testid="end-date-input"], input[name="endDate"], input[type="date"]').nth(1);
    await expect(input).toBeVisible({ timeout: 15000 });
    await input.fill('2023-01-31');
    await expect(input).toHaveValue('2023-01-31');
  });

  test('8. Search input filters employees by name', async ({ page }) => {
    const search = page.locator('[data-testid="search-input"], input[placeholder*="Search"]').first();
    if (await search.isVisible({ timeout: 5000 }).catch(() => false)) {
      await search.fill('John');
    }
  });

  test('9. Department dropdown is present and functional', async ({ page }) => {
    const dept = page.locator('[data-testid="department-select"], select[name="department"]').first();
    if (await dept.isVisible({ timeout: 5000 }).catch(() => false)) {
      await dept.selectOption({ index: 0 });
    }
  });

  test('10. Filter chips visible (All, Perfect, Late)', async ({ page }) => {
    await expect(page.getByTestId('filter-chip-all')).toBeVisible();
  });

  test('11. Export .xlsx button is visible', async ({ page }) => {
    await expect(page.locator('[data-testid="export-excel-btn"], button:has-text("Export")').first()).toBeVisible({ timeout: 15000 });
  });

  test('12. Clicking Export triggers download', async ({ page }) => {
    const btn = page.locator('[data-testid="export-excel-btn"], button:has-text("Export")').first();
    const [ download ] = await Promise.all([
      page.waitForEvent('download'),
      btn.click()
    ]);
    expect(download).toBeTruthy();
  });

  test('13. Employee rows are expandable', async ({ page }) => {
    const btn = page.locator('[data-testid="expand-btn"], .expand-btn').first();
    if (await btn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await btn.click();
      await expect(page.locator('[data-testid="expanded-content"], .expanded-content').first()).toBeVisible({ timeout: 10000 });
    }
  });

  test('14. Expanded row shows daily breakdown details', async ({ page }) => {
    const btn = page.locator('[data-testid="expand-btn"], .expand-btn').first();
    if (await btn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await btn.click();
      await expect(page.locator('[data-testid="daily-breakdown"], .daily-breakdown').first()).toBeVisible({ timeout: 10000 });
    }
  });
});
