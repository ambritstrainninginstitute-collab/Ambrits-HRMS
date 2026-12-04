// [white-box][negative][aggressive][characterization] Biometric auto-provisioning creates employee records on its own,
// so a bug here silently adds duplicate or ghost staff. Cloud Function and database writes are mocked; names are invented.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

let nextId = 100;
const callable = vi.fn(async () => ({ data: { employeeId: `AMB-${nextId++}` } }));
vi.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: () => callable }));

import {
  isEmployeeRegistered, detectUnregisteredHardwareEmployees, provisionHardwareEmployee, syncHardwareAttendanceLoop,
} from '../HikvisionAutoProvisioningService';

const roster = [
  { employeeId: 'AMB-001', name: 'Habiba Rahman', hikvisionId: 2 },
  { employeeId: 'AMB-002', name: 'Dr. Imran Ali', hikvisionId: '3' },
];
const punch = (o) => ({ date: '2026-10-06', source: 'Hikvision', ...o });

beforeEach(() => { nextId = 100; callable.mockClear(); vi.useFakeTimers({ toFake: ['setTimeout'] }); });
afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); });

describe('isEmployeeRegistered', () => {
  it.each([
    ['hikvision id, number vs string', { hikvisionId: '2', employeeName: 'Whoever' }],
    ['employee id, case and spaces ignored', { employeeId: ' amb-002 ' }],
    ['name with a title and different punctuation', { employeeName: 'IMRAN  ali' }],
  ])('recognises a punch by %s', (_, p) => expect(isEmployeeRegistered(p, roster)).toBe(true));

  it('does not recognise a genuinely new person', () => {
    expect(isEmployeeRegistered({ employeeName: 'Zainab Qureshi', hikvisionId: '9' }, roster)).toBe(false);
  });
  it('a fuller or shorter version of a registered name (whole words) still counts as the same person', () => {
    expect(isEmployeeRegistered({ employeeName: 'Habiba Rahman Khan' }, roster)).toBe(true);
    expect(isEmployeeRegistered({ employeeName: 'Imran' }, roster)).toBe(true);
    expect(isEmployeeRegistered({ employeeName: 'Hannan' }, [{ name: 'AL Hannan' }])).toBe(true);
  });
  it('[regression] letters inside another name do not hide a new joiner ("Ali" in "Khalid", "Al" in "Alhannan")', () => {
    expect(isEmployeeRegistered({ employeeName: 'Ali' }, [{ name: 'Khalid Noor' }])).toBe(false);
    expect(isEmployeeRegistered({ employeeName: 'Al' }, [{ name: 'Alhannan' }])).toBe(false);
    expect(isEmployeeRegistered({ employeeName: 'Sana Iqbal' }, [{ name: 'Hassana Iqbal' }])).toBe(false);
  });
  it('[regression] a first name that fits two employees identifies neither, so HR is shown the possible new joiner', () => {
    const two = [{ employeeId: 'AMB-010', name: 'Ahmed Khan' }, { employeeId: 'AMB-011', name: 'Ahmed Siddiqui' }];
    expect(isEmployeeRegistered({ employeeName: 'Ahmed' }, two)).toBe(false);
    expect(isEmployeeRegistered({ employeeName: 'Ahmed Khan' }, two)).toBe(true); // an exact name is still exact
    expect(isEmployeeRegistered({ employeeName: 'Ahmed', hikvisionId: '5' }, [{ ...two[0], hikvisionId: 5 }, two[1]])).toBe(true); // or the machine ID
  });
  it.each([[null, roster], [undefined, roster], [{}, null], [{ employeeName: 'X' }, undefined]])('[negative] bad input (%j) is "not registered", never a throw', (p, r) => {
    expect(() => isEmployeeRegistered(p, r)).not.toThrow();
  });
});

