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
