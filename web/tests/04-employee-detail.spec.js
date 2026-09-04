import { test, expect } from '@playwright/test';
import { adminLogin } from './helpers/auth.js';

test.describe('Employee Detail', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/login');
    await adminLogin(page);
    await page.goto('https://ambrits-attendance.web.app/employees');
    await page.locator('.employee-card').first().click();
  });

  test('Screen loads with employee name visible', async ({ page }) => {
    await expect(page.getByTestId('employee-name-title')).toBeVisible();
  });

  test('Back button is visible and works (navigates to /employees)', async ({ page }) => {
    const backBtn = page.getByTestId('back-btn');
    await expect(backBtn).toBeVisible();
    await backBtn.click();
    await expect(page).toHaveURL(/.*\/employees/);
  });

  test('Edit Profile button is visible', async ({ page }) => {
    await expect(page.getByTestId('edit-profile-btn')).toBeVisible();
  });

  test('Clicking Edit Profile shows editable form fields', async ({ page }) => {
    await page.getByTestId('edit-profile-btn').click();
    await expect(page.getByTestId('edit-name-input')).toBeEditable();
  });

  test('Form has Name, Email, Job Title, Department, Phone, Hikvision ID fields', async ({ page }) => {
    await page.getByTestId('edit-profile-btn').click();
    await expect(page.getByTestId('edit-name-input')).toBeVisible();
    await expect(page.getByTestId('edit-email-input')).toBeVisible();
    await expect(page.getByTestId('edit-job-title-input')).toBeVisible();
    await expect(page.getByTestId('edit-department-select')).toBeVisible();
    await expect(page.getByTestId('edit-phone-input')).toBeVisible();
    await expect(page.getByTestId('edit-hikvision-id-input')).toBeVisible();
  });

  test('Cancel edit reverts to display mode', async ({ page }) => {
    await page.getByTestId('edit-profile-btn').click();
    await page.getByTestId('edit-cancel-btn').click();
    await expect(page.getByTestId('edit-name-input')).not.toBeVisible();
  });

  test('Day cards render in timeline section', async ({ page }) => {
    await expect(page.getByTestId('day-card').first()).toBeVisible();
  });

  test('Day card can be expanded to show details', async ({ page }) => {
    const card = page.getByTestId('day-card').first();
    if (await card.isVisible()) {
      await card.click();
      await expect(card.getByTestId('details-section')).toBeVisible();
    }
  });

  test('Expanded day card shows check-in/out times', async ({ page }) => {
    const card = page.getByTestId('day-card').first();
    await card.click();
    await expect(card.getByTestId('day-check-in-out')).toBeVisible();
  });

  test('Correct button visible on day card', async ({ page }) => {
    const card = page.getByTestId('day-card').first();
    await card.click();
    await expect(card.getByTestId('correct-btn').first()).toBeVisible();
  });

  test('Clicking Correct opens time correction modal', async ({ page }) => {
    const card = page.getByTestId('day-card').first();
    await card.click();
    await card.getByTestId('correct-btn').first().click();
    await expect(page.getByTestId('correction-modal')).toBeVisible();
  });

  test('Time correction modal has hour, minute, AM/PM selectors and reason field', async ({ page }) => {
    const card = page.getByTestId('day-card').first();
    await card.click();
    await card.getByTestId('correct-btn').first().click();
    const modal = page.getByTestId('correction-modal');
    await expect(modal.getByTestId('correct-hour-select')).toBeVisible();
    await expect(modal.getByTestId('correct-minute-select')).toBeVisible();
    await expect(modal.getByTestId('correct-ampm-select')).toBeVisible();
    await expect(modal.getByTestId('correct-reason-input')).toBeVisible();
  });

  test('Cancel closes correction modal', async ({ page }) => {
    const card = page.getByTestId('day-card').first();
    await card.click();
    await card.getByTestId('correct-btn').first().click();
    await page.getByTestId('correct-cancel-btn').click();
    await expect(page.getByTestId('correction-modal')).not.toBeVisible();
  });

  test('Verify Missed Checkout button visible on relevant cards', async ({ page }) => {
    const missingCard = page.locator('.day-card.missed-checkout').first();
    if (await missingCard.count() > 0) {
      await missingCard.click();
      await expect(missingCard.getByTestId('verify-missed-checkout-btn')).toBeVisible();
    }
  });

  test('Force Checkout button visible on relevant cards', async ({ page }) => {
    const forceCard = page.locator('.day-card.needs-force-checkout').first();
    if (await forceCard.count() > 0) {
      await forceCard.click();
      await expect(forceCard.getByTestId('force-checkout-btn')).toBeVisible();
    }
  });
});
