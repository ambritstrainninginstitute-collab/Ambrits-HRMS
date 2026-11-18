// [white-box][boundary][negative][data-mapping] Holiday list and per-day schedule resolution.
// Synthetic fixtures only; localStorage is jsdom's, Firestore is mocked, nothing real is read or written.
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../../config/firebase', () => ({ firestore: 'MOCK_FIRESTORE' }));
// A tiny in-memory "cloud" holidays document, so the transaction the service runs can be observed
const cloud = { list: undefined };
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => ({})),
  getDoc: vi.fn(() => Promise.resolve({ exists: () => false, data: () => ({}) })),
  runTransaction: vi.fn(async (_fs, fn) => fn({
    get: async () => ({ exists: () => cloud.list !== undefined, data: () => ({ list: cloud.list }) }),
    set: (_ref, data) => { cloud.list = data.list; },
  })),
  onSnapshot: vi.fn(() => () => {}),
}));

import { runTransaction } from 'firebase/firestore';
import {
  normalizeDateKey, getDynamicHolidays, addDynamicHoliday, deleteDynamicHoliday,
  isDynamicHoliday, getDynamicHolidayDetails, clearAllHolidays,
} from '../HrmsHolidayService';
import SettingsService from '../../../../services/SettingsService';

const KEY = 'ambrits_hrms_holidays';
// let any cloud write from the previous test finish before clearing, or it lands in the next test's storage
beforeEach(async () => { await new Promise((r) => setTimeout(r, 0)); localStorage.clear(); sessionStorage.clear(); cloud.list = undefined; vi.clearAllMocks(); });

describe('normalizeDateKey', () => {
  it.each([
    ['plain key', '2026-10-06', '2026-10-06'],
    ['local Date', new Date(2026, 9, 6, 23, 30), '2026-10-06'],            // local components, not UTC
    ['Firestore-like timestamp', { toDate: () => new Date(2026, 9, 6) }, '2026-10-06'],
    ['a long format string', 'October 6, 2026', '2026-10-06'],
    ['[regression] UTC timestamp late on 1 Oct is 2 Oct in India, not cut to 10-01', '2026-10-01T20:00:00.000Z', '2026-10-02'],
    ['a timestamp without a zone', '2026-10-06T09:30:00', '2026-10-06'],
  ])('%s', (_, input, expected) => expect(normalizeDateKey(input)).toBe(expected));
  it.each([[null], [undefined], [''], [NaN], [{}], [new Date('nope')]])('returns empty for %s', (bad) => expect(normalizeDateKey(bad)).toBe(''));
});

describe('holiday list: add / replace / delete / lookup', () => {
  it('adds, keeps the list sorted by date, and syncs the cloud copy', () => {
    addDynamicHoliday({ date: '2026-12-25', name: 'Christmas' });
    addDynamicHoliday({ date: '2026-10-02', name: 'Gandhi Jayanti' });
    expect(getDynamicHolidays().map((h) => h.date)).toEqual(['2026-10-02', '2026-12-25']);
    expect(runTransaction).toHaveBeenCalledTimes(2);
  });
  it('a second holiday on the same date replaces the first instead of duplicating it', () => {
    addDynamicHoliday({ date: '2026-10-02', name: 'A' });
    addDynamicHoliday({ date: '2026-10-02', name: 'B' });
    expect(getDynamicHolidays()).toHaveLength(1);
    expect(getDynamicHolidays()[0].name).toBe('B');
  });
  it('tells the caller whether the cloud took it: true once saved, false when the write fails (local copy only)', async () => {
    expect(await addDynamicHoliday({ date: '2026-12-25', name: 'Christmas' }).saved).toBe(true);
    expect(cloud.list.map((h) => h.name)).toEqual(['Christmas']);
    runTransaction.mockRejectedValueOnce(new Error('offline'));
    expect(await addDynamicHoliday({ date: '2026-10-02', name: 'Gandhi Jayanti' }).saved).toBe(false);
  });
  it('[negative] rejects a missing date or a blank name and writes nothing', () => {
    expect(addDynamicHoliday({ date: '', name: 'X' })).toBeNull();
    expect(addDynamicHoliday({ date: '2026-10-02', name: '   ' })).toBeNull();
    expect(getDynamicHolidays()).toEqual([]);
    expect(runTransaction).not.toHaveBeenCalled();
  });
  it('deletes by id or by date, and ignores one that does not exist', () => {
    const h = addDynamicHoliday({ date: '2026-10-02', name: 'A' });
    addDynamicHoliday({ date: '2026-11-01', name: 'B' });
    expect(deleteDynamicHoliday(h.id).map((x) => x.date)).toEqual(['2026-11-01']);
    expect(deleteDynamicHoliday('2026-11-01')).toEqual([]);
    expect(deleteDynamicHoliday('2099-01-01')).toEqual([]);
  });
  it('lookup works for a Date, a key, and a year-boundary day', () => {
    addDynamicHoliday({ date: '2026-12-31', name: 'Year end' });
    expect(isDynamicHoliday(new Date(2026, 11, 31, 9))).toBe(true);
    expect(isDynamicHoliday('2027-01-01')).toBe(false);
    expect(getDynamicHolidayDetails('2026-12-31').name).toBe('Year end');
    expect(getDynamicHolidayDetails('')).toBeNull();
  });
  it('[negative] corrupted stored JSON degrades to "no holidays" instead of throwing', () => {
    localStorage.setItem(KEY, '{not json');
    expect(() => getDynamicHolidays()).not.toThrow();
    expect(getDynamicHolidays()).toEqual([]);
  });
  it('clear empties the list', () => { addDynamicHoliday({ date: '2026-10-02', name: 'A' }); expect(clearAllHolidays()).toEqual([]); expect(getDynamicHolidays()).toEqual([]); });
});

