import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dayRecordOf, devicePunchesToday, earlyLeaveSummary } from '../attendanceRules';
import { dayStatusOf } from '../payrollAttendance';

const at = (t) => new Date(`2026-10-05T${t}:00`).getTime();

describe('devicePunchesToday', () => {
  it('counts the machine only: a web check-in is not a punch', () => {
    const records = [{ platform: 'web', checkInTimeMs: at('10:00') }, { devicePunch: true, checkInTimeMs: at('09:00'), checkOutTimeMs: at('09:30') }];
    expect(devicePunchesToday(records)).toEqual({ punchesToday: 1, lastPunchMs: at('09:30') });
  });

  it('says nothing arrived when nothing did, and a midnight close is not a punch', () => {
    expect(devicePunchesToday([{ platform: 'web', checkInTimeMs: at('10:00') }])).toEqual({ punchesToday: 0, lastPunchMs: null });
    expect(devicePunchesToday([{ platform: 'biometric', checkInTimeMs: at('09:00'), checkOutTimeMs: at('23:59'), autoCheckedOut: true }]).lastPunchMs).toBe(at('09:00'));
  });
});

describe('a web check-in and a biometric punch on one day', () => {
  const day = '2026-10-05';
  const emp = { employeeId: 'AMB-1', id: 'uid-1', name: 'Test Person', workSchedule: { useCustomSchedule: true, startHour: 9, startMinute: 0, endHour: 18, endMinute: 0 } };
  const web = (over) => ({ id: 'AMB-1', employeeId: 'AMB-1', userId: 'uid-1', platform: 'web', status: 'present', checkInTimeMs: at('09:00'), ...over });
  const machine = (over) => ({ id: 'uid-1', employeeId: 'AMB-1', userId: 'uid-1', platform: 'biometric', status: 'late', checkInTimeMs: at('09:20'), ...over });
  const early = (records) => earlyLeaveSummary(emp, { [day]: records }).earlyCount;

  it('early-left reads the last departure, whichever record comes first', () => {
    expect(early([web(), machine({ checkOutTimeMs: at('13:00') })])).toBe(1); // the first record has no checkout: he still left at 13:00
    expect(early([web({ checkOutTimeMs: at('13:00') }), machine({ checkOutTimeMs: at('18:05') })])).toBe(0); // the first says 13:00: he stayed
  });

  it('pay sees the punch, not an empty Absent record that happens to come first', () => {
    expect(dayStatusOf(dayRecordOf([{ status: 'absent' }, machine()], day))).toBe('present');
  });

  it('keeps the earliest arrival with the last departure, and the hours of only one record', () => {
    const merged = dayRecordOf([machine({ checkOutTimeMs: at('18:05'), totalHours: 8.75 }), web({ totalHours: null })], day);
    expect(merged).toMatchObject({ checkInTimeMs: at('09:00'), checkOutTimeMs: at('18:05'), status: 'present', totalHours: 8.75 });
  });

  it('an HR correction is the answer for that day', () => {
    const hr = web({ editedByAdmin: true, checkOutTimeMs: at('17:00') });
    expect(dayRecordOf([machine({ checkOutTimeMs: at('18:05') }), hr], day)).toBe(hr);
  });

  it('one record stays that record, none stays nothing', () => {
    const only = web();
    expect(dayRecordOf([only], day)).toBe(only);
    expect(dayRecordOf([], day)).toBeUndefined();
  });

  it('the pay sheet and the AMS push read the day through it', () => {
    const service = (f) => readFileSync(resolve(process.cwd(), 'src/modules/hrms/services', f), 'utf8');
    expect(service('HrmsFirestoreAdapter.js')).not.toMatch(/(dayRecords|recs)\.find\(/);
    expect(service('AmsAttendancePushService.js')).toMatch(/dayRecordOf\(/);
  });
});
