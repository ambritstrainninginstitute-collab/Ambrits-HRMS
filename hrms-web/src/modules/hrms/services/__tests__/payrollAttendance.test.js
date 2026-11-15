import { monthlyQuotaOf, DEFAULT_MONTHLY_PAID_LEAVE } from '../payrollAttendance';
import { lopNote } from '../payrollRules';
import { describe, it, expect } from 'vitest';
import {
  dayStatusOf, approvedLeaveByDate, cycleAttendance, allocateCover, lopFor, payableCycle,
} from '../payrollAttendance';
import { calcPayrollCycleWindow } from '../HrmsFirestoreAdapter';

const S = '2026-09-10', E = '2026-10-09';
// 2026-09-13, 20, 27 and 2026-10-04 are Sundays
const isWorkingDay = (dk) => new Date(`${dk}T00:00:00`).getDay() !== 0;
const present = { status: 'present', checkInTime: '2026-09-10T09:00:00' };
const late = { status: 'late', checkInTime: '2026-09-10T09:40:00' };

// A full finished cycle where everyone came, except the dates in `away`.
const facts = (over = {}) => {
  const { away = [], records = {}, leaves = {}, ...rest } = over;
  return cycleAttendance({
    startKey: S, endKey: E, todayKey: '2026-10-20', isWorkingDay,
    recordOn: (dk) => (dk in records ? records[dk] : (away.includes(dk) ? null : present)),
    leaveOn: (dk) => leaves[dk] || null,
    ...rest,
  });
};
const wage = { perDay: 1000, days: 26, total: 26000 };
// Nobody punched before a joiner joined.
const BEFORE_21 = ['10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'].map((d) => `2026-09-${d}`);

describe('dayStatusOf: what a record means for pay', () => {
  it('present, late, left and half-day-late all count as attended (late never cuts pay)', () => {
    expect(dayStatusOf(present)).toBe('present');
    expect(dayStatusOf(late)).toBe('present');
    expect(dayStatusOf({ status: 'present', checkInTime: 'x', checkOutTime: 'y' })).toBe('present');
    expect(dayStatusOf({ status: 'half_day', checkInTime: 'x' })).toBe('present');
    expect(dayStatusOf({ checkInTimeMs: 123 })).toBe('present');
  });
  it('a leave record is leave, an explicit absent is absent, no record is unknown', () => {
    expect(dayStatusOf({ status: 'leave', workStatus: 'on_leave' })).toBe('leave');
    expect(dayStatusOf({ workStatus: 'on_leave' })).toBe('leave');
    expect(dayStatusOf({ status: 'absent' })).toBe('absent');
    expect(dayStatusOf({ status: 'absent', checkInTime: 'x', checkOutTime: 'y' })).toBe('absent');
    expect(dayStatusOf(null)).toBe(null);
  });
});

describe('approvedLeaveByDate', () => {
  const leave = (o) => ({ status: 'Approved', type: 'CL', fromDate: '2026-09-14', toDate: '2026-09-15', ...o });
  it('only approved leave counts, each date of the range', () => {
    const m = approvedLeaveByDate([leave(), leave({ status: 'Pending_Manager', fromDate: '2026-09-16', toDate: '2026-09-16' }), leave({ status: 'Rejected', fromDate: '2026-09-17', toDate: '2026-09-17' })]);
    expect(Object.keys(m)).toEqual(['2026-09-14', '2026-09-15']);
    expect(m['2026-09-14']).toEqual({ paid: true, half: false });
  });
  it('LOP leave is unpaid, every other type is paid; a half day is marked', () => {
    const m = approvedLeaveByDate([leave({ type: 'LOP' }), leave({ type: 'SL', fromDate: '2026-09-18', toDate: '2026-09-18', halfDaySession: 'First' })]);
    expect(m['2026-09-14'].paid).toBe(false);
    expect(m['2026-09-18']).toEqual({ paid: true, half: true });
  });
  it('survives a leave with bad or missing dates', () => {
    expect(approvedLeaveByDate([leave({ fromDate: null, toDate: null }), leave({ fromDate: 'junk', toDate: 'junk' })])).toEqual({});
  });
});

