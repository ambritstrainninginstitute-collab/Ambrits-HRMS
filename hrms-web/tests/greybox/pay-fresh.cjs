/**
 * Needs the Functions emulator (see hiring-e2e.cjs). A correction made on ANOTHER device must never be paid around:
 * payment refuses and shows the new figures; a reopened page reads the corrected closed day through its stamp.
 */
const H = require('./harness.cjs');
const { doc, setDoc, getDoc } = require('firebase/firestore');
(async () => {
  H.reseed();
  const fs = await H.db();
  await H.setPayrollPassword();
  await setDoc(doc(fs, 'hrms_payroll', 'pay-AMB-001'), { employeeId: 'AMB-001', cycle: 'Current Cycle', status: 'Approved' }, { merge: true });
  // Any write to a past day with functions running also proves the trigger marks itself live.
  const { browser, page } = await H.openApp({ as: 'admin' });
  await H.go(page, '/hrms/payroll/payment', 9000);
  const row = page.locator('tr', { hasText: /Mark as Paid/ }).first();
  await row.locator('button', { hasText: 'Mark as Paid' }).click();

  // Find a seeded closed day for Habiba in the cycle being paid, then correct it "from another device" (not this browser).
  const pay = await H.readDoc('hrms_payroll', 'pay-AMB-001');
  let target = null;
  for (let back = 3; back <= 30 && !target; back++) {
    const dk = H.dateKeyBack(back);
    const rec = (await H.readAttendance(dk)).find((r) => r.employeeId === 'AMB-001');
    if (rec) target = { dk, id: rec.id, status: rec.status };
  }
  H.check('a seeded closed day to correct exists', !!target, JSON.stringify(target));
  const ref = doc(fs, 'attendance', target.dk, 'records', target.id);
  await setDoc(ref, { totalHours: 1.25, correctedByAdmin: true, correctedAt: 'other-device' }, { merge: true });
  await page.waitForTimeout(6000);
  const stamped = await getDoc(doc(fs, 'config', 'attendanceChanges'));
  H.check('the trigger stamped the corrected day', stamped.exists() && !!stamped.data()[target.dk] && stamped.data().live === true);

  await page.locator('[data-testid="pay-mode-cash"]').check();
  await page.fill('[data-testid="pay-password"]', H.PAY_PW || 'Pay-Pass-E2e-9');
  await page.click('[data-testid="pay-confirm"]');
  await page.waitForTimeout(10000);
  const after = await H.readDoc('hrms_payroll', 'pay-AMB-001');
  const dialogText = await page.locator('[data-testid="pay-dialog"]').innerText().catch(() => '');
  // The correction may fall outside the cycle being paid; only a change inside it may stop the payment.
  const inCycle = pay.cycleStartDate ? target.dk >= pay.cycleStartDate && target.dk <= pay.cycleEndDate : null;
  console.log(`corrected ${target.dk}, status now ${after.status}, in cycle ${inCycle}`);
  H.check('payment on the old figures was refused', after.status !== 'Paid', after.status);
  H.check('the dialog says attendance changed', /attendance.*changed/i.test(dialogText), dialogText.slice(0, 120));

  // Second try pays on the corrected data.
  await page.waitForTimeout(6000);
  await page.fill('[data-testid="pay-password"]', 'Pay-Pass-E2e-9');
  await page.click('[data-testid="pay-confirm"]');
  await page.waitForSelector('[data-testid="pay-dialog"]', { state: 'detached', timeout: 40000 });
  H.check('with nothing further changed, paying again succeeds', (await H.readDoc('hrms_payroll', 'pay-AMB-001')).status === 'Paid');
  await browser.close();
  process.exit(H.summary('pay-fresh') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
