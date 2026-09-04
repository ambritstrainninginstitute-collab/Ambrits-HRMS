import { test, expect } from '@playwright/test';

const BASE_URL = 'https://ambrits-attendance.web.app';

test.describe('Ambrits Attendance Web E2E Verification', () => {

  test('Admin Flow: Login, Open Settings, and Force Checkout', async ({ page }) => {
    // 1. Navigate to Web App
    await page.goto(BASE_URL);
    await expect(page).toHaveTitle(/Ambrits Attendance/i);

    // 2. Perform Admin Login
    console.log('Logging in as admin...');
    await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
    await page.fill('input[type="password"]', 'REDACTED****');
    await page.click('button[type="submit"]');

    // Wait for Dashboard to Load
    await page.waitForURL('**/admin');
    await expect(page.locator('text=Team Management')).toBeVisible();

    // 3. Navigate to System Settings
    console.log('Navigating to Settings...');
    // Click on Settings icon or link in the sidebar or bottom navigation
    await page.click('a[href="/settings"], button:has-text("Settings"), .nav-item:has-text("Settings")');
    await page.waitForURL('**/settings');
    await expect(page.locator('text=Office Hours')).toBeVisible();

    // 4. Trigger Manage Checkouts modal
    console.log('Opening Checkout Management Modal...');
    const manageBtn = page.locator('button:has-text("Manage Checkouts")');
    await expect(manageBtn).toBeEnabled();
    await manageBtn.click();

    // Verify modal elements loaded
    const modalHeader = page.locator('h3:has-text("Checkout Management")');
    await expect(modalHeader).toBeVisible();

    // 5. Select Active Check-ins tab and click Select All
    console.log('Toggling active check-ins tab selection...');
    const activeTab = page.locator('.modal-tab:has-text("Active Check-ins")');
    await activeTab.click();

    // If records are present, test selecting and checking out
    const selectAllBtn = page.locator('button:has-text("Select All")');
    const noRecords = page.locator('text=No records found');
    
    if (await selectAllBtn.isVisible()) {
      await selectAllBtn.click();
      console.log('Records selected. Initiating Force Checkout...');
      
      // Setup dialog handler to auto-accept confirmation alert
      page.once('dialog', async dialog => {
        expect(dialog.message()).toContain('Force checkout');
        await dialog.accept();
      });

      const forceBtn = page.locator('button:has-text("Force Checkout selected")');
      await forceBtn.click();

      // Check success feedback Toast
      const successToast = page.locator('.toast.success, text=checked out');
      await expect(successToast).toBeVisible();
      console.log('Force Checkout completed successfully.');
    } else if (await noRecords.isVisible()) {
      console.log('No active check-ins available today for testing checkout.');
    }

    // 6. Revert Checkout Flow
    const revertTab = page.locator('.modal-tab:has-text("Revert Checkouts")');
    await revertTab.click();

    if (await selectAllBtn.isVisible()) {
      await selectAllBtn.click();
      console.log('Closed records selected. Restoring checkouts...');

      page.once('dialog', async dialog => {
        expect(dialog.message()).toContain('Revert auto-checkout');
        await dialog.accept();
      });

      const revertBtn = page.locator('button:has-text("Revert Auto-Checkout")');
      await revertBtn.click();

      const successToast = page.locator('.toast.success, text=restored');
      await expect(successToast).toBeVisible();
      console.log('Checkouts restored successfully.');
    } else if (await noRecords.isVisible()) {
      console.log('No closed checkouts available today for testing revert.');
    }

    // Close Modal
    await page.click('button.modal-close-btn');
    await expect(modalHeader).not.toBeVisible();
  });
});