describe('cycleAttendance', () => {
  it('a full attended cycle: no absence, not partial', () => {
    const f = facts();
    expect(f.absentDays).toBe(0);
    expect(f.partial).toBe(false);
    expect(f.presentDays).toBe(26); // 30 days minus 4 Sundays
  });
  it('a working day with no record and no leave is absent; a Sunday or holiday never is', () => {
    const f = facts({ away: ['2026-09-14', '2026-09-13'] });
    expect(f.absentDates).toEqual([{ date: '2026-09-14', portion: 1 }]);
  });
  it('today and future days are never absent', () => {
    const f = facts({ todayKey: '2026-09-16', records: { '2026-09-14': null, '2026-09-16': null, '2026-09-17': null } });
    expect(f.absentDates).toEqual([{ date: '2026-09-14', portion: 1 }]);
    expect(f.upcomingDays).toBeGreaterThan(0);
  });
  it('a punch today counts as present', () => {
    const f = cycleAttendance({ startKey: S, endKey: E, todayKey: '2026-09-16', isWorkingDay, leaveOn: () => null, recordOn: (dk) => (dk <= '2026-09-16' ? present : null) });
    expect(f.presentDays).toBe(6); // 10, 11, 12, 14, 15, 16 (13 is Sunday)
  });
  it('approved paid leave is not absent and uses no extra balance; unpaid leave is counted apart', () => {
    const f = facts({
      records: { '2026-09-14': null, '2026-09-15': null },
      leaves: { '2026-09-14': { paid: true, half: false }, '2026-09-15': { paid: false, half: false } },
    });
    expect(f.absentDays).toBe(0);
    expect(f.paidLeaveDays).toBe(1);
    expect(f.unpaidLeaveDays).toBe(1);
  });
  it('half a day of paid leave with no punch: half leave, half absent', () => {
    const f = facts({ records: { '2026-09-14': null }, leaves: { '2026-09-14': { paid: true, half: true } } });
    expect(f.paidLeaveDays).toBe(0.5);
    expect(f.absentDates).toEqual([{ date: '2026-09-14', portion: 0.5 }]);
  });
  it('half a day of leave with a punch: nothing missing', () => {
    const f = facts({ leaves: { '2026-09-14': { paid: true, half: true } } });
    expect(f.absentDays).toBe(0);
  });
  it('half a day of unpaid leave with a punch: the half is cut', () => {
    const f = facts({ leaves: { '2026-09-14': { paid: false, half: true } } });
    expect(f.presentDays).toBe(25.5);
    expect(f.unpaidLeaveDays).toBe(0.5);
    expect(lopFor({ facts: f, wage }).lopDeduction).toBe(500);
  });
  it('half a day of paid leave with a punch: uses half a day of paid leave, no cut', () => {
    const f = facts({ leaves: { '2026-09-14': { paid: true, half: true } } });
    expect(f.presentDays).toBe(25.5);
    expect(f.paidLeaveDays).toBe(0.5);
    expect(lopFor({ facts: f, wage }).lopDeduction).toBe(0);
  });
  it('came in on an approved leave day: present wins', () => {
    const f = facts({ leaves: { '2026-09-14': { paid: true, half: false } } });
    expect(f.paidLeaveDays).toBe(0);
    expect(f.absentDays).toBe(0);
  });
  it('an HR "convert to leave" record is paid leave with no balance used', () => {
    const f = facts({ records: { '2026-09-14': { status: 'leave', workStatus: 'on_leave' } } });
    expect(f.paidLeaveDays).toBe(1);
    expect(f.absentDays).toBe(0);
  });
  it('joiner: days before joining are not absent, the cycle is partial', () => {
    const f = facts({ joiningKey: '2026-09-21', away: BEFORE_21 });
    expect(f.absentDays).toBe(0);
    expect(f.partial).toBe(true);
    expect(f.fromKey).toBe('2026-09-21');
  });
  it('a punch before the joining date means the date on file is wrong: start from the punch', () => {
    const f = facts({ joiningKey: '2026-09-21', records: { '2026-09-10': null, '2026-09-11': null, '2026-09-12': present } });
    expect(f.fromKey).toBe('2026-09-12');
  });
  it('a joining date at or before the cycle start is not partial', () => {
    expect(facts({ joiningKey: S }).partial).toBe(false);
    expect(facts({ joiningKey: '2025-01-01' }).partial).toBe(false);
  });
  it('leaver: days after the last working day are not absent, the cycle is partial', () => {
    const f = facts({ exitKey: '2026-09-23', records: { '2026-09-25': null } });
    expect(f.absentDays).toBe(0);
    expect(f.partial).toBe(true);
    expect(f.toKey).toBe('2026-09-23');
    expect(f.presentDays).toBe(12);
  });
  it('correcting absent to present changes the answer at once', () => {
    expect(facts({ records: { '2026-09-14': null } }).absentDays).toBe(1);
    expect(facts({ records: { '2026-09-14': { status: 'present', checkInTime: 'x', correctedByAdmin: true } } }).absentDays).toBe(0);
  });
  it('no record at all in the cycle is flagged: it may be a machine failure', () => {
    const f = cycleAttendance({ startKey: S, endKey: E, todayKey: '2026-10-20', isWorkingDay, recordOn: () => null, leaveOn: () => null });
    expect(f.noRecords).toBe(true);
  });
});

