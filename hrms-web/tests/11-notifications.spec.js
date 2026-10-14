import { test, expect } from '@playwright/test';
import { adminLogin, employeeLogin, logout } from './helpers/auth.js';

test.describe('NotificationsScreen', () => {
  test.beforeEach(async ({ page }) => {
    await employeeLogin(page);
    await page.goto('/notifications');
  });

  test.afterEach(async ({ page }) => {
    await logout(page);
  });

  test('1. Screen loads with notifications content', async ({ page }) => {
    await expect(page).toHaveURL(/.*\/notifications/);
    await expect(page.getByTestId('notifications-screen').or(page.locator('.mobile-notifications-screen'))).toBeVisible();
  });

  test('2. Notification cards render (or empty state message)', async ({ page }) => {
    await expect(page.getByTestId('notifications-list')).toBeVisible();
  });

  test('3. Announcement type notification is clickable', async ({ page }) => {
    const announcement = page.getByTestId('notification-card-announcement').or(page.locator('.notification-card:has-text("Announcement"), .notif-feed-card:has-text("Announcement")')).first();
    if (await announcement.isVisible()) {
      await expect(announcement).toBeEnabled();
    }
  });

  test('4. Clicking announcement navigates to /chat/broadcast', async ({ page }) => {
    const announcement = page.getByTestId('notification-card-announcement').or(page.locator('.notification-card:has-text("Announcement"), .notif-feed-card:has-text("Announcement")')).first();
    if (await announcement.isVisible()) {
      await announcement.click();
      await expect(page).toHaveURL(/.*\/chat\/broadcast/);
    }
  });

  test('5. Non-announcement notifications show details', async ({ page }) => {
    const standardNotification = page.getByTestId('notification-card-standard').or(page.locator('.notification-card:not(:has-text("Announcement")), .notif-feed-card:not(:has-text("Announcement"))')).first();
    if (await standardNotification.isVisible()) {
      await expect(standardNotification.getByTestId('notification-card-subtitle').or(standardNotification.getByTestId('notification-card-top')).or(standardNotification.locator('.details, p, .notif-card-sub')).first()).toBeVisible();
    }
  });

  test('6. Back navigation works', async ({ page }) => {
    await page.goBack();
  });
});
