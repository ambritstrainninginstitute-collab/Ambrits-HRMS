import AttendanceService from '../AttendanceService';
import { getTodayKey } from '../AttendanceService';

jest.mock('../../config/firebase', () => ({
  firestore: 'MOCK_FIRESTORE',
}));

const mockUpdateDoc = jest.fn();
const mockDoc = jest.fn((db, ...paths) => ({ path: paths.join('/') }));
const mockGetDocs = jest.fn();
const mockGetDoc = jest.fn();
const mockOnSnapshot = jest.fn();
const mockQuery = jest.fn((qRef, ...clauses) => ({ qRef, clauses }));
const mockCollection = jest.fn((db, ...paths) => ({ path: paths.join('/') }));
const mockCollectionGroup = jest.fn((db, name) => ({ groupName: name }));
const mockWhere = jest.fn((field, op, val) => ({ field, op, val }));
const mockOrderBy = jest.fn((field, dir) => ({ field, dir }));
const mockLimit = jest.fn((count) => ({ limit: count }));
const mockServerTimestamp = jest.fn(() => 'MOCK_SERVER_TIMESTAMP');

jest.mock('firebase/firestore', () => ({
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

jest.mock('../../config/constants', () => ({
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
    jest.clearAllMocks();
  });

  describe('checkOut', () => {
    it('should update record at /attendance/{dateKey}/records/{record.id}', async () => {
      const mockRecord = {
        id: 'rec123',
        date: '2026-06-21',
        checkInTimeMs: Date.now() - 3600000,
      };
      
      jest.spyOn(AttendanceService, 'getTodayRecord').mockResolvedValue(mockRecord);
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
      expect(mockOrderBy).toHaveBeenCalledWith('checkInTime', 'desc');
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

      AttendanceService.subscribeToDate('2026-06-21', jest.fn());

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
});
