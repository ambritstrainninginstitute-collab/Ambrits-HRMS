'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { makeAimsSso } = require('../aimsSso');

const SECRET = 'x'.repeat(40);
const CODE = 'A'.repeat(43);
const T = Date.parse('2026-11-30T06:00:00Z'); // 11:30 IST

// AIMS verifyRequestSignature (AIMS functions/src/hrmsSso/crypto.ts), ported line for line, so the request we build is
// checked by THEIR rule, not ours.
function aimsVerify({ sharedSecret, timestampHeader, signatureHeader, rawBody, nowMs }) {
  if (typeof timestampHeader !== 'string' || typeof signatureHeader !== 'string') return 'missing_headers';
  if (!/^\d{1,12}$/.test(timestampHeader)) return 'bad_timestamp';
  const tsMs = Number(timestampHeader) * 1000;
  if (!Number.isFinite(tsMs) || Math.abs(nowMs - tsMs) > 5 * 60_000) return 'stale_timestamp';
  const provided = signatureHeader.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(provided)) return 'bad_signature';
  const expected = crypto.createHmac('sha256', sharedSecret).update(`${timestampHeader}.`).update(rawBody).digest('hex');
  return expected === provided ? 'ok' : 'bad_signature';
}

// Fake AIMS: verifies the signature, then answers like redeemHrmsSsoHandoff.
const fakeAims = ({ secret = SECRET, status = 200, reply } = {}) => async (url, opts) => {
  const sig = aimsVerify({ sharedSecret: secret, timestampHeader: opts.headers['X-AIMS-Timestamp'], signatureHeader: opts.headers['X-AIMS-Signature'], rawBody: Buffer.from(opts.body), nowMs: T });
  const json = (s, b) => ({ status: s, json: async () => b });
  if (sig !== 'ok') return json(401, { error: 'unauthorized' });
  assert.equal(opts.headers['Content-Type'], 'application/json');
  assert.equal(JSON.parse(opts.body).code, CODE);
  return json(status, reply || { aimsUid: 'aims1', email: 't@x.com', emailVerified: true, name: 'T', role: 'trainer', hrmsAccess: true });
};

function fakeDb(store) {
  const docs = (c) => Object.entries(store).filter(([k]) => k.startsWith(`${c}/`)).map(([k, v]) => ({ id: k.slice(c.length + 1), data: () => v }));
  return {
    collection: (c) => ({
      where: (f, op, v) => {
        const get = async () => ({ docs: docs(c).filter((d) => d.data()[f] === v) });
        return { get, limit: () => ({ get }) };
      },
      doc: (id) => ({
        get: async () => ({ exists: `${c}/${id}` in store, data: () => store[`${c}/${id}`] }),
        set: async (d) => { store[`${c}/${id}`] = d; },
      }),
    }),
  };
}
const fakeAuth = (users = { hr1: {} }) => ({
  getUser: async (uid) => { if (!users[uid]) throw new Error('auth/user-not-found'); return { uid, ...users[uid] }; },
  createCustomToken: async (uid) => `token-for-${uid}`,
});
const fakeRes = () => {
  const r = { headers: {}, set(k, v) { r.headers[k] = v; }, status(s) { r.code = s; return r; }, json(b) { r.body = b; return r; } };
  return r;
};
const req = (body = { code: CODE }, origin = 'https://hrms.ambrits.com') => ({ method: 'POST', body, get: (h) => (h === 'Origin' ? origin : undefined) });
const quiet = { log() {}, error() {} };

const EMP = { role: 'employee', aimsUid: 'aims1', aimsEmail: 't@x.com', email: 't@x.com' }; // linked, approved for t@x.com
async function run({ store = { 'users/hr1': EMP }, users, fetch = fakeAims(), secret = SECRET, request = req() } = {}) {
  const handle = makeAimsSso({ db: fakeDb(store), auth: fakeAuth(users), fetch, getSecret: () => secret, now: () => T, log: quiet });
  const res = fakeRes();
  await handle(request, res);
  res.store = store;
  return res;
}

test('linked active trainer gets a token for their HRMS login, signed the way AIMS checks it', async () => {
  const res = await run();
  assert.equal(res.code, 200);
  assert.deepEqual(res.body, { token: 'token-for-hr1', uid: 'hr1' });
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.equal(res.headers['Referrer-Policy'], 'no-referrer');
});

test('wrong shared secret: AIMS refuses, trainer told it is not set up', async () => {
  const res = await run({ fetch: fakeAims({ secret: 'y'.repeat(40) }) });
  assert.equal(res.code, 503);
  assert.equal(res.body.error, 'not_configured');
});

