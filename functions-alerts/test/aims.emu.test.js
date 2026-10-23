'use strict';
// Real Admin SDK against the Firestore emulator, two projects (HRMS demo + ambrits-training-hub).
// Run: AIMS_EMU=1 FIRESTORE_EMULATOR_HOST=127.0.0.1:94xx npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeAims, AIMS_PROJECT_ID } = require('../aims');

test('emulator: trigger writes/deletes AIMS expense, aimsData reads', { skip: process.env.AIMS_EMU !== '1' || !process.env.FIRESTORE_EMULATOR_HOST }, async () => {
  const admin = require('firebase-admin');
  const { getFirestore, Timestamp } = require('firebase-admin/firestore');
  const db = getFirestore(admin.initializeApp({ projectId: 'demo-hrms' }, 'emu-hrms'));
  const aimsDb = getFirestore(admin.initializeApp({ projectId: AIMS_PROJECT_ID }, 'emu-aims'));
  const a = makeAims({ db, aimsDb, HttpsError: Error, log: { log() {}, error() {} } });
  const slip = { employeeId: 'E9', monthKey: '2026-09', paidDate: '2026-10-01', netPay: 500, name: 'Emu', payMethod: 'Cash' };
  await db.doc('hrms_payslips/p9').set(slip);
  assert.equal((await a.syncSalary(null, slip, 'p9')).aims, 'written');
  const ref = aimsDb.doc('expenses/hrms_salary_pay-E9_2026-09');
  assert.equal((await ref.get()).data().amount, 500);
  assert.equal((await db.doc('expenses/hrms_salary_pay-E9_2026-09').get()).exists, false); // landed in AIMS project only
  await aimsDb.doc('users/u1').set({ name: 'U', password: 'p', joiningDate: Timestamp.fromDate(new Date('2026-01-01T00:00:00Z')) });
  await aimsDb.doc('incentives/i1').set({ status: 'Pending' });
  await aimsDb.doc('incentives/i2').set({ status: 'Paid' });
  await db.doc('users/boss').set({ role: 'admin' });
  const r = await a.data({ auth: { uid: 'boss', token: {} } });
  assert.deepEqual(r.users, [{ id: 'u1', name: 'U', joiningDate: '2026-01-01T00:00:00.000Z' }]);
  assert.equal(r.incentives.length, 1);
  await db.doc('hrms_payslips/p9').delete();
  assert.equal((await a.syncSalary(slip, null, 'p9')).aims, 'deleted');
  assert.equal((await ref.get()).exists, false);
  await Promise.all(admin.apps.map((x) => x.delete()));
});
