// The real webhook handler against an in-memory stand-in for Firestore and Auth: no emulator needed.
// Run from the repo root: node --test functions/test/hikvisionWebhook.test.js
process.env.TZ = 'UTC'; // the clock Cloud Functions runs on
process.env.HIKVISION_WEBHOOK_SECRET = 'test-secret';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

let store;
let failWrites;
let authUsers;

const snapOf = (path) => ({ exists: store.has(path), id: path.split('/').pop(), ref: docRef(path), data: () => store.get(path) });
function write(path, next) {
  if (failWrites.delete(path)) throw new Error('write failed');
  store.set(path, next);
}
function withFields(base, data) {
  const out = { ...base };
  for (const [k, v] of Object.entries(data)) {
    if (v?.methodName === 'FieldValue.delete') delete out[k];
    else out[k] = v;
  }
  return out;
}
function docRef(path) {
  return {
    id: path.split('/').pop(),
    path,
    get: async () => snapOf(path),
    set: async (data, opts) => write(path, withFields(opts?.merge ? store.get(path) : {}, data)),
    update: async (data) => write(path, withFields(store.get(path), data)),
    collection: (name) => collRef(`${path}/${name}`),
  };
}
function collRef(path, filters = []) {
  return {
    doc: (id) => docRef(`${path}/${id}`),
    add: async (data) => { const ref = docRef(`${path}/auto${store.size}`); await ref.set(data); return ref; },
    where: (field, _op, value) => collRef(path, [...filters, [field, value]]),
    limit: () => collRef(path, filters),
    get: async () => {
      const docs = [...store.keys()]
        .filter((p) => p.startsWith(`${path}/`) && !p.slice(path.length + 1).includes('/'))
        .map(snapOf)
        .filter((s) => filters.every(([f, v]) => s.data()[f] === v));
      return { empty: docs.length === 0, size: docs.length, docs };
    },
  };
}
const db = {
  collection: (name) => collRef(name),
  runTransaction: async (fn) => fn({ get: (r) => r.get(), set: (r, d, o) => r.set(d, o), update: (r, d) => r.update(d) }),
};
const auth = {
  getUserByEmail: async (email) => {
    if (!authUsers.has(email)) throw new Error('auth/user-not-found');
    return authUsers.get(email);
  },
  createUser: async ({ email }) => {
    const user = { uid: `new-${authUsers.size + 1}`, email };
    authUsers.set(email, user);
    return user;
  },
};
const fakeAdmin = {
  apps: [{}],
  app: () => ({}),
  initializeApp: () => ({}),
  firestore: () => db,
  auth: () => auth,
  messaging: () => ({ send: async () => '', sendEachForMulticast: async () => ({ responses: [] }) }),
};

const realLoad = Module._load;
Module._load = function load(request, ...rest) {
  return request === 'firebase-admin' ? fakeAdmin : realLoad.call(this, request, ...rest);
};
const { hikvisionWebhook } = require('../index.js');

const DAY = '2026-11-03'; // a Tuesday
const NEXT = '2026-11-04';
const at = (time, day = DAY) => `${day}T${time}+05:30`;
const ms = (time, day = DAY) => new Date(at(time, day)).getTime();
const recPath = (day = DAY, uid = 'U1') => `attendance/${day}/records/${uid}`;
const rec = (day, uid) => store.get(recPath(day, uid));

async function post(body, { headers: h, query = {} } = {}) {
  const headers = h || { 'x-webhook-secret': 'test-secret', 'content-type': 'application/json' };
  const req = { method: 'POST', headers, query, header: (n) => headers[n.toLowerCase()], body, rawBody: Buffer.from(JSON.stringify(body)), ip: '127.0.0.1' };
  const res = {
    statusCode: 200,
    text: undefined,
    headersSent: false,
    status(code) { this.statusCode = code; return this; },
    send(text) { this.text = text; this.headersSent = true; return this; },
    on() {},
    setHeader() {},
    getHeader() {},
  };
  await hikvisionWebhook(req, res);
  return res;
}

const punch = (dateTime, no = '101', name = 'Asha Rao') => post({
  eventType: 'AccessControllerEvent',
  dateTime,
  AccessControllerEvent: { employeeNoString: no, name, currentVerifyMode: 'face', serialNo: '7' },
});

beforeEach(() => {
  store = new Map([['users/U1', { name: 'Asha Rao', employeeId: 'AMB-001', hikvisionId: '101', status: 'active', role: 'employee' }]]);
  failWrites = new Set();
  authUsers = new Map();
});

test('a punch in the exact shape the office poller sends is recorded, not ignored', async () => {
  const res = await post({
    EventNotificationAlert: {
      dateTime: at('09:00:00'),
      eventType: 'AccessControllerEvent',
      AccessControllerEvent: { employeeNoString: '101', name: 'Asha Rao', currentVerifyMode: 'face', serialNo: '7' },
    },
  });
  assert.equal(res.statusCode, 200);
  assert.equal(rec()?.checkInTimeMs, ms('09:00:00'));
});

