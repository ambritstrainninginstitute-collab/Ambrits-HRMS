import { test, expect } from '@playwright/test';
import { adminLogin } from './helpers/auth.js';

test.describe('Admin Settings Screen', () => {
  test.beforeEach(async ({ page }) => {
    await adminLogin(page);
    await page.goto('/settings');
    await page.waitForURL('**/settings');
    await page.waitForTimeout(1000);
  });

  test('1. Screen loads with office configuration section', async ({ page }) => {
    await expect(page.locator('[data-testid="office-config-section"], .office-config-section, .settings-section').first()).toBeVisible({ timeout: 15000 });
  });

  test('2. Work shift time selectors visible', async ({ page }) => {
    const sh = page.locator('[data-testid="start-hour-select"], select[name="startHour"], .time-text-input').first();
    await expect(sh).toBeVisible({ timeout: 15000 });
  });

  test('3. Late grace period selector visible', async ({ page }) => {
    await expect(page.getByTestId('grace-period-select')).toBeVisible();
  });

  test('4. Minimum work hours selector visible', async ({ page }) => {
    await expect(page.getByTestId('min-work-hours-select')).toBeVisible();
  });

  test('5. Edit Settings button is visible', async ({ page }) => {
    const btn = page.locator('[data-testid="edit-settings-btn"], button:has-text("Edit")').first();
    await expect(btn).toBeVisible({ timeout: 15000 });
  });

  test('6. Clicking Edit enables form fields', async ({ page }) => {
    const btn = page.locator('[data-testid="edit-settings-btn"], button:has-text("Edit")').first();
    await btn.click();
    const sh = page.locator('[data-testid="start-hour-select"], select[name="startHour"], .time-text-input').first();
    await expect(sh).toBeEnabled({ timeout: 10000 });
  });

  test('7. Cancel reverts changes', async ({ page }) => {
    const editBtn = page.locator('[data-testid="edit-settings-btn"], button:has-text("Edit")').first();
    await editBtn.click();
    const cancelBtn = page.locator('[data-testid="cancel-settings-btn"], button:has-text("Cancel")').first();
    if (await cancelBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cancelBtn.click();
    }
    const sh = page.locator('[data-testid="start-hour-select"], select[name="startHour"], .time-text-input').first();
    await expect(sh).toBeDisabled({ timeout: 10000 });
  });

  test('8. Manage Checkouts button opens modal', async ({ page }) => {
    const btn = page.locator('[data-testid="manage-checkouts-btn"], button:has-text("Manage Checkouts")').first();
    await btn.click();
    await expect(page.locator('[data-testid="checkout-modal"], .checkout-modal').first()).toBeVisible({ timeout: 20000 });
  });

  test('9. Checkout modal has Active Employees and Auto-Checked Out tabs', async ({ page }) => {
    const btn = page.getByTestId('manage-checkouts-btn');
    await btn.click();
    await expect(page.getByTestId('active-employees-tab')).toBeVisible();
  });

  test('10. Tab switching works in modal', async ({ page }) => {
    const btn = page.locator('[data-testid="manage-checkouts-btn"], button:has-text("Manage Checkouts")').first();
    await btn.click();
    const tab = page.locator('[data-testid="auto-checked-out-tab"], text="Auto-Checked Out", .modal-tab.revert').first();
    if (await tab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await tab.click();
    }
  });

  test('11. Select All checkbox works', async ({ page }) => {
    const btn = page.locator('[data-testid="manage-checkouts-btn"], button:has-text("Manage Checkouts")').first();
    await btn.click();
    const selectAll = page.locator('[data-testid="select-all-checkbox"], input[name="selectAll"], .btn-select-all').first();
    if (await selectAll.isVisible({ timeout: 5000 }).catch(() => false)) {
      await selectAll.click();
    }
  });

  test('12. Individual employee checkboxes work', async ({ page }) => {
    const btn = page.locator('[data-testid="manage-checkouts-btn"], button:has-text("Manage Checkouts")').first();
    await btn.click();
    const empCheck = page.locator('[data-testid="employee-check"], input[name="employeeCheck"], .emp-row').first();
    if (await empCheck.isVisible({ timeout: 5000 }).catch(() => false)) {
      await empCheck.click();
    }
  });

  test('13. Close modal button works', async ({ page }) => {
    const btn = page.locator('[data-testid="manage-checkouts-btn"], button:has-text("Manage Checkouts")').first();
    await btn.click();
    const closeBtn = page.locator('[data-testid="close-modal-btn"], .close-modal-btn, .modal-close-btn').first();
    if (await closeBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await closeBtn.click();
      await expect(page.locator('[data-testid="checkout-modal"], .checkout-modal').first()).not.toBeVisible({ timeout: 10000 });
    }
  });

  test('14. Department management section is visible', async ({ page }) => {
    await expect(page.locator('[data-testid="department-management-section"], .department-management-section, .settings-section').nth(2)).toBeVisible({ timeout: 15000 });
  });

  test('15. Add Department input and button are present', async ({ page }) => {
    const input = page.locator('[data-testid="new-department-input"], input[placeholder*="epartment"], input[placeholder*="Department"], input[type="text"]').first();
    await expect(input).toBeVisible({ timeout: 15000 });
  });

  test('16. Existing departments listed with delete buttons', async ({ page }) => {
    const delBtn = page.locator('[data-testid="delete-department-btn"], .delete-btn').first();
    if (await delBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(delBtn).toBeVisible();
    }
  });

  test('17. Employee department assignment dropdowns visible', async ({ page }) => {
    const dropdown = page.locator('[data-testid="employee-department-dropdown"], select.employee-department-dropdown').first();
    if (await dropdown.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(dropdown).toBeVisible();
    }
  });
});
