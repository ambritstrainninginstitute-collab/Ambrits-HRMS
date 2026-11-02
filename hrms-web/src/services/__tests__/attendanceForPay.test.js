// Attendance that decides money must be fresh, and a failed read must never look like an absent day.
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('../../config/firebase', () => ({ firestore: 'MOCK_FIRESTORE' }));
const server = vi.fn();
const mockGetDoc = vi.fn();
vi.mock('firebase/firestore', () => ({
  updateDoc: vi.fn().mockResolvedValue(), setDoc: vi.fn().mockResolvedValue(), addDoc: vi.fn().mockResolvedValue(),
  getDoc: (...a) => mockGetDoc(...a), onSnapshot: vi.fn(), serverTimestamp: vi.fn(),
  doc: (db, ...p) => ({ path: p.join('/') }),
  collection: (db, ...p) => ({ path: p.join('/') }),
  collectionGroup: (db, name) => ({ groupName: name }),
  query: (...a) => a, where: (...a) => a, orderBy: (...a) => a, limit: (...a) => a,
  getDocs: vi.fn(),
  getDocsFromServer: (...a) => server(...a),
  getDocFromServer: async () => ({ exists: () => false }), // stamps doc absent: nothing is reused, as these tests expect
  or: (...a) => a,
}));
vi.mock('../../config/constants', () => ({
  COLLECTIONS: { ATTENDANCE: 'attendance', USERS: 'users' },
  WORK_STATUS: { OFFLINE: 'offline', WORKING: 'working', CHECKED_OUT: 'checked_out' },
  ATTENDANCE_STATUS: { PRESENT: 'present', LATE: 'late' },
}));

import AttendanceService from '../AttendanceService';

const snap = (...ids) => ({ docs: ids.map((id) => ({ id, data: () => ({ status: 'present' }) })) });
const pathOf = (call) => call[0].path;

beforeEach(() => {
  vi.clearAllMocks();
  AttendanceService._dateRecordsCache?.clear();
  AttendanceService._freshReads?.clear();
  AttendanceService._todayRecordsCache = {};
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 31, 10, 0, 0));
});
afterEach(() => vi.useRealTimers());

describe('getRecordsForPay', () => {
  it('reads the server, not a copy another device could have made stale', async () => {
    localStorage.setItem('ambrits_att_2026-09-14', JSON.stringify([{ id: 'stale', status: 'absent' }]));
    server.mockResolvedValue(snap('fresh'));
    const map = await AttendanceService.getRecordsForPay('2026-09-14', '2026-09-14');
    expect(map['2026-09-14'].map((r) => r.id)).toEqual(['fresh']);
    expect(map['2026-09-14'][0].date).toBe('2026-09-14');
  });

  it('a failed read rejects: it must never look like an empty, absent day', async () => {
    server.mockRejectedValueOnce(new Error('offline'));
    await expect(AttendanceService.getRecordsForPay('2026-09-14', '2026-09-14')).rejects.toThrow('offline');
  });

  it('a day with no punches is a real empty day', async () => {
    server.mockResolvedValue(snap());
    expect((await AttendanceService.getRecordsForPay('2026-09-14', '2026-09-14'))['2026-09-14']).toEqual([]);
  });

  it('never asks for a future day', async () => {
    server.mockResolvedValue(snap('a'));
    const map = await AttendanceService.getRecordsForPay('2026-10-31', '2026-11-02');
    expect(server).toHaveBeenCalledTimes(1);
    expect(map['2026-11-01']).toEqual([]);
  });

  it('repeat reads inside 5 minutes cost nothing; after that it reads again', async () => {
    server.mockResolvedValue(snap('a'));
    await AttendanceService.getRecordsForPay('2026-09-14', '2026-09-15');
    await AttendanceService.getRecordsForPay('2026-09-14', '2026-09-15');
    expect(server).toHaveBeenCalledTimes(2);
    vi.setSystemTime(new Date(2026, 9, 31, 10, 5, 1));
    await AttendanceService.getRecordsForPay('2026-09-14', '2026-09-15');
    expect(server).toHaveBeenCalledTimes(4);
  });

  it('a correction on this device shows at once: only that day is read again', async () => {
    server.mockResolvedValue(snap('a'));
    await AttendanceService.getRecordsForPay('2026-09-14', '2026-09-15');
    AttendanceService.invalidateDate('2026-09-14');
    server.mockClear();
    await AttendanceService.getRecordsForPay('2026-09-14', '2026-09-15');
    expect(server).toHaveBeenCalledTimes(1);
    expect(pathOf(server.mock.calls[0])).toContain('2026-09-14');
  });
});

describe('correcting a day drops every cached copy of it', () => {
  const seedCaches = () => {
    localStorage.setItem('ambrits_att_2026-09-14', JSON.stringify([{ id: 'old' }]));
    AttendanceService._dateRecordsCache.set('2026-09-14', { records: [{ id: 'old' }], fetchedAt: Date.now() });
  };
  const gone = () => {
    expect(localStorage.getItem('ambrits_att_2026-09-14')).toBeNull();
    expect(AttendanceService._dateRecordsCache.has('2026-09-14')).toBe(false);
  };

  it('HR adds attendance for an absent day', async () => {
    seedCaches();
    mockGetDoc.mockResolvedValue({ exists: () => false, data: () => ({}) });
    await AttendanceService.updateAttendanceTimeByAdmin({ dateKey: '2026-09-14', checkInTimeStr: '2026-09-14T09:00:00', checkOutTimeStr: '2026-09-14T18:00:00', status: 'present', employee: { uid: 'u1', name: 'A', employeeId: 'AMB-1' } });
    gone();
  });

  it('HR corrects a check-out time', async () => {
    seedCaches();
    mockGetDoc.mockResolvedValue({ exists: () => true, data: () => ({ checkInTime: '2026-09-14T09:00:00', status: 'present' }), ref: {} });
    await AttendanceService.correctCheckoutTime('2026-09-14', 'u1', '18:00');
    gone();
  });
});