describe('[regression] two admins editing the holiday list at once', () => {
  const tick = () => new Promise((r) => setTimeout(r, 0));
  it('an add made from a stale page does not erase a holiday another admin saved meanwhile', async () => {
    // the cloud already holds a holiday this browser has never seen (another admin added it)
    cloud.list = [{ id: 'other', date: '2026-11-01', name: "Other admin's holiday" }];
    addDynamicHoliday({ date: '2026-12-25', name: 'Christmas' }); // this browser's list is empty/stale
    await tick();
    expect(cloud.list.map((h) => h.date)).toEqual(['2026-11-01', '2026-12-25']);
    expect(getDynamicHolidays().map((h) => h.date)).toEqual(['2026-11-01', '2026-12-25']); // and this browser now sees both
  });
  it('a delete removes only that holiday from the cloud list', async () => {
    cloud.list = [{ id: 'a', date: '2026-11-01', name: 'A' }, { id: 'b', date: '2026-12-25', name: 'B' }];
    deleteDynamicHoliday('a');
    await tick();
    expect(cloud.list.map((h) => h.id)).toEqual(['b']);
  });
  it('the first ever save keeps holidays that existed only in this browser', async () => {
    localStorage.setItem(KEY, JSON.stringify([{ id: 'l', date: '2026-10-20', name: 'Local only' }]));
    addDynamicHoliday({ date: '2026-12-25', name: 'Christmas' });
    await tick();
    expect(cloud.list.map((h) => h.date)).toEqual(['2026-10-20', '2026-12-25']);
  });
  it('clear and template loads still overwrite the whole list (that is their purpose)', async () => {
    cloud.list = [{ id: 'a', date: '2026-11-01', name: 'A' }];
    clearAllHolidays();
    await tick();
    expect(cloud.list).toEqual([]);
  });
});

