// [durability][stress][regression] How many database reads does a long attendance range cost as months pile up?
// The clock is moved forward (3.5 months, then 12). Reads are counted, not timed, so the result is deterministic.
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('../../config/firebase', () => ({ firestore: 'MOCK_FIRESTORE' }));
const mockGetDocs = vi.fn();
vi.mock('firebase/firestore', () => ({
  updateDoc: vi.fn(), setDoc: vi.fn(), getDoc: vi.fn(), onSnapshot: vi.fn(), serverTimestamp: vi.fn(),
  doc: (db, ...p) => ({ path: p.join('/') }),
  collection: (db, ...p) => ({ path: p.join('/') }),
  collectionGroup: (db, name) => ({ groupName: name }),
  query: (...a) => a, where: (...a) => a, orderBy: (...a) => a, limit: (...a) => a,
  getDocs: (...a) => mockGetDocs(...a),
}));
vi.mock('../../config/constants', () => ({
  COLLECTIONS: { ATTENDANCE: 'attendance' },
  WORK_STATUS: { OFFLINE: 'offline', WORKING: 'working' },
  ATTENDANCE_STATUS: { PRESENT: 'present', LATE: 'late' },
}));

import AttendanceService from '../AttendanceService';

const snap = (n) => ({ docs: Array.from({ length: n }, (_, i) => ({ id: `u${i}`, data: () => ({ status: 'present' }) })) });
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000) + 1;
const FLOOR = '2026-07-27'; // the service ignores anything before go-live

beforeEach(() => {
  vi.clearAllMocks();
  AttendanceService._dateRecordsCache?.clear();
  AttendanceService._todayRecordsCache = {};
  try { localStorage.clear(); } catch (_) {}
  vi.useFakeTimers({ toFake: ['Date'] }); // only the clock; promises must still resolve
});
afterEach(() => vi.useRealTimers());

describe('getRecordsInRange read cost over time', () => {
  it('3.5 months in: first load = one read per past day, future days are never read', async () => {
    vi.setSystemTime(new Date(2027, 0, 20, 10, 0, 0));
    mockGetDocs.mockResolvedValue(snap(1));
    const map = await AttendanceService.getRecordsInRange(FLOOR, '2027-02-28');
    expect(mockGetDocs).toHaveBeenCalledTimes(daysBetween(FLOOR, '2027-01-20')); // 178
    expect(map['2027-02-01']).toEqual([]);
  });

  it('a repeat load re-reads only the last 7 days and today, not the whole history', async () => {
    vi.setSystemTime(new Date(2027, 0, 20, 10, 0, 0));
    mockGetDocs.mockResolvedValue(snap(1));
    await AttendanceService.getRecordsInRange(FLOOR, '2027-01-20');
    mockGetDocs.mockClear();
    await AttendanceService.getRecordsInRange(FLOOR, '2027-01-20');
    expect(mockGetDocs).toHaveBeenCalledTimes(8);
  });

  it('days with no records (Sundays, holidays) are not re-read on every visit either', async () => {
    vi.setSystemTime(new Date(2027, 0, 20, 10, 0, 0));
    mockGetDocs.mockResolvedValue(snap(0)); // every day empty
    await AttendanceService.getRecordsInRange(FLOOR, '2027-01-20');
    mockGetDocs.mockClear();
    await AttendanceService.getRecordsInRange(FLOOR, '2027-01-20');
    expect(mockGetDocs).toHaveBeenCalledTimes(8);
  });

  it('...but a known-empty day is re-checked after 15 minutes, so a backfilled record still shows up', async () => {
    vi.setSystemTime(new Date(2027, 0, 20, 10, 0, 0));
    mockGetDocs.mockResolvedValue(snap(0));
    await AttendanceService.getRecordsInRange(FLOOR, '2027-01-20');
    vi.setSystemTime(new Date(2027, 0, 20, 10, 16, 0));
    mockGetDocs.mockClear();
    await AttendanceService.getRecordsInRange(FLOOR, '2027-01-20');
    expect(mockGetDocs.mock.calls.length).toBeGreaterThan(100);
  });

  it('12 months in (369 days): the first load is linear in days, a repeat load is still constant', async () => {
    vi.setSystemTime(new Date(2027, 6, 30, 10, 0, 0));
    mockGetDocs.mockResolvedValue(snap(1));
    await AttendanceService.getRecordsInRange(FLOOR, '2027-07-30');
    expect(mockGetDocs).toHaveBeenCalledTimes(daysBetween(FLOOR, '2027-07-30'));
    mockGetDocs.mockClear();
    await AttendanceService.getRecordsInRange(FLOOR, '2027-07-30');
    expect(mockGetDocs).toHaveBeenCalledTimes(8);
  });

  it('[negative] a range that starts before go-live is clamped, and one read failing does not lose the others', async () => {
    vi.setSystemTime(new Date(2026, 7, 5, 10, 0, 0)); // 5 Aug 2026
    mockGetDocs.mockImplementation(async (ref) => {
      if (ref.path.includes('2026-08-01')) throw new Error('permission-denied');
      return snap(1);
    });
    const map = await AttendanceService.getRecordsInRange('2025-01-01', '2026-08-05');
    expect(mockGetDocs).toHaveBeenCalledTimes(daysBetween(FLOOR, '2026-08-05')); // nothing before 27 Jul
    expect(map['2026-08-02']).toHaveLength(1);
    expect(map['2026-08-01']).toBeUndefined(); // the failed day is simply absent
  });
});
