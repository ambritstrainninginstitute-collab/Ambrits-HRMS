/**
 * Employee login — grey box, driven as a real non-admin user for the first
 * time in this project's test history. Every other suite logs in as admin.
 *
 * Two things only a real employee session can prove:
 *  1. The employee portal actually renders for a logged-in employee (not
 *     just for an admin using the "Viewing Persona" dropdown, which is a
 *     different code path).
 *  2. Firestore rules — not just the UI — block an employee from another
 *     employee's data. The app hides another person's salary from the
 *     screen; that is not the same as the database refusing to hand it
 *     over if asked directly, and only a real per-user auth token can prove
 *     the second one.
 */
const H = require('./harness.cjs');
const { doc, getDoc, collection, getDocs } = require('firebase/firestore');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const { initializeFirestore, connectFirestoreEmulator } = require('firebase/firestore');

// A second Firestore connection, signed in AS THE EMPLOYEE. H.db() is always
// signed in as admin (see harness.cjs), so it cannot answer "what can Habiba
// read" — that requires her own auth token attached to the request.
async function employeeDb() {
  const app = initializeApp(
    { projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' },
    'greybox-employee'
  );
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  await signInWithEmailAndPassword(auth, H.EMPLOYEE.email, H.EMPLOYEE.password);
  return fs;
}

(async () => {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'employee' });

  // ── 1. Employee portal renders for a real employee session ─────────────
  const body = await page.innerText('body');
  H.check('employee session lands on the employee portal, not admin',
    !/Payroll Sheet|Approve \(Tier 1\)|Manage Employees/i.test(body));
  H.check('employee sees their own name/profile somewhere on screen',
    /Habiba/i.test(body));

  // ── 2. Direct URL to an admin route is hard-redirected ──────────────────
  await H.go(page, '/hrms/payroll', 5000);
  const afterNav = await page.innerText('body');
  H.check('navigating straight to an admin URL does not reveal admin UI',
    !/Payroll Sheet|Approve \(Tier 1\)/i.test(afterNav));

  // ── 3. Firestore rules, not just the UI, block cross-employee reads ────
  const empFs = await employeeDb();

  // Habiba reading her OWN record must be allowed.
  let ownReadOk = false, ownReadErr = '';
  try {
    const snap = await getDoc(doc(empFs, 'hrms_employees', 'AMB-001'));
    ownReadOk = snap.exists();
  } catch (e) { ownReadErr = e.message; }
  H.check('an employee can read their own hrms_employees record',
    ownReadOk, ownReadErr);

  // Habiba reading SAFA's record (a different employee) must be DENIED.
  let otherReadDenied = false, otherReadDetail = '';
  try {
    const snap = await getDoc(doc(empFs, 'hrms_employees', 'AMB-003'));
    otherReadDetail = snap.exists() ? `leaked: ${JSON.stringify(snap.data()).slice(0, 100)}` : 'doc missing but no error';
  } catch (e) {
    otherReadDenied = /permission-denied/i.test(e.code || e.message);
    otherReadDetail = e.code || e.message;
  }
  H.check('an employee CANNOT read another employee\'s hrms_employees record',
    otherReadDenied, otherReadDetail);

  // Habiba reading another employee's payroll doc (salary) must be DENIED.
  let payrollDenied = false, payrollDetail = '';
  try {
    const snap = await getDoc(doc(empFs, 'hrms_payroll', 'pay-AMB-03'));
    payrollDetail = snap.exists() ? `leaked: ${JSON.stringify(snap.data()).slice(0, 100)}` : 'doc missing but no error';
  } catch (e) {
    payrollDenied = /permission-denied/i.test(e.code || e.message);
    payrollDetail = e.code || e.message;
  }
  H.check('an employee CANNOT read another employee\'s payroll/salary doc',
    payrollDenied, payrollDetail);

  // Habiba attempting to WRITE her own leave approval must be DENIED — an
  // employee cannot self-approve by calling the SDK directly, bypassing
  // whatever the UI does or does not show her.
  let writeDenied = false, writeDetail = '';
  try {
    const { setDoc } = require('firebase/firestore');
    await setDoc(doc(empFs, 'hrms_employees', 'AMB-001'), { baseSalary: 999999 }, { merge: true });
    writeDetail = 'WRITE SUCCEEDED — employee gave themselves a raise';
  } catch (e) {
    writeDenied = /permission-denied/i.test(e.code || e.message);
    writeDetail = e.code || e.message;
  }
  H.check('an employee CANNOT write to their own salary field',
    writeDenied, writeDetail);

  // Habiba attempting to read the whole employees collection: rules apply
  // per-document even on a collection query, so this must come back with
  // AT MOST her own doc, never all 6.
  let listLeaked = false, listCount = -1;
  try {
    const snap = await getDocs(collection(empFs, 'hrms_employees'));
    listCount = snap.docs.length;
    listLeaked = snap.docs.some(d => d.id !== 'AMB-002' && d.id !== 'AMB-001');
  } catch (e) { /* a full denial here is also an acceptable outcome */ }
  H.check('listing hrms_employees as an employee never returns another employee\'s doc',
    !listLeaked, `got ${listCount} doc(s)`);

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('EMPLOYEE-LOGIN') ? 0 : 1);
})();
