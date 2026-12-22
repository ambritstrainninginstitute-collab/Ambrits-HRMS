// One login per sidebar section: it may write its own section's data and nothing else's. Who holds access is a super admin's alone.
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { readFileSync } = require('fs');
const { resolve } = require('path');

let env;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-sections', firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: Number(process.env.FS_PORT || 8080) } });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

// collection -> the sections that may write a new doc there
const WRITERS = {
  hrms_candidates: ['recruitment'], hrms_interviews: ['recruitment'],
  hrms_payroll: ['payroll'], hrms_payslips: ['payroll'], hrms_appraisals: ['payroll'],
  hrms_expenses: ['expenses'], hrms_helpdesk: ['helpdesk'], hrms_letters: ['letters'], hrms_documents: ['documents'],
  hrms_assets: ['assets', 'offboarding'], hrms_onboarding: ['onboarding'], hrms_offboarding: ['offboarding'],
  hrms_departments: ['organization'], hrms_teams: ['organization'], hrms_shifts: ['shifts', 'attendance'], leaveRequests: ['leave'],
};
const SECTIONS = ['dashboard', 'hrdashboard', 'attendance', 'shifts', 'leave', 'employees', 'organization', 'payroll', 'expenses', 'recruitment', 'onboarding', 'offboarding', 'documents', 'letters', 'helpdesk', 'assets', 'reports', 'settings'];
const seed = (path, data) => env.withSecurityRulesDisabled((c) => c.firestore().doc(path).set(data));
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com` }).firestore();
const login = (m) => seed(`users/u-${m}`, { role: 'restricted_admin', moduleAccess: [m] });

describe.each(SECTIONS)('section %s', (m) => {
  beforeEach(() => login(m));
  it('writes exactly its own collections', async () => {
    for (const [col, writers] of Object.entries(WRITERS)) {
      const ref = as(`u-${m}`).doc(`${col}/n1`);
      const data = { status: 'approved', employeeId: 'AMB-X', title: 't' };
      if (writers.includes(m)) await assertSucceeds(ref.set(data)); else await assertFails(ref.set(data));
    }
  });
});

describe('HR activity log', () => {
  const { serverTimestamp } = require('firebase/firestore');
  const row = (uid, x = {}) => ({ uid, email: `${uid}@x.com`, action: 'view', candidateId: 'c1', at: serverTimestamp(), ...x });
  beforeEach(async () => {
    await login('recruitment'); await login('payroll');
    await seed('users/boss', { role: 'admin' });
    await seed('hrms_ats_activity/old', { uid: 'u-recruitment', action: 'view' });
  });
  it('HR writes only its own rows, at the server time', async () => {
    const col = as('u-recruitment').collection('hrms_ats_activity');
    await assertSucceeds(col.add(row('u-recruitment')));
    await assertFails(col.add(row('u-payroll')));
    await assertFails(col.add(row('u-recruitment', { email: 'other@x.com' })));
    await assertFails(col.add(row('u-recruitment', { at: new Date(2020, 0, 1) })));
    await assertFails(as('u-payroll').collection('hrms_ats_activity').add(row('u-payroll')));
  });
  it('HR cannot read, change or erase it; the super admin reads it but cannot change it either', async () => {
    const hr = as('u-recruitment').doc('hrms_ats_activity/old'), boss = as('boss').doc('hrms_ats_activity/old');
    await assertFails(hr.get()); await assertFails(hr.update({ action: 'x' })); await assertFails(hr.delete());
    await assertSucceeds(boss.get()); await assertFails(boss.update({ action: 'x' })); await assertFails(boss.delete());
  });
});

describe('the hard limits', () => {
  it('nobody below a super admin changes access, on anyone', async () => {
    await seed('users/u-emp', { role: 'restricted_admin', moduleAccess: ['employees'] });
    await seed('users/staff', { role: 'employee', name: 'S' });
    for (const patch of [{ role: 'admin' }, { moduleAccess: ['payroll'] }, { canManageAttendance: true }]) {
      await assertFails(as('u-emp').doc('users/staff').update(patch));
      await assertFails(as('u-emp').doc('users/u-emp').update(patch));
    }
    await assertSucceeds(as('u-emp').doc('users/staff').update({ name: 'New' }));
  });
  it('a section login cannot change whose login this is', async () => {
    await seed('users/u-shift', { role: 'employee', employeeId: 'E1', moduleAccess: ['shifts'] });
    await seed('users/staff', { role: 'employee', employeeId: 'E2' });
    for (const patch of [{ employeeId: 'E9' }, { uid: 'x' }, { email: 'a@x.com' }, { aimsUid: 'aims-x' }, { aimsEmail: 'a@x.com' }]) { // aimsUid/aimsEmail = who signs in from AIMS
      await assertFails(as('u-shift').doc('users/u-shift').update(patch));
      await assertFails(as('u-shift').doc('users/staff').update(patch));
    }
  });
  it('the Employees section creates employee logins only, never admins', async () => {
    await seed('users/u-emp', { role: 'restricted_admin', moduleAccess: ['employees'] });
    await assertSucceeds(as('u-emp').doc('users/n').set({ role: 'employee' }));
    await assertFails(as('u-emp').doc('users/n2').set({ role: 'admin' }));
    await assertFails(as('u-emp').doc('users/n3').set({ role: 'employee', moduleAccess: ['payroll'] }));
    await assertFails(as('u-emp').doc('users/n4').set({ role: 'employee', canManageAttendance: true }));
    await assertFails(as('u-emp').doc('users/n5').set({ role: 'employee', aimsUid: 'aims-x' }));
  });
  it('AIMS link requests: only an admin reads or clears them, nobody writes them from a browser', async () => {
    await seed('users/u-emp', { role: 'restricted_admin', moduleAccess: ['employees', 'settings'] });
    await seed('users/boss', { role: 'admin' });
    await seed('users/staff', { role: 'employee' });
    await seed('aims_link_requests/a1', { aimsUid: 'a1', email: 't@x.com' });
    for (const uid of ['u-emp', 'staff']) {
      await assertFails(as(uid).doc('aims_link_requests/a1').get());
      await assertFails(as(uid).doc('aims_link_requests/a2').set({ aimsUid: 'a2' }));
    }
    await assertFails(as('boss').doc('aims_link_requests/a2').set({ aimsUid: 'a2' }));
    await assertSucceeds(as('boss').doc('aims_link_requests/a1').get());
    await assertSucceeds(as('boss').doc('aims_link_requests/a1').delete());
    await assertSucceeds(as('boss').doc('users/staff').update({ aimsUid: 'a1', aimsEmail: 't@x.com' }));
  });
  it('a super admin record cannot be edited by a section login', async () => {
    await seed('users/u-emp', { role: 'restricted_admin', moduleAccess: ['employees', 'shifts'] });
    await seed('users/boss', { role: 'admin', name: 'B' });
    await assertFails(as('u-emp').doc('users/boss').update({ name: 'X' }));
  });
  it('only Employees and Payroll change pay; Leave changes the balance, not the salary', async () => {
    await seed('hrms_employees/E', { employeeId: 'E', baseSalary: 1, leaveBalance: {} });
    await seed('users/u-leave', { role: 'restricted_admin', moduleAccess: ['leave'] });
    await seed('users/u-pay', { role: 'restricted_admin', moduleAccess: ['payroll'] });
    await assertSucceeds(as('u-leave').doc('hrms_employees/E').update({ leaveBalance: { casual: 1 } }));
    await assertFails(as('u-leave').doc('hrms_employees/E').update({ baseSalary: 99 }));
    await assertSucceeds(as('u-pay').doc('hrms_employees/E').update({ baseSalary: 99 }));
  });
  it('an employee given hiring still cannot read payroll; a plain employee gets no section', async () => {
    await seed('users/hire', { role: 'employee', employeeId: 'E1', moduleAccess: ['recruitment'] });
    await seed('users/plain', { role: 'employee', employeeId: 'E2' });
    await seed('hrms_candidates/c', { name: 'c' });
    await seed('hrms_payroll/p', { employeeId: 'E9' });
    await assertSucceeds(as('hire').doc('hrms_candidates/c').get());
    await assertFails(as('hire').doc('hrms_payroll/p').get());
    await assertFails(as('plain').doc('hrms_candidates/c').get());
  });
  it('Payroll may add and remove only converted leave', async () => {
    await seed('users/u-pay', { role: 'restricted_admin', moduleAccess: ['payroll'] });
    await assertSucceeds(as('u-pay').doc('leaveRequests/a').set({ status: 'approved', employeeId: 'E', source: 'absent-conversion' }));
    await assertFails(as('u-pay').doc('leaveRequests/b').set({ status: 'approved', employeeId: 'E' }));
    await assertSucceeds(as('u-pay').doc('leaveRequests/a').delete());
  });
  it('the payroll password store stays unreachable', async () => {
    await seed('users/u-pay', { role: 'restricted_admin', moduleAccess: ['payroll'] });
    await assertFails(as('u-pay').doc('hrms_secure/payroll_password').get());
  });
});
