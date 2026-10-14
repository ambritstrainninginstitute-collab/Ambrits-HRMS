/**
 * Saving shift rules always tells HR what happened. [black-box][regression]
 * Shift & Work Schedule > View/Edit Rules > Save Schedule:
 *  - saved: a green "Schedule saved" message appears and the window closes
 *  - failed: a red "Schedule not saved" message appears and the window stays open, so nothing is lost
 * The editor used to call `toast(...)` as a function (it is an object), which threw: no message, and the window never closed.
 * Emulator only.
 */
const { doc, deleteDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const fs = await H.db();
  const { browser, page } = await H.openApp({ as: 'admin' });
  const modal = page.locator('[data-testid="schedule-editor-modal"]');
  const open = async (name) => { await page.locator(`tr:has-text("${name}") button:has-text("View/Edit Rules")`).first().click(); await page.locator('[data-testid="late-grace-input"]').waitFor({ timeout: 15000 }); };
  try {
    await H.go(page, '/hrms/shifts', 8000);

    // ── success ──
    await open('Habiba');
    await page.locator('[data-testid="late-grace-input"]').fill('12');
    await page.locator('[data-testid="save-btn"]').first().click();
    await page.locator('[data-testid="toast-success"]').first().waitFor({ timeout: 8000 }).catch(() => {});
    const ok = await page.locator('[data-testid="toast-success"]').allInnerTexts();
    H.check('saved: a green "Schedule saved" message appears', ok.some((t) => /Schedule saved/.test(t)), ok.join(' | '));
    await page.waitForTimeout(800);
    H.check('saved: the window closes', (await modal.count()) === 0);
    H.check('saved: the new grace is in the database', (await H.readWhere('users', 'email', '==', H.EMPLOYEE.email))[0].workSchedule.lateGraceMinutes === 12);

    // ── failure: the person's login record disappears while the window is open ──
    await page.waitForTimeout(1500);
    await open('SYID');
    const [syid] = await H.readWhere('users', 'email', '==', 'syid@ambrits.test');
    await deleteDoc(doc(fs, 'users', syid.id));
    await page.locator('[data-testid="late-grace-input"]').fill('9');
    await page.locator('[data-testid="save-btn"]').first().click();
    await page.locator('[data-testid="toast-error"]').first().waitFor({ timeout: 8000 }).catch(() => {});
    const bad = await page.locator('[data-testid="toast-error"]').allInnerTexts();
    H.check('failed: a red "Schedule not saved" message appears', bad.some((t) => /Schedule not saved/.test(t)), bad.join(' | '));
    H.check('failed: the window stays open so nothing is lost', (await modal.count()) === 1);
    H.check('failed: the Save button is usable again', await page.locator('[data-testid="save-btn"]').first().isEnabled());
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
    process.exit(H.summary('shift-save-message') ? 0 : 1);
  }
})();
