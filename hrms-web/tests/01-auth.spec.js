import { test, expect } from '@playwright/test';
import { adminLogin, employeeLogin, logout } from './helpers/auth.js';

test.describe('Auth', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('Login page renders with email and password fields', async ({ page }) => {
    await expect(page.getByTestId('login-email-input')).toBeVisible();
    await expect(page.getByTestId('login-password-input')).toBeVisible();
  });

  test('Empty form submission shows validation/error', async ({ page }) => {
    await page.getByTestId('login-submit-btn').click();
    await expect(page.getByTestId('toast-error').first()).toBeVisible();
  });

  test('Show/Hide password toggle works (click eye icon, check input type changes)', async ({ page }) => {
    const passwordInput = page.getByTestId('login-password-input');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByTestId('toggle-password-btn').click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
  });

  test('Invalid credentials show error toast/message', async ({ page }) => {
    await page.getByTestId('login-email-input').fill('invalid@example.com');
    await page.getByTestId('login-password-input').fill('wrongpass');
    await page.getByTestId('login-submit-btn').click();
    await expect(page.getByTestId('toast-error')).toBeVisible();
  });

  test('Successful admin login redirects to /admin', async ({ page }) => {
    await adminLogin(page);
    await expect(page).toHaveURL(/.*\/admin/);
  });

  test('Logout from admin, then successful employee login redirects to /dashboard', async ({ page }) => {
    await adminLogin(page);
    await logout(page);
    await employeeLogin(page);
    await expect(page).toHaveURL(/.*\/dashboard/);
  });

  test('Forgot password modal opens when clicking "Forgot password?"', async ({ page }) => {
    await page.getByTestId('forgot-password-link').click();
    await expect(page.getByTestId('forgot-password-modal')).toBeVisible();
  });

  test('Forgot password modal has email field, Send Link, and Cancel buttons', async ({ page }) => {
    await page.getByTestId('forgot-password-link').click();
    const modal = page.getByTestId('forgot-password-modal');
    await expect(modal.getByTestId('forgot-password-email-input')).toBeVisible();
    await expect(modal.getByTestId('forgot-password-submit-btn')).toBeVisible();
    await expect(modal.getByTestId('forgot-password-cancel-btn')).toBeVisible();
  });

  test('Cancel button closes forgot password modal', async ({ page }) => {
    await page.getByTestId('forgot-password-link').click();
    await page.getByTestId('forgot-password-modal').getByTestId('forgot-password-cancel-btn').click();
    await expect(page.getByTestId('forgot-password-modal')).not.toBeVisible();
  });

});
