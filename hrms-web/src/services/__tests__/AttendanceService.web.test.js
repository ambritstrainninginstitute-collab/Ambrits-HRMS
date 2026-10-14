import { vi, describe, it, expect, beforeEach } from 'vitest';
import AttendanceService from '../AttendanceService';
import { getTodayKey, computeWorkBreak } from '../AttendanceService';

vi.mock('../../config/firebase', () => ({
  firestore: 'MOCK_FIRESTORE',
}));

const mockUpdateDoc = vi.fn();
const mockDoc = vi.fn((db, ...paths) => ({ path: paths.join('/') }));
const mockGetDocs = vi.fn();
const mockGetDoc = vi.fn();
const mockOnSnapshot = vi.fn();
const mockQuery = vi.fn((qRef, ...clauses) => ({ qRef, clauses }));
const mockCollection = vi.fn((db, ...paths) => ({ path: paths.join('/') }));
const mockCollectionGroup = vi.fn((db, name) => ({ groupName: name }));
const mockWhere = vi.fn((field, op, val) => ({ field, op, val }));
const mockOrderBy = vi.fn((field, dir) => ({ field, dir }));
const mockLimit = vi.fn((count) => ({ limit: count }));
const mockServerTimestamp = vi.fn(() => 'MOCK_SERVER_TIMESTAMP');

vi.mock('firebase/firestore', () => ({
  updateDoc: (...args) => mockUpdateDoc(...args),
  doc: (...args) => mockDoc(...args),
  getDocs: (...args) => mockGetDocs(...args),
  getDoc: (...args) => mockGetDoc(...args),
  onSnapshot: (...args) => mockOnSnapshot(...args),
  query: (...args) => mockQuery(...args),
  collection: (...args) => mockCollection(...args),
  collectionGroup: (...args) => mockCollectionGroup(...args),
  where: (...args) => mockWhere(...args),
  orderBy: (...args) => mockOrderBy(...args),
  limit: (...args) => mockLimit(...args),
  serverTimestamp: (...args) => mockServerTimestamp(...args),
}));

vi.mock('../../config/constants', () => ({
  COLLECTIONS: {
    ATTENDANCE: 'attendance',
  },
  WORK_STATUS: {
    OFFLINE: 'offline',
    WORKING: 'working',
  },
  ATTENDANCE_STATUS: {
    PRESENT: 'present',
    LATE: 'late',
  },
}));

