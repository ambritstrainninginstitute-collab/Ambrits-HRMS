'use strict';
// Run: node --test functions-alerts/test/staffAlerts.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { punchAlert, leaveAlert } = require('../staffAlerts');

const T = (hhmm) => new Date(`2026-12-04T${hhmm}:00+05:30`).getTime(); // IST wall clock
const ctx = { id: 'U1', date: '2026-12-04' };
const rec = (o = {}) => ({ employeeName: 'Alhanan', ...o });

test('first scan of the day: punched in, IST time, AM/PM', () => {
  assert.deepEqual(punchAlert(undefined, rec({ checkInTimeMs: T('10:15') }), T('10:15') + 20e3, ctx),
    { title: 'Alhanan punched in', body: 'at 10:15 AM', tag: 'punch-in-U1-2026-12-04', link: '/hrms/attendance' });
});

test('evening scan: punched out at 9:30 PM', () => {
  const before = rec({ checkInTimeMs: T('10:15') });
  const a = punchAlert(before, { ...before, checkOutTimeMs: T('21:30') }, T('21:31'), ctx);
  assert.equal(a.title, 'Alhanan punched out');
  assert.equal(a.body, 'at 9:30 PM');
  assert.equal(a.tag, 'punch-out-U1-2026-12-04');
});

test('ISO strings work when the ms fields are missing (app check-in)', () => {
  const a = punchAlert(null, rec({ checkInTime: new Date(T('09:05')).toISOString() }), T('09:06'), ctx);
  assert.equal(a.body, 'at 9:05 AM');
});

test('a second tap minutes after punching in is not a punch out', () => {
  const before = rec({ checkInTimeMs: T('10:15') });
  assert.equal(punchAlert(before, { ...before, checkOutTimeMs: T('10:16') }, T('10:16'), ctx), null);
});

test('a later scan moves the out: alerts again, same tag so the phone replaces it', () => {
  const before = rec({ checkInTimeMs: T('10:15'), checkOutTimeMs: T('13:00') });
  const a = punchAlert(before, { ...before, checkOutTimeMs: T('21:30') }, T('21:30'), ctx);
  assert.equal(a.body, 'at 9:30 PM');
  assert.equal(a.tag, 'punch-out-U1-2026-12-04');
});

test('rewrites that do not change the punch times say nothing', () => {
  const r = rec({ checkInTimeMs: T('10:15'), checkOutTimeMs: T('21:30') });
  assert.equal(punchAlert(r, { ...r, status: 'present', totalHours: 11 }, T('21:32'), ctx), null);
  const onlyIn = rec({ checkInTimeMs: T('10:15') });
  assert.equal(punchAlert(onlyIn, { ...onlyIn, lateBy: 15 }, T('10:16'), ctx), null);
});

test('old punch times (machine replay after an outage, import, backfill) say nothing', () => {
  assert.equal(punchAlert(null, rec({ checkInTimeMs: T('10:15') }), T('12:00'), ctx), null);
  const before = rec({ checkInTimeMs: T('10:15') });
  assert.equal(punchAlert(before, { ...before, checkOutTimeMs: T('18:00') }, T('23:00'), ctx), null);
});

test('in moved earlier by a late replay: no second punched-in alert', () => {
  const before = rec({ checkInTimeMs: T('10:15') });
  assert.equal(punchAlert(before, { ...before, checkInTimeMs: T('10:10') }, T('10:16'), ctx), null);
});

test('midnight auto close, HR corrections and virtual records say nothing', () => {
  const before = rec({ checkInTimeMs: T('10:15') });
  const close = { ...before, checkOutTimeMs: T('23:59'), autoCheckedOut: true };
  assert.equal(punchAlert(before, close, T('23:59') + 60e3, ctx), null);
  assert.equal(punchAlert(before, { ...before, checkOutTimeMs: T('18:00'), editedByAdmin: true }, T('18:01'), ctx), null);
  assert.equal(punchAlert(null, rec({ checkInTimeMs: T('10:15'), isVirtual: true }), T('10:15'), ctx), null);
});

test('deleted record, leave day and odd values say nothing and never throw', () => {
  assert.equal(punchAlert(rec({ checkInTimeMs: T('10:15') }), undefined, T('10:15'), ctx), null);
  assert.equal(punchAlert(null, rec({ status: 'on_leave' }), T('10:15'), ctx), null);
  assert.equal(punchAlert(null, rec({ checkInTime: 'not a date' }), T('10:15'), ctx), null);
  assert.equal(punchAlert({}, {}, T('10:15'), ctx), null);
});

test('missing name still reads well; Firestore Timestamps are read', () => {
  const a = punchAlert(null, { checkInTimeMs: { toMillis: () => T('08:00') } }, T('08:00'), ctx);
  assert.equal(a.title, 'An employee punched in');
});

test('leave request: name, days, type, dd/mm/yyyy dates', () => {
  assert.deepEqual(leaveAlert({ status: 'Pending_Manager', employeeName: 'Safa', totalDays: 2, leaveType: 'CL', fromDate: '2026-12-10', toDate: '2026-12-11' }, 'L1'),
    { title: 'Leave request: Safa', body: '2 days CL, 10/12/2026 to 11/12/2026', tag: 'leave-L1', link: '/hrms/leave' });
  assert.equal(leaveAlert({ status: 'pending', name: 'Safa', days: 1, type: 'SL', fromDate: '2026-12-10', toDate: '2026-12-10' }).body, '1 day SL, 10/12/2026');
  assert.equal(leaveAlert({ status: 'Pending', days: 0.5 }).body, '0.5 days');
});

test('leave already approved or rejected (HR direct grant, absent conversion) or no status: no alert', () => {
  for (const status of ['approved', 'Approved', 'rejected', '', undefined]) {
    assert.equal(leaveAlert({ status, employeeName: 'Safa' }), null, String(status));
  }
  assert.equal(leaveAlert(undefined), null);
});

test('deadTokens: only phones Firebase reports as gone are removed', () => {
  const { deadTokens } = require('../staffAlerts');
  const r = [{ success: true }, { error: { code: 'messaging/registration-token-not-registered' } }, { error: { code: 'messaging/internal-error' } }, { error: { code: 'messaging/invalid-registration-token' } }];
  assert.deepStrictEqual(deadTokens(['a', 'b', 'c', 'd'], r), ['b', 'd']);
  assert.deepStrictEqual(deadTokens(['a'], []), []);
});
