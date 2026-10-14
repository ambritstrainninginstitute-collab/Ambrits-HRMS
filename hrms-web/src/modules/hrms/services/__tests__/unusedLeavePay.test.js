// [boundary][regression][white-box] The "27th day": unused paid casual leave paid as one extra day of salary.
import { describe, it, expect } from 'vitest';
import { unusedLeaveDecision, dateKeysBetween } from '../unusedLeavePay';

const START = '2026-09-10';
const END = '2026-10-09';
const TODAY = '2026-10-12';

const isSunday = (dk) => new Date(`${dk}T00:00:00`).getDay() === 0;
const workingDay = (dk) => !isSunday(dk);
const keys = dateKeysBetween(START, END);
const present = Object.fromEntries(keys.filter(workingDay).map((dk) => [dk, 'present']));

// builds the arguments for one employee
const run = (over = {}, status = present) => unusedLeaveDecision({
  enabled: true, baseSalary: 26000, divisor: 26, startKey: START, endKey: END, todayKey: TODAY,
  isWorkingDay: workingDay, statusOn: (dk) => status[dk] || '', ...over,
});

describe('dateKeysBetween', () => {
  it('lists every day of the cycle, both ends included', () => {
    expect(keys).toHaveLength(30);
    expect(keys[0]).toBe('2026-09-10');
    expect(keys[29]).toBe('2026-10-09');
  });

  it('crosses a year end without skipping or repeating a day', () => {
    expect(dateKeysBetween('2025-12-30', '2026-01-02')).toEqual(['2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02']);
  });

  it('is empty for rubbish input instead of looping', () => {
    expect(dateKeysBetween('x', 'y')).toEqual([]);
    expect(dateKeysBetween(undefined, undefined)).toEqual([]);
  });
});

describe('unusedLeaveDecision: who gets the extra day', () => {
  it('pays one day of salary (base ÷ 26) for a full cycle with no leave', () => {
    const r = run();
    expect(r.eligible).toBe(true);
    expect(r.amount).toBe(1000);
  });

  it('works for a salary that does not divide evenly (rounded to the rupee)', () => {
    expect(run({ baseSalary: 32500 }).amount).toBe(1250);
    expect(run({ baseSalary: 30000 }).amount).toBe(1154); // 1153.85
  });

  it('late arrivals still count as attended', () => {
    const lateOnce = { ...present, '2026-09-15': 'late', '2026-09-16': 'late' };
    expect(run({}, lateOnce).amount).toBe(1000);
  });

  it('one day of leave cancels it', () => {
    expect(run({}, { ...present, '2026-09-17': 'leave' }).amount).toBe(0);
    expect(run({}, { ...present, '2026-09-17': 'on_leave' }).eligible).toBe(false);
  });

  it('one absent day cancels it, whether it has a record or no record at all', () => {
    expect(run({}, { ...present, '2026-09-17': 'absent' }).amount).toBe(0);
    const gap = { ...present }; delete gap['2026-09-17'];
    expect(run({}, gap).amount).toBe(0);
  });

  it('says how many days were missed', () => {
    const gap = { ...present }; delete gap['2026-09-17']; delete gap['2026-09-18'];
    expect(run({}, gap).note).toMatch(/2 working days/);
  });

  it('a Sunday worked does not make up for a working day missed (the old "26 present" count did)', () => {
    const gap = { ...present, '2026-09-13': 'present' }; // a Sunday
    delete gap['2026-09-17'];
    expect(run({}, gap).amount).toBe(0);
  });

  it('days the employee is not expected to work (Sundays, holidays, off days) need no attendance', () => {
    const noRecordOnHoliday = { ...present }; delete noRecordOnHoliday['2026-09-14'];
    const holiday = (dk) => workingDay(dk) && dk !== '2026-09-14';
    expect(run({ isWorkingDay: holiday }, noRecordOnHoliday).amount).toBe(1000);
  });

  it('a mid-cycle joiner has no attendance before joining, so gets nothing', () => {
    const joined = Object.fromEntries(Object.entries(present).filter(([dk]) => dk >= '2026-09-24'));
    expect(run({}, joined).amount).toBe(0);
  });
});

describe('unusedLeaveDecision: when it applies', () => {
  it('nothing while the switch is off, and no note', () => {
    expect(run({ enabled: false })).toEqual({ amount: 0, eligible: false, note: '' });
  });

  it('nothing until the cycle is over: a leave taken later could still cancel it', () => {
    expect(run({ todayKey: '2026-10-09' }).amount).toBe(0);
    expect(run({ todayKey: '2026-10-09' }).note).toMatch(/after the salary cycle ends/);
    expect(run({ todayKey: '2026-10-10' }).amount).toBe(1000);
  });

  it('nothing when no salary is set', () => {
    expect(run({ baseSalary: 0 }).amount).toBe(0);
    expect(run({ baseSalary: undefined }).amount).toBe(0);
    expect(run({ baseSalary: 'abc' }).amount).toBe(0);
  });

  it('nothing when the cycle has no working day at all (never pay on an empty check)', () => {
    expect(run({ isWorkingDay: () => false }).amount).toBe(0);
  });

  it('uses the LOP divisor from Settings, and falls back to 26 for a bad one', () => {
    expect(run({ baseSalary: 30000, divisor: 30 }).amount).toBe(1000);
    expect(run({ divisor: 0 }).amount).toBe(1000);
    expect(run({ divisor: 'abc' }).amount).toBe(1000);
    expect(run({ divisor: 99 }).amount).toBe(1000);
  });

  it('each employee is judged on their own cycle dates', () => {
    const own = unusedLeaveDecision({
      enabled: true, baseSalary: 26000, divisor: 26, startKey: '2026-09-19', endKey: '2026-10-18', todayKey: '2026-10-20',
      isWorkingDay: workingDay, statusOn: () => 'present',
    });
    expect(own.amount).toBe(1000);
    // the same person, judged on a cycle that has not finished
    expect(unusedLeaveDecision({
      enabled: true, baseSalary: 26000, divisor: 26, startKey: '2026-09-19', endKey: '2026-10-18', todayKey: '2026-10-12',
      isWorkingDay: workingDay, statusOn: () => 'present',
    }).amount).toBe(0);
  });
});
