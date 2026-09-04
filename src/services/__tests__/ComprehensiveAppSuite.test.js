import LeaveService from '../LeaveService';
import SettingsService from '../SettingsService';
import AttendanceService from '../AttendanceService';
import firestore from '@react-native-firebase/firestore';

// Mock Firebase Firestore for standalone unit testing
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
    id: 'MOCK_DOC_ID',
    data: jest.fn(),
  };

  const mockCollection = {
    doc: jest.fn(() => mockDoc),
    where: jest.fn().mockReturnThis(),
    get: jest.fn(),
    add: jest.fn().mockResolvedValue(mockDoc),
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

describe('Comprehensive Mobile App Test Suite (Pre-Build QA)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // =========================================================================
  // 1. POSITIVE / VALID TEST CASES
  // =========================================================================
  describe('Positive / Valid Functional Testing', () => {
    it('1.1 Calculate half-day leave request duration correctly', () => {
      const days = LeaveService.calculateDaysRequested('half_day', '2026-08-10', '2026-08-10');
      expect(days).toBe(0.5);
    });

    it('1.2 Calculate full-day single leave request duration correctly', () => {
      const days = LeaveService.calculateDaysRequested('full_day', '2026-08-10', '2026-08-10');
      expect(days).toBe(1);
    });

    it('1.3 Calculate multi-day leave request excluding Sundays', () => {
      // 2026-08-10 is Monday, 2026-08-16 is Sunday (7 days total, 1 Sunday -> 6 days)
      const days = LeaveService.calculateDaysRequested('multi_day', '2026-08-10', '2026-08-16');
      expect(days).toBe(6);
    });

    it('1.4 SettingsService returns user-specific schedule when custom schedule enabled', () => {
      const userProfile = {
        workSchedule: {
          useCustomSchedule: true,
          startHour: 10,
          startMinute: 30,
          endHour: 19,
          endMinute: 0,
        },
      };
      const settings = SettingsService.getSettingsForUser(userProfile);
      expect(settings.startHour).toBe(10);
      expect(settings.startMinute).toBe(30);
      expect(settings.endHour).toBe(19);
    });

    it('1.5 AttendanceService formats positive work duration correctly', () => {
      const start = new Date('2026-08-10T09:00:00Z');
      const end = new Date('2026-08-10T17:45:00Z');
      const duration = AttendanceService.getDuration(start, end);
      expect(duration).toBe('8h 45m');
    });
  });

  // =========================================================================
  // 2. NEGATIVE / INVALID TEST CASES
  // =========================================================================
  describe('Negative / Invalid Error Handling Testing', () => {
    it('2.1 Return null for null or undefined checkInTime', () => {
      expect(AttendanceService.getDuration(null, new Date())).toBeNull();
      expect(AttendanceService.getDuration(undefined, new Date())).toBeNull();
    });

    it('2.2 Return null when checkOutTime is earlier than checkInTime', () => {
      const start = new Date('2026-08-10T17:00:00Z');
      const end = new Date('2026-08-10T09:00:00Z');
      expect(AttendanceService.getDuration(start, end)).toBeNull();
    });

    it('2.3 SettingsService falls back to global settings for null/undefined userProfile', () => {
      const settingsNull = SettingsService.getSettingsForUser(null);
      const settingsUndef = SettingsService.getSettingsForUser(undefined);
      expect(settingsNull.startHour).toBe(9);
      expect(settingsUndef.startHour).toBe(9);
    });

    it('2.4 SettingsService falls back to global settings when useCustomSchedule is false', () => {
      const userProfile = {
        workSchedule: {
          useCustomSchedule: false,
          startHour: 11, // should be ignored
        },
      };
      const settings = SettingsService.getSettingsForUser(userProfile);
      expect(settings.startHour).toBe(9);
    });
  });

  // =========================================================================
  // 3. AGGRESSIVE / STRESS TEST CASES
  // =========================================================================
  describe('Aggressive / Edge-Case / Stress Testing', () => {
    it('3.1 Handle multi-day leave request spanning month boundaries', () => {
      // 2026-08-28 (Fri) to 2026-09-02 (Wed):
      // Aug 28 (Fri), Aug 29 (Sat), Aug 30 (Sun - EXCLUDED), Aug 31 (Mon), Sep 1 (Tue), Sep 2 (Wed)
      // Total 6 calendar days, 1 Sunday -> 5 valid work days
      const days = LeaveService.calculateDaysRequested('multi_day', '2026-08-28', '2026-09-02');
      expect(days).toBe(5);
    });

    it('3.2 Handle leap year multi-day leave calculation', () => {
      // 2028-02-27 (Sun - EXCLUDED) to 2028-03-01 (Wed)
      // Feb 27 (Sun - EXCLUDED), Feb 28 (Mon), Feb 29 (Tue - Leap day!), Mar 1 (Wed)
      // Total 4 calendar days, 1 Sunday -> 3 valid work days
      const days = LeaveService.calculateDaysRequested('multi_day', '2028-02-27', '2028-03-01');
      expect(days).toBe(3);
    });

    it('3.3 Perform rapid bulk days calculation without latency or error', () => {
      const startTime = Date.now();
      for (let i = 0; i < 1000; i++) {
        LeaveService.calculateDaysRequested('multi_day', '2026-01-01', '2026-01-31');
      }
      const elapsed = Date.now() - startTime;
      expect(elapsed).toBeLessThan(500); // Must complete within 500ms
    });
  });

  // =========================================================================
  // 4. REGRESSIVE / BACKWARD-COMPATIBILITY TEST CASES
  // =========================================================================
  describe('Regressive / Backward Compatibility Testing', () => {
    it('4.1 Legacy LeaveService.submitRequest signature fallback handling', async () => {
      // Legacy signature: (employeeId, employeeName, durationType, startDate, endDate, reason)
      // 4th arg is startDate string ('2026-08-10')
      const docId = await LeaveService.submitRequest(
        'EMP001',
        'John Doe',
        'Single-Day',
        '2026-08-10', // passed as 4th arg (legacy)
        '2026-08-10', // passed as 5th arg (legacy)
        'Doctor Appointment' // passed as 6th arg (legacy)
      );

      expect(docId).toBeDefined();
    });

    it('4.2 Legacy user profiles without weeklySchedule fall back safely', () => {
      const legacyProfile = {
        name: 'Legacy User',
        workSchedule: {
          useCustomSchedule: true,
          startHour: 8,
          startMinute: 0,
          endHour: 17,
          endMinute: 0,
          // no weeklySchedule map present
        },
      };
      const settings = SettingsService.getSettingsForUser(legacyProfile);
      expect(settings.startHour).toBe(8);
      expect(settings.startMinute).toBe(0);
    });
  });
});
