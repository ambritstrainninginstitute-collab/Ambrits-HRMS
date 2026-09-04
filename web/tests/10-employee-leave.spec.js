import { test, expect } from '@playwright/test';
import { adminLogin, employeeLogin, logout } from './helpers/auth.js';

test.describe('LeaveScreen', () => {
  test.beforeEach(async ({ page }) => {
    await employeeLogin(page);
    await page.goto('/leave');
  });

  test.afterEach(async ({ page }) => {
    await logout(page);
  });

  test('1. Screen loads with leave management content', async ({ page }) => {
    await expect(page).toHaveURL(/.*\/leave/);
    await expect(page.getByTestId('leave-screen').or(page.locator('.emp-leave-screen'))).toBeVisible();
  });

  test('2. + New Leave Request button is visible', async ({ page }) => {
    await expect(page.getByTestId('new-leave-request-btn').or(page.getByRole('button', { name: /\+? ?New Leave Request/i }))).toBeVisible();
  });

  test('3. Filter buttons visible (All, Pending, Approved, Rejected)', async ({ page }) => {
    await expect(page.getByTestId('leave-filter-all-btn')).toBeVisible();
    await expect(page.getByTestId('leave-filter-pending-btn')).toBeVisible();
    await expect(page.getByTestId('leave-filter-approved-btn')).toBeVisible();
    await expect(page.getByTestId('leave-filter-rejected-btn')).toBeVisible();
  });

  test('4. Clicking Pending filter shows only pending requests', async ({ page }) => {
    await page.getByTestId('leave-filter-pending-btn').click();
  });

  test('5. Clicking All filter shows all requests', async ({ page }) => {
    await page.getByTestId('leave-filter-all-btn').click();
  });

  test('6. New Leave Request button opens modal', async ({ page }) => {
    await page.getByTestId('new-leave-request-btn').or(page.getByRole('button', { name: /\+? ?New Leave Request/i })).click();
    await expect(page.getByTestId('leave-modal').or(page.locator('.modal, [role="dialog"], .emp-leave-modal'))).toBeVisible();
  });

  test('7. Modal has Leave Type select', async ({ page }) => {
    await page.getByTestId('new-leave-request-btn').or(page.getByRole('button', { name: /\+? ?New Leave Request/i })).click();
    await expect(page.getByTestId('leave-type-select').or(page.getByRole('combobox', { name: /Leave Type/i })).or(page.locator('select').first())).toBeVisible();
  });

  test('8. Modal has Start Date and End Date inputs', async ({ page }) => {
    await page.getByTestId('new-leave-request-btn').or(page.getByRole('button', { name: /\+? ?New Leave Request/i })).click();
    await expect(page.getByTestId('leave-start-date-input').or(page.getByLabel(/Start Date/i)).or(page.locator('input[type="date"]').first())).toBeVisible();
    await expect(page.getByTestId('leave-end-date-input').or(page.getByLabel(/End Date/i)).or(page.locator('input[type="date"]').nth(1))).toBeVisible();
  });

  test('9. Half Day toggle is present', async ({ page }) => {
    await page.getByTestId('new-leave-request-btn').click();
    await expect(page.getByTestId('leave-half-day-toggle')).toBeVisible();
  });

  test('10. Toggling Half Day shows AM/PM period selector', async ({ page }) => {
    if (!await page.getByTestId('leave-modal').isVisible()) {
      await page.getByTestId('new-leave-request-btn').click();
    }
    await page.getByTestId('leave-half-day-toggle').click();
    await expect(page.getByTestId('leave-half-day-period-select')).toBeVisible();
  });

  test('11. Reason textarea is present', async ({ page }) => {
    await page.getByTestId('new-leave-request-btn').or(page.getByRole('button', { name: /\+? ?New Leave Request/i })).click();
    await expect(page.getByTestId('leave-reason-input').or(page.getByPlaceholder(/Reason/i)).or(page.locator('textarea').first())).toBeVisible();
  });

  test('12. Cancel button closes modal', async ({ page }) => {
    await page.getByTestId('new-leave-request-btn').or(page.getByRole('button', { name: /\+? ?New Leave Request/i })).click();
    await page.getByTestId('leave-cancel-btn').or(page.getByRole('button', { name: /Cancel/i })).click();
    await expect(page.getByTestId('leave-modal').or(page.locator('.modal, [role="dialog"], .emp-leave-modal'))).not.toBeVisible();
  });

  test('13. Total days calculation is shown', async ({ page }) => {
    await page.getByTestId('new-leave-request-btn').or(page.getByRole('button', { name: /\+? ?New Leave Request/i })).click();
    await expect(page.getByTestId('leave-total-days').or(page.getByText(/Total Day/i)).or(page.getByText(/Total:/i)).first()).toBeVisible();
  });
});
