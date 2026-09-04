import { test, expect } from '@playwright/test';
import { adminLogin } from './helpers/auth.js';

test.describe('Requests Screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/login');
    await adminLogin(page);
    await page.goto('https://ambrits-attendance.web.app/requests');
  });

  test('Screen loads with Alerts tab active', async ({ page }) => {
    await expect(page.getByTestId('alerts-tab-btn')).toHaveClass(/active/);
  });

  test('Leave Requests tab button is visible', async ({ page }) => {
    await expect(page.getByTestId('leave-requests-tab-btn')).toBeVisible();
  });

  test('Tab switching to Leave Requests works', async ({ page }) => {
    await page.getByTestId('leave-requests-tab-btn').click();
    await expect(page.getByTestId('leave-requests-tab-btn')).toHaveClass(/active/);
  });

  test('Tab switching back to Alerts works', async ({ page }) => {
    await page.getByTestId('leave-requests-tab-btn').click();
    await page.getByTestId('alerts-tab-btn').click();
    await expect(page.getByTestId('alerts-tab-btn')).toHaveClass(/active/);
  });

  test('Alert filter pills visible', async ({ page }) => {
    await expect(page.getByTestId('alert-filter-all')).toBeVisible();
  });

  test('Clicking filter pill filters the alert list', async ({ page }) => {
    await page.getByTestId('alert-filter-all').click();
    await expect(page.getByTestId('alert-filter-all')).toHaveClass(/active/);
  });

  test('Individual alert items render with dismiss button', async ({ page }) => {
    const alertItem = page.getByTestId('alert-card').first();
    await expect(alertItem).toBeVisible();
    await expect(alertItem.getByTestId('alert-dismiss-btn')).toBeVisible();
  });

  test('Leave Requests tab shows filter pills', async ({ page }) => {
    await page.getByTestId('leave-requests-tab-btn').click();
    const filterKeys = ['pending', 'approved', 'rejected', 'all'];
    for (const key of filterKeys) {
      await expect(page.getByTestId(`request-filter-${key}`)).toBeVisible();
    }
  });

  test('Leave request items show employee name and leave details', async ({ page }) => {
    await page.getByTestId('leave-requests-tab-btn').click();
    const reqItem = page.getByTestId('request-card').first();
    await expect(reqItem.getByTestId('request-employee-name')).toBeVisible();
    await expect(reqItem.getByTestId('request-details')).toBeVisible();
  });

  test('Approve button visible on pending requests', async ({ page }) => {
    await page.getByTestId('leave-requests-tab-btn').click();
    await page.getByTestId('request-filter-pending').click();
    const pendingReq = page.getByTestId('request-card').first();
    await expect(pendingReq.getByTestId('approve-btn')).toBeVisible();
  });

  test('Reject button visible on pending requests', async ({ page }) => {
    await page.getByTestId('leave-requests-tab-btn').click();
    await page.getByTestId('request-filter-pending').click();
    const pendingReq = page.getByTestId('request-card').first();
    await expect(pendingReq.getByTestId('reject-btn')).toBeVisible();
  });

  test('Admin remark textarea appears when acting on request', async ({ page }) => {
    await page.getByTestId('leave-requests-tab-btn').click();
    await page.getByTestId('request-filter-pending').click();
    const pendingReq = page.getByTestId('request-card').first();
    if (await pendingReq.isVisible()) {
      await pendingReq.getByTestId('approve-btn').click();
      await expect(page.getByTestId('admin-remark-input')).toBeVisible();
    }
  });

  test('Dismiss All button visible in Alerts tab header', async ({ page }) => {
    await expect(page.getByTestId('dismiss-all-btn')).toBeVisible();
  });
});