describe('Web AttendanceService Path Mismatches', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // AttendanceService is a singleton with an internal record cache; without
    // resetting it, a cached date from an earlier test short-circuits the
    // Firestore call the next test is asserting on.
    AttendanceService._dateRecordsCache?.clear();
    AttendanceService._todayRecordsCache = {};
    try { localStorage.clear(); } catch (_) {}
  });

  describe('checkOut', () => {
    it('should update record at /attendance/{dateKey}/records/{record.id}', async () => {
      const mockRecord = {
        id: 'rec123',
        date: '2026-06-21',
        checkInTimeMs: Date.now() - 3600000,
      };
      
      vi.spyOn(AttendanceService, 'getTodayRecord').mockResolvedValue(mockRecord);
      mockUpdateDoc.mockResolvedValue(true);

      await AttendanceService.checkOut('user123');

      // The doc ref path should be: "attendance/2026-06-21/records/rec123"
      expect(mockDoc).toHaveBeenCalledWith(
        'MOCK_FIRESTORE',
        'attendance',
        '2026-06-21',
        'records',
        'rec123'
      );
      expect(mockUpdateDoc).toHaveBeenCalled();
    });
  });

  describe('updateWorkStatus', () => {
    it('should update record at /attendance/{dateKey}/records/{attendanceId}', async () => {
      mockUpdateDoc.mockResolvedValue(true);
      const todayKey = getTodayKey();

      await AttendanceService.updateWorkStatus('rec123', 'on_break');

      // If no dateKey passed, it should default to todayKey
      expect(mockDoc).toHaveBeenCalledWith(
        'MOCK_FIRESTORE',
        'attendance',
        todayKey,
        'records',
        'rec123'
      );
      expect(mockUpdateDoc).toHaveBeenCalled();
    });

    it('should update record at /attendance/{dateKey}/records/{attendanceId} with custom dateKey', async () => {
      mockUpdateDoc.mockResolvedValue(true);

      await AttendanceService.updateWorkStatus('rec123', 'on_break', '2026-06-20');

      expect(mockDoc).toHaveBeenCalledWith(
        'MOCK_FIRESTORE',
        'attendance',
        '2026-06-20',
        'records',
        'rec123'
      );
    });
  });

  describe('getHistory', () => {
    it('should query collectionGroup for records where employeeId == userId', async () => {
      const mockSnap = {
        empty: false,
        docs: [
          { id: 'h1', data: () => ({ employeeId: 'user123', checkInTime: '123' }) }
        ]
      };
      mockGetDocs.mockResolvedValue(mockSnap);

      const history = await AttendanceService.getHistory('user123', 5);

      expect(mockCollectionGroup).toHaveBeenCalledWith('MOCK_FIRESTORE', 'records');
      expect(mockWhere).toHaveBeenCalledWith('employeeId', '==', 'user123');
      // No orderBy: a collectionGroup query combining where + orderBy would
      // require a composite index, so results are ordered by the caller.
      expect(mockOrderBy).not.toHaveBeenCalled();
      expect(mockLimit).toHaveBeenCalledWith(5);
      expect(history).toHaveLength(1);
    });
  });

  describe('subscribeToDate', () => {
    it('should query recordsRef subcollection rather than parent collection', () => {
      mockOnSnapshot.mockImplementation((q, cb) => {
        cb({ docs: [] });
        return () => {};
      });

      AttendanceService.subscribeToDate('2026-06-21', vi.fn());

      expect(mockCollection).toHaveBeenCalledWith(
        'MOCK_FIRESTORE',
        'attendance',
        '2026-06-21',
        'records'
      );
    });
  });

  describe('getDateRecords', () => {
    it('should query recordsRef subcollection rather than parent collection', async () => {
      mockGetDocs.mockResolvedValue({ docs: [] });

      await AttendanceService.getDateRecords('2026-06-21');

      expect(mockCollection).toHaveBeenCalledWith(
        'MOCK_FIRESTORE',
        'attendance',
        '2026-06-21',
        'records'
      );
    });
  });

  describe('computeWorkBreak — missing punch must not invent worked hours', () => {
    it('does not count hours from a past day\'s forgotten checkout up to "now"', () => {
      // Checked in on a PAST date, never checked out. Reading this "now" is
      // whatever a tester happens to load the page at — worked time must not
      // grow with wall-clock time for a day that already ended.
      const { workMins } = computeWorkBreak({
        date: '2020-01-01',
        checkInTimeMs: new Date('2020-01-01T08:00:00Z').getTime(),
        checkOutTimeMs: null,
      });
      expect(workMins).toBe(0);
    });

    it('still counts elapsed time for an open session on TODAY', () => {
      const today = getTodayKey();
      const checkInMs = Date.now() - 5 * 60000; // checked in 5 minutes ago
      const { workMins } = computeWorkBreak({
        date: today,
        checkInTimeMs: checkInMs,
        checkOutTimeMs: null,
      });
      expect(workMins).toBeGreaterThanOrEqual(4);
      expect(workMins).toBeLessThanOrEqual(6);
    });

    it('still computes correctly when both punches are present', () => {
      const { workMins } = computeWorkBreak({
        date: '2020-01-01',
        checkInTimeMs: new Date('2020-01-01T08:00:00Z').getTime(),
        checkOutTimeMs: new Date('2020-01-01T17:00:00Z').getTime(),
      });
      expect(workMins).toBe(9 * 60);
    });
  });
});
