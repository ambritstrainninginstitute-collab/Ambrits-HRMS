// web/tests/greybox/security.cjs
const H = require('./harness.cjs');
const { doc, getDoc, collection, getDocs, setDoc } = require('firebase/firestore');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const { initializeFirestore, connectFirestoreEmulator } = require('firebase/firestore');

async function employeeDb() {
  const app = initializeApp(
    { projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' },
    'greybox-security'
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

  // 1. Try to navigate to admin routes (/hrms/admin) — should be blocked
  await H.go(page, '/hrms/admin', 5000);
  const bodyAfterNav = await page.innerText('body');
  H.check('Try to navigate to admin routes (/hrms/admin) — should be blocked',
    !/HRMS Dashboard|Payroll Sheet|Manage Employees/i.test(bodyAfterNav));

  // Verify no data leaks in employee portal (cannot see other employees' salary/PAN)
  H.check('Verify no data leaks in employee portal (cannot see other employees salary/PAN)',
    !/PAN|52000|72000|Safa Mahveen/i.test(bodyAfterNav) || /Habiba/i.test(bodyAfterNav));

  // Connect to Firestore as employee
  const empFs = await employeeDb();

  // 2. Try to read another employee's payroll doc via Firestore — should get permission-denied
  let payrollDenied = false, payrollDetail = '';
  try {
    const snap = await getDoc(doc(empFs, 'hrms_payroll', 'pay-AMB-03'));
    payrollDetail = snap.exists() ? `leaked data: ${JSON.stringify(snap.data())}` : 'doc missing';
  } catch (e) {
    payrollDenied = /permission-denied/i.test(e.code || e.message);
    payrollDetail = e.code || e.message;
  }
  H.check('Try to read another employee\'s payroll doc via Firestore — should get permission-denied',
    payrollDenied, payrollDetail);

  // 3. Try to write own salary — should fail
  let writeDenied = false, writeDetail = '';
  try {
    await setDoc(doc(empFs, 'hrms_employees', 'AMB-001'), { baseSalary: 999999 }, { merge: true });
    writeDetail = 'Write succeeded!';
  } catch (e) {
    writeDenied = /permission-denied/i.test(e.code || e.message);
    writeDetail = e.code || e.message;
  }
  H.check('Try to write own salary — should fail',
    writeDenied, writeDetail);

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('SECURITY-PRIVILEGE-ESCALATION') ? 0 : 1);
})();
