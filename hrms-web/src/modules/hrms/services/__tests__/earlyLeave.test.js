// [white-box][boundary][negative] "Left early" on the Shifts page: one day's rule and the monthly roll-up.
// Synthetic fixtures only; Firestore is mocked, nothing real is read or written. Vitest pins TZ=Asia/Kolkata.
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../../../config/firebase', () => ({ firestore: {} }));
vi.mock('firebase/firestore', () => ({ doc: vi.fn(() => ({})), collection: vi.fn(() => ({})), getDoc: vi.fn(), getDocs: vi.fn(), onSnapshot: vi.fn(() => () => {}), runTransaction: vi.fn(), setDoc: vi.fn(), query: vi.fn(), where: vi.fn() }));

import { earlyLeaveForDay, earlyLeaveSummary } from '../attendanceRules';

const DAY = '2026-10-05'; // a Monday
const SHIFT = { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, isOff: false }; // 10:00 long
const at = (time, day = DAY) => new Date(`${day}T${time}`).getTime();
const punches = (inT, outT, extra = {}) => ({ checkInTimeMs: at(`${inT}:00`), checkOutTimeMs: at(`${outT}:00`), ...extra });
const NOT_JUDGED = { leftEarly: false, minutesEarly: 0, workedMinutes: null, windowMinutes: null, shortMinutes: null };
const UNKNOWN_OUT = { leftEarly: false, minutesEarly: 0, workedMinutes: null, windowMinutes: 600, shortMinutes: null };

describe('earlyLeaveForDay: zero grace against that day\'s shift end', () => {
  it('1 minute before shift end is early', () => {
    expect(earlyLeaveForDay(punches('08:30', '18:29'), SHIFT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 1, workedMinutes: 599, windowMinutes: 600, shortMinutes: 1 });
  });

  it('exactly at shift end is not early and the window is met', () => {
    expect(earlyLeaveForDay(punches('08:30', '18:30'), SHIFT, DAY))
      .toEqual({ leftEarly: false, minutesEarly: 0, workedMinutes: 600, windowMinutes: 600, shortMinutes: 0 });
  });

  it('seconds follow the minute shown on screen: 18:30:40 is on time, 18:29:59 is 1 minute early', () => {
    expect(earlyLeaveForDay({ checkInTimeMs: at('08:30:45'), checkOutTimeMs: at('18:30:40') }, SHIFT, DAY))
      .toMatchObject({ leftEarly: false, minutesEarly: 0, workedMinutes: 600, shortMinutes: 0 });
    expect(earlyLeaveForDay({ checkInTimeMs: at('08:30:45'), checkOutTimeMs: at('18:29:59') }, SHIFT, DAY))
      .toMatchObject({ leftEarly: true, minutesEarly: 1, workedMinutes: 599, shortMinutes: 1 });
  });

  it('gives both figures, from the punches and not from the stored hours', () => {
    expect(earlyLeaveForDay(punches('08:30', '18:00', { totalHours: 15.5, grossHours: 15.5 }), SHIFT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 30, workedMinutes: 570, windowMinutes: 600, shortMinutes: 30 });
  });

  it('left before the window even opened: worked 0, never negative', () => {
    expect(earlyLeaveForDay(punches('07:00', '08:00'), SHIFT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 630, workedMinutes: 0, windowMinutes: 600, shortMinutes: 600 });
  });
});

