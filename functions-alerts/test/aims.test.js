'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeAims } = require('../aims');

class HttpsError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const ts = (iso) => ({ toDate: () => new Date(iso) });
// Minimal Admin-SDK-shaped fake: store = { 'col/id': data }.
function fakeDb(store = {}, calls = []) {
  const docs = (c) => Object.entries(store).filter(([k]) => k.startsWith(`${c}/`)).map(([k, v]) => ({ id: k.slice(c.length + 1), data: () => v }));
  return {
    store, calls,
    collection: (c) => ({
      get: async () => { calls.push(`get ${c}`); return { docs: docs(c) }; },
      where: (f, op, vals) => ({ get: async () => { calls.push(`get ${c} ${f} ${op} ${vals}`); return { docs: docs(c).filter((d) => op === 'in' && vals.includes(d.data()[f])) }; } }),
      doc: (id) => ({
        get: async () => ({ exists: `${c}/${id}` in store, data: () => store[`${c}/${id}`] }),
        set: async (d) => { calls.push(`set ${c}/${id}`); store[`${c}/${id}`] = d; },
        delete: async () => { calls.push(`delete ${c}/${id}`); delete store[`${c}/${id}`]; },
        update: async (d) => { if (!(`${c}/${id}` in store)) throw new Error('NOT_FOUND'); calls.push(`update ${c}/${id}`); store[`${c}/${id}`] = { ...store[`${c}/${id}`], ...d }; },
      }),
    }),
  };
}
const quiet = { log() {}, error() {} };
const T = Date.parse('2026-10-01T10:00:00Z');
const ADMIN = { uid: 'boss', token: { email: 'boss@x.com' } };
const setup = ({ hrms = {}, aims = {} } = {}) => {
  let t = T;
  const db = fakeDb({ 'users/boss': { role: 'admin' }, ...hrms }), aimsDb = fakeDb(aims);
  const a = makeAims({ db, aimsDb, HttpsError, now: () => t, log: quiet });
  return { a, db, aimsDb, tick: (ms) => { t += ms; } };
};

// Same set the HRMS UI lets into Payroll (HrmsPortal isAdmin): role 'admin' or an owner email. Not 'Admin', not canManageAttendance.
test('aimsData: HRMS payroll admins only', async () => {
  const { a, aimsDb } = setup({ hrms: { 'users/att': { role: 'Admin', canManageAttendance: true }, 'users/emp': { role: 'employee' } } });
  await assert.rejects(a.data({}), { code: 'unauthenticated' });
  for (const uid of ['att', 'emp', 'nobody']) await assert.rejects(a.data({ auth: { uid, token: {} } }), { code: 'permission-denied' }, uid);
  assert.equal(aimsDb.calls.length, 0);
  await a.data({ auth: { uid: 'nobody', token: { email: 'AmbritsTrainingHub@gmail.com' } } });
  await a.data({ auth: ADMIN });
});

test('aimsData: only the fields hrms-web reads (no passwords, no student PII), Timestamps -> ISO, 60s cache', async () => {
  const { a, aimsDb, tick } = setup({ aims: {
    'users/u1': { name: 'A', email: 'a@x.com', role: 'counselor', password: 'Secret#123', salary: 9, joiningDate: ts('2026-01-02T03:04:05Z') },
    'students/s1': { fullName: 'S', counselorId: 'u1', track: 'Fast Track', createdAt: ts('2026-02-01T00:00:00Z'),
      idNumber: 'X1', address: 'Street', dob: '2000-01-01', mobile: '99', fees: 1000, paymentProofs: ['u'], id: 'spoof' },
    'incentives/i1': { status: 'Active', userId: 'u1', amount: 300, bankAccount: 'B' }, 'incentives/i2': { status: 'Paid' }, 'incentives/i3': { status: 'Pending' },
    'expenses/e1': { amount: 5 },
  } });
  const r = await a.data({ auth: ADMIN });
  assert.deepEqual(r.users, [{ id: 'u1', name: 'A', email: 'a@x.com', role: 'counselor', joiningDate: '2026-01-02T03:04:05.000Z' }]);
  assert.deepEqual(r.students, [{ id: 's1', fullName: 'S', counselorId: 'u1', track: 'Fast Track', createdAt: '2026-02-01T00:00:00.000Z' }]);
  assert.deepEqual(r.incentives, [{ id: 'i1', status: 'Active', userId: 'u1', amount: 300 }, { id: 'i3', status: 'Pending' }]);
  assert.doesNotMatch(JSON.stringify(r), /Secret|idNumber|Street|2000-01-01|mobile|fees|paymentProofs|spoof|bankAccount/);
  assert.deepEqual(aimsDb.calls.sort(), ['get incentives status in Active,Pending', 'get students', 'get users']); // paid incentives never read
  await a.data({ auth: ADMIN }); assert.equal(aimsDb.calls.length, 3);
  tick(60001); await a.data({ auth: ADMIN }); assert.equal(aimsDb.calls.length, 6);
});

