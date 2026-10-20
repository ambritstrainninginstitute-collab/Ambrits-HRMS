/**
 * Security hardening (2026-10-20): each test is an attack the security review proved against the old rules,
 * plus the legitimate flows that must keep working. Run with the emulators:
 *   firebase emulators:exec --only firestore,database,storage --project demo-hrms "npx jest tests/security-hardening.test.js --testEnvironment node --forceExit"
 */
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { readFileSync } = require('fs');
const { resolve } = require('path');

let env;
const EMP = 'emp-uid';      // ordinary employee, users/{EMP}.employeeId = 'AMB-005'
const OTHER = 'other-uid';  // colleague, AMB-003
const ADMIN = 'admin-uid';
const TODAY = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); // today in IST

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-hrms',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8080 },
    database: { rules: readFileSync(resolve(__dirname, '../database.rules.json'), 'utf8'), host: '127.0.0.1', port: 9000 },
    storage: { rules: readFileSync(resolve(__dirname, '../storage.rules'), 'utf8'), host: '127.0.0.1', port: 9199 },
  });
});
afterAll(async () => env && env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc(`users/${EMP}`).set({ name: 'Sabita', role: 'employee', employeeId: 'AMB-005', hikvisionId: '6', workSchedule: { lateGraceMinutes: 15 } });
    await db.doc(`users/${OTHER}`).set({ name: 'Safa', role: 'employee', employeeId: 'AMB-003', hikvisionId: '4' });
    await db.doc(`users/${ADMIN}`).set({ name: 'HR', role: 'admin', employeeId: 'AMB-900' });
    await db.doc('config/employeeCounter').set({ count: 5 });
    await db.doc(`attendance/${TODAY}/records/AMB-005`).set({ userId: EMP, employeeId: 'AMB-005', date: TODAY, status: 'late', checkInTime: 'x', checkInTimeMs: Date.now() - 3600e3, checkOutTimeMs: null });
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();
const rtdb = (uid) => env.authenticatedContext(uid).database();
const store = (uid) => env.authenticatedContext(uid).storage();

describe('users: nobody makes themselves admin', () => {
  it('a brand-new sign-up cannot create its own users doc with canManageAttendance', async () => {
    await assertFails(as('stranger').doc('users/stranger').set({ name: 'x', role: 'employee', canManageAttendance: true }));
  });
  it('a brand-new sign-up cannot create even a plain employee doc (only admins create logins)', async () => {
    await assertFails(as('stranger').doc('users/stranger').set({ name: 'x', role: 'employee' }));
  });
  it('admin still creates logins', async () => {
    await assertSucceeds(as(ADMIN).doc('users/new-hire').set({ name: 'New', role: 'employee', employeeId: 'AMB-006' }));
  });
});

describe('a bare sign-up (no staff record) sees nothing', () => {
  it.each([`attendance/${TODAY}/records/AMB-005`, 'config/officeSettings', 'hrms_onboarding/x', 'departments/x'])('cannot read %s', async (path) => {
    await assertFails(as('stranger').doc(path).get());
  });
  it('a real employee still reads the attendance board', async () => {
    await assertSucceeds(as(EMP).doc(`attendance/${TODAY}/records/AMB-005`).get());
  });
});

describe('users: employee may edit only harmless own fields', () => {
  it.each([
    ['workSchedule', { lateGraceMinutes: 1440 }],
    ['hikvisionId', '4'],
    ['name', 'Rasshad Ahmed'],
    ['email', 'rashad123@gmail.com'],
    ['allowWFH', true],
    ['canManageAttendance', true],
  ])('cannot change %s', async (k, v) => {
    await assertFails(as(EMP).doc(`users/${EMP}`).update({ [k]: v }));
  });
  it('can update phone, work status and notification token (real app flows)', async () => {
    await assertSucceeds(as(EMP).doc(`users/${EMP}`).update({ phone: '9000000000' }));
    await assertSucceeds(as(EMP).doc(`users/${EMP}`).update({ currentStatus: 'working', statusUpdatedAt: new Date() }));
    await assertSucceeds(as(EMP).doc(`users/${EMP}`).update({ fcmTokenWeb: 'tok' }));
  });
  it('cannot edit a colleague', async () => {
    await assertFails(as(EMP).doc(`users/${OTHER}`).update({ phone: '1' }));
  });
});

describe('attendance: employees cannot forge punches', () => {
  const rec = (over = {}) => ({ userId: EMP, employeeId: 'AMB-005', date: TODAY, status: 'present', checkInTime: new Date().toISOString(), checkInTimeMs: Date.now(), checkOutTimeMs: null, ...over });
  beforeEach(async () => env.withSecurityRulesDisabled(async (ctx) => ctx.firestore().doc(`attendance/${TODAY}/records/AMB-005`).delete()));

  it('cannot back-date a check-in (old timestamp)', async () => {
    await assertFails(as(EMP).doc(`attendance/2026-10-01/records/AMB-005`).set(rec({ date: '2026-10-01', checkInTimeMs: Date.now() - 19 * 86400e3 })));
  });
  it('cannot create a past-date record even with a current timestamp', async () => {
    await assertFails(as(EMP).doc('attendance/2026-10-01/records/AMB-005').set(rec({ date: '2026-10-01' })));
  });
  it('cannot write a record whose date field disagrees with its path', async () => {
    await assertFails(as(EMP).doc(`attendance/2026-10-01/records/AMB-005`).set(rec()));
  });
  it('cannot check in as a colleague', async () => {
    await assertFails(as(EMP).doc(`attendance/${TODAY}/records/AMB-003`).set(rec({ employeeId: 'AMB-003' })));
  });
  it('a real check-in now (WFH) still works', async () => {
    await assertSucceeds(as(EMP).doc(`attendance/${TODAY}/records/AMB-005`).set(rec()));
  });
});

describe('attendance: employee updates limited to checkout/work status', () => {
  it('cannot flip late to present', async () => {
    await assertFails(as(EMP).doc(`attendance/${TODAY}/records/AMB-005`).update({ status: 'present' }));
  });
  it('cannot move the check-in time', async () => {
    await assertFails(as(EMP).doc(`attendance/${TODAY}/records/AMB-005`).update({ checkInTimeMs: Date.now() - 9 * 3600e3 }));
  });
  it('cannot claim a check-out hours in the future', async () => {
    await assertFails(as(EMP).doc(`attendance/${TODAY}/records/AMB-005`).update({ checkOutTimeMs: Date.now() + 5 * 3600e3, totalHours: 13 }));
  });
  it('a real check-out now still works', async () => {
    await assertSucceeds(as(EMP).doc(`attendance/${TODAY}/records/AMB-005`).update({ checkOutTime: new Date(), checkOutTimeMs: Date.now(), totalHours: 1, workStatus: 'offline' }));
  });
  it('work-status changes (break) still work', async () => {
    await assertSucceeds(as(EMP).doc(`attendance/${TODAY}/records/AMB-005`).update({ workStatus: 'break' }));
  });
});

describe('employee counter, leave, audit log', () => {
  it('an employee cannot burn employee ids', async () => {
    await assertFails(as(EMP).doc('config/employeeCounter').set({ count: 6 }));
  });
  it('an employee cannot file leave for a colleague', async () => {
    await assertFails(as(EMP).collection('leaveRequests').add({ employeeId: 'AMB-003', status: 'Pending', days: 1 }));
  });
  it('an employee can still file their own leave', async () => {
    await assertSucceeds(as(EMP).collection('leaveRequests').add({ employeeId: 'AMB-005', status: 'Pending', days: 1 }));
  });
  it('an employee cannot forge audit-log entries', async () => {
    await assertFails(as(EMP).collection('hrms_audit_log').add({ action: 'SEND_HR_MAIL' }));
    await assertFails(as(EMP).collection('hrms_audit_logs').add({ action: 'x' }));
  });
  it('admin can still write audit entries', async () => {
    await assertSucceeds(as(ADMIN).collection('hrms_audit_log').add({ action: 'x' }));
  });
});

describe('realtime database (chat)', () => {
  it('nobody can make themselves chat admin', async () => {
    await assertFails(rtdb(EMP).ref(`users/${EMP}/role`).set('admin'));
  });
  it('cannot post a message pretending to be someone else', async () => {
    await assertFails(rtdb(EMP).ref('chats/conv1/messages/m1').set({ senderId: OTHER, text: 'pay me' }));
  });
  it('can post as yourself', async () => {
    await assertSucceeds(rtdb(EMP).ref('chats/conv1/messages/m2').set({ senderId: EMP, text: 'hi' }));
  });
  it('cannot read someone else\'s inbox', async () => {
    await assertFails(rtdb(EMP).ref(`userInbox/${OTHER}`).once('value'));
  });
});

describe('storage: expense receipts', () => {
  const pdf = Buffer.from('%PDF-1.4');
  it('cannot overwrite a colleague\'s receipts folder', async () => {
    await assertFails(store(EMP).ref('hrms_expense_receipts/AMB-003/r.pdf').put(pdf, { contentType: 'application/pdf' }));
  });
  it('can upload own receipt', async () => {
    await assertSucceeds(store(EMP).ref('hrms_expense_receipts/AMB-005/r.pdf').put(pdf, { contentType: 'application/pdf' }));
  });
  it('cannot read a colleague\'s receipt', async () => {
    await assertFails(store(EMP).ref('hrms_expense_receipts/AMB-003/r.pdf').getDownloadURL());
  });
});

describe('hrms_secure: server-only (ATS password hash)', () => {
  beforeEach(() => env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc('hrms_secure/ats_password').set({ salt: 's', hash: 'h' })));
  it.each([['employee', EMP], ['admin', ADMIN]])('%s client cannot read or write it', async (_n, uid) => {
    await assertFails(as(uid).doc('hrms_secure/ats_password').get());
    await assertFails(as(uid).doc('hrms_secure/ats_password').set({ salt: 'x', hash: 'y' }));
    await assertFails(as(uid).doc('hrms_secure/ats_attempts_x').set({ fails: 0 }));
  });
  it('signed-out client cannot read it', async () => {
    await assertFails(env.unauthenticatedContext().firestore().doc('hrms_secure/ats_password').get());
  });
});