describe('earlyLeaveForDay: worked time is what fell inside the working window', () => {
  it('arriving early does not make up for leaving early', () => {
    expect(earlyLeaveForDay(punches('08:00', '18:00'), SHIFT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 30, workedMinutes: 570, windowMinutes: 600, shortMinutes: 30 });
  });

  it('late arrival, left on time: not early, but short', () => {
    expect(earlyLeaveForDay(punches('09:15', '18:30'), SHIFT, DAY))
      .toEqual({ leftEarly: false, minutesEarly: 0, workedMinutes: 555, windowMinutes: 600, shortMinutes: 45 });
  });

  it('staying late does not make up for arriving late', () => {
    expect(earlyLeaveForDay(punches('09:00', '19:00'), SHIFT, DAY))
      .toEqual({ leftEarly: false, minutesEarly: 0, workedMinutes: 570, windowMinutes: 600, shortMinutes: 30 });
  });

  describe('...except for staff whose rule is to cover late time (coverLateTime)', () => {
    const COVER = { ...SHIFT, coverLateTime: true };
    it('staying the late minutes extra completes the window', () => {
      expect(earlyLeaveForDay(punches('09:00', '19:00'), COVER, DAY))
        .toEqual({ leftEarly: false, minutesEarly: 0, workedMinutes: 600, windowMinutes: 600, shortMinutes: 0 });
    });
    it('staying only part of them leaves the rest short', () => {
      expect(earlyLeaveForDay(punches('09:00', '18:40'), COVER, DAY))
        .toEqual({ leftEarly: false, minutesEarly: 0, workedMinutes: 580, windowMinutes: 600, shortMinutes: 20 });
    });
    it('an on-time arrival earns no credit, and staying later than the late minutes earns none either', () => {
      expect(earlyLeaveForDay(punches('08:30', '20:00'), COVER, DAY)).toMatchObject({ workedMinutes: 600, shortMinutes: 0 });
      expect(earlyLeaveForDay(punches('09:00', '20:00'), COVER, DAY)).toMatchObject({ workedMinutes: 600, shortMinutes: 0 });
    });
  });
});

describe('earlyLeaveForDay: days that are not counted', () => {
  it('no checkout recorded is unknown, not early', () => {
    expect(earlyLeaveForDay({ checkInTimeMs: at('08:30:00'), checkOutTime: null, checkOutTimeMs: null }, SHIFT, DAY)).toEqual(UNKNOWN_OUT);
  });

  it.each([
    ['midnight job', { autoCheckedOut: true, autoCloseReason: 'Forgot to check out at midnight' }],
    ['browser stale-record sweep', { isAutoCheckedOut: true, missedCheckout: true, missedCheckoutStatus: 'pending' }],
    ['admin force-checkout', { autoCloseReason: 'admin_force_checkout' }],
  ])('closed by the system (%s), even at a time inside the shift: nobody left then, so worked is unknown too', (_, flags) => {
    expect(earlyLeaveForDay(punches('08:30', '12:00', flags), SHIFT, DAY)).toEqual(UNKNOWN_OUT);
    expect(earlyLeaveForDay(punches('08:30', '23:59', flags), SHIFT, DAY)).toEqual(UNKNOWN_OUT);
  });

  it.each([
    ['weekly off', { ...SHIFT, isOff: true }],
    ['holiday', { ...SHIFT, isOff: true, isHoliday: true, holidayName: 'Diwali' }],
    ['no schedule at all', null],
    ['a schedule without hours (never assumed 9 to 6)', { isOff: false }],
    ['a window with no length', { ...SHIFT, endHour: 8 }],
  ])('no working window: %s', (_, schedule) => {
    expect(earlyLeaveForDay(punches('08:30', '12:00'), schedule, DAY)).toEqual(NOT_JUDGED);
  });

  it('approved leave that day: expected to be away, so neither early nor short', () => {
    expect(earlyLeaveForDay(punches('08:30', '13:00'), SHIFT, DAY, true)).toEqual(NOT_JUDGED);
  });

  it.each([
    ['on_leave work status', { workStatus: 'on_leave' }],
    ['leave status', { status: 'leave' }],
    ['on_leave status', { status: 'on_leave' }],
    ['approved leave status', { status: 'Approved Leave' }],
  ])('leave on the record: %s', (_, flags) => {
    expect(earlyLeaveForDay(punches('08:30', '13:00', flags), SHIFT, DAY)).toEqual(NOT_JUDGED);
  });

  it('a checkout before the check-in means one punch is wrong: unknown, not early', () => {
    expect(earlyLeaveForDay(punches('10:00', '09:00'), SHIFT, DAY)).toEqual(UNKNOWN_OUT);
  });
});

