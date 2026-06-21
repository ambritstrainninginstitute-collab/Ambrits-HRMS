import AttendanceService from '../AttendanceService';
import firestore from '@react-native-firebase/firestore';
import { COLLECTIONS } from '../../utils/constants';

// Mock Firebase Firestore
jest.mock('@react-native-firebase/firestore', () => {
  const mockBatch = {
    update: jest.fn(),
    commit: jest.fn().mockResolvedValue(true),
  };
  
  const mockDoc = {
    get: jest.fn(),
    set: jest.fn().mockResolvedValue(true),
    update: jest.fn().mockResolvedValue(true),
    exists: true,
    data: jest.fn(),
  };

  const mockCollection = {
    doc: jest.fn(() => mockDoc),
    where: jest.fn().mockReturnThis(),
    get: jest.fn(),
  };

  mockDoc.collection = jest.fn(() => mockCollection);

  const firestoreMock = () => ({
    collection: jest.fn(() => mockCollection),
    batch: jest.fn(() => mockBatch),
  });

  firestoreMock.FieldValue = {
    serverTimestamp: jest.fn(() => 'MOCK_TIMESTAMP'),
    arrayUnion: jest.fn((val) => val),
    delete: jest.fn(),
  };

  return firestoreMock;
});

describe('AttendanceService', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getDuration() - Positive & Negative Testing', () => {
    
    // POSITIVE: Normal checkin/checkout within same day
    it('returns correct formatted duration for positive inputs', () => {
      const checkIn = new Date('2024-06-20T09:00:00Z');
      const checkOut = new Date('2024-06-20T17:30:00Z');
      
      const duration = AttendanceService.getDuration(checkIn, checkOut);
      expect(duration).toBe('8h 30m');
    });

    // POSITIVE: Missing checkout defaults to now
    it('calculates duration up to current time if checkOutTime is null', () => {
      const checkIn = new Date(Date.now() - 60000 * 45); // 45 mins ago
      const duration = AttendanceService.getDuration(checkIn, null);
      expect(duration).toBe('45m');
    });

    // NEGATIVE: Null checkin
    it('returns null if checkInTime is missing', () => {
      expect(AttendanceService.getDuration(null, new Date())).toBeNull();
    });

    // NEGATIVE / AGGRESSIVE: checkIn is in the future (clock skew)
    it('handles negative duration gracefully by returning null', () => {
      const checkIn = new Date('2024-06-20T10:00:00Z');
      const checkOut = new Date('2024-06-20T09:00:00Z'); // Checkout before checkin
      
      expect(AttendanceService.getDuration(checkIn, checkOut)).toBeNull();
    });
  });

  describe('adminForceCheckoutAll() - Aggressive Testing / Load Handling', () => {
    
    // AGGRESSIVE: Test batching logic with > 250 employees
    it('chunks batched updates into groups of 250 to avoid Firestore limits', async () => {
      // Generate 600 mock documents
      const mockDocs = Array.from({ length: 600 }, (_, i) => ({
        ref: `mock_ref_${i}`,
        data: () => ({
          employeeId: `EMP_${i}`,
          employeeName: `Employee ${i}`,
          checkInTime: { toDate: () => new Date() },
          sessions: [],
        }),
      }));

      // Setup mock to return 600 documents
      const getMock = jest.fn().mockResolvedValue({
        empty: false,
        docs: mockDocs,
      });

      firestore().collection().doc().collection().where().get = getMock;
      
      const batchCommitSpy = jest.spyOn(firestore().batch(), 'commit');

      const result = await AttendanceService.adminForceCheckoutAll('2024-06-20');
      
      expect(result.count).toBe(600);
      
      // 600 docs / 250 batch limit = 3 batches required (250, 250, 100)
      expect(batchCommitSpy).toHaveBeenCalledTimes(3);
    });

    // REGRESSION: Empty state
    it('returns early if no records are open', async () => {
      const getMock = jest.fn().mockResolvedValue({
        empty: true,
        docs: [],
      });

      firestore().collection().doc().collection().where().get = getMock;
      
      const batchCommitSpy = jest.spyOn(firestore().batch(), 'commit');

      const result = await AttendanceService.adminForceCheckoutAll('2024-06-20');
      
      expect(result.count).toBe(0);
      expect(batchCommitSpy).not.toHaveBeenCalled();
    });
  });

});
