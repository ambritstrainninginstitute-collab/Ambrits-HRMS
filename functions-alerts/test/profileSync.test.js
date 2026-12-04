'use strict';
// Run: node --test functions-alerts/test/profileSync.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { profileChange, copyPatch, syncProfileCopies } = require('../profileSync');

test('only a real name or email change counts; punches touching the login say nothing', () => {
  assert.equal(profileChange({ name: 'Safa', email: 'a@x.com' }, { name: 'Safa', email: 'a@x.com', currentStatus: 'working' }), null);
  assert.equal(profileChange({ name: 'Safa ' }, { name: 'Safa' }), null); // spacing only
  assert.equal(profileChange({ email: 'A@X.com' }, { email: 'a@x.com' }), null); // case only
  assert.equal(profileChange({ name: 'Safa' }, { name: '' }), null); // a blank never overwrites copies
  assert.equal(profileChange(undefined, { name: 'Safa' }), null);
  assert.deepEqual(profileChange({ name: 'Safa', email: 'old@x.com' }, { name: 'Safa Khan', email: 'New@X.com' }),
    { name: 'Safa Khan', email: 'new@x.com', oldEmail: 'old@x.com' });
});

test('a copy gets only the keys it already has', () => {
  const change = { name: 'Safa Khan', email: '', oldEmail: 'a@x.com' };
  assert.deepEqual(copyPatch({ employeeName: 'Safa', name: 'Safa', checkInTimeMs: 1 }, change), { employeeName: 'Safa Khan', name: 'Safa Khan' });
  assert.equal(copyPatch({ employeeName: 'Safa Khan' }, change), null); // already current
  assert.equal(copyPatch({ checkInTimeMs: 1 }, change), null); // no name field
});

test('email copies follow only where they held the old login email; a personal email stays', () => {
  const change = { name: '', email: 'new@x.com', oldEmail: 'old@x.com' };
  assert.deepEqual(copyPatch({ employeeEmail: 'OLD@x.com', userEmail: 'me@gmail.com' }, change), { employeeEmail: 'new@x.com' });
});

function fakeDb(docs) {
  const writes = [];
  let commits = 0;
  const q = (pred) => ({ get: async () => ({ docs: docs.filter(pred).map((d) => ({ ref: { path: d.path }, data: () => d.data })) }) });
  return {
    writes, get commits() { return commits; },
    collection: () => ({ where: (f, op, v) => q((d) => d.path.startsWith('leaveRequests/') && (op === 'in' ? v.includes(d.data[f]) : d.data[f] === v)) }),
    collectionGroup: () => ({ where: (f, _op, v) => q((d) => d.path.includes('/records/') && d.data[f] === v) }),
    batch: () => ({ update: (ref, p) => writes.push([ref.path, p]), commit: async () => { commits += 1; } }),
  };
}

test('renames leave and attendance rows once each, nobody else\'s', async () => {
  const db = fakeDb([
    { path: 'leaveRequests/L1', data: { userId: 'U1', employeeId: 'AMB-003', employeeName: 'Safa' } }, // matches both leave queries
    { path: 'leaveRequests/L2', data: { employeeId: 'AMB-003', name: 'Safa' } },
    { path: 'leaveRequests/L3', data: { employeeId: 'AMB-009', employeeName: 'Other' } },
    { path: 'attendance/2026-12-01/records/U1', data: { userId: 'U1', employeeName: 'Safa' } },
    { path: 'attendance/2026-12-01/records/U9', data: { userId: 'U9', employeeName: 'Other' } },
  ]);
  const n = await syncProfileCopies(db, 'U1', { name: 'Safa', employeeId: 'AMB-003' }, { name: 'Safa Khan', employeeId: 'AMB-003' });
  assert.equal(n, 3);
  assert.deepEqual(db.writes.map((w) => w[0]).sort(), ['attendance/2026-12-01/records/U1', 'leaveRequests/L1', 'leaveRequests/L2']);
  assert.equal(db.commits, 1);
});

test('no change: no reads, no writes', async () => {
  const db = fakeDb([]);
  assert.equal(await syncProfileCopies(db, 'U1', { name: 'A' }, { name: 'A' }), 0);
  assert.equal(db.commits, 0);
});

test('a long history is written in batches of 400 (Firestore allows 500)', async () => {
  const docs = Array.from({ length: 850 }, (_, i) => ({ path: `attendance/d${i}/records/U1`, data: { userId: 'U1', employeeName: 'Safa' } }));
  const db = fakeDb(docs);
  assert.equal(await syncProfileCopies(db, 'U1', { name: 'Safa' }, { name: 'Safa Khan' }), 850);
  assert.equal(db.commits, 3);
});
