/**
 * Payroll approval chain — grey box. Draft -> In Review -> Approved -> Paid,
 * driven through the real stage screens, each transition checked against
 * Firestore AND re-checked after a reload.
 *
 * Written specifically to prove or disprove a suspected bug left unfixed in
 * context_2026-09-15.md section 12C. The custom-field writers
 * (customHra/customBonus/etc.) created their hrms_payroll doc without
 * `employeeId` or `cycle`, which made the saved doc invisible to
 * getPayrollRecords()'s where('cycle','==','Current Cycle') query — so the
 * value saved correctly and then vanished from the screen on the next
 * snapshot refresh. Every status writer (sendForApproval, approvePayroll,
 * approveAllPayroll, markPayrollPaid, advancePayrollStatus) sends the same
 * shape: { status, reviewedBy/approvedBy } and nothing identifying.
 *
 * So the reload assertions are the point. A status that persists in Firestore
 * but reverts on screen is the same silent-revert class of bug, and is exactly
 * what an HR user would report as "I approved payroll and it went back to
 * draft".
 */
const H = require('./harness.cjs');

// The stage screens order rows differently from the payroll sheet, so the row
// this suite acts on is discovered rather than assumed — hardcoding an id here
// is the same row-identity mistake that made leave.cjs flaky (see
// context_2026-09-15.md section 12E). `tracked` is set once the first
// transition lands and reused for every later assertion.
let tracked = null;

const payrollDoc = async (id) => await H.readDoc('hrms_payroll', id || tracked);

// Poll rather than fix a single timeout: these writes go through Promise.all
// and a snapshot round trip.
const pollStatus = async (page, want) => {
  for (let i = 0; i < 8; i++) {
    if (tracked) {
      const d = await payrollDoc();
      if (d?.status === want) return true;
    } else {
      // First transition: find whichever row the UI actually moved.
      const hit = (await H.readAll('hrms_payroll')).find(r => r.status === want);
      if (hit) { tracked = hit.id; return true; }
    }
    await page.waitForTimeout(1200);
  }
  return false;
};

(async () => {
  H.reseed();
  await H.setPayrollPassword();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  // ── 1. A row must exist in hrms_payroll before it can have a status ────
  // hrms_payroll starts empty by design (rows are synthesised until edited),
  // so commit one real edit first — that is also the normal path an HR user
  // takes before sending payroll for approval.
  await H.go(page, '/hrms/payroll', 9000);
  const salary = page.locator('input.salary-input').first();
  await salary.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('21000', { delay: 30 });
  await page.waitForTimeout(400);
  const saveBtn = page.locator('button:has-text("Save")').first();
  if (await saveBtn.count()) await saveBtn.click();
  await page.waitForTimeout(4000);

  const seeded = await payrollDoc('pay-AMB-002');
  H.check('an edited payroll row exists in Firestore', !!seeded,
    JSON.stringify(seeded || {}).slice(0, 120));
  H.check('the saved row carries employeeId and cycle, so later reads can find it',
    !!seeded?.employeeId && !!seeded?.cycle,
    `employeeId=${seeded?.employeeId} cycle=${seeded?.cycle}`);

  // ── 2. Review stage — Send for Approval must persist AND survive reload ─
  await H.go(page, '/hrms/payroll/review', 8000);
  const rowCheckbox = page.locator('tbody input[type="checkbox"]').first();
  if (await rowCheckbox.count()) {
    await rowCheckbox.check();
    await page.waitForTimeout(600);
  }
  const sendBtn = page.locator('button:has-text("Send for Approval")');
  H.check('the review stage offers Send for Approval', await sendBtn.count() > 0);
  if (await sendBtn.count()) {
    await sendBtn.click();
    await page.waitForTimeout(3000);
  }

  H.check('Send for Approval persists status In Review to Firestore',
    await pollStatus(page, 'In Review'),
    `status=${(await payrollDoc())?.status}`);

  // The real test: does it still read In Review after a full reload, or does
  // synthesis overwrite it back to Pending?
  await H.go(page, '/hrms/payroll/review', 8000);
  const afterReload1 = await payrollDoc();
  H.check('In Review SURVIVES a page reload (not reverted by synthesis)',
    afterReload1?.status === 'In Review', `status=${afterReload1?.status}`);

  // ── 3. Approval stage — Approve must persist AND survive reload ─────────
  await H.go(page, '/hrms/payroll/approval', 8000);
  const approveBtn = page.locator('button:has-text("Approve")').first();
  H.check('the approval stage offers an Approve action', await approveBtn.count() > 0);
  if (await approveBtn.count()) {
    await approveBtn.click();
    await page.waitForTimeout(3000);
  }
  H.check('Approve persists status Approved to Firestore',
    await pollStatus(page, 'Approved'), `status=${(await payrollDoc())?.status}`);

  await H.go(page, '/hrms/payroll/approval', 8000);
  const afterReload2 = await payrollDoc();
  H.check('Approved SURVIVES a page reload',
    afterReload2?.status === 'Approved', `status=${afterReload2?.status}`);
  H.check('the approver name was recorded, not just the status',
    !!afterReload2?.approvedBy, `approvedBy=${afterReload2?.approvedBy}`);

  // ── 4. Payment stage — Mark as Paid must persist AND survive reload ─────
  await H.go(page, '/hrms/payroll/payment', 8000);
  const paidBtn = page.locator('button:has-text("Mark as Paid")').first();
  H.check('the payment stage offers Mark as Paid', await paidBtn.count() > 0);
  if (await paidBtn.count()) {
    await paidBtn.click();
    await H.confirmCashPayment(page);
  }
  H.check('Mark as Paid persists status Paid to Firestore',
    await pollStatus(page, 'Paid'), `status=${(await payrollDoc())?.status}`);

  await H.go(page, '/hrms/payroll/payment', 8000);
  const afterReload3 = await payrollDoc();
  H.check('Paid SURVIVES a page reload — a paid salary must never revert',
    afterReload3?.status === 'Paid', `status=${afterReload3?.status}`);

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('PAYROLL-STATUS') ? 0 : 1);
})();
