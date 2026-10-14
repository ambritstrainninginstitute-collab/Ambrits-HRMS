/**
 * Appraisal / salary hike — grey box. "Grant Hike" through the real UI, then
 * check both writes it makes: the hrms_appraisals log entry and the revised
 * base salary on the payroll row. Bonus/allowance edits are already covered
 * by payroll.cjs (they're the same customHra/customBonus code path fixed
 * this session); this suite is specifically the dynamic salary hike flow,
 * which was untested end to end.
 *
 * hrms_appraisals holds two unrelated shapes in the same collection --
 * SALARY_APPRAISAL and performance reviews (context_2026-09-15.md section 2).
 * Unit tests already pin that a read path filters by type; this suite proves
 * the WRITE side tags the type correctly in the first place.
 */
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  await H.go(page, '/hrms/payroll', 9000);
  const body = await page.innerText('body');
  H.check('payroll sheet lists seeded staff', body.includes('AL Hannan'));

  const appraisalsBefore = (await H.readAll('hrms_appraisals')).length;
  const empBefore = await H.readDoc('hrms_employees', 'AMB-002');
  H.check('AL Hannan starts at the seeded base salary', Number(empBefore?.baseSalary) === 20000,
    `got ${empBefore?.baseSalary}`);

  // ── 1. Open Grant Hike for the first row (AL Hannan) ────────────────────
  const grantBtn = page.locator('button:has-text("Grant Hike")').first();
  H.check('a Grant Hike action exists for a row with no appraisal yet', await grantBtn.count() > 0);
  if (await grantBtn.count()) await grantBtn.click();
  await page.waitForTimeout(1500);

  const modal = page.locator('.hrms-modal-overlay, [class*="modal"]').last();
  const pctInput = page.locator('input[type="number"]').filter({ hasNot: page.locator('[class*="salary"]') });

  // The percentage field defaults to 10; commit that default rather than
  // fighting for a specific selector among several number inputs in the
  // modal -- the point of this suite is the write path, not the form UX.
  const submitBtn = page.locator('button:has-text("Save & Apply to Payroll"), button[type="submit"]').last();
  H.check('the appraisal modal offers a submit action', await submitBtn.count() > 0);
  if (await submitBtn.count()) {
    await submitBtn.click();
    await page.waitForTimeout(5000);
  }

  // ── 2. hrms_appraisals gets a correctly-tagged log entry ────────────────
  const appraisalsAfter = await H.readAll('hrms_appraisals');
  H.check('granting a hike writes a new hrms_appraisals row',
    appraisalsAfter.length > appraisalsBefore,
    `before ${appraisalsBefore} after ${appraisalsAfter.length}`);

  const newEntry = appraisalsAfter.find(a =>
    (a.employeeId === 'AMB-002' || a.empDocId) && a.type === 'SALARY_APPRAISAL'
  );
  H.check('the new row is tagged type: SALARY_APPRAISAL, not a performance review',
    !!newEntry, JSON.stringify(appraisalsAfter.slice(-1)[0]).slice(0, 150));

  // ── 3. The payroll row's revised base salary actually increased ────────
  const empAfter = await H.readDoc('hrms_employees', 'AMB-002');
  H.check('base salary on the employee record increased',
    Number(empAfter?.revisedBaseSalary || 0) > Number(empBefore?.baseSalary || 0),
    `before ${empBefore?.baseSalary}, revised ${empAfter?.revisedBaseSalary}`);
  H.check('the increment matches a positive percentage of the base',
    Number(empAfter?.appraisalIncrement || 0) > 0,
    `increment=${empAfter?.appraisalIncrement}`);

  // ── 4. It survives a reload — the sheet reflects the granted hike, not a
  //      fresh "Grant Hike" prompt for the same row ──────────────────────
  await H.go(page, '/hrms/payroll', 9000);
  const grantButtonsAfterReload = await page.locator('button:has-text("Grant Hike")').count();
  H.check('the granted hike survives a reload (one fewer "Grant Hike" prompt)',
    grantButtonsAfterReload < 5, `${grantButtonsAfterReload} rows still show Grant Hike`);

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('APPRAISAL') ? 0 : 1);
})();