describe('leaveRequests: employee withdraws own PENDING leave only', () => {
  const seed = (id, data) => env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc(`leaveRequests/${id}`).set(data));
  const withdraw = { status: 'Cancelled', cancelledBy: 'employee' };
  it('own pending -> Cancelled succeeds', async () => {
    await seed('L1', { employeeId: 'AMB-005', status: 'Pending', days: 1 });
    await assertSucceeds(as(EMP).doc('leaveRequests/L1').update(withdraw));
  });
  it('own approved, other people\'s, or extra fields fail', async () => {
    await seed('L2', { employeeId: 'AMB-005', status: 'approved', days: 1 });
    await seed('L3', { employeeId: 'AMB-003', status: 'Pending', days: 1 });
    await seed('L4', { employeeId: 'AMB-005', status: 'Pending', days: 1 });
    await assertFails(as(EMP).doc('leaveRequests/L2').update(withdraw));
    await assertFails(as(EMP).doc('leaveRequests/L3').update(withdraw));
    await assertFails(as(EMP).doc('leaveRequests/L4').update({ status: 'approved' }));
    await assertFails(as(EMP).doc('leaveRequests/L4').update({ ...withdraw, days: 0 }));
  });
});

describe('adminAlerts: employee attendance-correction request', () => {
  const req = (over = {}) => ({
    type: 'missed_checkout_reason', correction: true, userId: EMP, employeeId: EMP, employeeName: 'E', date: '2026-10-05',
    requestedCheckIn: 1, requestedCheckOut: 2, reason: 'r', message: 'm', read: false, ...over,
  });
  it('own correction request succeeds', async () => {
    await assertSucceeds(as(EMP).collection('adminAlerts').add(req()));
  });
  it('other type, someone else, pre-read, or extra fields fail; still cannot read alerts', async () => {
    await assertFails(as(EMP).collection('adminAlerts').add(req({ type: 'forgot_checkout' })));
    await assertFails(as(EMP).collection('adminAlerts').add(req({ userId: OTHER })));
    await assertFails(as(EMP).collection('adminAlerts').add(req({ read: true })));
    await assertFails(as(EMP).collection('adminAlerts').add(req({ approved: true })));
    await assertFails(as(EMP).collection('adminAlerts').get());
  });
});

describe('hrms_payslips: employee sees own paid payslips (ESS My Payslips query)', () => {
  beforeEach(() => env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc('hrms_payslips/AMB-005_2026-09').set({ employeeId: 'AMB-005', monthKey: '2026-09', netPay: 1 });
    await ctx.firestore().doc('hrms_payslips/AMB-003_2026-09').set({ employeeId: 'AMB-003', monthKey: '2026-09', netPay: 1 });
  }));
  it('own query (employeeId in [AMB-005, uid]) succeeds; colleague query and writes fail', async () => {
    await assertSucceeds(as(EMP).collection('hrms_payslips').where('employeeId', 'in', ['AMB-005', EMP]).get());
    await assertFails(as(EMP).collection('hrms_payslips').where('employeeId', 'in', ['AMB-003']).get());
    await assertFails(as(EMP).doc('hrms_payslips/AMB-005_2026-10').set({ employeeId: 'AMB-005' }));
  });
});
