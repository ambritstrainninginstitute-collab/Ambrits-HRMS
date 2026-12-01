// Admin "Login & password" on a login record whose sign-in account is missing: it is made under the same uid, not refused.
// Run from the repo root: node --test functions/test/loginAccount.test.js
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

let docs;
let accounts;
const ref = (path) => ({
  get: async () => ({ exists: docs.has(path), data: () => docs.get(path) }),
  set: async (d) => docs.set(path, d),
  update: async (d) => docs.set(path, { ...docs.get(path), ...d }),
});
const db = { collection: (c) => ({ doc: (id) => ref(`${c}/${id}`), add: async () => ({}) }) };
const notFound = () => Object.assign(new Error('missing'), { code: 'auth/user-not-found' });
const auth = {
  getUser: async (uid) => { if (!accounts.has(uid)) throw notFound(); return accounts.get(uid); },
  getUserByEmail: async (email) => { const u = [...accounts.values()].find((a) => a.email === email); if (!u) throw notFound(); return u; },
  createUser: async (u) => { accounts.set(u.uid, { ...u }); return accounts.get(u.uid); },
  updateUser: async (uid, d) => Object.assign(accounts.get(uid), d),
  revokeRefreshTokens: async () => {},
};
const fakeAdmin = { apps: [{}], app: () => ({}), initializeApp: () => ({}), firestore: () => db, auth: () => auth, messaging: () => ({}) };
const realLoad = Module._load;
Module._load = function load(request, ...rest) { return request === 'firebase-admin' ? fakeAdmin : realLoad.call(this, request, ...rest); };
const { updateEmployeeEmail, resetEmployeePassword, updateEmployeeProfile } = require('../index.js');

const asAdmin = (data) => ({ auth: { uid: 'ADMIN' }, data });
beforeEach(() => {
  docs = new Map([['users/ADMIN', { role: 'admin' }], ['users/E7', { name: 'Humaira', email: 'emp7@ambrits.local', role: 'employee' }]]);
  accounts = new Map();
});

test('changing the login email makes the missing sign-in account under the same uid', async () => {
  await updateEmployeeEmail.run(asAdmin({ employeeUid: 'E7', newEmail: 'Humaira@Ambrits.com' }));
  assert.equal(accounts.get('E7').email, 'humaira@ambrits.com');
  assert.equal(docs.get('users/E7').email, 'humaira@ambrits.com');
});

test('setting a password makes the missing sign-in account with the record email', async () => {
  await resetEmployeePassword.run(asAdmin({ targetUserId: 'E7', newPassword: 'secret1' }));
  assert.deepEqual([accounts.get('E7').email, accounts.get('E7').password], ['emp7@ambrits.local', 'secret1']);
});

test('the attendance admin profile edit with a new email also makes the missing sign-in account', async () => {
  await updateEmployeeProfile.run(asAdmin({ targetUserId: 'E7', email: 'humaira@ambrits.com', name: 'Humaira K' }));
  assert.equal(accounts.get('E7').email, 'humaira@ambrits.com');
  assert.equal(docs.get('users/E7').name, 'Humaira K');
});

test('a uid with no login record is still refused, and nothing is made', async () => {
  await assert.rejects(resetEmployeePassword.run(asAdmin({ targetUserId: 'NOPE', newPassword: 'secret1' })), /No login record/);
  assert.equal(accounts.size, 0);
});
