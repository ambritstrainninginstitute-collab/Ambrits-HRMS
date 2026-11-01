'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeAtsHandlers, MAX_FAILS, WINDOW_MS } = require('../atsHandlers');
const { hashPassword } = require('../atsPassword');

class HttpsError extends Error { constructor(code, msg) { super(msg); this.code = code; } }

function fakeDb(docs = {}) {
  const audit = [];
  const ref = (path) => ({
    get: async () => ({ exists: path in docs, data: () => docs[path] }),
    set: async (d) => { docs[path] = { ...d }; },
  });
  return {
    docs, audit,
    runTransaction: (fn) => fn({ get: (r) => r.get(), set: (r, v) => r.set(v) }),
    collection: (c) => ({ doc: (id) => ref(`${c}/${id}`), add: async (d) => { audit.push(d); } }),
  };
}
const setup = (docs, adminOk = true) => {
  const db = fakeDb(docs);
  const clock = { t: 1000 };
  const h = makeAtsHandlers({
    db, HttpsError,
    assertAdmin: async () => { if (!adminOk) throw new HttpsError('permission-denied', 'Admins only.'); },
    now: () => clock.t, serverTimestamp: () => 'TS',
  });
  return { db, h, clock };
};
const auth = { uid: 'u1', token: { email: 'a@b.com' } };
const PW = 'correct-horse-9';

test('non-admin rejected on both callables', async () => {
  const { h } = setup({}, false);
  await assert.rejects(h.verify({ auth, data: { password: PW } }), { code: 'permission-denied' });
  await assert.rejects(h.set({ auth, data: { newPassword: PW } }), { code: 'permission-denied' });
});

test('notSet when doc missing (fail closed)', async () => {
  const { h } = setup({});
  assert.deepEqual(await h.verify({ auth, data: { password: PW } }), { ok: false, notSet: true });
});

test('correct ok, wrong not ok', async () => {
  const { h } = setup({ 'hrms_secure/ats_password': hashPassword(PW) });
  assert.deepEqual(await h.verify({ auth, data: { password: PW } }), { ok: true });
  assert.deepEqual(await h.verify({ auth, data: { password: 'nope-nope-1' } }), { ok: false });
  assert.deepEqual(await h.verify({ auth, data: {} }), { ok: false });
});

test('rate limit trips after 5 fails, resets on success, window expires', async () => {
  const { h, db, clock } = setup({ 'hrms_secure/ats_password': hashPassword(PW) });
  for (let i = 0; i < MAX_FAILS; i++) assert.equal((await h.verify({ auth, data: { password: 'bad-bad-bad' } })).ok, false);
  await assert.rejects(h.verify({ auth, data: { password: PW } }), { code: 'resource-exhausted' });
  clock.t += WINDOW_MS + 1;
  assert.equal((await h.verify({ auth, data: { password: 'bad-bad-bad' } })).ok, false);
  assert.equal((await h.verify({ auth, data: { password: PW } })).ok, true);
  assert.equal(db.docs['hrms_secure/ats_attempts_u1'].fails, 0);
});

test('set stores salted hash not plaintext, audits without password', async () => {
  const { h, db } = setup({});
  assert.deepEqual(await h.set({ auth, data: { newPassword: PW } }), { ok: true });
  const stored = db.docs['hrms_secure/ats_password'];
  assert.ok(stored.salt && stored.hash && stored.updatedAt);
  assert.ok(!JSON.stringify(stored).includes(PW));
  assert.ok(!JSON.stringify(db.audit).includes(PW));
  assert.equal(db.audit.length, 1);
  assert.deepEqual(await h.verify({ auth, data: { password: PW } }), { ok: true });
});

test('set rejects short password as invalid-argument without echoing it', async () => {
  const { h, db } = setup({});
  await assert.rejects(h.set({ auth, data: { newPassword: 'short' } }), (e) => e.code === 'invalid-argument' && !e.message.includes('short'));
  assert.equal('hrms_secure/ats_password' in db.docs, false);
});

test('verify may be opened to recruitment-only logins while set stays super-admin only', async () => {
  const docs = { 'hrms_secure/ats_password': hashPassword(PW) };
  const h = makeAtsHandlers({
    db: fakeDb(docs), HttpsError,
    assertAdmin: async () => { throw new HttpsError('permission-denied', 'Admins only.'); },
    assertVerifier: async () => {},
    now: () => 1000, serverTimestamp: () => 'TS',
  });
  assert.deepEqual(await h.verify({ auth, data: { password: PW } }), { ok: true });
  await assert.rejects(h.set({ auth, data: { newPassword: PW } }), { code: 'permission-denied' });
});

test('a second secret is fully separate: the stage password does not open payroll', async () => {
  const docs = { 'hrms_secure/ats_password': hashPassword(PW) };
  const make = (extra) => makeAtsHandlers({ db: fakeDb(docs), HttpsError, assertAdmin: async () => {}, now: () => 1000, serverTimestamp: () => 'TS', ...extra });
  const pay = make({ secretId: 'payroll_password', attemptsPrefix: 'payroll_attempts_', auditType: 'payroll_password' });
  assert.deepEqual(await pay.verify({ auth, data: { password: PW } }), { ok: false, notSet: true });
  await pay.set({ auth, data: { newPassword: 'another-pass-77' } });
  assert.deepEqual(await pay.verify({ auth, data: { password: PW } }), { ok: false });
  assert.deepEqual(await pay.verify({ auth, data: { password: 'another-pass-77' } }), { ok: true });
  assert.deepEqual(await make({}).verify({ auth, data: { password: PW } }), { ok: true });
});