test('aimsData: failure -> unavailable, not cached', async () => {
  const { a, aimsDb } = setup();
  const boom = async () => { throw new Error('PERMISSION_DENIED'); };
  aimsDb.collection = () => ({ get: boom, where: () => ({ get: boom }) });
  await assert.rejects(a.data({ auth: ADMIN }), { code: 'unavailable' });
});

const slip = { employeeId: 'E1', monthKey: '2026-09', paidDate: '2026-10-01', netPay: 12345.678, name: 'Ali', payMethod: 'UPI', cycleLabel: 'Sep 2026' };
const ID = 'expenses/hrms_salary_pay-E1_2026-09';

test('trigger: upsert exact fields', async () => {
  const { a, aimsDb } = setup({ hrms: { 'hrms_payslips/p1': slip } });
  assert.equal((await a.syncSalary(null, slip, 'p1')).aims, 'written');
  const t = new Date(T);
  assert.deepEqual(aimsDb.store[ID], {
    title: 'Salary - Ali (E1)', category: 'Salaries', amount: 12345.68, paymentMode: 'UPI', expenseDate: '2026-10-01',
    description: 'HRMS salary Sep 2026', source: 'HRMS', employeeId: 'E1', employeeName: 'Ali', monthKey: '2026-09',
    hrmsPayrollId: 'pay-E1', createdBy: 'hrms-functions', createdAt: t, paidAt: t,
  });
  assert.deepEqual(aimsDb.calls, [`set ${ID}`]);
});

test('trigger: delete on payslip delete', async () => {
  const { a, aimsDb } = setup({ aims: { [ID]: { x: 1 } } });
  assert.equal((await a.syncSalary(slip, null, 'p1')).aims, 'deleted');
  assert.equal(ID in aimsDb.store, false);
});

test('trigger: skips identical, bad data; never throws', async () => {
  const { a, aimsDb } = setup({ hrms: { 'hrms_payslips/p1': slip } });
  assert.equal((await a.syncSalary(slip, { ...slip, note: 'x' }, 'p1')).aims, 'skipped');
  for (const bad of [{ paidDate: '2026-02-30' }, { netPay: -1 }, { netPay: 2e9 }, { netPay: 'abc' }, { employeeId: 'a/b' },
    { employeeId: 'x'.repeat(1600) }, { monthKey: '2026-13' }, { employeeId: '' }]) {
    assert.equal((await a.syncSalary(null, { ...slip, ...bad })).aims, 'skipped', JSON.stringify(bad).slice(0, 40));
  }
  assert.equal(aimsDb.calls.length, 0);
  aimsDb.collection = () => { throw new Error('boom'); };
  assert.equal((await a.syncSalary(null, slip, 'p1')).aims, 'failed');
  assert.equal((await a.syncSalary(null, null, null)).aims, 'skipped');
});

test('trigger: long names clipped', async () => {
  const p = { ...slip, name: 'n'.repeat(300) };
  const { a, aimsDb } = setup({ hrms: { 'hrms_payslips/p1': p } });
  await a.syncSalary(null, p, 'p1');
  assert.equal(aimsDb.store[ID].employeeName.length, 120);
  assert.equal(aimsDb.store[ID].title, `Salary - ${'n'.repeat(100)} (E1)`);
});

// HR "Generate payslip" (source 'manual') documents an old month; it is not a payroll payment, so AIMS never books it,
// and deleting one never removes the expense a real payment wrote under the same id.
test('trigger: manual payslips never touch AIMS', async () => {
  const manual = { ...slip, source: 'manual' };
  const { a, aimsDb } = setup({ hrms: { 'hrms_payslips/p1': manual }, aims: { [ID]: { amount: 1 } } });
  assert.equal((await a.syncSalary(null, manual, 'p1')).aims, 'skipped');
  assert.equal((await a.syncSalary(slip, manual, 'p1')).aims, 'skipped');
  assert.equal((await a.syncSalary(manual, null, 'p1')).aims, 'skipped');
  assert.equal((await a.syncSalary(null, slip, 'p1')).aims, 'skipped'); // stale event: the payslip is manual NOW
  assert.deepEqual(aimsDb.calls, []);
  assert.deepEqual(aimsDb.store[ID], { amount: 1 });
});

