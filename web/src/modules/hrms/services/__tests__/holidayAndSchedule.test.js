// [white-box][boundary][negative][data-mapping] Holiday list and per-day schedule resolution.
// Synthetic fixtures only; localStorage is jsdom's, Firestore is mocked, nothing real is read or written.
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../../config/firebase', () => ({ firestore: 'MOCK_FIRESTORE' }));
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => ({})),
  getDoc: vi.fn(() => Promise.resolve({ exists: () => false, data: () => ({}) })),
  setDoc: vi.fn(() => Promise.resolve()),
  onSnapshot: vi.fn(() => () => {}),
}));

import { setDoc } from 'firebase/firestore';
import {
  normalizeDateKey, getDynamicHolidays, addDynamicHoliday, deleteDynamicHoliday,
  isDynamicHoliday, getDynamicHolidayDetails, clearAllHolidays,
} from '../HrmsHolidayService';
import SettingsService from '../../../../services/SettingsService';

const KEY = 'ambrits_hrms_holidays';
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.clearAllMocks(); });

describe('normalizeDateKey', () => {
  it.each([
    ['plain key', '2026-10-06', '2026-10-06'],
    ['local Date', new Date(2026, 9, 6, 23, 30), '2026-10-06'],            // local components, not UTC
    ['Firestore-like timestamp', { toDate: () => new Date(2026, 9, 6) }, '2026-10-06'],
    ['a long format string', 'October 6, 2026', '2026-10-06'],
  ])('%s', (_, input, expected) => expect(normalizeDateKey(input)).toBe(expected));
  it.each([[null], [undefined], [''], [NaN], [{}], [new Date('nope')]])('returns empty for %s', (bad) => expect(normalizeDateKey(bad)).toBe(''));
});

describe('holiday list: add / replace / delete / lookup', () => {
  it('adds, keeps the list sorted by date, and syncs the cloud copy', () => {
    addDynamicHoliday({ date: '2026-12-25', name: 'Christmas' });
    addDynamicHoliday({ date: '2026-10-02', name: 'Gandhi Jayanti' });
    expect(getDynamicHolidays().map((h) => h.date)).toEqual(['2026-10-02', '2026-12-25']);
    expect(setDoc).toHaveBeenCalledTimes(2);
  });
  it('a second holiday on the same date replaces the first instead of duplicating it', () => {
    addDynamicHoliday({ date: '2026-10-02', name: 'A' });
    addDynamicHoliday({ date: '2026-10-02', name: 'B' });
    expect(getDynamicHolidays()).toHaveLength(1);
    expect(getDynamicHolidays()[0].name).toBe('B');
  });
  it('[negative] rejects a missing date or a blank name and writes nothing', () => {
    expect(addDynamicHoliday({ date: '', name: 'X' })).toBeNull();
    expect(addDynamicHoliday({ date: '2026-10-02', name: '   ' })).toBeNull();
    expect(getDynamicHolidays()).toEqual([]);
    expect(setDoc).not.toHaveBeenCalled();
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
