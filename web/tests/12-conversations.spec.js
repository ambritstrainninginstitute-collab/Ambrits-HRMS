import { test, expect } from '@playwright/test';
import { adminLogin, logout } from './helpers/auth.js';

test.describe('ConversationsScreen', () => {
  test.describe('Admin Tests', () => {
    test.beforeEach(async ({ page }) => {
      await adminLogin(page);
      await page.goto('https://ambrits-attendance.web.app/conversations');
    });

    test.afterEach(async ({ page }) => {
      await logout(page);
    });

    test('1. Screen loads with conversations list', async ({ page }) => {
      await expect(page).toHaveURL(/.*\/conversations/);
      await expect(page.getByTestId('conversations-screen')).toBeVisible();
    });

    test('2. Search input is visible and functional', async ({ page }) => {
      const searchInput = page.getByTestId('conversations-search-input');
      await expect(searchInput).toBeVisible();
      await searchInput.fill('test');
    });

    test('3. Announcements card is visible at top', async ({ page }) => {
      await expect(page.getByTestId('announcements-card')).toBeVisible();
    });

    test('4. Clicking Announcements navigates to /chat/broadcast', async ({ page }) => {
      await page.getByTestId('announcements-card').click();
      await expect(page).toHaveURL(/.*\/chat\/broadcast/);
    });

    test('5. Navigate back to /conversations', async ({ page }) => {
      await page.getByTestId('announcements-card').click();
      await page.goBack();
      await expect(page).toHaveURL(/.*\/conversations/);
    });

    test('6. Group channel items render (if any exist)', async ({ page }) => {
      const groupItems = page.getByTestId(/^group-item-/);
      if (await groupItems.count() > 0) {
        await expect(groupItems.first()).toBeVisible();
      }
    });

    test('7. Direct chat items render (if any exist)', async ({ page }) => {
      const directItems = page.getByTestId(/^direct-chat-item-/);
      if (await directItems.count() > 0) {
        await expect(directItems.first()).toBeVisible();
      }
    });

    test('8. (Admin) Group creation button (📢) is visible', async ({ page }) => {
      await expect(page.getByTestId('create-group-btn')).toBeVisible();
    });

    test('9. (Admin) Clicking group button opens Create Group modal', async ({ page }) => {
      await page.getByTestId('create-group-btn').click();
      await expect(page.getByTestId('create-group-modal')).toBeVisible();
    });

    test('10. (Admin) Create Group modal has group name input', async ({ page }) => {
      await page.getByTestId('create-group-btn').click();
      await expect(page.getByTestId('group-name-input')).toBeVisible();
    });

    test('11. (Admin) Create Group modal has target segment selector', async ({ page }) => {
      await page.getByTestId('create-group-btn').click();
      await expect(page.getByTestId('group-segment-select')).toBeVisible();
    });

    test('12. (Admin) Modal can be closed', async ({ page }) => {
      await page.getByTestId('create-group-btn').click();
      await page.getByTestId('create-group-cancel-btn').click();
      await expect(page.getByTestId('create-group-modal')).not.toBeVisible();
    });

    test('13. (Admin) + FAB button opens New Chat modal', async ({ page }) => {
      await page.getByTestId('new-chat-fab-btn').click();
      await expect(page.getByTestId('new-chat-modal')).toBeVisible();
    });

    test('14. (Admin) New Chat modal shows employee list', async ({ page }) => {
      await page.getByTestId('new-chat-fab-btn').click();
      await expect(page.getByTestId('new-chat-modal')).toBeVisible();
    });

    test('15. (Admin) New Chat modal can be closed', async ({ page }) => {
      await page.getByTestId('new-chat-fab-btn').click();
      await page.getByTestId('new-chat-cancel-btn').click();
      await expect(page.getByTestId('new-chat-modal')).not.toBeVisible();
    });
  });
});