describe('detectUnregisteredHardwareEmployees', () => {
  it('returns each new person once, keeps the hardware id, ignores registered / blank / one-letter names', () => {
    const found = detectUnregisteredHardwareEmployees([
      punch({ employeeName: 'Zainab Qureshi', hikvisionId: 9 }),
      punch({ employeeName: 'zainab qureshi', hikvisionId: 9 }), // same person punched again
      punch({ employeeName: 'Habiba Rahman' }),                  // registered
      punch({ employeeName: '   ' }), punch({ employeeName: 'X' }), null,
    ], roster);
    expect(found.map((c) => c.name)).toEqual(['Zainab Qureshi']);
    expect(found[0].hikvisionId).toBe(9);
  });
  it('nothing to do for an empty or invalid feed', () => {
    expect(detectUnregisteredHardwareEmployees([], roster)).toEqual([]);
    expect(detectUnregisteredHardwareEmployees(undefined, roster)).toEqual([]);
    expect(detectUnregisteredHardwareEmployees('nope', roster)).toEqual([]);
  });
  it('[aggressive] 500 punches from 40 new people yields exactly 40 candidates', () => {
    const feed = Array.from({ length: 500 }, (_, i) => punch({ employeeName: `New Person ${i % 40}`, hikvisionId: 100 + (i % 40) }));
    expect(detectUnregisteredHardwareEmployees(feed, roster)).toHaveLength(40);
  });
  it('[unicode] non-latin names are not silently dropped as blank', () => {
    // cleanName() keeps only a-z0-9, so a name with no latin letters cleans to '' and falls back to the hardware id as its key
    const found = detectUnregisteredHardwareEmployees([punch({ employeeName: 'محمد', hikvisionId: 77 })], roster);
    expect(found).toHaveLength(1);
  });
});

describe('provisionHardwareEmployee', () => {
  const candidate = { name: '  Zainab Qureshi ', hikvisionId: 9, punchSource: 'Hikvision', date: '2026-10-06', dedupKey: 'zainabqureshi' };

  it('creates a flagged, incomplete record through the supplied writer only, with no invented salary', async () => {
    const add = vi.fn(async (e) => e);
    const e = await provisionHardwareEmployee(candidate, roster, add);
    expect(add).toHaveBeenCalledTimes(1);
    expect(e).toMatchObject({ employeeId: 'AMB-100', name: 'Zainab Qureshi', isHardwareDiscovered: true, profileComplete: false, baseSalary: 0, status: 'Active' });
  });
  it('[aggressive] concurrent calls for the same person create ONE record', async () => {
    const add = vi.fn(async (e) => e);
    const [a, b, c] = await Promise.all([1, 2, 3].map(() => provisionHardwareEmployee({ ...candidate, dedupKey: 'dup-key' }, roster, add)));
    expect(add).toHaveBeenCalledTimes(1);
    expect([a, b, c].filter(Boolean)).toHaveLength(1);
    expect(callable).toHaveBeenCalledTimes(1); // and only one id was allocated
  });
  it('the guard releases after 10s, so a later legitimate retry is allowed', async () => {
    const add = vi.fn(async (e) => e);
    await provisionHardwareEmployee({ ...candidate, dedupKey: 'retry-key' }, roster, add);
    expect(await provisionHardwareEmployee({ ...candidate, dedupKey: 'retry-key' }, roster, add)).toBeNull();
    vi.advanceTimersByTime(10001);
    expect(await provisionHardwareEmployee({ ...candidate, dedupKey: 'retry-key' }, roster, add)).not.toBeNull();
  });
  it('[negative] no candidate or no name does nothing', async () => {
    const add = vi.fn();
    expect(await provisionHardwareEmployee(null, roster, add)).toBeNull();
    expect(await provisionHardwareEmployee({ name: '' }, roster, add)).toBeNull();
    expect(add).not.toHaveBeenCalled();
  });
  it('[negative] if the id allocation fails nothing is written, and the error is raised to the caller', async () => {
    callable.mockRejectedValueOnce(new Error('functions/unavailable'));
    const add = vi.fn();
    await expect(provisionHardwareEmployee({ ...candidate, dedupKey: 'fail-key' }, roster, add)).rejects.toThrow('unavailable');
    expect(add).not.toHaveBeenCalled();
  });
});