describe('allocateCover: an absence uses paid leave first', () => {
  const a = (...d) => d.map((date) => ({ date, portion: 1 }));
  it('casual first, then earned, then sick', () => {
    const r = allocateCover(a('2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17'), { casual: 1, earned: 1, sick: 1 });
    expect(r.cover.map((c) => c.field)).toEqual(['casual', 'earned', 'sick']);
    expect(r.coveredDays).toBe(3);
    expect(r.uncoveredDays).toBe(1);
    expect(r.cover.map((c) => c.date)).toEqual(['2026-09-14', '2026-09-15', '2026-09-16']);
  });
  it('nothing left: nothing covered', () => {
    const r = allocateCover(a('2026-09-14'), { casual: 0, earned: 0, sick: 0 });
    expect(r.cover).toEqual([]);
    expect(r.uncoveredDays).toBe(1);
  });
  it('half days and half balances are honoured; a day can draw from two buckets', () => {
    const r = allocateCover([{ date: '2026-09-14', portion: 1 }], { casual: 0.5, sick: 2 });
    expect(r.cover).toEqual([{ date: '2026-09-14', portion: 0.5, field: 'casual' }, { date: '2026-09-14', portion: 0.5, field: 'sick' }]);
    expect(r.uncoveredDays).toBe(0);
  });
  it('junk or negative balances count as none', () => {
    expect(allocateCover(a('2026-09-14'), { casual: -2, sick: 'x' }).coveredDays).toBe(0);
    expect(allocateCover(a('2026-09-14'), undefined).coveredDays).toBe(0);
  });
});

describe('lopFor', () => {
  const cut = (f, coveredDays = 0, fixedTotal = 26000) => lopFor({ facts: f, coveredDays, wage, fixedTotal });
  it('paid leave left: the absence is covered, no pay cut', () => {
    const r = cut(facts({ away: ['2026-09-14'] }), 1);
    expect(r.lopDays).toBe(0);
    expect(r.lopDeduction).toBe(0);
  });
  it('paid leave finished: that day is cut at salary / 26', () => {
    const r = cut(facts({ away: ['2026-09-14', '2026-09-15'] }));
    expect(r.lopDays).toBe(2);
    expect(r.lopDeduction).toBe(2000);
  });
  it('part covered, part cut', () => {
    expect(cut(facts({ away: ['2026-09-14', '2026-09-15', '2026-09-16'] }), 2).lopDeduction).toBe(1000);
  });
  it('approved unpaid leave is cut without touching the balance', () => {
    const r = cut(facts({ records: { '2026-09-14': null }, leaves: { '2026-09-14': { paid: false, half: false } } }));
    expect(r.lopDays).toBe(1);
    expect(r.lopDeduction).toBe(1000);
  });
  it('half a day cuts half a day', () => {
    const r = cut(facts({ records: { '2026-09-14': null }, leaves: { '2026-09-14': { paid: true, half: true } } }));
    expect(r.lopDays).toBe(0.5);
    expect(r.lopDeduction).toBe(500);
  });
  it('no pay is cut when there is no attendance at all to go on', () => {
    const f = cycleAttendance({ startKey: S, endKey: E, todayKey: '2026-10-20', isWorkingDay, recordOn: () => null, leaveOn: () => null });
    expect(cut(f).lopDeduction).toBe(0);
  });
  it('no salary set: nothing to cut', () => {
    expect(lopFor({ facts: facts({ away: ['2026-09-14'] }), coveredDays: 0, wage: { perDay: 0, days: 26 }, fixedTotal: 0 }).lopDeduction).toBe(0);
  });

  describe('someone who leaves after 12 days', () => {
    const leaver = facts({ exitKey: '2026-09-23' });
    it('is paid per-day salary x 12: 26,000 pays 12,000', () => {
      const r = cut(leaver);
      expect(r.payableDays).toBe(12);
      expect(26000 - r.lopDeduction).toBe(12000);
    });
    it('every fixed part is per-day: HRA does not stay whole', () => {
      const r = cut(leaver, 0, 28600);
      expect(28600 - r.lopDeduction).toBe(13200);
    });
    it('an absent day in those 12 is not paid, and is not cut twice', () => {
      const r = cut(facts({ exitKey: '2026-09-23', away: ['2026-09-14'] }));
      expect(r.payableDays).toBe(11);
      expect(26000 - r.lopDeduction).toBe(11000);
    });
    it('a covered absence and an approved paid leave are paid days', () => {
      const r = cut(facts({ exitKey: '2026-09-23', away: ['2026-09-14'], records: { '2026-09-15': null }, leaves: { '2026-09-15': { paid: true, half: false } } }), 1);
      expect(r.payableDays).toBe(12);
    });
    it('worked 26 or more: full pay, never more', () => {
      expect(cut(facts({ exitKey: E })).lopDeduction).toBe(0);
    });
  });

  it('a joiner still in the running cycle is not cut for days that have not happened yet', () => {
    const f = facts({ todayKey: '2026-09-25', joiningKey: '2026-09-21', away: BEFORE_21 });
    const r = cut(f);
    expect(r.payableDays).toBe(f.presentDays + f.upcomingDays);
    expect(r.lopDays).toBe(26 - r.payableDays);
  });
});

