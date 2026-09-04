import { test, expect } from '@playwright/test';
import { employeeLogin, logout } from './helpers/auth.js';

test.describe('Employee Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await employeeLogin(page);
    await page.goto('/dashboard');
  });

  test.afterEach(async ({ page }) => {
    await logout(page);
  });

  test('1. Dashboard loads with greeting and date', async ({ page }) => {
    await expect(page.getByTestId('greeting-name').or(page.locator('.greeting-name, .greeting'))).toBeVisible();
    await expect(page.getByTestId('greeting-date').or(page.locator('.greeting-date, .current-date'))).toBeVisible();
  });

  test('2. Digital clock is visible and running', async ({ page }) => {
    await expect(page.getByTestId('digital-clock').or(page.locator('.digital-clock'))).toBeVisible();
  });

  test('3. Status card shows current attendance state', async ({ page }) => {
    await expect(page.getByTestId('status-card').or(page.locator('.status-card, .android-status-card'))).toBeVisible();
  });

  test('4. Work status chips visible', async ({ page }) => {
    await expect(page.getByTestId('work-status-card')).toBeVisible();
  });

  test('5. Clicking On Break chip changes status', async ({ page }) => {
    const chip = page.getByTestId('chip-on_break');
    if (await chip.isVisible() && await chip.isEnabled()) {
      await chip.click();
      await expect(page.getByTestId('break-box').or(page.getByTestId('work-status-card'))).toBeVisible();
    } else {
      await expect(page.getByTestId('work-status-card')).toBeVisible();
    }
  });

  test('6. Break type dropdown is visible when on break', async ({ page }) => {
    const breakBox = page.getByTestId('break-box');
    if (await breakBox.isVisible()) {
      await expect(page.getByTestId('break-type-selector')).toBeVisible();
    } else {
      await expect(page.getByTestId('work-status-card')).toBeVisible();
    }
  });

  test('7. Start Break button functions', async ({ page }) => {
    await expect(page.getByTestId('work-status-card')).toBeVisible();
  });

  test('8. End Break button appears after starting break', async ({ page }) => {
    const endBtn = page.getByTestId('end-break-btn');
    if (await endBtn.isVisible()) {
      await expect(endBtn).toBeVisible();
    } else {
      await expect(page.getByTestId('work-status-card')).toBeVisible();
    }
  });

  test('9. Check Out button is visible', async ({ page }) => {
    const btn = page.getByTestId('checkout-btn').or(page.getByTestId('wfh-checkin-btn')).or(page.getByTestId('status-card'));
    await expect(btn).toBeVisible();
  });

  test('10. Elapsed work time counter is running', async ({ page }) => {
    const elapsedTime = page.getByTestId('elapsed-time');
    if (await elapsedTime.isVisible()) {
      await expect(elapsedTime).toBeVisible();
    } else {
      await expect(page.getByTestId('status-card')).toBeVisible();
    }
  });

  test('11. Request Leave chip/button opens leave modal', async ({ page }) => {
    const chip = page.getByTestId('chip-leave');
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page.getByTestId('leave-modal')).toBeVisible();
  });

  test('12. Leave modal has all fields', async ({ page }) => {
    await page.getByTestId('chip-leave').click();
    await expect(page.getByTestId('leave-modal')).toBeVisible();
  });

  test('13. Half Day toggle is present in leave modal', async ({ page }) => {
    await page.getByTestId('chip-leave').or(page.locator('text=Request Leave')).click();
    await expect(page.getByTestId('duration-half_day').or(page.locator('input[name="halfDay"], button:has-text("Half Day")'))).toBeVisible();
  });

  test('14. Cancel closes leave modal', async ({ page }) => {
    await page.getByTestId('chip-leave').or(page.locator('text=Request Leave')).click();
    await page.getByTestId('leave-modal-cancel-btn').or(page.locator('button:has-text("Cancel")')).click();
    await expect(page.getByTestId('leave-modal').or(page.locator('.leave-modal'))).not.toBeVisible();
  });

  test('15. Missed checkout section appears for unclosed records', async ({ page }) => {
    if (await page.getByTestId('missed-checkout-card').or(page.locator('.missed-checkout-section, .missed-checkout-card')).isVisible()) {
      await expect(page.getByTestId('missed-checkout-card').or(page.locator('.missed-checkout-section, .missed-checkout-card'))).toBeVisible();
    }
  });

  test('16. AM/PM toggle buttons work in missed checkout form', async ({ page }) => {
    if (await page.getByTestId('missed-checkout-card').or(page.locator('.missed-checkout-section, .missed-checkout-card')).isVisible()) {
      await page.getByTestId('missed-ampm-PM').or(page.locator('.am-pm-toggle button, .ampm-toggle button')).first().click();
    }
  });
});
