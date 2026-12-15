/**
 * clientErrors rules, chat rules for bare accounts and leaf-path edits, and allocateEmployeeId against the real callable.
 */
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
process.env.GCLOUD_PROJECT = 'demo-hrms';

const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { readFileSync } = require('fs');
const { resolve } = require('path');
const { allocateEmployeeId, convertAbsentToLeave } = require('../functions/index.js');

const ADMIN = 'adminuid', EMP = 'empuid', OTHER = 'otheruid', SEC = 'secuid', BARE = 'bareuid';
let env;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-hrms',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: Number(process.env.FS_PORT || 8080) },
    database: { rules: readFileSync(resolve(__dirname, '../database.rules.json'), 'utf8'), host: '127.0.0.1', port: 9000 },
  });
});
afterAll(async () => env && env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const fs = ctx.firestore();
    await fs.doc(`users/${ADMIN}`).set({ role: 'admin', name: 'Super' });
    await fs.doc(`users/${EMP}`).set({ role: 'employee', name: 'Emp', employeeId: 'AMB-001' });
    await fs.doc(`users/${SEC}`).set({ role: 'restricted_admin', name: 'Sec', moduleAccess: ['settings', 'attendance'] });
    await fs.doc('clientErrors/seed').set({ message: 'seed' });
    const rt = ctx.database();
    await rt.ref(`users/${ADMIN}`).set({ role: 'admin', name: 'Super' });
    await rt.ref(`users/${EMP}`).set({ role: 'employee', name: 'Emp' });
    await rt.ref(`users/${OTHER}`).set({ role: 'employee', name: 'Other' });
    await rt.ref('chats/grp1/messages/m1').set({ senderId: EMP, text: 'mine', timestamp: 1 });
    await rt.ref(`chats/${EMP}_${OTHER}/messages/d1`).set({ senderId: EMP, text: 'dm', timestamp: 1 });
    await rt.ref('chats/broadcast/messages/b1').set({ senderId: ADMIN, text: 'all', timestamp: 1 });
  });
});

const fs = (uid) => env.authenticatedContext(uid).firestore();
const rtdb = (uid) => env.authenticatedContext(uid).database();
const { serverTimestamp, setDoc, doc, getDoc, updateDoc, deleteDoc, collection, getDocs } = require('firebase/firestore');
const good = (uid, over = {}) => ({ message: 'boom', stack: 'at x', route: '/hrms', source: 'window', uid, role: 'employee', at: serverTimestamp(), ...over });

describe('clientErrors', () => {
  it('any signed-in user with a staff doc may create a well-formed record about themselves', async () => {
    await assertSucceeds(setDoc(doc(fs(EMP), 'clientErrors/a'), good(EMP)));
  });
  it.each([
    ['an extra field', { salary: 50000 }],
    ['a message over the limit', { message: 'x'.repeat(501) }],
    ['a stack over the limit', { stack: 'x'.repeat(2001) }],
    ['a route over the limit', { route: 'x'.repeat(201) }],
    ['someone else\'s uid', { uid: OTHER }],
    ['a made-up time', { at: new Date(0) }],
    ['a non-text message', { message: 5 }],
    ['an unknown source', { source: 'x' }],
  ])('refused: %s', async (_, over) => {
    await assertFails(setDoc(doc(fs(EMP), 'clientErrors/a'), good(EMP, over)));
  });
  it('a bare account and an anonymous visitor cannot create', async () => {
    await assertFails(setDoc(doc(fs(BARE), 'clientErrors/a'), good(BARE)));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'clientErrors/a'), good('x')));
  });
  it('nobody may update, not even the super admin', async () => {
    await assertFails(updateDoc(doc(fs(ADMIN), 'clientErrors/seed'), { message: 'x' }));
    await assertFails(updateDoc(doc(fs(EMP), 'clientErrors/seed'), { message: 'x' }));
  });
  it('only the super admin may read and delete', async () => {
    await assertSucceeds(getDocs(collection(fs(ADMIN), 'clientErrors')));
    for (const who of [EMP, SEC, BARE]) {
      await assertFails(getDoc(doc(fs(who), 'clientErrors/seed')));
      await assertFails(getDocs(collection(fs(who), 'clientErrors')));
      await assertFails(deleteDoc(doc(fs(who), 'clientErrors/seed')));
    }
    await assertSucceeds(deleteDoc(doc(fs(ADMIN), 'clientErrors/seed')));
  });
});