describe('earlyLeaveForDay: a system close does not hide a real departure', () => {
  // The biometric webhook leaves workStatus 'working' after a checkout scan, so the midnight job also closes those days
  // and overwrites the checkout with 23:59. The real time survives in lastScanTime (functions/index.js).
  const overwritten = (lastScan) => ({
    ...punches('08:30', '23:59'),
    checkOutTime: `${DAY}T23:59:59+05:30`,
    workStatus: 'checked_out',
    autoCheckedOut: true,
    autoCloseReason: 'Forgot to check out at midnight',
    grossHours: 15.49,
    totalHours: 15.49,
    lastScanTime: new Date(at(lastScan)).toISOString(),
  });

  it('a checkout scan before shift end counts, at the time scanned', () => {
    expect(earlyLeaveForDay(overwritten('17:30:00'), SHIFT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 60, workedMinutes: 540, windowMinutes: 600, shortMinutes: 60 });
  });

  it('a checkout scan at or after shift end is a normal day', () => {
    expect(earlyLeaveForDay(overwritten('18:45:00'), SHIFT, DAY))
      .toEqual({ leftEarly: false, minutesEarly: 0, workedMinutes: 600, windowMinutes: 600, shortMinutes: 0 });
  });

  // Each admin path clears only its own flag: updateAttendanceTimeByAdmin sets autoCheckedOut false, correctCheckoutTime
  // sets isAutoCheckedOut false. The other one stays on the record, so the correction mark has to win.
  it.each([
    ['correctCheckoutTime leaves autoCheckedOut on', { autoCheckedOut: true, autoCloseReason: 'Forgot to check out at midnight', isAutoCheckedOut: false, correctedByAdmin: true }],
    ['updateAttendanceTimeByAdmin leaves isAutoCheckedOut on', { isAutoCheckedOut: true, autoCheckedOut: false, editedByAdmin: true }],
  ])('a time corrected by an admin is real: %s', (_, flags) => {
    expect(earlyLeaveForDay(punches('08:30', '17:00', flags), SHIFT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 90, workedMinutes: 510, windowMinutes: 600, shortMinutes: 90 });
  });

  it('an admin correction also beats the last scan', () => {
    expect(earlyLeaveForDay({ ...overwritten('12:00:00'), checkOutTimeMs: at('18:30:00'), editedByAdmin: true }, SHIFT, DAY))
      .toMatchObject({ leftEarly: false, workedMinutes: 600, shortMinutes: 0 });
  });
});

describe('earlyLeaveForDay: a missing check-in', () => {
  it.each([
    ['absent', {}],
    ['unreadable', { checkInTime: 'not a time' }],
  ])('%s: the early figure stands, worked and short are unknown, never invented', (_, shape) => {
    expect(earlyLeaveForDay({ ...shape, checkOutTimeMs: at('18:00:00') }, SHIFT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 30, workedMinutes: null, windowMinutes: 600, shortMinutes: null });
  });
});

describe('earlyLeaveForDay: stored time shapes and IST', () => {
  const EARLY_30 = { leftEarly: true, minutesEarly: 30, workedMinutes: 570, windowMinutes: 600, shortMinutes: 30 };

  it.each([
    ['epoch ms', { checkInTimeMs: at('08:30:00'), checkOutTimeMs: at('18:00:00') }],
    ['Firestore Timestamp', { checkInTime: { toDate: () => new Date(at('08:30:00')) }, checkOutTime: { toDate: () => new Date(at('18:00:00')) } }],
    ['UTC ISO string (a 5:30 slip would read 12:30 as early by 6h)', { checkInTime: '2026-10-05T03:00:00.000Z', checkOutTime: '2026-10-05T12:30:00.000Z' }],
    ['local ISO string', { checkInTime: `${DAY}T08:30:00`, checkOutTime: `${DAY}T18:00:00` }],
    ['clock strings only', { inTimeStr: '08:30', outTimeStr: '18:00' }],
  ])('%s', (_, rec) => expect(earlyLeaveForDay(rec, SHIFT, DAY)).toEqual(EARLY_30));

  it('a shift that runs past midnight ends the next morning', () => {
    const NIGHT = { startHour: 22, startMinute: 0, endHour: 6, endMinute: 0, isOff: false };
    const rec = (out) => ({ checkInTimeMs: at('22:00:00'), checkOutTimeMs: out });
    expect(earlyLeaveForDay(rec(at('05:00:00', '2026-10-06')), NIGHT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 60, workedMinutes: 420, windowMinutes: 480, shortMinutes: 60 });
    expect(earlyLeaveForDay(rec(at('06:00:00', '2026-10-06')), NIGHT, DAY))
      .toEqual({ leftEarly: false, minutesEarly: 0, workedMinutes: 480, windowMinutes: 480, shortMinutes: 0 });
    expect(earlyLeaveForDay(rec(at('23:30:00')), NIGHT, DAY))
      .toEqual({ leftEarly: true, minutesEarly: 390, workedMinutes: 90, windowMinutes: 480, shortMinutes: 390 });
  });

  it('a day that starts just after IST midnight is judged on its local date, while UTC is still on the day before', () => {
    const DAWN = { startHour: 0, startMinute: 0, endHour: 8, endMinute: 0, isOff: false };
    const rec = { checkInTime: '2026-10-05T18:45:00.000Z', checkOutTime: '2026-10-06T02:00:00.000Z' }; // 00:15 and 07:30 IST on the 6th
    expect(earlyLeaveForDay(rec, DAWN, '2026-10-06'))
      .toEqual({ leftEarly: true, minutesEarly: 30, workedMinutes: 435, windowMinutes: 480, shortMinutes: 45 });
  });
});

