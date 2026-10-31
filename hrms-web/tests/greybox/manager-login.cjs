/**
 * Hiring-manager login (role restricted_admin, moduleAccess ['recruitment']), driven as a real session.
 * Proves BOTH halves: the screen shows only hiring, and the database refuses everything else even if asked directly.
 */
const H = require('./harness.cjs');
const { doc, getDoc, getDocs, collection, setDoc, updateDoc, initializeFirestore, connectFirestoreEmulator } = require('firebase/firestore');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');

const MGR = { email: 'manager@ambrits.test', password: 'TestMgr123!' };

async function signUp(creds) {
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: creds.email, password: creds.password, returnSecureToken: false }),
  });
  const j = await r.json();
  if (j.localId) return j.localId;
  // the Auth emulator keeps accounts between runs: reuse the existing one
  const s = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: creds.email, password: creds.password, returnSecureToken: false }),
  });
  const sj = await s.json();
  if (!sj.localId) throw new Error('signUp failed: ' + JSON.stringify(j));
  return sj.localId;
}

async function managerDb() {
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' }, 'greybox-manager');
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  await signInWithEmailAndPassword(auth, MGR.email, MGR.password);
  return { fs, uid: auth.currentUser.uid };
}
const denied = async (fn) => { try { await fn(); return false; } catch (e) { return e.code === 'permission-denied' || /permission|insufficient/i.test(e.message); } };

(async () => {
  H.reseed();
  const uid = await signUp(MGR);
  await setDoc(doc(await H.db(), 'users', uid), { name: 'Hiring Manager', email: MGR.email, role: 'restricted_admin', moduleAccess: ['recruitment'], employeeId: uid.slice(0, 8).toUpperCase() });

  const { browser, page } = await H.openApp({ creds: MGR });
  const problems = []; // 'users list denied' is a deliberate log: non-admins cannot list users, the app falls back to their own profile

  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (/permission|insufficient/i.test(t) && !/users list denied/.test(t)) problems.push(t.slice(0, 140)); } });
  await H.go(page, '/hrms/recruitment', 7000);

  let body = await page.innerText('body');
  H.check('lands in the admin portal on Recruitment / ATS', /Recruitment|Candidate Pipeline|Applied/i.test(body) && /\/hrms\/recruitment/.test(page.url()), page.url());
  const nav = await page.locator('.hrms-nav').innerText();
  H.check('sidebar shows only Recruitment / ATS', /Recruitment/i.test(nav) && !/Payroll|Employee Management|Leave Management|Settings|Dashboard|Expense|Letters|Assets/i.test(nav), nav.replace(/\s+/g, ' ').slice(0, 120));
  H.check('no HR bell for this login', (await page.locator('.hrms-header [aria-label*="otification" i]').count()) === 0);

  const seeded = (await H.readAll('hrms_candidates'))[0];
  H.check('the hiring board shows seeded candidates', Boolean(seeded) && body.includes(seeded.name), seeded && seeded.name);

  await H.go(page, '/hrms/payroll', 5000);
  H.check('typing /hrms/payroll lands back on Recruitment', /\/hrms\/recruitment/.test(page.url()) && !/Payroll Sheet|Cycle Grand Total/i.test(await page.innerText('body')), page.url());
  await H.go(page, '/hrms/settings', 4000);
  H.check('settings is not reachable (no User access panel)', !/User access/i.test(await page.innerText('body')));
  H.check('no refused-read errors in the console for this login', problems.length === 0, problems.slice(0, 3).join(' | '));

  // The database, asked directly with the manager's own token
  const { fs, uid: mgrUid } = await managerDb();
  H.check('db: reads candidates', !(await denied(() => getDocs(collection(fs, 'hrms_candidates')))));
  H.check('db: updates a candidate stage', !(await denied(() => updateDoc(doc(fs, 'hrms_candidates', seeded.id), { stage: 'Screening' }))));
  H.check('db: payroll is refused', await denied(() => getDocs(collection(fs, 'hrms_payroll'))));
  H.check('db: employees list is refused', await denied(() => getDocs(collection(fs, 'hrms_employees'))));
  H.check('db: leave requests are refused', await denied(() => getDocs(collection(fs, 'leaveRequests'))));
  H.check('db: cannot make themselves super admin', await denied(() => updateDoc(doc(fs, 'users', mgrUid), { role: 'admin' })));
  H.check('db: cannot add modules to themselves', await denied(() => updateDoc(doc(fs, 'users', mgrUid), { moduleAccess: ['recruitment', 'payroll'] })));
  await browser.close();

  // Super admin sees the User access panel and the manager login in it
  const adm = await H.openApp({ as: 'admin' });
  await H.go(adm.page, '/hrms/settings', 7000);
  const sb = await adm.page.innerText('body');
  H.check('super admin: User access panel lists the manager', /User access/i.test(sb) && /Hiring Manager/.test(sb));
  H.check('super admin: still sees every module', /Payroll Management/.test(await adm.page.locator('.hrms-nav').innerText()));
  // A login is not a staff member: not in the employee list or the payroll sheet
  await H.go(adm.page, '/hrms/employees', 7000);
  const hasStaff = /Habiba/.test(await adm.page.innerText('body'));
  H.check('super admin: employee list has real staff but not the manager login', hasStaff && !/Hiring Manager/.test(await adm.page.innerText('body')));
  await H.go(adm.page, '/hrms/payroll', 9000);
  H.check('super admin: payroll has no row for the manager login', !/Hiring Manager/.test(await adm.page.innerText('body')));
  await H.go(adm.page, '/hrms/attendance', 7000);
  H.check('super admin: attendance has no row for the manager login', !/Hiring Manager/.test(await adm.page.innerText('body')));
  await adm.browser.close();

  const ok = H.summary('manager-login');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SUITE ERROR', e); process.exit(2); });
