'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { makeAttendanceChangeHandler } = require('../attendanceChanges');

const NOON_IST_NOV_20 = Date.parse('2026-11-20T12:00:00+05:30');
const setup = () => {
  const writes = [];
  const handle = makeAttendanceChangeHandler({ write: async (patch) => { writes.push(patch); }, now: () => NOON_IST_NOV_20 });
  return { writes, handle };
};

test('a past day stamps that day with the event id, so copies of it stop being trusted', async () => {
  const { writes, handle } = setup();
  await handle({ date: '2026-11-19', eventId: 'e1' });
  assert.deepStrictEqual(writes, [{ live: true, '2026-11-19': 'e1' }]);
});

test('every later change moves the stamp', async () => {
  const { writes, handle } = setup();
  await handle({ date: '2026-11-19', eventId: 'e1' });
  await handle({ date: '2026-11-19', eventId: 'e2' });
  assert.strictEqual(writes[1]['2026-11-19'], 'e2');
});

test('ordinary punches today cost no write beyond one "trigger is live" per instance', async () => {
  const { writes, handle } = setup();
  await handle({ date: '2026-11-20', eventId: 'e1' });
  await handle({ date: '2026-11-20', eventId: 'e2' });
  await handle({ date: '2026-11-20', eventId: 'e3' });
  assert.deepStrictEqual(writes, [{ live: true }]);
});

test('the IST date decides "today", not UTC', async () => {
  const writes = [];
  // 00:30 IST on the 21st is still the 20th in UTC: the 20th is now a past day.
  const handle = makeAttendanceChangeHandler({ write: async (p) => { writes.push(p); }, now: () => Date.parse('2026-11-21T00:30:00+05:30') });
  await handle({ date: '2026-11-20', eventId: 'late' });
  assert.deepStrictEqual(writes, [{ live: true, '2026-11-20': 'late' }]);
});

test('a date that is not a date key is ignored', async () => {
  const { writes, handle } = setup();
  await handle({ date: '__proto__', eventId: 'e' });
  assert.deepStrictEqual(writes, []);
});
