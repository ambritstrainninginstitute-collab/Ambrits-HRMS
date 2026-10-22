'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeAims } = require('../aims');

class HttpsError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const ts = (iso) => ({ toDate: () => new Date(iso) });
// Minimal Admin-SDK-shaped fake: store = { 'col/id': data }.
function fakeDb(store = {}, calls = []) {
  return {
    store, calls,
    collection: (c) => ({
      get: async () => { calls.push(`get ${c}`); return { docs: Object.entries(store).filter(([k]) => k.startsWith(`${c}/`)).map(([k, v]) => ({ id: k.slice(c.length + 1), data: () => v })) }; },
      doc: (id) => ({
        get: async () => ({ data: () => store[`${c}/${id}`] }),
        set: async (d) => { calls.push(`set ${c}/${id}`); store[`${c}/${id}`] = d; },
        delete: async () => { calls.push(`delete ${c}/${id}`); delete store[`${c}/${id}`]; },
      }),
    }),
  };
}
const quiet = { log() {}, error() {} };
const T = Date.parse('2026-10-01T10:00:00Z');
const setup = ({ hrms = {}, aims = {}, adminOk = true } = {}) => {
  let t = T;
  const db = fakeDb(hrms), aimsDb = fakeDb(aims);
  const a = makeAims({ db, aimsDb, HttpsError, now: () => t, log: quiet,
    assertAdmin: async () => { if (!adminOk) throw new HttpsError('permission-denied', 'no'); } });
  return { a, db, aimsDb, tick: (ms) => { t += ms; } };
};

test('aimsData: admin only', async () => {
  const { a, aimsDb } = setup({ adminOk: false });
  await assert.rejects(a.data({ auth: { uid: 'x' } }), { code: 'permission-denied' });
  assert.equal(aimsDb.calls.length, 0);
});

test('aimsData: filters incentives, Timestamps -> ISO, 60s cache', async () => {
  const { a, aimsDb, tick } = setup({ aims: {
    'users/u1': { name: 'A', at: ts('2026-01-02T03:04:05Z'), nested: { d: [ts('2026-02-01T00:00:00Z')] } },
    'students/s1': { n: 1 },
    'incentives/i1': { status: 'Active' }, 'incentives/i2': { status: 'Paid' }, 'incentives/i3': { status: 'Pending' },
    'expenses/e1': { amount: 5 },
  } });
  const r = await a.data({ auth: {} });
  assert.deepEqual(r.users, [{ id: 'u1', name: 'A', at: '2026-01-02T03:04:05.000Z', nested: { d: ['2026-02-01T00:00:00.000Z'] } }]);
  assert.deepEqual(r.students, [{ id: 's1', n: 1 }]);
  assert.deepEqual(r.incentives.map((i) => i.id), ['i1', 'i3']);
  assert.deepEqual(aimsDb.calls.sort(), ['get incentives', 'get students', 'get users']);
  await a.data({ auth: {} }); assert.equal(aimsDb.calls.length, 3);
  tick(60001); await a.data({ auth: {} }); assert.equal(aimsDb.calls.length, 6);
});

test('aimsData: failure -> unavailable, not cached', async () => {
  const { a, aimsDb } = setup();
  aimsDb.collection = () => ({ get: async () => { throw new Error('PERMISSION_DENIED'); } });
  await assert.rejects(a.data({ auth: {} }), { code: 'unavailable' });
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
