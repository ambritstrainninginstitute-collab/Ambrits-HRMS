import { test, expect } from '@playwright/test';
import { adminLogin } from './helpers/auth.js';

test.describe('Admin Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/login');
    await adminLogin(page);
    await expect(page).toHaveURL(/.*\/admin/);
  });

  test('Dashboard loads with stats cards visible', async ({ page }) => {
    await expect(page.getByTestId('stat-active')).toBeVisible();
    await expect(page.getByTestId('stat-late')).toBeVisible();
    await expect(page.getByTestId('stat-left')).toBeVisible();
    await expect(page.getByTestId('stat-leave')).toBeVisible();
    await expect(page.getByTestId('stat-pending')).toBeVisible();
  });

  test('Attendance Rate circular ring/chart renders', async ({ page }) => {
    await expect(page.getByTestId('attendance-rate-chart')).toBeVisible();
  });

  test('7-Day Pulse trend chart renders', async ({ page }) => {
    await expect(page.getByTestId('pulse-trend-chart')).toBeVisible();
  });

  test('Notification bell icon is visible', async ({ page }) => {
    await expect(page.getByTestId('notification-bell')).toBeVisible();
  });

  test('Bell icon click navigates to /requests', async ({ page }) => {
    await page.getByTestId('notification-bell').click();
    await expect(page).toHaveURL(/.*\/requests/);
  });

  test('Filter chips are visible', async ({ page }) => {
    const filters = ['all', 'working', 'wfh', 'on_break', 'client_visit', 'on_leave', 'left'];
    for (const filter of filters) {
      await expect(page.getByTestId(`filter-chip-${filter}`)).toBeVisible();
    }
  });

  test('Clicking filter chip "Working" filters the feed', async ({ page }) => {
    await page.getByTestId('filter-chip-working').click();
    await expect(page.getByTestId('filter-chip-working')).toHaveClass(/active/);
  });

  test('Clicking filter chip "All" shows all records', async ({ page }) => {
    await page.getByTestId('filter-chip-working').click();
    await page.getByTestId('filter-chip-all').click();
    await expect(page.getByTestId('filter-chip-all')).toHaveClass(/active/);
  });

  test('Employee cards in feed show name and status', async ({ page }) => {
    const cards = page.getByTestId('employee-feed-card');
    if (await cards.count() > 0) {
      await expect(cards.first().getByTestId('employee-name')).toBeVisible();
      await expect(cards.first().getByTestId('employee-status')).toBeVisible();
    } else {
      await expect(page.getByTestId('employee-feed-list')).toBeVisible();
    }
  });

  test('Navigate back from /requests to /admin', async ({ page }) => {
    await page.getByTestId('notification-bell').click();
    await expect(page).toHaveURL(/.*\/requests/);
    await page.goBack();
    await expect(page).toHaveURL(/.*\/admin/);
  });
});
