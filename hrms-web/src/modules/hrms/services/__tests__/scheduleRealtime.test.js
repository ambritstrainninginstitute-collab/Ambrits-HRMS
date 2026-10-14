import { describe, it, expect } from 'vitest';
import { layerHrmsOverride } from '../hrmsAccountUtils';
import { gracePolicyRow, gracePolicyRows } from '../gracePolicy';
import { isLateBeyondGrace } from '../attendanceRules';

// Tuesday, not a holiday. 2026-10-06
const TUE = new Date('2026-10-06T08:00:00');
const sched = (o) => ({ useCustomSchedule: true, startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, ...o });

describe('item 4: a saved schedule is not overwritten by a stale hrms_employees copy', () => {
  // Shape seen in production: users/ has grace 10 (just saved), hrms_employees/ still has August's 15.
  const users = { id: 'u1', name: 'AL HANNAN', department: 'Counseling', workSchedule: sched({ lateGraceMinutes: 10 }) };
  const stale = { id: 'u1', name: 'AL Hannan', department: 'Counseling & Admissions', workSchedule: sched({ lateGraceMinutes: 15 }) };

  it('keeps users/ workSchedule, but still lets hrms_employees win for HR fields', () => {
    const merged = layerHrmsOverride(users, stale);
    expect(merged.workSchedule.lateGraceMinutes).toBe(10);
    expect(merged.department).toBe('Counseling & Admissions');
  });

  it('falls back to the hrms_employees schedule when users/ has none', () => {
    const merged = layerHrmsOverride({ id: 'u2', name: 'X' }, stale);
    expect(merged.workSchedule.lateGraceMinutes).toBe(15);
  });

  it('round trip: saved grace shows in the policy table and drives Late vs on-time', () => {
    const emp = layerHrmsOverride(users, stale);
    expect(gracePolicyRow(emp, TUE)).toMatchObject({ start: '10:00', graceMinutes: 10 });

    const punchAt = (hh, mm) => ({ checkInTime: new Date(`2026-10-06T${hh}:${mm}:00`) });
    expect(isLateBeyondGrace(emp, punchAt('10', '10'), '2026-10-06', TUE)).toBe(false); // exactly grace
    expect(isLateBeyondGrace(emp, punchAt('10', '11'), '2026-10-06', TUE)).toBe(true);  // one minute over
    // under the old stale 15m the same 10:11 punch would have passed as on time
    expect(isLateBeyondGrace({ ...emp, workSchedule: stale.workSchedule }, punchAt('10', '11'), '2026-10-06', TUE)).toBe(false);
  });
});

describe('item 6: grace policy rows come from each person\'s real schedule', () => {
  it('uses each employee\'s own start and grace, not a shared catalogue', () => {
    const rows = gracePolicyRows([
      { employeeId: 'A', name: 'Hannan-like', workSchedule: sched({ lateGraceMinutes: 10 }) },
      { employeeId: 'B', name: 'Habiba-like', workSchedule: sched({ startHour: 8, lateGraceMinutes: 10 }) },
      { employeeId: 'C', name: 'Sabita-like', workSchedule: sched({ startHour: 7, lateGraceMinutes: 15 }) },
    ], TUE);
    expect(rows.map((r) => `${r.start}+${r.graceMinutes}`)).toEqual(['10:00+10', '08:00+10', '07:00+15']);
  });

  it('skips relieved staff, and reports the next working day when today is their day off', () => {
    const SUN = new Date('2026-10-04T08:00:00');
    const weekly = { sunday: { isOff: true }, monday: { isOff: false, startHour: 9, startMinute: 30, endHour: 18, endMinute: 0 } };
    const row = gracePolicyRow({ employeeId: 'D', name: 'D', workSchedule: sched({ weeklySchedule: weekly, lateGraceMinutes: 5 }) }, SUN);
    expect(row).toMatchObject({ start: '09:30', graceMinutes: 5 });
    expect(gracePolicyRows([{ employeeId: 'E', name: 'E', status: 'Relieved', workSchedule: sched({}) }], TUE)).toEqual([]);
  });
});

describe('layerHrmsOverride: allowWFH comes from the login record [regression]', () => {
  it('the login record wins: a stale HRMS copy must not hide or show the WFH button wrongly', () => {
    expect(layerHrmsOverride({ id: 'u', allowWFH: true }, { id: 'u', allowWFH: false }).allowWFH).toBe(true);
    expect(layerHrmsOverride({ id: 'u', allowWFH: false }, { id: 'u', allowWFH: true }).allowWFH).toBe(false);
  });
  it('when the login record has no value, the HRMS value is used', () => {
    expect(layerHrmsOverride({ id: 'u' }, { id: 'u', allowWFH: true }).allowWFH).toBe(true);
  });
});