test('the device push (no header) is accepted with the secret in the URL, refused without it', async () => {
  const body = { eventType: 'AccessControllerEvent', dateTime: at('09:00:00'), AccessControllerEvent: { employeeNoString: '101', name: 'Asha Rao', currentVerifyMode: 'face', serialNo: '7' } };
  const plain = { 'content-type': 'application/json' };
  assert.equal((await post(body, { headers: plain })).statusCode, 401);
  assert.equal((await post(body, { headers: plain, query: { key: 'wrong' } })).statusCode, 401);
  assert.equal((await post(body, { headers: plain, query: { key: 'test-secret' } })).statusCode, 200);
  assert.equal(rec()?.checkInTimeMs, ms('09:00:00'));
});

test('first scan in, last scan out, and a double-tap inside a minute changes nothing', async () => {
  await punch(at('09:00:00'));
  await punch(at('09:00:30'));
  assert.equal(rec().checkOutTimeMs, null);
  await punch(at('18:00:00'));
  assert.equal(rec().checkInTimeMs, ms('09:00:00'));
  assert.equal(rec().checkOutTimeMs, ms('18:00:00'));
  assert.equal(rec().totalHours, 9);
});

test('a replayed morning scan does not pull the checkout back or zero the hours', async () => {
  await punch(at('09:00:00'));
  await punch(at('18:00:00'));
  const res = await punch(at('09:00:00'));
  assert.equal(res.statusCode, 200);
  assert.equal(rec().checkOutTimeMs, ms('18:00:00'));
  assert.equal(rec().totalHours, 9);
});

test('an older scan delivered after the evening one leaves the checkout alone', async () => {
  await punch(at('09:00:00'));
  await punch(at('18:00:00'));
  await punch(at('13:00:00'));
  assert.equal(rec().checkOutTimeMs, ms('18:00:00'));
});

test('a scan older than the check-in becomes the check-in instead of a 400 the poller retries forever', async () => {
  await punch(at('09:40:00'));
  const res = await punch(at('08:55:00'));
  assert.equal(res.statusCode, 200);
  assert.equal(rec().checkInTimeMs, ms('08:55:00'));
  assert.equal(rec().checkOutTimeMs, ms('09:40:00'));
  assert.equal(rec().totalHours, 0.75);
});

test('a retry after the save failed still records the punch', async () => {
  failWrites.add(recPath());
  assert.equal((await punch(at('09:00:00'))).statusCode, 500);
  assert.equal((await punch(at('09:00:00'))).statusCode, 200);
  assert.equal(rec()?.checkInTimeMs, ms('09:00:00'));
});

test('times HR corrected are not overwritten by a late or replayed scan', async () => {
  store.set(recPath(), {
    userId: 'U1', date: DAY, status: 'present', editedByAdmin: true,
    checkInTimeMs: ms('09:00:00'), checkOutTimeMs: ms('17:00:00'), totalHours: 8,
  });
  await punch(at('18:30:00'));
  await punch(at('08:30:00'));
  assert.equal(rec().checkInTimeMs, ms('09:00:00'));
  assert.equal(rec().checkOutTimeMs, ms('17:00:00'));
  assert.equal(rec().totalHours, 8);
});

test('a checkout scan still lands when HR entered only the check-in', async () => {
  store.set(recPath(), { userId: 'U1', date: DAY, status: 'present', editedByAdmin: true, checkInTimeMs: ms('09:00:00'), checkOutTimeMs: null });
  await punch(at('18:00:00'));
  assert.equal(rec().checkOutTimeMs, ms('18:00:00'));
});

test('a real scan delivered after the midnight job replaces 23:59 and clears the forgot flag', async () => {
  store.set(recPath(), {
    userId: 'U1', date: DAY, status: 'present', workStatus: 'checked_out', autoCheckedOut: true, autoCloseReason: 'Forgot to check out at midnight',
    checkInTimeMs: ms('09:00:00'), checkOutTime: at('23:59:59'), checkOutTimeMs: ms('23:59:59'), grossHours: 14.98, totalHours: 14.98,
  });
  await punch(at('18:00:00'));
  assert.equal(rec().checkOutTimeMs, ms('18:00:00'));
  assert.equal(rec().totalHours, 9);
  assert.equal(rec().autoCheckedOut, false);
  assert.equal(rec().autoCloseReason, undefined);
});

test('a replayed check-in leaves a forgotten checkout at 23:59, flagged', async () => {
  store.set(recPath(), {
    userId: 'U1', date: DAY, status: 'present', autoCheckedOut: true, checkInTimeMs: ms('09:00:00'),
    checkOutTimeMs: ms('23:59:59'), totalHours: 14.98,
  });
  await punch(at('09:00:00'));
  assert.equal(rec().checkOutTimeMs, ms('23:59:59'));
  assert.equal(rec().autoCheckedOut, true);
});