test('bad input never reaches AIMS', async () => {
  let called = false;
  const fetch = async () => { called = true; };
  for (const request of [req({ code: 'short' }), req({}), req({ code: CODE }, 'https://evil.example'), { ...req(), method: 'GET' }]) {
    const res = await run({ fetch, request });
    assert.ok(res.code >= 400 && !res.body.token);
  }
  assert.equal((await run({ fetch, secret: 'too-short' })).body.error, 'not_configured');
  assert.equal(called, false);
});

test('AIMS answers: expired/used, access denied, down, odd reply -> no token', async () => {
  assert.equal((await run({ fetch: fakeAims({ status: 400, reply: {} }) })).body.error, 'expired');
  assert.equal((await run({ fetch: fakeAims({ status: 403, reply: {} }) })).body.error, 'denied');
  assert.equal((await run({ fetch: fakeAims({ status: 503, reply: {} }) })).body.error, 'unavailable');
  assert.equal((await run({ fetch: async () => { throw new Error('ECONNRESET'); } })).body.error, 'unavailable');
  for (const reply of [{ aimsUid: 'aims1', role: 'admin', hrmsAccess: true }, { aimsUid: 'aims1', role: 'trainer', hrmsAccess: false }, { role: 'trainer', hrmsAccess: true }]) {
    assert.equal((await run({ fetch: fakeAims({ reply }) })).body.error, 'denied');
  }
});

test('only ONE linked, ordinary, active login ever gets a token', async () => {
  const emp = EMP;
  const no = async (o, error) => { const r = await run(o); assert.equal(r.body.error, error); assert.equal(r.body.token, undefined); };
  await no({ store: { 'users/hr1': emp, 'users/hr2': emp }, users: { hr1: {}, hr2: {} } }, 'not_linked');
  // Admin or admin-section logins never open from AIMS (a phished AIMS password must not reach payroll).
  await no({ store: { 'users/hr1': { ...emp, role: 'admin' } } }, 'privileged');
  await no({ store: { 'users/hr1': { ...emp, canManageAttendance: true } } }, 'privileged');
  await no({ store: { 'users/hr1': { ...emp, moduleAccess: ['payroll'] } } }, 'privileged');
  await no({ store: { 'users/hr1': { ...emp, email: 'ambritstraininghub@gmail.com' } } }, 'privileged');
  await no({ users: {} }, 'not_linked'); // no Auth user: never created by a custom token
  await no({ users: { hr1: { disabled: true } } }, 'denied');
  await no({ store: { 'users/hr1': emp, 'hrms_employees/hr1': { status: 'Resigned' } } }, 'denied');
  await no({ store: { 'users/hr1': emp, 'hrms_employees/AMB-9': { uid: 'hr1', status: 'Withdrawn' } } }, 'denied');
  // Add Employee files the HR record as AMB-xxx with attendanceUid (no uid): a resignation there must still refuse.
  await no({ store: { 'users/hr1': emp, 'hrms_employees/AMB-7': { attendanceUid: 'hr1', status: 'Resigned' } } }, 'denied');
  // Still working: notice period, or a resignation dated in the future.
  assert.equal((await run({ store: { 'users/hr1': emp, 'hrms_employees/hr1': { status: 'Resigned', separationDate: '2026-12-31' } } })).code, 200);
  assert.equal((await run({ store: { 'users/hr1': emp, 'hrms_employees/hr1': { status: 'Notice Period', separationDate: '2026-12-31' } } })).code, 200);
});

test('not linked, or AIMS email changed since approval: one request for the admin, never a token', async () => {
  const fresh = await run({ store: {} }); // a new hire nobody linked yet
  assert.equal(fresh.code, 403);
  assert.equal(fresh.body.error, 'requested');
  assert.deepEqual(fresh.store['aims_link_requests/aims1'], { aimsUid: 'aims1', email: 't@x.com', name: 'T', at: new Date(T).toISOString() });
  const again = await run({ store: fresh.store }); // clicking again rewrites the same one request
  assert.equal(Object.keys(again.store).filter((k) => k.startsWith('aims_link_requests/')).length, 1);
  // The AIMS profile now carries another email (handed to someone else?): the old link no longer opens HRMS.
  const moved = await run({ store: { 'users/hr1': { ...EMP, aimsEmail: 'old@x.com' } } });
  assert.equal(moved.body.error, 'requested');
  assert.equal(moved.body.token, undefined);
  assert.equal((await run({ store: { 'users/hr1': { ...EMP, aimsEmail: undefined } } })).body.error, 'requested');
});
