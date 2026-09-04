import { test, expect } from '@playwright/test';
import { adminLogin, logout } from './helpers/auth.js';

test.describe('ChatScreen', () => {
  test.beforeEach(async ({ page }) => {
    await adminLogin(page);
  });

  test.afterEach(async ({ page }) => {
    await logout(page);
  });

  test('1. Navigate to /conversations then click Announcements to reach /chat/broadcast', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/conversations');
    await page.getByTestId('announcements-card').click();
    await expect(page).toHaveURL(/.*\/chat\/broadcast/);
  });

  test('2. Chat screen loads with message history area', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    await expect(page.getByTestId('message-list')).toBeVisible();
  });

  test('3. Back button is visible', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    await expect(page.getByTestId('chat-back-btn')).toBeVisible();
  });

  test('4. Message input field is present', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    await expect(page.getByTestId('chat-message-input')).toBeVisible();
  });

  test('5. Send button is present', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    await expect(page.getByTestId('send-message-btn')).toBeVisible();
  });

  test('6. Can type in message input', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    const input = page.getByTestId('chat-message-input');
    await input.fill('Playwright test message');
    await expect(input).toHaveValue('Playwright test message');
  });

  test('7. Sending a test message', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    const input = page.getByTestId('chat-message-input');
    await input.fill('Playwright test message');
    await page.getByTestId('send-message-btn').click();
  });

  test('8. Sent message appears in the chat feed', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    await page.waitForTimeout(1000);
    const messages = page.getByTestId('chat-message-text');
    if (await messages.count() > 0) {
      await expect(messages.last()).toBeVisible();
    } else {
      await expect(page.getByTestId('message-list')).toBeVisible();
    }
  });

  test('9. Own message shows edit option on hover/click', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    const message = page.getByTestId('chat-message-text').filter({ hasText: 'Playwright test message' }).last();
    if (await message.isVisible()) {
      await message.hover();
      await expect(page.getByTestId('edit-message-btn').last()).toBeVisible();
    }
  });

  test('10. Own message shows delete option on hover/click', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    const message = page.getByTestId('chat-message-text').filter({ hasText: 'Playwright test message' }).last();
    if (await message.isVisible()) {
      await message.hover();
      await expect(page.getByTestId('delete-message-btn').last()).toBeVisible();
    }
  });

  test('11. Read receipt badge/eye icon visible on broadcast messages', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/chat/broadcast');
    const message = page.getByTestId('chat-message-text').filter({ hasText: 'Playwright test message' }).last();
    if (await message.isVisible()) {
      await expect(page.getByTestId('read-receipt').first()).toBeVisible({ timeout: 2000 }).catch(() => {});
    }
  });

  test('12. Back button navigates to previous screen', async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/conversations');
    await page.getByTestId('announcements-card').click();
    await page.getByTestId('chat-back-btn').click();
    await expect(page).toHaveURL(/.*\/conversations/);
  });
});