test('a time written in UTC lands on the IST date', async () => {
  await punch(`${DAY}T18:40:00Z`); // 00:10 IST on the next day
  assert.equal(rec(NEXT)?.checkInTimeMs, ms('00:10:00', NEXT));
  assert.equal(rec(DAY), undefined);
});

test('a time with no offset means office time, not server time', async () => {
  await punch(`${DAY}T09:00:00`);
  assert.equal(rec()?.checkInTimeMs, ms('09:00:00'));
});

test('a scan on an approved-leave day leaves the leave as it is and writes no broken hours', async () => {
  store.set(recPath(), { employeeId: 'U1', date: DAY, status: 'leave', workStatus: 'on_leave' });
  const res = await punch(at('09:00:00'));
  assert.equal(res.statusCode, 200);
  assert.deepEqual(rec(), { employeeId: 'U1', date: DAY, status: 'leave', workStatus: 'on_leave' });
});

test('a scan on a stored absent day checks the person in', async () => {
  store.set(recPath(), { userId: 'U1', date: DAY, status: 'absent' });
  await punch(at('09:00:00'));
  assert.equal(rec().checkInTimeMs, ms('09:00:00'));
  assert.equal(rec().status, 'present');
  assert.equal(rec().totalHours, undefined);
});

test('a new machine number with an existing name does not take over that person\'s account', async () => {
  const rahul = { name: 'Rahul Kumar', employeeId: 'AMB-002', hikvisionId: '201', role: 'admin', status: 'active', email: 'rahulkumar@ambrits.local' };
  store.set('users/RAHUL', rahul);
  authUsers.set('rahulkumar@ambrits.local', { uid: 'RAHUL', email: rahul.email });
  await punch(at('09:00:00'), '202', 'Rahul Kumar');
  assert.deepEqual(store.get('users/RAHUL'), rahul);
  assert.equal(rec(DAY, 'RAHUL'), undefined);
  const created = [...store.entries()].find(([p, d]) => p.startsWith('users/') && d.hikvisionId === '202');
  assert.ok(created, 'the new number has its own staff record');
  assert.equal(created[1].email, 'rahulkumar.202@ambrits.local');
  assert.ok(rec(DAY, created[0].split('/')[1]));
});

test('a login left by a half-finished provisioning of the same number is reused', async () => {
  authUsers.set('newhire@ambrits.local', { uid: 'HALF', email: 'newhire@ambrits.local' });
  await punch(at('09:00:00'), '303', 'New Hire');
  assert.equal(store.get('users/HALF')?.hikvisionId, '303');
  assert.ok(rec(DAY, 'HALF'));
});

test('a number held by two current staff attaches to nobody and HR is told', async () => {
  store.set('users/U2', { name: 'Other Person', hikvisionId: '101', status: 'active' });
  const res = await punch(at('09:00:00'));
  assert.equal(res.statusCode, 200);
  assert.equal(rec(DAY, 'U1'), undefined);
  assert.equal(rec(DAY, 'U2'), undefined);
  assert.ok([...store.values()].some((d) => d.type === 'biometric_unmatched'));
});

test('a shift that runs past midnight is checked out on its own day, however the small-hours scans come', async () => {
  store.get('users/U1').workSchedule = { useCustomSchedule: true, startHour: 22, startMinute: 0, endHour: 6, endMinute: 0, lateGraceMinutes: 15 };
  await punch(at('22:00:00'));
  await punch(at('00:10:00', NEXT));
  assert.equal(rec().checkOutTimeMs, ms('00:10:00', NEXT));
  await punch(at('06:05:00', NEXT));
  assert.equal(rec().checkOutTimeMs, ms('06:05:00', NEXT));
  assert.equal(rec().totalHours, 8.08);
  assert.equal(rec(NEXT), undefined);
});

test('that night worker arriving for tonight\'s shift starts a new day', async () => {
  store.get('users/U1').workSchedule = { useCustomSchedule: true, startHour: 22, startMinute: 0, endHour: 6, endMinute: 0, lateGraceMinutes: 15 };
  await punch(at('22:00:00'));
  await punch(at('21:55:00', NEXT));
  assert.equal(rec(NEXT)?.checkInTimeMs, ms('21:55:00', NEXT));
  assert.equal(rec().checkOutTimeMs, null);
});

test('a wrong secret is refused and writes nothing', async () => {
  const headers = { 'x-webhook-secret': 'wrong', 'content-type': 'application/json' };
  const res = { status(c) { this.statusCode = c; return this; }, send() { return this; }, on() {}, setHeader() {}, getHeader() {} };
  const body = { eventType: 'AccessControllerEvent', dateTime: at('09:00:00'), employeeNoString: '101' };
  await hikvisionWebhook({ method: 'POST', headers, header: (n) => headers[n.toLowerCase()], body, ip: '127.0.0.1' }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(rec(), undefined);
});