describe('payableCycle: which cycle the row is for', () => {
  const windowOf = (d) => {
    const { start, end } = calcPayrollCycleWindow(19, d);
    const k = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    return { start, end, startKey: k(start), endKey: k(end) };
  };
  const today = new Date(2026, 9, 31); // running 19 Oct - 18 Nov; finished 19 Sep - 18 Oct
  const pick = (o = {}) => payableCycle({ today, windowOf, ...o });

  it('the finished cycle stays on the sheet until it is paid', () => {
    const c = pick();
    expect([c.startKey, c.endKey, c.state]).toEqual(['2026-09-19', '2026-10-18', 'finished']);
  });
  it('once paid, the row moves to the running cycle', () => {
    const c = pick({ saved: { status: 'Paid', cycleEndDate: '2026-10-18' } });
    expect([c.startKey, c.endKey, c.state]).toEqual(['2026-10-19', '2026-11-18', 'running']);
  });
  it('a legacy paid doc with no stamp, paid after the cycle ended, also counts', () => {
    expect(pick({ saved: { status: 'Paid', paidDate: '2026-10-20' } }).state).toBe('running');
  });
  it('an older paid cycle does not count: the finished one is still owed', () => {
    expect(pick({ saved: { status: 'Paid', cycleEndDate: '2026-09-18' } }).state).toBe('finished');
  });
  it('two cycles behind: the older unpaid cycle comes first, then the finished one', () => {
    // last paid 19 Jul - 18 Aug; 19 Aug - 18 Sep never paid
    const owed = pick({ saved: { status: 'Paid', cycleEndDate: '2026-08-18' } });
    expect([owed.startKey, owed.endKey, owed.state]).toEqual(['2026-08-19', '2026-09-18', 'finished']);
    // the row was stamped with 19 Aug - 18 Sep (edited, not paid): still that one
    expect(pick({ saved: { status: 'In Review', cycleEndDate: '2026-09-18' } }).endKey).toBe('2026-09-18');
    // once that is paid, the finished cycle (19 Sep - 18 Oct) follows
    expect(pick({ saved: { status: 'Paid', cycleEndDate: '2026-09-18' } }).endKey).toBe('2026-10-18');
  });
  it('more than two cycles behind: the sheet goes back one cycle at most (older months are typed payslips)', () => {
    expect(pick({ saved: { status: 'Paid', cycleEndDate: '2026-05-18' } }).endKey).toBe('2026-09-18');
    expect(pick({ saved: { status: 'In Review', cycleEndDate: '2026-06-18' } }).endKey).toBe('2026-09-18');
  });
  it('two cycles behind does not pull a new joiner back before joining', () => {
    expect(pick({ joiningKey: '2026-09-25', saved: { status: 'Paid', cycleEndDate: '2026-08-18' } }).endKey).toBe('2026-10-18');
  });
  it('two cycles behind but that month already has a (typed) payslip: settled, the finished cycle is next', () => {
    expect(pick({ saved: { status: 'Paid', cycleEndDate: '2026-08-18' } }).behind).toBe(true);
    expect(pick({ saved: { status: 'Paid', cycleEndDate: '2026-08-18' }, previousSettled: true }).endKey).toBe('2026-10-18');
  });
  it('never goes backwards: a doc already on the running cycle stays there', () => {
    expect(pick({ saved: { status: 'In Review', cycleEndDate: '2026-11-18' } }).state).toBe('running');
    expect(pick({ saved: { status: 'Paid', cycleEndDate: '2026-11-18' } }).state).toBe('running');
  });
  it('someone who joined after the finished cycle ended owes nothing for it', () => {
    expect(pick({ joiningKey: '2026-10-20' }).state).toBe('running');
    expect(pick({ joiningKey: '2026-10-01' }).state).toBe('finished');
  });
  it('leaver in the running cycle: finished first, then the final days, then gone', () => {
    expect(pick({ exitKey: '2026-10-31' }).state).toBe('finished');
    const final = pick({ exitKey: '2026-10-31', saved: { status: 'Paid', cycleEndDate: '2026-10-18' } });
    expect(final.state).toBe('running');
    expect(final.endKey).toBe('2026-11-18'); // the natural end keeps the payslip id unique for that cycle
    expect(pick({ exitKey: '2026-10-31', saved: { status: 'Paid', cycleEndDate: '2026-11-18' } }).drop).toBeFalsy(); // still shows as Paid this cycle
  });
  it('leaver in the finished cycle: pay it, then the row drops', () => {
    expect(pick({ exitKey: '2026-10-10' }).state).toBe('finished');
    expect(pick({ exitKey: '2026-10-10', saved: { status: 'Paid', cycleEndDate: '2026-10-18' } }).drop).toBe(true);
  });
  it('left before the finished cycle: their exit cycle if still unpaid, else nothing', () => {
    const c = pick({ exitKey: '2026-09-01' });
    expect([c.startKey, c.endKey, c.state]).toEqual(['2026-08-19', '2026-09-18', 'exit']);
    expect(pick({ exitKey: '2026-09-01', saved: { status: 'Paid', cycleEndDate: '2026-09-18' } }).drop).toBe(true);
    expect(pick({ exitKey: '2026-09-01', saved: { status: 'Pending', cycleEndDate: '2026-10-18' } }).drop).toBe(true);
  });
});

