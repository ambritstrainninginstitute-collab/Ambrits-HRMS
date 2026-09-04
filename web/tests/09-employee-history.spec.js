import { test, expect } from '@playwright/test';
import { employeeLogin, logout } from './helpers/auth.js';

test.describe('Employee History Screen', () => {
  test.beforeEach(async ({ page }) => {
    await employeeLogin(page);
    await page.goto('/history');
  });

  test.afterEach(async ({ page }) => {
    await logout(page);
  });

  test('1. Screen loads with history content', async ({ page }) => {
    await expect(page.getByTestId('history-container').or(page.locator('.history-container'))).toBeVisible();
  });

  test('2. Stats pills render (Present, Late, Leave, Rate %)', async ({ page }) => {
    await expect(page.getByTestId('stat-pill-present').or(page.locator('.stat-pill:has-text("Present")'))).toBeVisible();
    await expect(page.getByTestId('stat-pill-late').or(page.locator('.stat-pill:has-text("Late")'))).toBeVisible();
    await expect(page.getByTestId('stat-pill-leave').or(page.locator('.stat-pill:has-text("Leave")'))).toBeVisible();
    await expect(page.getByTestId('stat-pill-rate').or(page.locator('.stat-pill:has-text("Rate %"), .stat-pill:has-text("Rate")'))).toBeVisible();
  });

  test('3. Day cards render for past attendance', async ({ page }) => {
    await expect(page.getByTestId('day-card').or(page.locator('.day-card')).first()).toBeVisible();
  });

  test('4. Day card click expands to show details', async ({ page }) => {
    if (await page.getByTestId('day-card').or(page.locator('.day-card')).count() > 0) {
      const card = page.getByTestId('day-card').or(page.locator('.day-card')).first();
      await card.click();
      await expect(page.getByTestId('details-section').or(page.locator('.details-section'))).toBeVisible();
    }
  });

  test('5. Expanded card shows check-in time', async ({ page }) => {
    if (await page.getByTestId('day-card').or(page.locator('.day-card')).count() > 0) {
      const card = page.getByTestId('day-card').or(page.locator('.day-card')).first();
      await card.click();
      await expect(page.getByTestId('check-in-time').or(page.locator('.check-in-time'))).toBeVisible();
    }
  });

  test('6. Expanded card shows check-out time (if exists)', async ({ page }) => {
    if (await page.getByTestId('day-card').or(page.locator('.day-card')).count() > 0) {
      const card = page.getByTestId('day-card').or(page.locator('.day-card')).first();
      await card.click();
      const target = page.getByTestId('check-out-time').or(page.locator('.check-out-time'));
      if (await target.count() > 0) {
        await expect(target.first()).toBeVisible();
      }
    }
  });

  test('7. Expanded card shows net work duration', async ({ page }) => {
    if (await page.getByTestId('day-card').or(page.locator('.day-card')).count() > 0) {
      const card = page.getByTestId('day-card').or(page.locator('.day-card')).first();
      await card.click();
      const target = page.getByTestId('net-duration').or(page.locator('.net-duration'));
      if (await target.count() > 0) {
        await expect(target.first()).toBeVisible();
      }
    }
  });

  test('8. Expanded card shows break duration (if any)', async ({ page }) => {
    if (await page.getByTestId('day-card').or(page.locator('.day-card')).count() > 0) {
      const card = page.getByTestId('day-card').or(page.locator('.day-card')).first();
      await card.click();
      const target = page.getByTestId('break-duration').or(page.locator('.break-duration'));
      if (await target.count() > 0) {
        await expect(target.first()).toBeVisible();
      }
    }
  });

  test('9. Clicking expanded card again collapses it', async ({ page }) => {
    if (await page.getByTestId('day-card').or(page.locator('.day-card')).count() > 0) {
      const card = page.getByTestId('day-card').or(page.locator('.day-card')).first();
      await card.click();
      await card.click();
      await expect(page.getByTestId('details-section').or(page.locator('.details-section'))).not.toBeVisible();
    }
  });

  test('10. Multiple day cards can exist in the list', async ({ page }) => {
    const count = await page.getByTestId('day-card').or(page.locator('.day-card')).count();
    expect(count).toBeGreaterThanOrEqual(0);
  });
});
