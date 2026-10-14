/**
 * Expenses — grey box. Submit a claim through the real UI, drive it through
 * the two-tier approval pipeline (Manager -> Finance), and check every step
 * against Firestore. Untested until now — a money path, with a known nearby
 * defect already fixed once (the admin badge read a stale one-time fetch
 * while the page used a live subscription; the stage filter also missed 3
 * of 5 Pending_* names). This suite exercises the stage vocabulary end to
 * end rather than trusting that fix in isolation.
 */
const H = require('./harness.cjs');

const claimFor = async (page, { employeeId, title, amount }) => {
  const openBtn = page.locator('button:has-text("Submit Expense Claim")');
  await openBtn.click();
  await page.waitForTimeout(1000);

  const empSel = page.locator('.hrms-modal-overlay select').first();
  if (await empSel.count()) await empSel.selectOption(employeeId);

  await page.locator('.hrms-modal-overlay input[type="text"]').first().fill(title);
  await page.locator('.hrms-modal-overlay input[type="number"]').first().fill(String(amount));

  // Merchant is a required text field further down the form.
  const merchantField = page.locator('.hrms-modal-overlay input[type="text"]').nth(1);
  if (await merchantField.count()) await merchantField.fill('Greybox Vendor');

  const dateField = page.locator('.hrms-modal-overlay input[type="date"]').first();
  if (await dateField.count()) await dateField.fill('2026-09-01');

  await page.locator('.hrms-modal-overlay button[type="submit"]').click();
  await page.waitForTimeout(4000);
};

(async () => {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  await H.go(page, '/hrms/expenses', 8000);
  const body = await page.innerText('body');
  H.check('expenses page loads', /Expense/i.test(body));

  const before = (await H.readAll('hrms_expenses')).length;

  // ── 1. Submit a claim for a specific employee ───────────────────────────
  await claimFor(page, { employeeId: 'AMB-001', title: 'Greybox Travel Claim', amount: 1500 });

  const afterSubmit = await H.readAll('hrms_expenses');
  const claim = afterSubmit.find(e => e.title === 'Greybox Travel Claim');
  H.check('submitting a claim creates a Firestore row', !!claim,
    `before ${before} after ${afterSubmit.length}`);
  H.check('a new claim enters at Pending_Manager', claim?.status === 'Pending_Manager',
    `status=${claim?.status}`);

  if (!claim) { await browser.close(); process.exit(H.summary('EXPENSES') ? 0 : 1); }

  // ── 2. Manager tier — Approve advances to a Finance stage ───────────────
  await H.go(page, '/hrms/expenses', 8000);
  const row = page.locator(`[data-testid="row-${claim.id}"]`);
  H.check('the claim appears as a row in the admin queue', await row.count() > 0);

  const approveBtn = row.locator('button:has-text("Approve")').first();
  if (await approveBtn.count()) {
    await approveBtn.click();
    await page.waitForTimeout(1000);
    const confirmBtn = page.locator('.hrms-modal-overlay button:has-text("Approve"), .hrms-modal-overlay button:has-text("Confirm")').last();
    if (await confirmBtn.count()) { await confirmBtn.click(); await page.waitForTimeout(4000); }
  }

  const afterTier1 = (await H.readDoc('hrms_expenses', claim.id));
  H.check('manager approval advances past Pending_Manager',
    afterTier1?.status && afterTier1.status !== 'Pending_Manager',
    `status=${afterTier1?.status}`);
  H.check('the stage after manager approval is a recognised Finance stage',
    ['Pending_Finance', 'Pending_Admin', 'Pending_HR'].includes(afterTier1?.status),
    `status=${afterTier1?.status}`);

  // ── 3. Finance tier — final Approve moves it to Approved ────────────────
  await H.go(page, '/hrms/expenses', 8000);
  const row2 = page.locator(`[data-testid="row-${claim.id}"]`);
  const approveFinalBtn = row2.locator('button:has-text("Approve")').first();
  if (await approveFinalBtn.count()) {
    await approveFinalBtn.click();
    await page.waitForTimeout(1000);
    const confirmBtn = page.locator('.hrms-modal-overlay button:has-text("Approve"), .hrms-modal-overlay button:has-text("Confirm")').last();
    if (await confirmBtn.count()) { await confirmBtn.click(); await page.waitForTimeout(4000); }
  }

  const afterFinal = await H.readDoc('hrms_expenses', claim.id);
  H.check('final approval reaches Approved',
    afterFinal?.status === 'Approved', `status=${afterFinal?.status}`);

  // ── 4. Reimburse — settles the claim ────────────────────────────────────
  await H.go(page, '/hrms/expenses', 8000);
  const row3 = page.locator(`[data-testid="row-${claim.id}"]`);
  const reimburseBtn = row3.locator('button:has-text("Reimburse")');
  if (await reimburseBtn.count()) {
    await reimburseBtn.click();
    await page.waitForTimeout(1000);
    const confirmBtn = page.locator('.hrms-modal-overlay button:has-text("Reimburse"), .hrms-modal-overlay button:has-text("Confirm")').last();
    if (await confirmBtn.count()) { await confirmBtn.click(); await page.waitForTimeout(4000); }
  }
  const afterReimburse = await H.readDoc('hrms_expenses', claim.id);
  H.check('reimburse settles the claim', afterReimburse?.status === 'Reimbursed',
    `status=${afterReimburse?.status}`);

  // ── 5. A second, untouched claim — reject must not advance or pay it ───
  await H.go(page, '/hrms/expenses', 8000);
  await claimFor(page, { employeeId: 'AMB-003', title: 'Greybox Reject Test', amount: 800 });
  const claim2 = (await H.readAll('hrms_expenses')).find(e => e.title === 'Greybox Reject Test');
  H.check('a second claim was created for the reject case', !!claim2);

  if (claim2) {
    await H.go(page, '/hrms/expenses', 8000);
    const row4 = page.locator(`[data-testid="row-${claim2.id}"]`);
    const rejectBtn = row4.locator('button:has-text("Reject")');
    if (await rejectBtn.count()) {
      await rejectBtn.click();
      await page.waitForTimeout(1000);
      const confirmBtn = page.locator('.hrms-modal-overlay button:has-text("Reject"), .hrms-modal-overlay button:has-text("Confirm")').last();
      if (await confirmBtn.count()) { await confirmBtn.click(); await page.waitForTimeout(4000); }
    }
    const afterReject = await H.readDoc('hrms_expenses', claim2.id);
    H.check('rejecting a claim marks it Rejected, not Approved or Reimbursed',
      afterReject?.status === 'Rejected', `status=${afterReject?.status}`);
  }

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('EXPENSES') ? 0 : 1);
})();