describe('monthly paid leave quota', () => {
  const days = (n) => Array.from({ length: n }, (_, i) => ({ date: `2026-10-0${i + 1}`, portion: 1 }));
  it('2-day employee: 2 absences covered, the third is cut', () => {
    const c = allocateCover(days(3), { monthly: 2 });
    expect([c.coveredDays, c.uncoveredDays]).toEqual([2, 1]);
    expect(c.cover.every((x) => x.field === 'monthly')).toBe(true);
  });
  it('quota 0 is respected; an unset one uses the default', () => {
    expect(monthlyQuotaOf({ monthlyPaidLeave: 0 })).toBe(0);
    expect(monthlyQuotaOf({ monthlyPaidLeave: 2 })).toBe(2);
    expect(monthlyQuotaOf({})).toBe(DEFAULT_MONTHLY_PAID_LEAVE);
  });
});
describe('payslip LOP sentence', () => {
  it('deducted, waived, none', () => {
    expect(lopNote({ lopDays: 2, lopDeduction: 2000 })).toBe('Loss of Pay of Rs. 2,000 for 2 days of absence beyond the paid leave entitlement.');
    expect(lopNote({ lopDays: 1, lopDeduction: 0, lopManual: true })).toBe('Loss of Pay for 1 day of absence waived by management.');
    expect(lopNote({ lopDays: 0, lopDeduction: 0 })).toBe(null);
  });
});

describe('the automatic cut stops at the fixed salary', () => {
  const whole = (absentDays, unpaidLeaveDays = 0) => ({ presentDays: 0, paidLeaveDays: 0, upcomingDays: 0, unpaidLeaveDays, absentDays, partial: false, noRecords: false });
  const cut = (f) => lopFor({ facts: f, wage: { perDay: 1000, days: 26 }, fixedTotal: 26000 });

  it('27 absences cut 26000 from a 26000 salary, so incentive is not eaten', () => {
    expect(cut(whole(27))).toMatchObject({ lopDays: 27, lopDeduction: 26000 });
    expect(cut(whole(20, 8))).toMatchObject({ lopDays: 28, lopDeduction: 26000 });
  });

  it('under the salary the cut is still days x wage', () => {
    expect(cut(whole(20)).lopDeduction).toBe(20000);
  });
});
