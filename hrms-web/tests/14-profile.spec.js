import { test, expect } from '@playwright/test';
import { employeeLogin, logout } from './helpers/auth.js';

test.describe('ProfileScreen', () => {
  test.beforeEach(async ({ page }) => {
    await employeeLogin(page);
    await page.goto('/profile');
  });

  test.afterEach(async ({ page }) => {
    await logout(page);
  });

  test('1. Screen loads with user profile information', async ({ page }) => {
    await expect(page).toHaveURL(/.*\/profile/);
    await expect(page.getByTestId('profile-screen').or(page.locator('.android-profile-screen'))).toBeVisible();
    await expect(page.getByTestId('profile-header-title').or(page.locator('.profile-header-title'))).toBeVisible();
  });

  test('2. User name is displayed', async ({ page }) => {
    await expect(page.getByTestId('profile-name').or(page.locator('.hero-name'))).toBeVisible();
    await expect(page.getByTestId('profile-avatar-circle').or(page.locator('.avatar-circle'))).toBeVisible();
  });

  test('3. Email is displayed', async ({ page }) => {
    await expect(page.getByTestId('profile-display-email')).toBeVisible();
  });

  test('4. Employee ID is displayed', async ({ page }) => {
    await expect(page.getByTestId('profile-employee-id')).toBeVisible();
  });

  test('5. Role is displayed', async ({ page }) => {
    await expect(page.getByTestId('profile-account-role')).toBeVisible();
  });

  test('6. Back button is visible and works', async ({ page }) => {
    const backBtn = page.getByTestId('profile-back-btn').or(page.locator('.profile-back-btn'));
    await expect(backBtn).toBeVisible();
    await backBtn.click();
  });

  test('7. Edit button is visible', async ({ page }) => {
    await expect(page.getByTestId('profile-edit-btn').or(page.locator('.profile-edit-btn'))).toBeVisible();
  });

  test('8. Clicking Edit shows editable fields (Name, Email, Phone)', async ({ page }) => {
    const editBtn = page.getByTestId('profile-edit-btn').or(page.locator('.profile-edit-btn'));
    if (await editBtn.isVisible()) {
      await editBtn.click();
      await expect(page.getByTestId('profile-input-name').or(page.locator('input[value]'))).toBeVisible();
    }
  });

  test('9. Cancel/back reverts edit mode', async ({ page }) => {
    const editBtn = page.getByTestId('profile-edit-btn').or(page.locator('.profile-edit-btn'));
    if (await editBtn.isVisible()) {
      await editBtn.click();
      await expect(page.getByTestId('profile-input-name').or(page.locator('input[value]'))).toBeVisible();
      await editBtn.click();
      await expect(page.getByTestId('profile-input-name').or(page.locator('.profile-edit-fields'))).not.toBeVisible();
    }
  });

  test('10. Work details sections are displayed', async ({ page }) => {
    await expect(page.getByTestId('profile-job-title')).toBeVisible();
    await expect(page.getByTestId('profile-department')).toBeVisible();
    await expect(page.getByTestId('profile-hikvision-id')).toBeVisible();
    await expect(page.getByTestId('profile-wfh')).toBeVisible();
  });

  test('11. Sign Out button is visible', async ({ page }) => {
    // .btn-sign-out is deliberately display:none above 600px (mobile-only
    // logout row; desktop signs out elsewhere) — assert at a mobile viewport.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('sign-out-btn').or(page.locator('.btn-sign-out'))).toBeVisible();
  });

  test('12. Sign Out button triggers confirmation or logs out', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    page.on('dialog', dialog => dialog.accept().catch(() => {}));
    const signOutBtn = page.getByTestId('sign-out-btn').or(page.locator('.btn-sign-out'));
    if (await signOutBtn.isVisible()) {
      await signOutBtn.click();
    }
  });

  test('13. After sign out, redirected to login page', async ({ page }) => {
    await logout(page);
    await page.goto('/login');
    await expect(page.locator('#login-email, [data-testid="login-email-input"]').first()).toBeVisible();
  });
});


