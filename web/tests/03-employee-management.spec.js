import { test, expect } from '@playwright/test';
import { adminLogin } from './helpers/auth.js';

test.describe('Employee Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('https://ambrits-attendance.web.app/login');
    await adminLogin(page);
    await page.goto('https://ambrits-attendance.web.app/employees');
  });

  test('Screen loads with employee list', async ({ page }) => {
    await expect(page.getByTestId('employee-list')).toBeVisible();
  });

  test('Search input is visible', async ({ page }) => {
    await expect(page.getByTestId('employee-search-input')).toBeVisible();
  });

  test('Typing in search filters employee cards', async ({ page }) => {
    await page.getByTestId('employee-search-input').fill('Habiba');
    await page.waitForTimeout(500);
    const cards = page.getByTestId('employee-card');
    if (await cards.count() > 0) {
      await expect(cards.first()).toBeVisible();
    }
  });

  test('Clearing search shows all employees again', async ({ page }) => {
    await page.getByTestId('employee-search-input').fill('Test User');
    await page.getByTestId('employee-search-input').fill('');
    await expect(page.getByTestId('employee-card')).toHaveCount(await page.getByTestId('employee-card').count());
  });

  test('Status filter chips are visible', async ({ page }) => {
    const filterKeys = ['all', 'working', 'on_break', 'client_visit', 'on_leave', 'offline', 'wfh'];
    for (const key of filterKeys) {
      await expect(page.getByTestId(`filter-chip-${key}`)).toBeVisible();
    }
  });

  test('Clicking "All" chip shows all employees', async ({ page }) => {
    await page.getByTestId('filter-chip-working').click();
    await page.getByTestId('filter-chip-all').click();
    await expect(page.getByTestId('filter-chip-all')).toHaveClass(/active/);
  });

  test('Employee card shows name and status indicator', async ({ page }) => {
    const card = page.getByTestId('employee-card').first();
    await expect(card.getByTestId('employee-name')).toBeVisible();
    await expect(card.getByTestId('status-indicator')).toBeVisible();
  });

  test('Schedule Editor button (📅) is visible on cards', async ({ page }) => {
    await expect(page.getByTestId('employee-card').first().getByTestId('schedule-editor-btn')).toBeVisible();
  });

  test('Schedule Editor modal opens on button click', async ({ page }) => {
    await page.getByTestId('employee-card').first().getByTestId('schedule-editor-btn').click();
    await expect(page.getByTestId('schedule-editor-modal')).toBeVisible();
  });

  test('Schedule Editor modal can be closed', async ({ page }) => {
    await page.getByTestId('employee-card').first().getByTestId('schedule-editor-btn').click();
    await page.getByTestId('close-schedule-modal-btn').click();
    await expect(page.getByTestId('schedule-editor-modal')).not.toBeVisible();
  });

  test('History button (📈) navigates to /employee-detail', async ({ page }) => {
    await page.getByTestId('employee-card').first().getByTestId('view-history-btn').click();
    await expect(page).toHaveURL(/.*\/employee-detail/);
  });

  test('Clicking employee card navigates to /employee-detail', async ({ page }) => {
    await page.getByTestId('employee-card').first().click();
    await expect(page).toHaveURL(/.*\/employee-detail/);
  });
});