describe('chat', () => {
  it('a bare account reads and writes no group chat, broadcast, announcement or staff entry', async () => {
    await assertFails(rtdb(BARE).ref('chats/grp1/messages').get());
    await assertFails(rtdb(BARE).ref('chats/broadcast/messages').get());
    await assertFails(rtdb(BARE).ref('announcementChats/g/messages').get());
    await assertFails(rtdb(BARE).ref('announcementGroups/g').get());
    await assertFails(rtdb(BARE).ref(`users/${EMP}`).get());
    await assertFails(rtdb(BARE).ref('chats/grp1/messages/n').set({ senderId: BARE, text: 'x' }));
  });
  it('staff still read group chats and send as themselves, never as someone else', async () => {
    await assertSucceeds(rtdb(OTHER).ref('chats/grp1/messages').get());
    await assertSucceeds(rtdb(OTHER).ref('chats/grp1/messages/n').set({ senderId: OTHER, text: 'x' }));
    await assertFails(rtdb(OTHER).ref('chats/grp1/messages/n2').set({ senderId: EMP, text: 'x' }));
  });
  it.each([['text'], ['senderId'], ['edited'], ['deleted']])('another member cannot change %s by leaf path', async (leaf) => {
    await assertFails(rtdb(OTHER).ref(`chats/grp1/messages/m1/${leaf}`).set('hacked'));
    await assertFails(rtdb(OTHER).ref(`chats/${EMP}_${OTHER}/messages/d1/${leaf}`).set('hacked'));
  });
  it('another member cannot overwrite the whole message as their own', async () => {
    await assertFails(rtdb(OTHER).ref('chats/grp1/messages/m1').set({ senderId: OTHER, text: 'hacked' }));
  });
  it('the sender cannot pass the message to someone else', async () => {
    await assertFails(rtdb(EMP).ref('chats/grp1/messages/m1/senderId').set(OTHER));
  });
  it('the app\'s own edit, delete and read receipt still work', async () => {
    await assertSucceeds(rtdb(EMP).ref().update({ '/chats/grp1/messages/m1/text': 'edited', '/chats/grp1/messages/m1/edited': true }));
    await assertSucceeds(rtdb(ADMIN).ref().update({ '/chats/grp1/messages/m1/text': 'This message was deleted', '/chats/grp1/messages/m1/deleted': true }));
    await assertSucceeds(rtdb(OTHER).ref().update({ [`/chats/grp1/messages/m1/readBy/${OTHER}`]: 1 }));
    await assertFails(rtdb(OTHER).ref().update({ [`/chats/grp1/messages/m1/readBy/${EMP}`]: 1 }));
  });
});

describe('allocateEmployeeId', () => {
  const call = (uid) => allocateEmployeeId.run({ auth: { uid, token: {} }, data: {} });
  it('refuses a bare account and an ordinary employee, and the counter does not move', async () => {
    await expect(call(BARE)).rejects.toThrow();
    await expect(call(EMP)).rejects.toThrow();
    await env.withSecurityRulesDisabled(async (ctx) => {
      expect((await ctx.firestore().doc('config/employeeCounter').get()).exists).toBe(false);
    });
  });
  it('still allocates for the super admin, who runs the new-employee provisioning', async () => {
    expect((await call(ADMIN)).employeeId).toBe('AMB-001');
  });
});

describe('convertAbsentToLeave', () => {
  const DAY = '2026-10-05';
  const call = (uid, data) => convertAbsentToLeave.run({ auth: { uid, token: {} }, data });
  it('turns an absent day into approved leave and tells the employee', async () => {
    await call(ADMIN, { dateKey: DAY, employeeId: EMP, reason: 'Medical' });
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = (await ctx.firestore().doc(`attendance/${DAY}/records/${EMP}`).get()).data();
      expect([d.status, d.workStatus, d.approvedByAdmin]).toEqual(['leave', 'on_leave', true]);
      expect((await ctx.firestore().collection('notifications').where('userId', '==', EMP).get()).size).toBe(1);
    });
  });
  it('refuses a present day, and an employee doing it to themselves', async () => {
    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc(`attendance/${DAY}/records/${OTHER}`).set({ status: 'present' }));
    await expect(call(ADMIN, { dateKey: DAY, employeeId: OTHER })).rejects.toThrow(/Cannot convert/);
    await expect(call(EMP, { dateKey: DAY, employeeId: EMP })).rejects.toThrow();
  });
});
describe('config/attendanceChanges', () => {
  it('staff screens read it; nobody can write it from a browser, so copies cannot be kept alive by hand', async () => {
    await assertSucceeds(getDoc(doc(fs(ADMIN), 'config/attendanceChanges')));
    await assertSucceeds(getDoc(doc(fs(SEC), 'config/attendanceChanges')));
    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc('users/payonly').set({ role: 'restricted_admin', name: 'Pay', moduleAccess: ['payroll'] }));
    await assertSucceeds(getDoc(doc(fs('payonly'), 'config/attendanceChanges')));
    // The payment check: one person's records for a day, straight from the server.
    const { query, where, or, getDocsFromServer } = require('firebase/firestore');
    await assertSucceeds(getDocsFromServer(query(collection(fs('payonly'), 'attendance/2026-10-05/records'), or(where('employeeId', 'in', ['AMB-001']), where('userId', 'in', ['AMB-001'])))));
    await assertFails(getDoc(doc(fs(BARE), 'config/attendanceChanges')));
    await assertFails(setDoc(doc(fs(ADMIN), 'config/attendanceChanges'), { live: true }));
  });
});