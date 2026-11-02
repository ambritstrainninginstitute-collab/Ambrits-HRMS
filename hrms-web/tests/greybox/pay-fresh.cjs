/**
 * Needs the Functions emulator (see hiring-e2e.cjs). A correction made on ANOTHER device must never be paid around:
 * the payment is refused, the row follows at once, and paying again settles on the corrected figures. Also: a payroll-only login
 * passes the same check, and a payment with no change goes straight through.
 */
const H = require('./harness.cjs');
const { doc, setDoc, getDoc, deleteDoc } = require('firebase/firestore');

const PW = 'Pay-Pass-E2e-9';
const cycleOf = (page, employeeId) => page.evaluate(async (id) => {
  const { db } = await import('/src/modules/hrms/services/HrmsFirestoreAdapter.js');
  const r = (await db.getPayrollRecords()).find((x) => x.employeeId === id);
  return { start: r.cycleStartDate, end: r.cycleEndDate };
}, employeeId);
const openPay = async (page) => {
  await H.go(page, '/hrms/payroll/payment', 9000);
  await page.locator('tr', { hasText: /Mark as Paid/ }).first().locator('button', { hasText: 'Mark as Paid' }).click();
  await page.locator('[data-testid="pay-mode-cash"]').check();
  await page.fill('[data-testid="pay-password"]', PW);
};

(async () => {
  H.reseed();
  const fs = await H.db();
  await H.setPayrollPassword();
  await setDoc(doc(fs, 'hrms_payroll', 'pay-AMB-001'), { employeeId: 'AMB-001', cycle: 'Current Cycle', status: 'Approved' }, { merge: true });
  const { browser, page } = await H.openApp({ as: 'admin' });
  await openPay(page);
  const { start, end } = await cycleOf(page, 'AMB-001');

  // Two seeded days inside the cycle being paid go away "from another device": not this browser, so nothing here invalidates them.
  const targets = [];
  for (let back = 0; back <= 40 && targets.length < 2; back++) {
    const dk = H.dateKeyBack(back);
    if (dk < start || dk > end) continue;
    const rec = (await H.readAttendance(dk)).find((r) => r.employeeId === 'AMB-001');
    if (rec) targets.push({ dk, id: rec.id });
  }
  H.check('two seeded days inside the cycle being paid', targets.length === 2, `${start}..${end} ${JSON.stringify(targets)}`);
  const netBefore = await page.locator('[data-testid="pay-dialog"]').innerText();
  for (const t of targets) await deleteDoc(doc(fs, 'attendance', t.dk, 'records', t.id));
  await page.waitForTimeout(6000);
  const stamped = await getDoc(doc(fs, 'config', 'attendanceChanges'));
  H.check('the trigger stamped the corrected days', stamped.exists() && stamped.data().live === true && targets.every((t) => !!stamped.data()[t.dk]));

  await page.click('[data-testid="pay-confirm"]');
  await page.waitForTimeout(8000);
  const refused = await H.readDoc('hrms_payroll', 'pay-AMB-001');
  const dialogText = await page.locator('[data-testid="pay-dialog"]').innerText().catch(() => '');
  H.check('payment on the old figures was refused', refused.status !== 'Paid', refused.status);
  H.check('the dialog says attendance changed', /attendance.*changed/i.test(dialogText), dialogText.slice(0, 160));

  await page.waitForTimeout(6000);
  const netAfter = await page.locator('[data-testid="pay-dialog"]').innerText();
  H.check('the row followed: the figures in the dialog changed', netAfter.replace(/Attendance for this person[^\n]*/, '') !== netBefore, netAfter.slice(0, 160));

  await page.fill('[data-testid="pay-password"]', PW);
  await page.click('[data-testid="pay-confirm"]');
  await page.waitForSelector('[data-testid="pay-dialog"]', { state: 'detached', timeout: 40000 });
  const paid = await H.readDoc('hrms_payroll', 'pay-AMB-001');
  H.check('paying again settles on the corrected figures', paid.status === 'Paid' && paid.absentDays >= 2, `${paid.status} absent=${paid.absentDays} lop=${paid.lopDays}`);
  await browser.close();

  // A payroll-only login, on a person nobody touched: the check must not refuse it, and the payment goes straight through.
  const email = 'payonly@ambrits.test';
  const authHost = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=emu';
  const account = (url) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'PayOnly123!', returnSecureToken: true }) }).then((r) => r.json());
  let made = await account(authHost);
  if (!made.localId) made = await account(authHost.replace('accounts:signUp', 'accounts:signInWithPassword')); // already there from an earlier run
  await setDoc(doc(fs, 'users', made.localId), { name: 'Pay Clerk', email, role: 'restricted_admin', moduleAccess: ['payroll'], status: 'active' });
  await setDoc(doc(fs, 'hrms_payroll', 'pay-AMB-002'), { employeeId: 'AMB-002', cycle: 'Current Cycle', status: 'Approved' }, { merge: true });
  const clerk = await H.openApp({ creds: { email, password: 'PayOnly123!' } });
  await openPay(clerk.page);
  await clerk.page.click('[data-testid="pay-confirm"]');
  await clerk.page.waitForSelector('[data-testid="pay-dialog"]', { state: 'detached', timeout: 40000 }).catch(() => {});
  const other = await H.readDoc('hrms_payroll', 'pay-AMB-002');
  H.check('a payroll-only login with no change pays straight through', other.status === 'Paid', other.status);
  await clerk.browser.close();
  await deleteDoc(doc(fs, 'users', made.localId));
  process.exit(H.summary('pay-fresh') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
