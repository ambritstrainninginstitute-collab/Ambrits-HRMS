/**
 * Offboarding — grey box integration test.
 * Drives the "Start Exit" flow through the real UI and asserts Firestore.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/offboarding', 8000);

    // 1. "Start Exit" button must exist
    const startBtn = page.locator('button:has-text("Start Exit")').first();
    H.check('Start Exit button visible', await startBtn.count() > 0);
    if (await startBtn.count() === 0) {
      H.check('suite aborted: no Start Exit button', false, 'UI did not render');
      return;
    }
    await startBtn.click();
    await page.waitForTimeout(1000);

    // 2. Modal opened — pick first employee in the select
    const empSelect = page.locator('.hrms-modal-overlay select').first();
    H.check('Employee select present in modal', await empSelect.count() > 0);
    if (await empSelect.count() > 0) {
      const opts = await empSelect.locator('option').allInnerTexts();
      const real = opts.find(o => o.trim() && o !== '— Select —');
      if (real) await empSelect.selectOption({ label: real });
    }

    // 3. Fill resignation date
    const dateInput = page.locator('.hrms-modal-overlay input[type="date"]').first();
    if (await dateInput.count() > 0) {
      await dateInput.fill('2026-10-31');
    }

    // 4. Submit
    const submitBtn = page.locator('.hrms-modal-overlay button[type="submit"], .hrms-modal-overlay button:has-text("Start"), .hrms-modal-overlay button:has-text("Submit")').first();
    H.check('Submit button present', await submitBtn.count() > 0);
    if (await submitBtn.count() > 0) {
      await submitBtn.click();
      await page.waitForTimeout(3000);
    }

    // 5. Assert Firestore received the record
    const cases = await H.readAll('hrms_offboarding');
    const myCase = cases.find(c => c.resignationDate === '2026-10-31');
    H.check('Offboarding case saved in Firestore', !!myCase, 'hrms_offboarding has no matching doc');
    H.check('Case has employeeId', !!(myCase?.employeeId));
    // Offboarding uses pipeline stages, not a checklist array
    H.check('Case has currentStage', !!myCase?.currentStage, `Got: ${JSON.stringify(myCase)?.slice(0, 80)}`);

    // 6. Case appears on screen — look for employee name, not raw date
    const empName = myCase?.employeeName || '';
    const caseOnScreen = empName
      ? await page.locator(`text=${empName}`).count()
      : await page.locator('text=2026-10-31').count();
    H.check('Case renders on screen after save', caseOnScreen > 0);

    // 7. No production traffic
    H.check('No traffic reached production', leaks.length === 0, leaks.join(','));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('OFFBOARDING') ? 0 : 1);
}

run();
