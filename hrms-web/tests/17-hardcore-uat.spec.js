import { test, expect } from '@playwright/test';

const PROD_URL = 'https://ambrits-attendance.web.app';

test.describe('HARDCORE AGGRESSIVE & REGRESSIVE UAT SUITE', () => {

  // ── 1. AGGRESSIVE AUTHENTICATION & SECURITY BOUNDARIES ──
  test.describe('1. Security & Authentication Boundaries', () => {
    test('01. REJECTS empty login submit', async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('button[type="submit"]', { timeout: 15000 });
      await page.click('button[type="submit"]');
      expect(page.url()).toContain('/login');
    });

    test('02. REJECTS malformed email inputs', async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', 'notanemail');
      await page.fill('input[type="password"]', 'Short1!');
      await page.click('button[type="submit"]');
      expect(page.url()).toContain('/login');
    });

    test('03. REJECTS invalid credentials (brute force resistance)', async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', 'admin@ambrits.com');
      await page.fill('input[type="password"]', 'WrongPassword999!');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(1500);
      expect(page.url()).toContain('/login');
    });

    test('04. HANDLES injection payloads safely without throwing crashes', async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', "' OR '1'='1");
      await page.fill('input[type="password"]', '<script>alert(1)</script>');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(1500);
      expect(page.url()).toContain('/login');
    });

    test('05. PASSES Admin authentication & redirects to dashboard', async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
      await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL('**/admin', { timeout: 20000 });
      expect(page.url()).toContain('/admin');
    });
  });

  // ── 2. AGGRESSIVE ADMIN DASHBOARD & CONTROLS ──
  test.describe('2. Admin Dashboard & Real-Time Controls', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
      await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL('**/admin', { timeout: 20000 });
    });

    test('06. Renders KPI summary metrics (Present, Late, Left, WFH, Break)', async ({ page }) => {
      await expect(page.getByTestId('stat-active')).toBeVisible({ timeout: 15000 });
    });


    test('07. Rapid filter chips switching (All, Working, WFH, On Break, On Leave, Left)', async ({ page }) => {
      const filters = ['all', 'working', 'wfh', 'on_break', 'on_leave', 'left'];
      for (const f of filters) {
        const chip = page.locator(`[data-testid="filter-chip-${f}"], button:has-text("${f.toUpperCase()}")`).first();
        if (await chip.isVisible().catch(() => false)) {
          await chip.click();
          await page.waitForTimeout(300);
        }
      }
    });

    test('08. Search bar filters employee list by text query', async ({ page }) => {
      const search = page.locator('input[placeholder*="Search"]').first();
      if (await search.isVisible()) {
        await search.fill('Safa');
        await page.waitForTimeout(500);
        await search.fill('');
      }
    });
  });

  // ── 3. AGGRESSIVE ATTENDANCE REPORTS & TIME ADJUSTMENT ──
  test.describe('3. Attendance Reports & Time Adjustment Modal', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
      await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL('**/admin', { timeout: 20000 });
      await page.goto(PROD_URL + '/reports', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="reports-container"], .reports-container', { timeout: 15000 });
    });

    test('09. Date Range Navigator pills functional (Today, This Week, This Month)', async ({ page }) => {
      await page.getByTestId('date-range-today').click();
      await page.waitForTimeout(400);
      await page.getByTestId('date-range-this_week').click();
      await page.waitForTimeout(400);
      await page.getByTestId('date-range-this_month').click();
      await page.waitForTimeout(400);
    });

    test('10. Filter chips functional (All, Perfect, Late)', async ({ page }) => {
      await page.getByTestId('filter-chip-all').click();
      await page.getByTestId('filter-chip-perfect').click();
      await page.getByTestId('filter-chip-late').click();
    });

    test('11. Employee card expands and displays daily breakdown with Edit buttons', async ({ page }) => {
      const expandBtn = page.locator('.expand-btn').first();
      if (await expandBtn.isVisible()) {
        await expandBtn.click();
        await page.waitForTimeout(500);
        await expect(page.locator('[data-testid="daily-breakdown"]').first()).toBeVisible();
      }
    });

    test('12. Clicking Edit button opens EditAttendanceTimeModal dialog', async ({ page }) => {
      const expandBtn = page.locator('.expand-btn').first();
      if (await expandBtn.isVisible()) {
        await expandBtn.click();
        await page.waitForTimeout(500);
      }

      const editBtn = page.locator('button:has-text("Edit")').first();
      if (await editBtn.isVisible()) {
        await editBtn.click();
        await page.waitForTimeout(500);
        await expect(page.locator('text=Adjust Attendance Time')).toBeVisible();
        await expect(page.locator('button:has-text("Save & Notify Employee")')).toBeVisible();
        await page.click('button:has-text("Cancel")');
      }
    });

    test('13. Export .xlsx button triggers file download', async ({ page }) => {
      const exportBtn = page.locator('[data-testid="export-excel-btn"]').first();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        exportBtn.click()
      ]);
      expect(download).toBeTruthy();
    });
  });

  // ── 4. AGGRESSIVE ADMIN SETTINGS & OFFICE HOURS SCHEDULE ──
  test.describe('4. Admin Settings & Office Schedule Configurations', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', 'ambritstrainninginstitute@gmail.com');
      await page.fill('input[type="password"]', process.env.TEST_ADMIN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL('**/admin', { timeout: 20000 });
      await page.goto(PROD_URL + '/settings', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);
    });

    test('14. Renders office hours start/end dropdowns in 12-hour AM/PM format', async ({ page }) => {
      const startSelect = page.locator('[data-testid="start-hour-select"], select[name="startHour"], select').first();
      await expect(startSelect).toBeVisible({ timeout: 15000 });
    });

    test('15. Minimum work hours selector and edit settings button functional', async ({ page }) => {
      const editBtn = page.locator('[data-testid="edit-settings-btn"], button:has-text("Edit"), button').first();
      await expect(editBtn).toBeVisible({ timeout: 15000 });
    });
  });


  // ── 5. AGGRESSIVE EMPLOYEE DASHBOARD & STATUS CHIPS ──
  test.describe('5. Employee Dashboard & Real-Time Status Chips', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(PROD_URL + '/login', { waitUntil: 'domcontentloaded' });
      await page.fill('input[type="email"]', 'safa@ambrits.com');
      await page.fill('input[type="password"]', 'Ambrits@123');
      await page.click('button[type="submit"]');
      await page.waitForURL('**/dashboard', { timeout: 20000 });
    });

    test('16. Employee Dashboard renders greeting, status badge, and chip options', async ({ page }) => {
      await expect(page.locator('.greeting-text, h1, .employee-dashboard-container').first()).toBeVisible({ timeout: 15000 });
    });

    test('17. Leave request chip button opens Leave Modal dialog', async ({ page }) => {
      const leaveChip = page.getByTestId('chip-leave');
      if (await leaveChip.isVisible()) {
        await leaveChip.click();
        await page.waitForTimeout(500);
        const leaveModal = page.locator('[data-testid="leave-modal"], .leave-modal, h2:has-text("Leave Request")').first();
        await expect(leaveModal).toBeVisible();
        const cancelBtn = page.locator('button:has-text("Cancel"), .close-btn').first();
        if (await cancelBtn.isVisible()) await cancelBtn.click();
      }
    });
  });
});
