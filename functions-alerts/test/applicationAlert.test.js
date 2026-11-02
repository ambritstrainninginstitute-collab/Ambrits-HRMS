'use strict';
// Run: node --test functions/test   (Node's built-in runner, no extra packages)
const test = require('node:test');
const assert = require('node:assert/strict');
const { alertFor, pushDue, pushFor, handleApplication, PUSH_GAP_MS } = require('../applicationAlert');

// A tiny in-memory stand-in for the Admin SDK parts the handler uses.
function fakeDb() {
  const notes = [];
  let state = null;
  return {
    notes,
    get state() { return state; },
    collection(name) {
      if (name === 'hrms_notifications') return { add: async (d) => { notes.push(d); } };
      return { doc: () => ({ id: 'applications' }) };
    },
    async runTransaction(fn) {
      const t = {
        get: async () => ({ exists: state !== null, data: () => state }),
        set: (_ref, d, opts) => { state = opts && opts.merge ? { ...(state || {}), ...d } : { ...d }; },
      };
      return fn(t);
    },
  };
}
const mk = (db, clock, sent, tokens = ['tok1', 'tok2']) => ({
  db, serverTimestamp: () => 'TS', now: () => clock.t,
  getTokens: async () => tokens, send: async (tk, msg, data) => { sent.push({ tk, msg, data }); },
});
const cand = (o = {}) => ({ name: 'Ayesha Khan', phone: '9876512345', position: 'IELTS Trainer', source: 'Careers Site', ...o });

test('text for one application', () => {
  assert.deepEqual(alertFor(cand()), { title: 'New application: Ayesha Khan', body: 'IELTS Trainer · 9876512345', link: '/hrms/recruitment' });
});

test('odd or missing data never breaks the text', () => {
  const a = alertFor({ name: '   ', position: null, phone: undefined });
  assert.equal(a.title, 'New application: Someone');
  assert.equal(a.body, 'a role');
  assert.equal(alertFor({ name: 'x'.repeat(500), position: 'y'.repeat(500), phone: '1'.repeat(99) }).title.length, 'New application: '.length + 60);
  assert.equal(alertFor({ name: 'A\n\nB\tC' }).title, 'New application: A B C');
});

test('push gap', () => {
  assert.equal(pushDue(0, 1000), true);
  assert.equal(pushDue(1000, 1000 + PUSH_GAP_MS - 1), false);
  assert.equal(pushDue(1000, 1000 + PUSH_GAP_MS), true);
});

test('push text: one person vs a pile', () => {
  assert.equal(pushFor(cand(), 1).title, 'New application: Ayesha Khan');
  assert.deepEqual(pushFor(cand(), 7), { title: '7 new applications', body: 'Latest: Ayesha Khan for IELTS Trainer' });
});

test('first application: bell entry and a phone push', async () => {
  const db = fakeDb(); const sent = []; const clock = { t: 1_000_000 };
  const r = await handleApplication(mk(db, clock, sent), cand());
  assert.equal(db.notes.length, 1);
  assert.equal(db.notes[0].employeeId, 'HR');
  assert.equal(db.notes[0].read, false);
  assert.equal(db.notes[0].link, '/hrms/recruitment');
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].tk, ['tok1', 'tok2']);
  assert.equal(r.pushed, true);
});

test('300 applications in a burst: 300 bell entries, one phone push', async () => {
  const db = fakeDb(); const sent = []; const clock = { t: 5_000_000 };
  const deps = mk(db, clock, sent);
  for (let i = 0; i < 300; i++) { clock.t += 500; await handleApplication(deps, cand({ name: `P${i}` })); }
  assert.equal(db.notes.length, 300);
  assert.equal(sent.length, 1);
  assert.equal(db.state.pending, 299); // waiting for the next push
});

test('after the gap the next application pushes a count of everyone who waited', async () => {
  const db = fakeDb(); const sent = []; const clock = { t: 9_000_000 };
  const deps = mk(db, clock, sent);
  await handleApplication(deps, cand({ name: 'First' }));
  for (let i = 0; i < 4; i++) { clock.t += 1000; await handleApplication(deps, cand({ name: `Mid${i}` })); }
  clock.t += PUSH_GAP_MS;
  await handleApplication(deps, cand({ name: 'Late' }));
  assert.equal(sent.length, 2);
  assert.equal(sent[1].msg.title, '5 new applications');
  assert.match(sent[1].msg.body, /Latest: Late/);
  assert.equal(db.state.pending, 0);
});

test('other sources are ignored (walk-ins HR adds themselves, imports)', async () => {
  const db = fakeDb(); const sent = []; const clock = { t: 1 };
  for (const source of ['Walk-in', 'Previous Applicant', undefined, 'careers site']) {
    const r = await handleApplication(mk(db, clock, sent), cand({ source }));
    assert.equal(r.notified, false);
  }
  assert.equal(db.notes.length, 0);
  assert.equal(sent.length, 0);
  assert.equal((await handleApplication(mk(db, clock, sent), null)).notified, false);
});

test('a failing push never loses the bell entry or throws', async () => {
  const db = fakeDb(); const clock = { t: 1 };
  const deps = { ...mk(db, clock, []), send: async () => { throw new Error('fcm down'); } };
  const r = await handleApplication(deps, cand());
  assert.equal(db.notes.length, 1);
  assert.equal(r.notified, true);
});

test('no admin devices registered: the bell still works, nothing crashes', async () => {
  const db = fakeDb(); const sent = []; const clock = { t: 1 };
  const r = await handleApplication(mk(db, clock, sent, []), cand());
  assert.equal(db.notes.length, 1);
  assert.equal(sent.length, 0);
  assert.equal(r.pushed, true);
});

test('a failing HR bell or counter never rejects: the trigger must still go on to the applicant mail', async () => {
  const c = { source: 'Careers Site', name: 'Asha', position: 'Trainer' };
  const base = { serverTimestamp: () => 'ts', now: () => 0, getTokens: async () => [], send: async () => {} };
  const noBell = { collection: () => ({ add: async () => { throw new Error('bell down'); } }) };
  assert.equal((await handleApplication({ ...base, db: noBell }, c)).notified, false);
  const noCounter = { collection: () => ({ add: async () => ({}), doc: () => ({}) }), runTransaction: async () => { throw new Error('contention'); } };
  assert.equal((await handleApplication({ ...base, db: noCounter }, c)).notified, false);
});
