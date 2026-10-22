import { test, expect } from './fixtures';
import { loginAndSaveState } from './authHelper';

async function ensureEmployeeLoggedIn(page) {
  const targetDashboardLocator = '.mobile-app-header, .emp-status-badge, .work-chips-grid, .emp-dashboard-container, .main-layout-container, .bottom-nav, header';
  await loginAndSaveState(
    page,
    'employee',
    'alhannan_test@ambrits.com',
    process.env.TEST_ADMIN_PASSWORD,
    targetDashboardLocator
  );
  if (page.url().includes('/admin')) {
    await page.goto('/dashboard').catch(() => {});
  }
}

test.describe('Employee Dashboard E2E Spec', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log(`[BROWSER CONSOLE ${msg.type().toUpperCase()}]:`, msg.text()));
    page.on('pageerror', err => console.error('[BROWSER CRASH]:', err.message, err.stack));
    await ensureEmployeeLoggedIn(page);
  });

  test('Break timer toggles and control panel', async ({ page }) => {
    // Wait for employee dashboard content to settle
    await page.locator('.mobile-app-header, .work-chips-grid, .emp-status-card').first().waitFor({ timeout: 15000 }).catch(() => {});

    // Check if WFH Check In button is available (if employee is not checked in yet)
    const wfhBtn = page.locator('button:has-text("WFH Check In")');
    if (await wfhBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await wfhBtn.click();
      await page.waitForTimeout(1000);
    }

    // Locate "On Break" chip button
    const onBreakBtn = page.locator('button.work-chip-btn:has-text("On Break")');
    if (await onBreakBtn.isVisible({ timeout: 10000 }).catch(() => false)) {
      if (!(await onBreakBtn.isDisabled())) {
        await onBreakBtn.click();

        // Verify break control panel (.emp-break-box) appears
        const breakBox = page.locator('.emp-break-box');
        await expect(breakBox).toBeVisible({ timeout: 10000 });
        await expect(page.locator('.break-box-title')).toContainText('On Break');

        // Test break type selectors (Lunch, Tea, Personal)
        const lunchBtn = page.locator('button.break-type-btn:has-text("Lunch")');
        const teaBtn = page.locator('button.break-type-btn:has-text("Tea")');
        const personalBtn = page.locator('button.break-type-btn:has-text("Personal")');

        await expect(lunchBtn).toBeVisible();
        await expect(teaBtn).toBeVisible();
        await expect(personalBtn).toBeVisible();

        await teaBtn.click();
        await expect(teaBtn).toHaveClass(/active/);

        await personalBtn.click();
        await expect(personalBtn).toHaveClass(/active/);

        await lunchBtn.click();
        await expect(lunchBtn).toHaveClass(/active/);

        // Test clicking "End Break & Return to Work" button
        const endBreakBtn = page.locator('button.btn-end-break');
        await expect(endBreakBtn).toBeVisible();
        await endBreakBtn.click();

        // Verify break control panel closes or status updates
        await expect(breakBox).not.toBeVisible({ timeout: 10000 });
      } else {
        // If onBreakBtn is disabled, check if break box is currently visible
        const breakBox = page.locator('.emp-break-box');
        if (await breakBox.isVisible().catch(() => false)) {
          const endBreakBtn = page.locator('button.btn-end-break');
          if (await endBreakBtn.isVisible().catch(() => false)) {
            await endBreakBtn.click();
            await expect(breakBox).not.toBeVisible({ timeout: 10000 });
          }
        }
      }
    }
  });

  test('Leave Request submission & status filters', async ({ page }) => {
    // Navigate to Leave tab via BottomNav or direct URL
    const leaveNav = page.locator('.bottom-nav-item:has-text("Leave")');
    if (await leaveNav.isVisible({ timeout: 3000 }).catch(() => false)) {
      await leaveNav.click();
    } else {
      await page.goto('/leave');
    }

    // Verify Leave Screen loaded
    await expect(page.locator('.emp-leave-screen')).toBeVisible({ timeout: 15000 });

    // Test status filter chips (all, pending, approved, rejected)
    const filtersContainer = page.locator('.emp-leave-filters');
    await expect(filtersContainer).toBeVisible();

    const pendingBtn = filtersContainer.locator('button:has-text("pending")');
    const approvedBtn = filtersContainer.locator('button:has-text("approved")');
    const rejectedBtn = filtersContainer.locator('button:has-text("rejected")');
    const allBtn = filtersContainer.locator('button:has-text("all")');

    await pendingBtn.click();
    await approvedBtn.click();
    await rejectedBtn.click();
    await allBtn.click();

    // Open "+ New Leave Request" modal
    const newLeaveBtn = page.locator('button:has-text("+ New Leave Request")');
    await expect(newLeaveBtn).toBeVisible();
    await newLeaveBtn.click();

    // Verify Leave Modal overlay visible
    const modalOverlay = page.locator('.emp-leave-modal-overlay');
    await expect(modalOverlay).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.modal-title')).toHaveText('New Leave Request');

    // Fill out leave form
    // 1. Leave Type select
    const leaveTypeSelect = page.locator('select.leave-input').first();
    await leaveTypeSelect.selectOption('sick');

    // 2. Start Date and End Date inputs
    const dateInputs = page.locator('.leave-form input[type="date"]');
    await dateInputs.nth(0).fill('2026-08-10');
    await dateInputs.nth(1).fill('2026-08-11');

    // 3. Half day toggle if available
    const halfDayWrapper = page.locator('.half-day-group .atm-toggle-wrapper');
    const halfDayToggle = page.locator('.half-day-group input[type="checkbox"]');
    if (await halfDayWrapper.isVisible({ timeout: 2000 }).catch(() => false)) {
      await halfDayWrapper.scrollIntoViewIfNeeded().catch(() => {});
      await halfDayWrapper.click({ force: true });
    } else if (await halfDayToggle.isVisible({ timeout: 2000 }).catch(() => false)) {
      await halfDayToggle.scrollIntoViewIfNeeded().catch(() => {});
      await halfDayToggle.click({ force: true });
    }

    // 4. Reason textarea
    const reasonTextarea = page.locator('textarea.leave-textarea');
    await reasonTextarea.fill('Automated E2E Playwright test leave request');

    // 5. Submit Request
    const submitBtn = page.locator('.leave-form button:has-text("Submit Request")');
    await expect(submitBtn).toBeVisible();
    await submitBtn.scrollIntoViewIfNeeded().catch(() => {});
    await expect(page.locator('.total-days-group')).toContainText('1.5');
    await submitBtn.click();

    // Handle modal closure
    await expect(modalOverlay).not.toBeVisible({ timeout: 15000 });
  });

  test('Attendance History - calendar nav + stats', async ({ page }) => {
    // Navigate to History tab
    const historyNav = page.locator('.bottom-nav-item:has-text("History"), .bottom-nav-item:has-text("Attendance")').first();
    if (await historyNav.isVisible({ timeout: 5000 }).catch(() => false)) {
      await historyNav.click();
    } else {
      await page.goto('/history');
    }

    // Verify History screen loaded
    await expect(page.locator('.history-page, h1:has-text("Attendance History")').first()).toBeVisible({ timeout: 15000 });

    // Verify month display visible
    const monthDisplay = page.locator('.month-display');
    await expect(monthDisplay).toBeVisible({ timeout: 10000 });
    const initialMonth = await monthDisplay.textContent();

    // Click Previous Month button (←)
    const prevMonthBtn = page.locator('button.month-nav-btn').first();
    await prevMonthBtn.click();
    await page.waitForTimeout(500);

    const prevMonth = await monthDisplay.textContent();
    expect(prevMonth).not.toBe(initialMonth);

    // Click Next Month button (→) back
    const nextMonthBtn = page.locator('button.month-nav-btn').last();
    await nextMonthBtn.click();
    await page.waitForTimeout(500);

    const restoredMonth = await monthDisplay.textContent();
    expect(restoredMonth).toBe(initialMonth);

    // Verify calendar grid visible
    const calendarGrid = page.locator('.calendar-grid');
    await expect(calendarGrid).toBeVisible();

    // Verify stats rendered
    const statsSection = page.locator('.history-stats');
    if (await statsSection.isVisible({ timeout: 5000 }).catch(() => false)) {
      const statItems = statsSection.locator('.stat-item');
      expect(await statItems.count()).toBeGreaterThan(0);
    }

    // Click a calendar cell (first visible in-month cell with a dot)
    const dotCell = page.locator('.calendar-cell:not(.outside-month) .cell-dot').first();
    if (await dotCell.isVisible({ timeout: 3000 }).catch(() => false)) {
      await dotCell.click();
      await page.waitForTimeout(500);
    }
  });

  test('Profile screen - view + edit mode toggle', async ({ page }) => {
    // Navigate directly to profile route (also in bottom nav as 'Profile')
    await page.goto('/profile');
    await page.waitForTimeout(1500);

    // Verify Profile screen loaded
    await expect(page.locator('.mobile-profile-screen').first()).toBeVisible({ timeout: 15000 });

    // Verify employee name visible
    const heroName = page.locator('.hero-emp-name');
    await expect(heroName).toBeVisible({ timeout: 10000 });
    const displayedName = await heroName.textContent();
    expect(displayedName?.trim().length).toBeGreaterThan(0);

    // Click Edit button to enter editing mode
    const editBtn = page.locator('button.profile-edit-btn');
    await expect(editBtn).toBeVisible();
    await editBtn.click();

    // Verify edit fields appear
    const nameInput = page.locator('input.field-text-input').first();
    await expect(nameInput).toBeVisible({ timeout: 5000 });

    // Modify phone field
    const phoneInput = page.locator('input[type="tel"].field-text-input');
    if (await phoneInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await phoneInput.clear();
      await phoneInput.fill('0300-0000000');
    }

    // Click Save (same Edit button becomes Save when editing + dirty)
    const saveBtn = page.locator('button.profile-edit-btn');
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();

    // Wait for save to complete (button returns to "Edit" state)
    await expect(page.locator('button.profile-edit-btn:has-text("Edit")')).toBeVisible({ timeout: 15000 });

    // Verify we're back in view mode (edit fields gone)
    await expect(nameInput).not.toBeVisible({ timeout: 5000 });
  });

  test('Notifications screen - renders list or empty state', async ({ page }) => {
    // Navigate to Notifications/Alerts tab
    const notifNav = page.locator('.bottom-nav-item:has-text("Alerts"), .bottom-nav-item:has-text("Notifications")').first();
    if (await notifNav.isVisible({ timeout: 5000 }).catch(() => false)) {
      await notifNav.click();
    } else {
      await page.goto('/notifications');
    }

    // Verify some content renders (list or empty state)
    const notifContent = page.locator(
      '.notifications-page, .notifications-list, .empty-state, [class*="notification"], [class*="alert-card"]'
    ).first();
    await expect(notifContent).toBeVisible({ timeout: 15000 });
  });
});