describe('earlyLeaveSummary: the month for one person', () => {
  const workday = { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, isOff: false };
  const emp = {
    id: 'AMB-103', employeeId: 'AMB-103', attendanceUid: 'uid-103', hikvisionId: '77', name: 'Asha Test',
    workSchedule: {
      useCustomSchedule: true, ...workday,
      weeklySchedule: {
        monday: workday, tuesday: workday, wednesday: workday, thursday: workday, friday: workday,
        saturday: { startHour: 10, startMinute: 0, endHour: 16, endMinute: 0, isOff: false },
        sunday: { isOff: true },
      },
    },
  };
  const own = (day, inT, outT, extra = {}) => ({
    id: 'uid-103', userId: 'uid-103', employeeId: 'AMB-103', employeeName: 'Asha Test',
    checkInTimeMs: at(`${inT}:00`, day), checkOutTimeMs: outT ? at(`${outT}:00`, day) : null, ...extra,
  });

  it('nothing recorded: all zero, no days', () => {
    expect(earlyLeaveSummary(emp, {}, [])).toEqual({ earlyCount: 0, totalMinutesEarly: 0, shortDays: 0, totalShortMinutes: 0, days: [] });
  });

  it('uses that date\'s own shift: the same 16:00 checkout is early on Friday and on time on Saturday', () => {
    const fri = '2026-10-02'; const sat = '2026-10-03';
    const s = earlyLeaveSummary(emp, { [fri]: [own(fri, '08:30', '16:00')], [sat]: [own(sat, '10:00', '16:00')] }, []);
    expect(s.earlyCount).toBe(1);
    expect(s.days).toEqual([{
      dateKey: fri, window: '8:30 AM – 6:30 PM', inTime: '8:30 AM', outTime: '4:00 PM',
      leftEarly: true, minutesEarly: 150, workedMinutes: 450, windowMinutes: 600, shortMinutes: 150,
    }]);
  });

  it('...and Saturday\'s window is used when someone leaves early on Saturday', () => {
    const sat = '2026-10-03';
    expect(earlyLeaveSummary(emp, { [sat]: [own(sat, '10:00', '15:00')] }, []).days).toEqual([{
      dateKey: sat, window: '10:00 AM – 4:00 PM', inTime: '10:00 AM', outTime: '3:00 PM',
      leftEarly: true, minutesEarly: 60, workedMinutes: 300, windowMinutes: 360, shortMinutes: 60,
    }]);
  });

  it('a punch on the weekly off is not judged', () => {
    const sun = '2026-10-04';
    expect(earlyLeaveSummary(emp, { [sun]: [own(sun, '09:00', '10:00')] }, []).days).toEqual([]);
  });

  it('lists days that were early or short in date order; the count is early days only', () => {
    const s = earlyLeaveSummary(emp, {
      '2026-10-08': [own('2026-10-08', '08:30', null)], // no checkout: unknown
      '2026-10-07': [own('2026-10-07', '08:30', '18:30')], // full day
      '2026-10-06': [own('2026-10-06', '09:00', '18:30')], // late, on time: short only
      '2026-10-05': [own('2026-10-05', '08:30', '18:00')], // early and short
      '2026-10-09': [own('2026-10-09', '08:45', '18:20')], // late and early
    }, []);
    expect(s.days.map((d) => d.dateKey)).toEqual(['2026-10-05', '2026-10-06', '2026-10-09']);
    expect(s).toMatchObject({ earlyCount: 2, totalMinutesEarly: 40, shortDays: 3, totalShortMinutes: 85 });
  });

  it('shows the real last scan, not the 23:59 stamp, as the time out', () => {
    const d = '2026-10-05';
    const rec = own(d, '08:30', '23:59', { autoCheckedOut: true, lastScanTime: new Date(at('17:00:00', d)).toISOString() });
    expect(earlyLeaveSummary(emp, { [d]: [rec] }, []).days[0]).toMatchObject({ outTime: '5:00 PM', minutesEarly: 90 });
  });

  it('an unknown check-in is listed with no invented time', () => {
    const d = '2026-10-05';
    const s = earlyLeaveSummary(emp, { [d]: [{ userId: 'uid-103', checkOutTimeMs: at('18:00:00', d) }] }, []);
    expect(s.days[0]).toMatchObject({ inTime: null, outTime: '6:00 PM', workedMinutes: null, shortMinutes: null });
    expect(s).toMatchObject({ earlyCount: 1, shortDays: 0, totalShortMinutes: 0 });
  });

  describe('whose record it is', () => {
    const d = '2026-10-05';
    const early = { checkInTimeMs: at('08:30:00', d), checkOutTimeMs: at('18:00:00', d) };

    it.each([
      ['employee id', { employeeId: 'AMB-103' }],
      ['auth uid, record id', { id: 'uid-103' }],
      ['auth uid, userId field', { userId: 'uid-103', employeeId: null }],
      ['biometric number', { hikvisionId: '77' }],
    ])('counts their own record by %s', (_, identity) => {
      expect(earlyLeaveSummary(emp, { [d]: [{ ...early, ...identity }] }, []).earlyCount).toBe(1);
    });

    it('never by name alone: a namesake\'s record stays with the namesake', () => {
      const namesake = { ...early, id: 'uid-999', userId: 'uid-999', employeeId: 'AMB-999', hikvisionId: '99', employeeName: 'Asha Test' };
      expect(earlyLeaveSummary(emp, { [d]: [namesake] }, []).earlyCount).toBe(0);
    });

    it('picks their record out of everybody\'s for that day', () => {
      const other = { ...early, id: 'uid-200', userId: 'uid-200', employeeId: 'AMB-200', employeeName: 'Ravi Test', checkOutTimeMs: at('12:00:00', d) };
      expect(earlyLeaveSummary(emp, { [d]: [other, { ...early, id: 'uid-103', employeeId: 'AMB-103' }] }, []).days[0].minutesEarly).toBe(30);
    });
  });

  describe('approved leave (normalizeLeaveDoc shape)', () => {
    const d = '2026-10-05';
    const days = { [d]: [own(d, '08:30', '13:00')] };
    const leave = (over = {}) => ({ id: 'leave-doc-1', employeeId: 'AMB-103', name: 'Asha Test', type: 'CL', fromDate: d, toDate: d, days: 0.5, totalDays: 0.5, status: 'Approved', ...over });

    it.each([
      ['half day, filed under the business id', leave()],
      ['half day, filed under the auth uid (mobile app)', leave({ employeeId: 'uid-103' })],
      ['raw lower-case status', leave({ status: 'approved' })],
      ['a longer leave covering the date', leave({ fromDate: '2026-10-01', toDate: '2026-10-09', days: 9, totalDays: 9 })],
      ['one-date leave with no end date', leave({ toDate: null })],
    ])('excuses the day: %s', (_, l) => {
      expect(earlyLeaveSummary(emp, days, [l])).toEqual({ earlyCount: 0, totalMinutesEarly: 0, shortDays: 0, totalShortMinutes: 0, days: [] });
    });

    it.each([
      ['still pending', leave({ status: 'Pending_Manager' })],
      ['rejected', leave({ status: 'Rejected' })],
      ['cancelled', leave({ status: 'Cancelled' })],
      ['another day', leave({ fromDate: '2026-10-06', toDate: '2026-10-06' })],
      ['someone else\'s', leave({ employeeId: 'AMB-200', name: 'Ravi Test' })],
      ['a namesake\'s', leave({ employeeId: 'AMB-999' })],
      ['no date on the request', leave({ fromDate: null, toDate: null })],
    ])('does not excuse the day: %s', (_, l) => {
      expect(earlyLeaveSummary(emp, days, [l]).earlyCount).toBe(1);
    });
  });
});
