/**
 * ESS as a REAL employee login (Habiba), not the admin "Viewing Persona".
 *
 * Every screen below once looked fine to an admin and was empty or wrong for
 * the employee it belongs to: non-admin reads of whole collections are
 * refused by the rules, and the adapter swallowed the refusal as []. Each
 * check drives the real screen, and the data it expects is written the way
 * the real flow writes it (employee SDK for her own leave, admin for HR's).
 */
const H = require('./harness.cjs');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const { initializeFirestore, connectFirestoreEmulator, collection, addDoc, doc, setDoc, updateDoc } = require('firebase/firestore');

async function employeeDb() {
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' }, 'greybox-ess');
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  await signInWithEmailAndPassword(auth, H.EMPLOYEE.email, H.EMPLOYEE.password);
  return fs;
}

const money = (s) => Number(String(s || '').replace(/[^\d.-]/g, '')) || 0;

(async () => {
  H.reseed();
  const admin = await H.db();
  const empFs = await employeeDb();

  // HR-side data for Habiba and a colleague, written before she logs in.
  await addDoc(collection(admin, 'hrms_documents'), { employeeId: 'AMB-001', name: 'habiba-degree.pdf', category: 'Certificates' });
  await addDoc(collection(admin, 'hrms_documents'), { employeeId: 'AMB-003', name: 'safa-passport.pdf', category: 'KYC' });
  await addDoc(collection(admin, 'hrms_expenses'), { employeeId: 'AMB-001', title: 'habiba-taxi-claim', amount: 450, status: 'Pending_Manager', date: H.todayKey() });
  await addDoc(collection(admin, 'hrms_expenses'), { employeeId: 'AMB-003', title: 'safa-hotel-claim', amount: 9000, status: 'Pending_Manager', date: H.todayKey() });

  const { browser, page, leaks } = await H.openApp({ as: 'employee' });
  const denied = [];
  // One refusal is expected and handled: getEmployees() first tries to list every user, is refused for a
  // non-admin, logs it loudly on purpose, and falls back to the person's own profile. Any OTHER refused read still fails.
  page.on('console', m => { if (/permission|insufficient/i.test(m.text()) && !/users list denied — staff list will be empty/.test(m.text())) denied.push(m.text().slice(0, 140)); });

  // ── 1. ESS renders her profile, with no refused reads ──────────────────
  await H.go(page, '/hrms/portal/ess', 9000);
  let body = await page.innerText('body');
  H.check('ESS renders the logged-in employee\'s own profile', /Habiba/.test(body) && !/Profile not set up/i.test(body));
  H.check('ESS makes no read the rules refuse', denied.length === 0, denied.slice(0, 2).join(' | '));

  // Seed has no approved leave for her: every card must read 0 used. The old
  // formula (quota − stored balance) showed "30 used" Loss of Pay.
  const lopCard = (body.match(/Loss of Pay[\s\S]{0,60}?(\d+)\s*used/i) || [])[1];
  H.check('Loss of Pay shows 0 used when no unpaid leave was taken', lopCard === '0', `used=${lopCard}`);
  H.check('no leave card claims usage she never took', !/[1-9]\d*\s*used/i.test(body.split('My Recent Attendance')[0] || body));

  // ── 2. Attendance: real times, lateness judged against HER 10-min grace ──
  const rows = await page.locator('table tr').allInnerTexts();
  const attRows = rows.filter(r => /\d{4}\s*\t/.test(r) || /(PRESENT|LATE|ABSENT)/i.test(r));
  H.check('attendance rows show real check-in times, not blanks',
    attRows.some(r => /\d{1,2}:\d{2}/.test(r)), `${attRows.length} rows`);
  // Today is seeded 7 min past start on a 10-min grace: the device says late.
  const todayRow = attRows[0] || '';
  H.check('a punch inside her grace reads PRESENT, not the device\'s raw LATE',
    /PRESENT/i.test(todayRow) && !/LATE/i.test(todayRow), todayRow.replace(/\s+/g, ' '));

  // ── 3. Leave: filed by her, visible to her, approval lands live ────────
  const leave = await addDoc(collection(empFs, 'leaveRequests'), {
    employeeId: 'AMB-001', name: 'Habiba', type: 'SL', leaveType: 'SL', days: 3,
    fromDate: '2026-12-22', toDate: '2026-12-24', status: 'Pending_Manager',
  });
  const leaveRow = page.locator(`[data-testid="ess-leave-${leave.id}"]`);
  await leaveRow.waitFor({ timeout: 15000 }).catch(() => {});
  H.check('her own leave request appears on her ESS (live, no reload)', await leaveRow.count() === 1);

  await updateDoc(doc(admin, 'leaveRequests', leave.id), { status: 'Approved' });
  await page.waitForTimeout(4000);
  H.check('HR\'s approval reaches her screen without a reload',
    /approved/i.test(await leaveRow.innerText().catch(() => ''))); // badge is CSS-uppercased

  // ── 4. Documents on file load from Firestore — hers only ──────────────
  body = await page.innerText('body');
  H.check('previously uploaded documents are listed after load', /habiba-degree\.pdf/.test(body));
  H.check('a colleague\'s document is never listed', !/safa-passport/.test(body));

  // ── 5. Payslip reflects HR's SAVED payroll row, not a bare synthesis ───
  const before = money(await page.locator('[data-testid="ess-payslip-net"]').innerText());
  await setDoc(doc(admin, 'hrms_payroll', 'pay-AMB-001'),
    { employeeId: 'AMB-001', cycle: 'Current Cycle', customBonus: 7777, status: 'Approved' }, { merge: true });
  await H.go(page, '/hrms/portal/ess', 9000);
  // The payroll row is synthesized after load, so the tile reads "—" for a
  // moment. Measuring blind made this check fail intermittently with after=0.
  // Wait for a rendered amount; if it never arrives the assert below still
  // fails, so this waits for readiness, it does not retry until green.
  await page.locator('[data-testid="ess-payslip-net"]')
    .filter({ hasText: /\d/ }).first().waitFor({ timeout: 20000 }).catch(() => {});
  const after = money(await page.locator('[data-testid="ess-payslip-net"]').innerText());
  // Since 2026-10-21 staff see PAID payslips only, so a bonus HR has saved but not yet paid must NOT change what she sees (it appears once paid: unused-leave-pay check 7).
  H.check('a bonus HR saved but not yet paid does not change her payslip', after === before, `before=${before} after=${after}`);

  // ── 6. My Expenses: her claims only ──────────────────────────────────
  await H.go(page, '/hrms/portal/my_expenses', 8000);
  body = await page.innerText('body');
  H.check('her own expense claim is listed', /habiba-taxi-claim/.test(body));
  H.check('a colleague\'s expense claim is never listed', !/safa-hotel-claim/.test(body));

  H.check('still no refused reads after every screen', denied.length === 0, denied.slice(0, 2).join(' | '));
  H.check('no traffic reached the client production project', leaks.length === 0, leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('ESS-EMPLOYEE') ? 0 : 1);
})();