// A failed AIMS write used to be only logged, and re-saving the payslip was skipped as unchanged: AIMS stayed short for good.
test('trigger: a failed write is noted on the payslip; HR Retry books it and clears the note; no loops', async () => {
  const { a, db, aimsDb } = setup({ hrms: { 'hrms_payslips/p1': slip } });
  const realCol = aimsDb.collection;
  aimsDb.collection = () => { throw new Error('PERMISSION_DENIED'); };
  assert.equal((await a.syncSalary(null, slip, 'p1')).aims, 'failed');
  const noted = db.store['hrms_payslips/p1'];
  assert.match(noted.aimsSyncFailed.error, /PERMISSION_DENIED/);
  // the note's own write event changes no AIMS field: skipped, AIMS untouched
  assert.equal((await a.syncSalary(slip, noted, 'p1')).aims, 'skipped');
  aimsDb.collection = realCol;
  const retried = { ...noted, aimsRetry: '2026-10-02T09:00:00.000Z' };
  db.store['hrms_payslips/p1'] = retried;
  assert.equal((await a.syncSalary(noted, retried, 'p1')).aims, 'written');
  assert.equal(aimsDb.store[ID].amount, 12345.68);
  assert.equal(db.store['hrms_payslips/p1'].aimsSyncFailed, null);
});

test('trigger: a failure on a payslip already deleted never brings it back', async () => {
  const { a, db, aimsDb } = setup();
  aimsDb.collection = () => { throw new Error('boom'); };
  assert.equal((await a.syncSalary(slip, null, 'p1')).aims, 'failed');
  assert.equal('hrms_payslips/p1' in db.store, false);
});

// Reimbursements used to stop in an outbox nothing read: AIMS never saw them.
const { reimbursement } = require('../aims');
const claim = { status: 'Reimbursed', amount: 1250.5, title: 'Printer ink', employeeName: 'Sabita', employeeId: 'E5', reimbursedAt: '2026-10-04T10:00:00Z', paymentReference: 'UPI-77' };
const RID = 'expenses/hrms_reimb_c1';
test('reimbursement: mapping, own id and category, never Salaries', () => {
  assert.deepEqual(reimbursement(claim, 'c1', '2026-10-05').body, {
    title: 'Reimbursement - Printer ink (Sabita)', category: 'Staff Reimbursements', amount: 1250.5, paymentMode: 'Bank',
    expenseDate: '2026-10-04', description: 'HRMS claim UPI-77', source: 'HRMS', employeeId: 'E5', employeeName: 'Sabita', hrmsClaimId: 'c1',
  });
  assert.equal(reimbursement({ ...claim, reimbursedAt: '' }, 'c1', '2026-10-05').body.expenseDate, '2026-10-05');
  assert.equal(reimbursement({ ...claim, status: 'Approved' }, 'c1').body, undefined);
  for (const amount of [0, -5, 'abc', 2e9]) assert.ok(reimbursement({ ...claim, amount }, 'c1').skip, String(amount));
  assert.ok(reimbursement(claim, 'a/b').skip);
});
test('reimbursement trigger: booked once, re-saves skipped, taken back out -> removed, deleted -> removed', async () => {
  const { a, aimsDb } = setup();
  const approved = { ...claim, status: 'Approved' };
  assert.equal((await a.syncReimbursement(null, approved, 'c1')).aims, 'skipped'); // not reimbursed: nothing to book or remove
  assert.equal((await a.syncReimbursement(approved, claim, 'c1')).aims, 'written');
  assert.equal(aimsDb.store[RID].category, 'Staff Reimbursements');
  assert.equal((await a.syncReimbursement(claim, { ...claim, note: 'x' }, 'c1')).aims, 'skipped');
  assert.equal((await a.syncReimbursement(claim, approved, 'c1')).aims, 'deleted');
  assert.equal(RID in aimsDb.store, false);
  await a.syncReimbursement(approved, claim, 'c1');
  assert.equal((await a.syncReimbursement(claim, null, 'c1')).aims, 'deleted');
  assert.equal(RID in aimsDb.store, false);
});
test('reimbursement trigger: failure noted on the claim, retry books it and clears the note', async () => {
  const { a, db, aimsDb } = setup({ hrms: { 'hrms_expenses/c1': claim } });
  const realCol = aimsDb.collection;
  aimsDb.collection = () => { throw new Error('UNAVAILABLE'); };
  assert.equal((await a.syncReimbursement({ ...claim, status: 'Approved' }, claim, 'c1')).aims, 'failed');
  const noted = db.store['hrms_expenses/c1'];
  assert.match(noted.aimsSyncFailed.error, /UNAVAILABLE/);
  assert.equal((await a.syncReimbursement(claim, noted, 'c1')).aims, 'skipped'); // the note itself: no loop
  aimsDb.collection = realCol;
  const retried = { ...noted, aimsRetry: 'r1' }; db.store['hrms_expenses/c1'] = retried;
  assert.equal((await a.syncReimbursement(noted, retried, 'c1')).aims, 'written');
  assert.equal(db.store['hrms_expenses/c1'].aimsSyncFailed, null);
});