describe('SettingsService.getSettingsForUser: the per-day schedule an employee is held to', () => {
  const TUE = new Date(2026, 9, 6, 10, 0); // not a holiday unless a test makes it one
  const SUN = new Date(2026, 9, 4, 10, 0);
  const day = (sh, sm, eh, em) => ({ isOff: false, startHour: sh, startMinute: sm, endHour: eh, endMinute: em });

  it('with no schedule: office defaults (09:00, 15m grace), Sunday off', () => {
    const t = SettingsService.getSettingsForUser({ name: 'Nobody Special' }, TUE);
    expect([t.startHour, t.lateGraceMinutes, t.isOff]).toEqual([9, 15, false]);
    expect(SettingsService.getSettingsForUser({ name: 'Nobody Special' }, SUN).isOff).toBe(true);
  });
  it('a holiday turns the day off for everyone, with its name', () => {
    localStorage.setItem(KEY, JSON.stringify([{ id: 'h', date: '2026-10-06', name: 'Test holiday' }]));
    const s = SettingsService.getSettingsForUser({ name: 'Nobody Special', workSchedule: { useCustomSchedule: true, startHour: 7, endHour: 16 } }, TUE);
    expect([s.isOff, s.isHoliday, s.holidayName]).toEqual([true, true, 'Test holiday']);
  });
  it('a custom weekly day wins over the flat hours; an explicit day off stays off', () => {
    const emp = { name: 'X', workSchedule: { useCustomSchedule: true, startHour: 9, endHour: 18, lateGraceMinutes: 7, weeklySchedule: { tuesday: day(7, 30, 16, 0), saturday: { isOff: true } } } };
    const t = SettingsService.getSettingsForUser(emp, TUE);
    expect([t.startHour, t.startMinute, t.endHour, t.lateGraceMinutes, t.isOff]).toEqual([7, 30, 16, 7, false]);
    expect(SettingsService.getSettingsForUser(emp, new Date(2026, 9, 10)).isOff).toBe(true); // Saturday
  });
  it('a weekday missing from the weekly schedule falls back to the flat hours', () => {
    const emp = { name: 'X', workSchedule: { useCustomSchedule: true, startHour: 8, startMinute: 15, endHour: 17, lateGraceMinutes: 5, weeklySchedule: { monday: day(6, 0, 14, 0) } } };
    const t = SettingsService.getSettingsForUser(emp, TUE);
    expect([t.startHour, t.startMinute, t.lateGraceMinutes]).toEqual([8, 15, 5]);
  });
  it('a schedule change applies from its effective date; earlier dates use the history entry', () => {
    const emp = { name: 'X', workSchedule: {
      useCustomSchedule: true, startHour: 9, endHour: 18, lateGraceMinutes: 5, effectiveFrom: '2026-10-01T00:00:00',
      scheduleHistory: [{ effectiveFrom: '2026-08-01T00:00:00', effectiveUntil: '2026-10-01T00:00:00', lateGraceMinutes: 20, startHour: 8, endHour: 17 }],
    } };
    expect(SettingsService.getSettingsForUser(emp, TUE).lateGraceMinutes).toBe(5);                    // after the change
    expect(SettingsService.getSettingsForUser(emp, new Date(2026, 8, 15, 10)).lateGraceMinutes).toBe(20); // inside the old window
    expect(SettingsService.getSettingsForUser(emp, new Date(2026, 6, 1, 10)).lateGraceMinutes).toBe(15);  // before any schedule: office default
  });
  it('the day before and the day of a schedule change are held to different rules', () => {
    const emp = { name: 'X', workSchedule: { useCustomSchedule: true, startHour: 9, endHour: 18, lateGraceMinutes: 5, effectiveFrom: '2026-10-06T00:00:00',
      scheduleHistory: [{ effectiveFrom: '2026-08-01T00:00:00', effectiveUntil: '2026-10-06T00:00:00', lateGraceMinutes: 20, startHour: 8, endHour: 17 }] } };
    expect(SettingsService.getSettingsForUser(emp, new Date(2026, 9, 5, 12)).lateGraceMinutes).toBe(20);
    expect(SettingsService.getSettingsForUser(emp, new Date(2026, 9, 6, 0, 0, 1)).lateGraceMinutes).toBe(5);
  });
});

describe('holiday for chosen employees only', () => {
  it('is a day off for them and a working day for everyone else', () => {
    addDynamicHoliday({ date: '2026-12-24', name: 'Team outing', employeeIds: ['E1'] });
    expect(isDynamicHoliday('2026-12-24', 'E1')).toBe(true);
    expect(isDynamicHoliday('2026-12-24', 'E2')).toBe(false);
    expect(isDynamicHoliday('2026-12-24')).toBe(false); // company-wide question
    addDynamicHoliday({ date: '2026-12-25', name: 'Christmas', employeeIds: [] });
    expect(isDynamicHoliday('2026-12-25', 'E2')).toBe(true);
  });
});

describe('R9 custom holiday coexists with a company holiday', () => {
  it('same date: company + custom both kept; same date + same people replaces', () => {
    addDynamicHoliday({ date: '2026-12-01', name: 'Company day' });
    addDynamicHoliday({ date: '2026-12-01', name: 'Asha festival', employeeIds: ['E1'] });
    expect(getDynamicHolidays().filter((h) => h.date === '2026-12-01')).toHaveLength(2);
    expect(getDynamicHolidayDetails('2026-12-01', 'E1')).toBeTruthy();
    expect(getDynamicHolidayDetails('2026-12-01', 'E2').name).toBe('Company day');
    addDynamicHoliday({ date: '2026-12-01', name: 'Renamed', employeeIds: ['E1'] });
    expect(getDynamicHolidays().filter((h) => h.date === '2026-12-01')).toHaveLength(2);
  });
  it('custom-only holiday is a day off for that person only', () => {
    addDynamicHoliday({ date: '2026-12-05', name: 'Personal', employeeIds: ['E1'] });
    expect(isDynamicHoliday('2026-12-05', 'E1')).toBe(true);
    expect(isDynamicHoliday('2026-12-05', 'E2')).toBe(false);
  });
});

describe('R9 payroll/attendance: custom holiday is a non-working day for that employee only', () => {
  it('isEmployeeWorkingOnDate', () => {
    addDynamicHoliday({ date: '2026-12-09', name: 'Personal', employeeIds: ['E1'] }); // a Wednesday
    expect(SettingsService.isEmployeeWorkingOnDate({ employeeId: 'E1' }, new Date(2026, 11, 9))).toBe(false);
    expect(SettingsService.isEmployeeWorkingOnDate({ employeeId: 'E2' }, new Date(2026, 11, 9))).toBe(true);
  });
});