describe('syncHardwareAttendanceLoop', () => {
  it('provisions every new person once, reports each, and never touches registered staff', async () => {
    const add = vi.fn(async (e) => e); const seen = vi.fn();
    const out = await syncHardwareAttendanceLoop([
      punch({ employeeName: 'Zainab Qureshi', hikvisionId: 9 }), punch({ employeeName: 'Omar Farooq', hikvisionId: 10 }), punch({ employeeName: 'Habiba Rahman' }),
    ], roster, add, seen);
    expect(out.map((e) => e.name)).toEqual(['Zainab Qureshi', 'Omar Farooq']);
    expect(add).toHaveBeenCalledTimes(2);
    expect(seen).toHaveBeenCalledTimes(2);
    expect(new Set(out.map((e) => e.employeeId)).size).toBe(2); // distinct ids
  });
  it('[negative] one failure does not stop the others', async () => {
    callable.mockRejectedValueOnce(new Error('boom'));
    const add = vi.fn(async (e) => e);
    const out = await syncHardwareAttendanceLoop([punch({ employeeName: 'Aaa Bbb', hikvisionId: 31 }), punch({ employeeName: 'Ccc Ddd', hikvisionId: 32 })], roster, add);
    expect(out.map((e) => e.name)).toEqual(['Ccc Ddd']);
  });
  it('a second pass over the same feed (the effect re-runs on every change) creates nothing new once the roster has them', async () => {
    const add = vi.fn(async (e) => e);
    const feed = [punch({ employeeName: 'Zainab Qureshi', hikvisionId: 9 })];
    const first = await syncHardwareAttendanceLoop(feed, roster, add);
    const second = await syncHardwareAttendanceLoop(feed, [...roster, ...first], add);
    expect([first.length, second.length]).toEqual([1, 0]);
  });
});

describe('[regression] Humaira re-created as AMB-009..014', () => {
  it('a row with only a name (no machine id, no login id) never creates a joiner', () => {
    expect(detectUnregisteredHardwareEmployees([punch({ employeeName: 'Humaira Khanam Anjum' })], [])).toEqual([]);
    expect(detectUnregisteredHardwareEmployees([punch({ employeeName: 'Humaira Khanam Anjum', hikvisionId: '  ' })], [])).toEqual([]);
    expect(detectUnregisteredHardwareEmployees([punch({ employeeName: 'Zainab Qureshi', hikvisionId: 9 })], [])).toHaveLength(1);
  });

  it('the database already has the person (screen list still loading): no id used, nobody created', async () => {
    const add = vi.fn();
    const isKnown = vi.fn(async () => true);
    const out = await syncHardwareAttendanceLoop([punch({ employeeName: 'Humaira Khanam Anjum', hikvisionId: '7' })], [], add, undefined, isKnown);
    expect(out).toEqual([]);
    expect(isKnown).toHaveBeenCalledTimes(1);
    expect(callable).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it('the database check fails: nobody is created (better a missed joiner than a duplicate)', async () => {
    const add = vi.fn();
    const out = await syncHardwareAttendanceLoop([punch({ employeeName: 'New Person', hikvisionId: '8' })], [], add, undefined, async () => { throw new Error('offline'); });
    expect(out).toEqual([]);
    expect(add).not.toHaveBeenCalled();
  });

  it('a genuinely new machine person is still created', async () => {
    const add = vi.fn(async (e) => e);
    const out = await syncHardwareAttendanceLoop([punch({ employeeName: 'Brand New', hikvisionId: '11' })], [], add, undefined, async () => false);
    expect(out).toHaveLength(1);
    expect(add).toHaveBeenCalledTimes(1);
  });
});
