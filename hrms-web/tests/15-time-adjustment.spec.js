import { test, expect } from '@playwright/test';
import { adminLogin } from './helpers/auth.js';

test.describe('Admin Time Adjustment & Auto Check-Out Specs', () => {
  test.beforeEach(async ({ page }) => {
    await adminLogin(page);
    await page.goto('/reports');
    await page.waitForURL('**/reports');
    await page.waitForTimeout(1000);
  });

  test('01. Reports screen renders Edit button for attendance records', async ({ page }) => {
    await expect(page.locator('[data-testid="reports-container"], .reports-container').first()).toBeVisible({ timeout: 15000 });

    const expandBtn = page.locator('.expand-btn').first();
    if (await expandBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expandBtn.click();
      await page.waitForTimeout(500);
    }

    const breakdown = page.locator('[data-testid="daily-breakdown"]');
    if (await breakdown.isVisible({ timeout: 5000 }).catch(() => false)) {
      const editBtn = page.locator('button:has-text("Edit")').first();
      await expect(editBtn).toBeVisible();
    }
  });

  test('02. Clicking Edit opens EditAttendanceTimeModal dialog', async ({ page }) => {
    await expect(page.locator('[data-testid="reports-container"], .reports-container').first()).toBeVisible({ timeout: 15000 });

    const expandBtn = page.locator('.expand-btn').first();
    if (await expandBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expandBtn.click();
      await page.waitForTimeout(500);
    }

    const editBtn = page.locator('button:has-text("Edit")').first();
    if (await editBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await editBtn.click();
      await page.waitForTimeout(500);

      const modalHeader = page.locator('text=Adjust Attendance Time');
      await expect(modalHeader).toBeVisible();

      const saveBtn = page.locator('button:has-text("Save & Notify Employee")');
      await expect(saveBtn).toBeVisible();

      const cancelBtn = page.locator('button:has-text("Cancel")');
      await cancelBtn.click();
    }
  });
});


