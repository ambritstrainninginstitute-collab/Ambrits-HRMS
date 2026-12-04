'use strict';
// Run: node --test functions-alerts/test/leaverLogin.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { isGone, loginChange, applyLoginChange } = require('../leaverLogin');

const TODAY = '2026-12-04';

test('who counts as gone (same rule as the web app)', () => {
  assert.equal(isGone({ status: 'Active' }, TODAY), false);
  assert.equal(isGone({ status: 'Separated', separationDate: '2026-12-01' }, TODAY), true);
  assert.equal(isGone({ status: 'Separated', separationDate: '2026-12-10' }, TODAY), false); // exit dated later: still working
  assert.equal(isGone({ status: 'Absconded' }, TODAY), true);
  assert.equal(isGone({ status: 'Relieved', separationDate: '2026-12-10' }, TODAY), true);
  assert.equal(isGone({ status: 'Notice Period', separationDate: '2026-12-10' }, TODAY), false); // serving notice: still works
  assert.equal(isGone({ status: 'Notice Period', separationDate: TODAY }, TODAY), true);
  assert.equal(isGone({ status: 'Active', separatedAt: '2026-11-01' }, TODAY), true);
  assert.equal(isGone(undefined, TODAY), false);
  assert.equal(isGone({ status: 'Active', deleted: true }, TODAY), true); // removed in Employee Management
});

test('switch only on a real change; a deleted HR record leaves the login alone', () => {
  assert.equal(loginChange({ status: 'Active' }, { status: 'Separated' }, TODAY), true);
  assert.equal(loginChange({ status: 'Separated' }, { status: 'Active' }, TODAY), false); // HR undid the exit
  assert.equal(loginChange({ status: 'Separated' }, { status: 'Separated', phone: '9' }, TODAY), null);
  assert.equal(loginChange({ status: 'Active' }, { status: 'Active', name: 'X' }, TODAY), null);
  assert.equal(loginChange({ status: 'Separated' }, undefined, TODAY), null);
  assert.equal(loginChange(undefined, { status: 'Separated' }, TODAY), true); // created already separated
});

function deps(users, hr = {}) {
  const calls = [];
  const doc = (id) => ({ get: async () => ({ id, exists: id in users, data: () => users[id] }) });
  const hrDocs = (pred) => Object.entries(hr).filter(([, d]) => pred(d)).map(([id, d]) => ({ id, data: () => d }));
  const hrColl = {
    doc: (id) => ({ get: async () => ({ id, exists: id in hr, data: () => hr[id] }) }),
    where: (f, _op, v) => ({ get: async () => ({ docs: hrDocs((d) => d[f] === v) }) }),
  };
  const db = {
    collection: (name) => name === 'hrms_employees' ? hrColl : ({
      doc,
      where: (_f, _op, v) => ({ limit: () => ({ get: async () => {
        const hit = Object.entries(users).find(([, u]) => u.employeeId === v);
        return { empty: !hit, docs: hit ? [{ id: hit[0], data: () => hit[1] }] : [] };
      } }) }),
    }),
  };
  const auth = {
    updateUser: async (uid, p) => { if (users[uid]?.noAuth) throw Object.assign(new Error('x'), { code: 'auth/user-not-found' }); calls.push(['update', uid, p]); },
    revokeRefreshTokens: async (uid) => calls.push(['revoke', uid]),
  };
  return { db, auth, calls };
}

test('switches the login off and signs it out everywhere', async () => {
  const d = deps({ U1: { role: 'employee' } });
  assert.equal(await applyLoginChange(d, 'H1', { uid: 'U1' }, true), 'login switched off');
  assert.deepEqual(d.calls, [['update', 'U1', { disabled: true }], ['revoke', 'U1']]);
});

test('back on when HR undoes it; no sign-out', async () => {
  const d = deps({ U1: { role: 'employee' } });
  assert.equal(await applyLoginChange(d, 'H1', { uid: 'U1' }, false), 'login switched on');
  assert.deepEqual(d.calls, [['update', 'U1', { disabled: false }]]);
});

test('finds the login by business id when the HR record has no uid', async () => {
  const d = deps({ U7: { role: 'employee', employeeId: 'AMB-007' } });
  assert.equal(await applyLoginChange(d, 'H7', { employeeId: 'AMB-007' }, true), 'login switched off');
});

test('admin and owner logins are never locked out', async () => {
  for (const role of ['admin', 'super_admin', 'owner', 'Admin']) {
    const d = deps({ U1: { role } });
    assert.equal(await applyLoginChange(d, 'H1', { uid: 'U1' }, true), 'admin login kept');
    assert.equal(d.calls.length, 0);
  }
});

test('no login, or a login record without a sign-in account: nothing breaks', async () => {
  assert.equal(await applyLoginChange(deps({}), 'H1', { uid: 'U1' }, true), 'no login');
  assert.equal(await applyLoginChange(deps({ U1: { role: 'employee', noAuth: true } }), 'H1', { uid: 'U1' }, true), 'no sign-in account');
});

test('removed in Employee Management: login switched off', async () => {
  const d = deps({ U5: { role: 'employee' } }, { U5: { status: 'Active', deleted: true } });
  assert.equal(await applyLoginChange(d, 'U5', { uid: 'U5', deleted: true }, true), 'login switched off');
});

test('a stray duplicate HR record never locks out someone still on the team', async () => {
  const d = deps({ U7: { role: 'employee', employeeId: 'AMB-007' } }, { U7: { status: 'Probation', uid: 'U7' }, DUP: { status: 'Active', deleted: true, employeeId: 'AMB-007' } });
  assert.equal(await applyLoginChange(d, 'DUP', { employeeId: 'AMB-007', deleted: true }, true), 'kept: still on the team in another HR record');
  assert.equal(d.calls.length, 0);
});
