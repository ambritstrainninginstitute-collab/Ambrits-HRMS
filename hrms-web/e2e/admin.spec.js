import { test, expect } from './fixtures';
import { loginAndSaveState } from './authHelper';

async function ensureAdminLoggedIn(page) {
  const targetDashboardLocator = '.mobile-app-header, .main-layout-container, .bottom-nav, header';
  await loginAndSaveState(
    page,
    'admin',
    'ambritstrainninginstitute@gmail.com',
    process.env.TEST_ADMIN_PASSWORD,
    targetDashboardLocator
  );
  if (!page.url().includes('/admin')) {
    await page.goto('/admin').catch(() => {});
  }
}

test.describe('Admin Dashboard E2E Spec', () => {
  test.beforeEach(async ({ page }) => {
    await ensureAdminLoggedIn(page);
  });

  test('Manage Checkouts Modal in Settings', async ({ page }) => {
    // Navigate to Settings tab
    const settingsNav = page.locator('.bottom-nav-item:has-text("Settings")');
    await expect(settingsNav).toBeVisible({ timeout: 15000 });
    await settingsNav.click();

    // Verify Settings screen loaded
    await expect(page.locator('h2.section-title:has-text("OFFICE HOURS")')).toBeVisible({ timeout: 15000 });

    // Open Manage Checkouts modal
    const manageBtn = page.locator('button.btn-open-modal');
    await expect(manageBtn).toBeVisible({ timeout: 10000 });
    await manageBtn.click();

    // Verify modal visible
    const modalHeader = page.locator('.modal-header h3:has-text("Checkout Management")');
    await expect(modalHeader).toBeVisible({ timeout: 10000 });

    // Test tab switching between "Active Check-ins" and "Revert Checkouts"
    const activeTab = page.locator('button.modal-tab:has-text("Active Check-ins")');
    const revertTab = page.locator('button.modal-tab:has-text("Revert Checkouts")');

    await expect(activeTab).toBeVisible();
    await expect(revertTab).toBeVisible();

    await activeTab.click();
    await expect(activeTab).toHaveClass(/active/);

    await revertTab.click();
    await expect(revertTab).toHaveClass(/active/);

    await activeTab.click();
    await expect(activeTab).toHaveClass(/active/);

    // Test selection checkboxes / Select All / Deselect All
    const selectAllBtn = page.locator('button.btn-select-all');
    if (await selectAllBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      const initialText = await selectAllBtn.innerText();
      await selectAllBtn.click();
      const toggledText = await selectAllBtn.innerText();
      expect(toggledText).not.toBe(initialText);
      await selectAllBtn.click();
    }

    // Test Force Checkout button with native dialog handling if active records present
    const forceBtn = page.locator('button.btn-footer-action.force');
    if (await forceBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      const isDisabled = await forceBtn.isDisabled();
      if (!isDisabled) {
        page.once('dialog', async (dialog) => {
          expect(dialog.message()).toContain('Force checkout');
          await dialog.accept();
        });
        await forceBtn.click();
      }
    }

    // Test Revert Auto-Checkout button on Revert tab
    await revertTab.click();
    const revertActionBtn = page.locator('button.btn-footer-action.revert');
    if (await revertActionBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      const isDisabled = await revertActionBtn.isDisabled();
      if (!isDisabled) {
        page.once('dialog', async (dialog) => {
          expect(dialog.message()).toContain('Revert auto-checkout');
          await dialog.accept();
        });
        await revertActionBtn.click();
      }
    }

    // Close modal
    const closeBtn = page.locator('button.modal-close-btn');
    await closeBtn.click();
    await expect(modalHeader).not.toBeVisible();
  });

  test('Employee Management & Shift Scheduling', async ({ page }) => {
    // Navigate to Employees tab
    const empNav = page.locator('.bottom-nav-item:has-text("Employees")');
    await expect(empNav).toBeVisible({ timeout: 15000 });
    await empNav.click();

    // Verify Employee Management screen loaded
    const searchInput = page.locator('input.search-input');
    await expect(searchInput).toBeVisible({ timeout: 15000 });

    // Search employees
    await searchInput.fill('Hannan');
    await page.waitForTimeout(500);
    await searchInput.clear();
    await page.waitForTimeout(500);

    // Filter status chips
    const workingChip = page.locator('button.filter-chip-btn:has-text("Working")');
    const wfhChip = page.locator('button.filter-chip-btn:has-text("WFH Access")');
    const allChip = page.locator('button.filter-chip-btn:has-text("All")');

    await workingChip.click();
    await expect(workingChip).toHaveClass(/active/);

    await wfhChip.click();
    await expect(wfhChip).toHaveClass(/active/);

    await allChip.click();
    await expect(allChip).toHaveClass(/active/);

    // Open Shift Rules modal on an employee card
    const shiftRulesBtn = page.locator('button.footer-action-btn.schedule').first();
    await expect(shiftRulesBtn).toBeVisible({ timeout: 10000 });
    await shiftRulesBtn.click();

    // Verify Shift Rules modal
    const scheduleModal = page.locator('.schedule-editor-card');
    await expect(scheduleModal).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.schedule-editor-header h3')).toHaveText('Shift Rules & Permissions');

    // Scroll modal container to top if needed
    await page.locator('.schedule-editor-card').evaluate(el => el.scrollTop = 0).catch(() => {});

    // Toggle WFH access and Custom Shift Schedule
    const toggleWrappers = scheduleModal.locator('.atm-toggle-wrapper');
    const wfhWrapper = toggleWrappers.nth(0);
    const customScheduleWrapper = toggleWrappers.nth(1);

    const toggles = scheduleModal.locator('input[type="checkbox"]');
    const wfhToggle = toggles.nth(0);
    const customScheduleToggle = toggles.nth(1);

    // Scroll into view & click WFH toggle
    await wfhWrapper.scrollIntoViewIfNeeded().catch(() => {});
    await wfhToggle.scrollIntoViewIfNeeded().catch(() => {});
    if (await wfhWrapper.isVisible().catch(() => false)) {
      await wfhWrapper.click({ force: true });
    } else {
      await wfhToggle.click({ force: true });
    }
    
    // Toggle Custom Schedule
    await customScheduleWrapper.scrollIntoViewIfNeeded().catch(() => {});
    await customScheduleToggle.scrollIntoViewIfNeeded().catch(() => {});
    const isCustomCheckedBefore = await customScheduleToggle.isChecked();
    if (await customScheduleWrapper.isVisible().catch(() => false)) {
      await customScheduleWrapper.click({ force: true });
    } else {
      await customScheduleToggle.click({ force: true });
    }
    const isCustomCheckedAfter = await customScheduleToggle.isChecked();
    expect(isCustomCheckedAfter).toBe(!isCustomCheckedBefore);

    // Verify custom shift inputs if enabled
    if (isCustomCheckedAfter) {
      const startHourInput = scheduleModal.locator('input[type="number"]').first();
      await expect(startHourInput).toBeVisible();
      await startHourInput.fill('9');
    }

    // Test Save Schedule button
    const saveBtn = scheduleModal.locator('button:has-text("Save Schedule")');
    await saveBtn.scrollIntoViewIfNeeded().catch(() => {});
    await saveBtn.click({ force: true });

    // Verify modal closed
    await expect(scheduleModal).not.toBeVisible({ timeout: 15000 });
  });

  test('Admin Dashboard stats render', async ({ page }) => {
    // Navigate to Dashboard tab (first nav item)
    await page.goto('/admin');
    await page.waitForTimeout(1500);

    // Verify dashboard container present
    await expect(page.locator('.mobile-admin-dashboard').first()).toBeVisible({ timeout: 15000 });

    // Verify header present
    await expect(page.locator('.mobile-app-header').first()).toBeVisible({ timeout: 10000 });

    // Verify hero card renders (always present regardless of data)
    await expect(page.locator('.mobile-hero-card, .mobile-dashboard-content').first()).toBeVisible({ timeout: 10000 });

    // Verify filter chips render
    const filterChips = page.locator('button.filter-chip');
    const chipCount = await filterChips.count();
    expect(chipCount).toBeGreaterThan(0);

    // Click through filter chips
    for (let i = 0; i < chipCount; i++) {
      const chip = filterChips.nth(i);
      if (await chip.isVisible().catch(() => false)) {
        await chip.click();
        await page.waitForTimeout(200);
      }
    }

    // Verify bell/notifications button is present (navigates to /requests)
    const notifBtn = page.locator('button[title="Notifications & Alerts"]');
    await expect(notifBtn).toBeVisible({ timeout: 5000 });
  });

  test('Requests & Alerts screen - segment + filter chips', async ({ page }) => {
    // RequestsScreen is at /requests (not in bottom nav - accessed via dashboard bell icon)
    await page.goto('/requests');

    // Verify page loaded - wait for header
    await expect(page.locator('.admin-req-header, .admin-req-page, h2').first()).toBeVisible({ timeout: 15000 });

    // Test segment switching: Alerts <-> Leave Requests
    const alertsSegBtn = page.locator('button.segment-btn:has-text("Alerts")');
    const requestsSegBtn = page.locator('button.segment-btn:has-text("Leave Requests")');

    await expect(alertsSegBtn).toBeVisible({ timeout: 10000 });
    await expect(requestsSegBtn).toBeVisible();

    // Switch to Leave Requests segment
    await requestsSegBtn.click();
    await expect(requestsSegBtn).toHaveClass(/active/);

    // Test leave request filter pills: Pending, Approved, Rejected, All
    const filterPills = page.locator('.filter-scroll-bar button.filter-pill');
    const pillCount = await filterPills.count();
    if (pillCount > 0) {
      for (let i = 0; i < pillCount; i++) {
        await filterPills.nth(i).click();
        await page.waitForTimeout(200);
      }
    }

    // Switch back to Alerts segment
    await alertsSegBtn.click();
    await expect(alertsSegBtn).toHaveClass(/active/);

    // Test alert filter pills
    const alertFilterPills = page.locator('.filter-scroll-bar button.filter-pill');
    const alertPillCount = await alertFilterPills.count();
    if (alertPillCount > 0) {
      for (let i = 0; i < alertPillCount; i++) {
        const pill = alertFilterPills.nth(i);
        if (await pill.isVisible().catch(() => false)) {
          await pill.click();
          await page.waitForTimeout(200);
        }
      }
    }

    // If alerts present: test dismiss button on first alert
    const firstAlertDismiss = page.locator('button.alert-dismiss-btn').first();
    if (await firstAlertDismiss.isVisible({ timeout: 2000 }).catch(() => false)) {
      await firstAlertDismiss.click();
      await page.waitForTimeout(500);
    }

    // If Dismiss All button visible: click with dialog handling
    const dismissAllBtn = page.locator('button.dismiss-all-btn');
    if (await dismissAllBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      page.once('dialog', async (dialog) => { await dialog.dismiss(); });
      await dismissAllBtn.click();
    }
  });

  test('Reports screen - date nav + filters + export modal', async ({ page }) => {
    // Navigate to Reports tab
    const reportsNav = page.locator('.bottom-nav-item:has-text("Reports")');
    await expect(reportsNav).toBeVisible({ timeout: 15000 });
    await reportsNav.click();

    // Verify Reports screen loaded - look for "Attendance Report" heading
    await expect(page.locator('h1:has-text("Attendance Report"), h2:has-text("Attendance Report")').first()).toBeVisible({ timeout: 15000 });

    // Record initial date label
    const dateLabelDiv = page.locator('div').filter({ hasText: /\d{2}-\d{2}-\d{4}/ }).first();
    const initialDate = await dateLabelDiv.textContent().catch(() => '');

    // Click Previous Day button (‹ character)
    const prevDayBtn = page.locator('button').filter({ hasText: '‹' }).first();
    await expect(prevDayBtn).toBeVisible({ timeout: 5000 });
    await prevDayBtn.click();
    await page.waitForTimeout(500);

    // Verify date changed
    const newDate = await dateLabelDiv.textContent().catch(() => '');
    expect(newDate).not.toBe(initialDate);

    // Click Next Day button (› character) back
    const nextDayBtn = page.locator('button').filter({ hasText: '›' }).first();
    await nextDayBtn.click();
    await page.waitForTimeout(500);

    // Status filter chips: All, On Time, Late (inline styled buttons — match by text)
    const allFilterBtn = page.locator('button:has-text("All")').first();
    const onTimeFilterBtn = page.locator('button:has-text("On Time")').first();
    const lateFilterBtn = page.locator('button:has-text("Late")').first();

    if (await onTimeFilterBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await onTimeFilterBtn.click();
      await page.waitForTimeout(300);
      await lateFilterBtn.click();
      await page.waitForTimeout(300);
      await allFilterBtn.click();
      await page.waitForTimeout(300);
    }

    // Search input
    const searchReportsInput = page.locator('input[placeholder*="Search by employee"]');
    if (await searchReportsInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await searchReportsInput.fill('Hannan');
      await page.waitForTimeout(400);
      await searchReportsInput.clear();
    }

    // Department filter select
    const deptSelect = page.locator('select').first();
    if (await deptSelect.isVisible({ timeout: 3000 }).catch(() => false)) {
      const options = await deptSelect.locator('option').allTextContents();
      if (options.length > 1) {
        await deptSelect.selectOption({ index: 1 });
        await page.waitForTimeout(300);
        await deptSelect.selectOption({ index: 0 });
      }
    }

    // Click Export button
    const exportBtn = page.locator('button:has-text("Export")');
    await expect(exportBtn).toBeVisible({ timeout: 5000 });
    await exportBtn.click();

    // Verify Export Modal opened
    await expect(page.locator('div:has-text("Export to Excel")').first()).toBeVisible({ timeout: 10000 });

    // Verify date inputs present
    const exportDateInputs = page.locator('input[type="date"]');
    expect(await exportDateInputs.count()).toBeGreaterThanOrEqual(2);

    // Close modal via Cancel button
    const cancelExportBtn = page.locator('button:has-text("Cancel")').last();
    await cancelExportBtn.click();
    await page.waitForTimeout(500);

    // Verify modal closed
    await expect(page.locator('div:has-text("Export to Excel")').first()).not.toBeVisible({ timeout: 5000 });

    // Click first attendance record to expand if any
    const firstRecord = page.locator('div[style*="cursor: pointer"]').first();
    if (await firstRecord.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstRecord.click();
      await page.waitForTimeout(500);
      // collapse
      await firstRecord.click();
    }
  });
});

