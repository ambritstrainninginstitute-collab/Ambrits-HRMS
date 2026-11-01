import { describe, it, expect } from 'vitest';
import { approvedLeaveByDate, cycleAttendance, allocateCover } from '../payrollAttendance';
import { paidRowLocked, lopNote } from '../payrollRules';

const DAY = '2026-09-14';
const oneDay = (rec, leaves) => {
  const byDate = approvedLeaveByDate(leaves);
  return cycleAttendance({
    startKey: DAY, endKey: DAY, todayKey: '2026-10-01', isWorkingDay: () => true,
    recordOn: () => rec, leaveOn: (dk) => byDate[dk] || null,
  });
};
const half = (type, session) => ({ status: 'approved', type, fromDate: DAY, toDate: DAY, halfDaySession: session });

describe('two approved half days on one date', () => {
  it('two paid halves are one whole paid day, nothing absent', () => {
    const f = oneDay(null, [half('CL', 'First Half'), half('CL', 'Second Half')]);
    expect(f.paidLeaveDays).toBe(1);
    expect(f.absentDays).toBe(0);
  });
  it('a paid half and an unpaid half count half each', () => {
    const f = oneDay(null, [half('CL', 'First Half'), half('LOP', 'Second Half')]);
    expect(f.paidLeaveDays).toBe(0.5);
    expect(f.unpaidLeaveDays).toBe(0.5);
    expect(f.absentDays).toBe(0);
  });
  it('a single half still leaves the other half absent', () => {
    const f = oneDay(null, [half('CL', 'First Half')]);
    expect(f.paidLeaveDays).toBe(0.5);
    expect(f.absentDays).toBe(0.5);
  });
});

describe('no attendance at all (possible machine failure)', () => {
  it('uses no paid leave: nothing is known to be absent', () => {
    const f = oneDay(null, []);
    expect(f.noRecords).toBe(true);
    expect(allocateCover(f.absentDates, { monthly: 1 }).cover).toEqual([]);
  });
});

describe('a Paid row is frozen against status writes', () => {
  const paid = { status: 'Paid', cycleStartDate: '2026-09-01', cycleEndDate: '2026-09-30' };
  const stamp = { cycleStartDate: '2026-09-01', cycleEndDate: '2026-09-30' };
  it('a stale tab cannot send a Paid row of this cycle back for review', () => {
    expect(paidRowLocked(paid, { status: 'In Review', ...stamp })).toBe(true);
    expect(paidRowLocked(paid, { status: 'Approved', ...stamp })).toBe(true);
  });
  it('the next cycle may still start on the same doc', () => {
    expect(paidRowLocked(paid, { status: 'In Review', cycleStartDate: '2026-10-01', cycleEndDate: '2026-10-31' })).toBe(false);
  });
});

describe('lopNote', () => {
  it('an amount HR typed for a leaver reads as applied by management', () => {
    expect(lopNote({ lopDays: 16, lopDeduction: 5000, lopManual: true, partialCycle: { fromKey: 'a', toKey: 'b' } })).toMatch(/applied by management/);
  });
});
