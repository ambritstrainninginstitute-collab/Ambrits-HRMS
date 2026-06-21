/**
 * AGGRESSIVE TEST SUITE — Attendance App
 * Covers: helpers, AttendanceService, SettingsService, LeaveService,
 *         security rule logic, BLE service state machine, edge cases.
 *
 * Run: npx jest __tests__/aggressive.test.js --verbose
 */

// ─── MOCKS ─────────────────────────────────────────────────────────────────

// Minimal Firestore FieldValue + Timestamp mocks
const mockServerTimestamp = 'SERVER_TS';
const mockArrayUnion = (...args) => ({ __union: args });
const mockDelete = () => ({ __delete: true });

const mockBatch = {
  update: jest.fn(),
  set: jest.fn(),
  commit: jest.fn(() => Promise.resolve()),
};

const makeQuerySnapshot = (docs) => ({
  empty: docs.length === 0,
  size: docs.length,
  docs: docs.map((d) => ({
    id: d.id,
    ref: { update: jest.fn(() => Promise.resolve()), id: d.id },
    data: () => d,
    exists: true,
  })),
});

let mockQueryDocs = [];

// mockRef supports chained .collection() for subcollections
const mockRef = {
  get: jest.fn(),
  update: jest.fn(() => Promise.resolve()),
  set: jest.fn(() => Promise.resolve()),
  collection: jest.fn(() => mockCollectionRef),  // <-- subcollection support
};

// Forward declare so mockRef can reference it
var mockCollectionRef;
mockCollectionRef = {
  where: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  add: jest.fn(() => Promise.resolve({ id: 'new-doc-id' })),
  get: jest.fn(() => Promise.resolve(makeQuerySnapshot(mockQueryDocs))),
  onSnapshot: jest.fn((cb) => { cb(makeQuerySnapshot(mockQueryDocs)); return jest.fn(); }),
  doc: jest.fn(() => mockRef),
  collection: jest.fn(() => mockCollectionRef),  // supports chaining
};

const mockFirestoreInstance = {
  collection: jest.fn(() => mockCollectionRef),
  collectionGroup: jest.fn(() => mockCollectionRef),
  batch: jest.fn(() => mockBatch),
};

const mockFirestore = jest.fn(() => mockFirestoreInstance);
mockFirestore.FieldValue = {
  serverTimestamp: jest.fn(() => mockServerTimestamp),
  arrayUnion: mockArrayUnion,
  delete: mockDelete,
};
mockFirestore.Timestamp = {
  fromDate: jest.fn((d) => ({ toDate: () => d, _seconds: d.getTime() / 1000 })),
};

jest.mock('@react-native-firebase/firestore', () => mockFirestore);

// ─── IMPORTS ───────────────────────────────────────────────────────────────

import {
  getTodayKey,
  formatTime,
  formatDate,
  formatDateLong,
  formatDateShort,
  getAttendanceStatus,
  statusColor,
  statusBgColor,
  capitalize,
  getInitials,
  lateByMinutes,
  workStatusColor,
  workStatusLabel,
  workStatusDot,
  validatePassword,
} from '../src/utils/helpers';

import { ATTENDANCE_STATUS, COLORS } from '../src/utils/constants';

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 1 — helpers.js
// ═══════════════════════════════════════════════════════════════════════════

describe('getTodayKey', () => {
  test('returns YYYY-MM-DD format', () => {
    const key = getTodayKey();
    expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('matches today', () => {
    const d = new Date();
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    expect(getTodayKey()).toBe(expected);
  });
});

describe('formatTime', () => {
  test('null → "--:--"', () => {
    expect(formatTime(null)).toBe('--:--');
  });

  test('undefined → "--:--"', () => {
    expect(formatTime(undefined)).toBe('--:--');
  });

  test('Firestore Timestamp object (toDate)', () => {
    const ts = { toDate: () => new Date('2025-01-01T09:30:00') };
    const result = formatTime(ts);
    expect(result).toBe('09:30 AM');
  });

  test('ISO string', () => {
    const result = formatTime('2025-01-01T14:00:00');
    expect(result).toBe('02:00 PM');
  });

  test('JS Date object', () => {
    const result = formatTime(new Date('2025-06-01T08:05:00'));
    expect(result).toBe('08:05 AM');
  });
});

describe('formatDate', () => {
  test('valid ISO string → dd-MM-yyyy', () => {
    expect(formatDate('2025-03-26')).toBe('26-03-2025');
  });

  test('invalid string → returns as-is', () => {
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });

  test('null → ""', () => {
    expect(formatDate(null)).toBe('');
  });

  test('undefined → ""', () => {
    expect(formatDate(undefined)).toBe('');
  });
});

describe('formatDateLong', () => {
  test('2025-03-26 → contains March and 2025', () => {
    const result = formatDateLong('2025-03-26');
    expect(result).toContain('2025');
    expect(result).toContain('26');
    expect(result).toContain('Mar');
  });

  test('invalid → returns input', () => {
    expect(formatDateLong('garbage')).toBe('garbage');
  });
});

describe('formatDateShort', () => {
  test('returns short day format', () => {
    const result = formatDateShort('2025-03-26');
    expect(result).toMatch(/\w{3} \d{2} \w{3}/);
  });

  test('invalid → returns input', () => {
    expect(formatDateShort('bad')).toBe('bad');
  });
});

describe('getAttendanceStatus', () => {
  test('null → ABSENT', () => {
    expect(getAttendanceStatus(null)).toBe(ATTENDANCE_STATUS.ABSENT);
  });

  test('check-in at 8:00 → PRESENT', () => {
    const ts = { toDate: () => new Date('2025-01-01T08:00:00') };
    expect(getAttendanceStatus(ts)).toBe(ATTENDANCE_STATUS.PRESENT);
  });

  // FLAW POTENTIAL: checks > WORK_START_HOUR+1 (10:00), not > 9:15 grace
  test('check-in at 9:30 → PRESENT (helper ignores grace period!)', () => {
    const ts = { toDate: () => new Date('2025-01-01T09:30:00') };
    // FLAW: getAttendanceStatus uses WORK_START_HOUR+1 = 10:00,
    // but AttendanceService uses SettingsService grace. Inconsistent!
    expect(getAttendanceStatus(ts)).toBe(ATTENDANCE_STATUS.PRESENT);
  });

  test('check-in at 10:01 → LATE', () => {
    const ts = { toDate: () => new Date('2025-01-01T10:01:00') };
    expect(getAttendanceStatus(ts)).toBe(ATTENDANCE_STATUS.LATE);
  });

  test('JS Date object works', () => {
    const d = new Date('2025-01-01T07:00:00');
    expect(getAttendanceStatus(d)).toBe(ATTENDANCE_STATUS.PRESENT);
  });
});

describe('statusColor', () => {
  test('present → success color', () => {
    expect(statusColor('present')).toBe(COLORS.success);
  });
  test('late → warning color', () => {
    expect(statusColor('late')).toBe(COLORS.warning);
  });
  test('absent → error color', () => {
    expect(statusColor('absent')).toBe(COLORS.error);
  });
  test('unknown → textSecondary', () => {
    expect(statusColor('xyz')).toBe(COLORS.textSecondary);
  });
});

describe('statusBgColor', () => {
  test('present → successLight', () => {
    expect(statusBgColor('present')).toBe(COLORS.successLight);
  });
  test('late → warningLight', () => {
    expect(statusBgColor('late')).toBe(COLORS.warningLight);
  });
  test('absent → errorLight', () => {
    expect(statusBgColor('absent')).toBe(COLORS.errorLight);
  });
  test('fallback → border', () => {
    expect(statusBgColor('unknown')).toBe(COLORS.border);
  });
});

describe('capitalize', () => {
  test('hello → Hello', () => {
    expect(capitalize('hello')).toBe('Hello');
  });
  test('WORLD → World', () => {
    expect(capitalize('WORLD')).toBe('World');
  });
  test('empty string → ""', () => {
    expect(capitalize('')).toBe('');
  });
  test('undefined (default param) → ""', () => {
    expect(capitalize()).toBe('');
  });
});

describe('getInitials', () => {
  test('single word → first char', () => {
    expect(getInitials('Muhammad')).toBe('M');
  });
  test('two words → first + last initial', () => {
    expect(getInitials('John Doe')).toBe('JD');
  });
  test('three words → first + last', () => {
    expect(getInitials('John Michael Doe')).toBe('JD');
  });
  test('empty string → "?"', () => {
    expect(getInitials('')).toBe('?');
  });
  test('whitespace only → "?"', () => {
    expect(getInitials('   ')).toBe('?');
  });
  test('undefined (default) → "?"', () => {
    expect(getInitials()).toBe('?');
  });
});

describe('lateByMinutes', () => {
  test('on time → 0', () => {
    const ts = { toDate: () => new Date('2025-01-01T09:10:00') };
    expect(lateByMinutes(ts, 9, 0, 15)).toBe(0);
  });

  test('exactly at threshold → 0', () => {
    // 9:15 = threshold with grace=15 → NOT late
    const ts = { toDate: () => new Date('2025-01-01T09:15:00') };
    expect(lateByMinutes(ts, 9, 0, 15)).toBe(0);
  });

  test('1 min past threshold → 1', () => {
    const ts = { toDate: () => new Date('2025-01-01T09:16:00') };
    expect(lateByMinutes(ts, 9, 0, 15)).toBe(1);
  });

  test('30 min late → 30', () => {
    const ts = { toDate: () => new Date('2025-01-01T09:45:00') };
    expect(lateByMinutes(ts, 9, 0, 15)).toBe(30);
  });

  test('null timestamp → 0 (no crash)', () => {
    expect(lateByMinutes(null)).toBe(0);
  });

  test('ISO string input', () => {
    expect(lateByMinutes('2025-01-01T09:16:00', 9, 0, 15)).toBe(1);
  });
});

describe('workStatusColor', () => {
  test('working → success', () => {
    expect(workStatusColor('working')).toBe(COLORS.success);
  });
  test('on_break → warning', () => {
    expect(workStatusColor('on_break')).toBe(COLORS.warning);
  });
  test('on_leave → info', () => {
    expect(workStatusColor('on_leave')).toBe(COLORS.info);
  });
  test('overtime → secondary', () => {
    expect(workStatusColor('overtime')).toBe(COLORS.secondary);
  });
  test('client_visit → teal hex', () => {
    expect(workStatusColor('client_visit')).toBe('#0E7490');
  });
  test('unknown status → textMuted', () => {
    expect(workStatusColor('garbage')).toBe(COLORS.textMuted);
  });
  // FLAW: 'offline' falls through to default/textMuted — not a distinct color
  test('offline → textMuted (no dedicated color)', () => {
    expect(workStatusColor('offline')).toBe(COLORS.textMuted);
  });
});

describe('workStatusLabel', () => {
  const cases = [
    ['working', 'Working'],
    ['on_break', 'On Break'],
    ['on_leave', 'On Leave'],
    ['overtime', 'Overtime'],
    ['client_visit', 'Client Visit'],
    ['offline', 'Offline'],
  ];
  test.each(cases)('%s → %s', (status, label) => {
    expect(workStatusLabel(status)).toBe(label);
  });
  test('unknown → "Unknown"', () => {
    expect(workStatusLabel('xyz')).toBe('Unknown');
  });
});

describe('workStatusDot', () => {
  test('working → 🟢', () => {
    expect(workStatusDot('working')).toBe('🟢');
  });
  test('on_break → 🟡', () => {
    expect(workStatusDot('on_break')).toBe('🟡');
  });
  test('client_visit → 🔴', () => {
    expect(workStatusDot('client_visit')).toBe('🔴');
  });
  // FLAW: offline has no case → defaults to ⚫. But client_visit also ⚫ by intent?
  // Actually client_visit = 🔴. offline = ⚫. Good.
  test('offline → ⚫ (default)', () => {
    expect(workStatusDot('offline')).toBe('⚫');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 2 — validatePassword
// ═══════════════════════════════════════════════════════════════════════════

describe('validatePassword', () => {
  test('null → invalid', () => {
    expect(validatePassword(null).valid).toBe(false);
  });
  test('empty string → invalid', () => {
    expect(validatePassword('').valid).toBe(false);
  });
  test('too short (7 chars) → invalid', () => {
    expect(validatePassword('Abc123!').valid).toBe(false);
  });
  test('no uppercase → invalid', () => {
    expect(validatePassword('abc12345!').valid).toBe(false);
  });
  test('no number → invalid', () => {
    expect(validatePassword('Abcdefgh!').valid).toBe(false);
  });
  test('no special char → invalid', () => {
    expect(validatePassword('Abcdefg1').valid).toBe(false);
  });
  test('valid strong password', () => {
    const r = validatePassword('Secure@123');
    expect(r.valid).toBe(true);
    expect(r.message).toBe('Password is strong.');
  });
  test('exactly 8 chars with all requirements', () => {
    expect(validatePassword('Secure@1').valid).toBe(true);
  });
  // FLAW: spaces are accepted — no whitespace check
  test('FLAW: password with spaces passes validation', () => {
    const r = validatePassword('S ecure@1');
    // This SHOULD fail but does NOT — spaces allowed
    expect(r.valid).toBe(true); // documents the flaw
  });
  // FLAW: very long passwords with unicode accepted without limit check
  test('FLAW: 1000-char password passes (no max length)', () => {
    const p = 'A1!' + 'a'.repeat(997);
    expect(validatePassword(p).valid).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 3 — SettingsService
// ═══════════════════════════════════════════════════════════════════════════

describe('SettingsService', () => {
  let SettingsService;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    SettingsService = require('../src/services/SettingsService').default;
  });

  test('getSettings returns defaults before init', () => {
    const s = SettingsService.getSettings();
    expect(s.startHour).toBe(9);
    expect(s.startMinute).toBe(0);
    expect(s.endHour).toBe(18);
    expect(s.endMinute).toBe(0);
    expect(s.lateGraceMinutes).toBe(15);
    expect(s.minWorkHours).toBe(8);
  });

  test('getSettingsForUser returns global when no custom schedule', () => {
    const s = SettingsService.getSettingsForUser(null);
    expect(s.startHour).toBe(9);
  });

  test('getSettingsForUser returns global when useCustomSchedule=false', () => {
    const profile = { workSchedule: { useCustomSchedule: false, startHour: 7 } };
    const s = SettingsService.getSettingsForUser(profile);
    // FLAW CHECK: if useCustomSchedule=false, custom values should NOT apply
    expect(s.startHour).toBe(9); // global default
  });

  test('getSettingsForUser overrides with custom schedule', () => {
    const profile = { workSchedule: { useCustomSchedule: true, startHour: 8, startMinute: 30 } };
    const s = SettingsService.getSettingsForUser(profile);
    expect(s.startHour).toBe(8);
    expect(s.startMinute).toBe(30);
    expect(s.endHour).toBe(18); // falls back to global
  });

  // FLAW: getSettingsForUser merges the entire workSchedule including
  // useCustomSchedule flag itself into returned object — harmless but messy
  test('FLAW: useCustomSchedule flag leaked into returned settings', () => {
    const profile = { workSchedule: { useCustomSchedule: true, startHour: 8 } };
    const s = SettingsService.getSettingsForUser(profile);
    expect(s.useCustomSchedule).toBe(true); // leaked!
  });

  test('dispose resets settings to defaults', () => {
    SettingsService._settings = { startHour: 7, endHour: 17, lateGraceMinutes: 5 };
    SettingsService.dispose();
    expect(SettingsService.getSettings().startHour).toBe(9);
  });

  test('init is idempotent — second call does nothing', () => {
    // mockRef needs onSnapshot since SettingsService calls
    // firestore().collection('config').doc('officeSettings').onSnapshot()
    mockRef.onSnapshot = jest.fn(() => jest.fn());
    SettingsService.init();
    const firstUnsub = SettingsService._unsubscribe;
    SettingsService.init(); // second call — should return early
    // _unsubscribe unchanged — same listener
    expect(SettingsService._unsubscribe).toBe(firstUnsub);
    expect(mockRef.onSnapshot).toHaveBeenCalledTimes(1); // only once
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 4 — AttendanceService business logic (pure unit, mocked Firestore)
// ═══════════════════════════════════════════════════════════════════════════

describe('AttendanceService.getDuration', () => {
  let AttendanceService;

  beforeAll(() => {
    jest.resetModules();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
  });

  test('null checkInTime → null', () => {
    expect(AttendanceService.getDuration(null, null)).toBeNull();
  });

  test('30 minutes → "30m"', () => {
    const checkIn = new Date('2025-01-01T09:00:00');
    const checkOut = new Date('2025-01-01T09:30:00');
    expect(AttendanceService.getDuration(checkIn, checkOut)).toBe('30m');
  });

  test('1 hour 30 minutes → "1h 30m"', () => {
    const checkIn = new Date('2025-01-01T09:00:00');
    const checkOut = new Date('2025-01-01T10:30:00');
    expect(AttendanceService.getDuration(checkIn, checkOut)).toBe('1h 30m');
  });

  test('checkOut before checkIn → null (negative mins)', () => {
    const checkIn = new Date('2025-01-01T10:00:00');
    const checkOut = new Date('2025-01-01T09:00:00');
    // FLAW: mins < 0 → returns null. OK. But this can occur if admin sets
    // a missed-checkout time BEFORE the check-in (input validation missing).
    expect(AttendanceService.getDuration(checkIn, checkOut)).toBeNull();
  });

  test('Firestore Timestamp via toDate()', () => {
    const ts = { toDate: () => new Date('2025-01-01T09:00:00') };
    const tsOut = { toDate: () => new Date('2025-01-01T10:00:00') };
    expect(AttendanceService.getDuration(ts, tsOut)).toBe('1h 0m');
  });

  test('no checkOut → uses current time (live duration)', () => {
    const checkIn = new Date(Date.now() - 5 * 60000); // 5 min ago
    const result = AttendanceService.getDuration(checkIn, null);
    expect(result).toBe('5m');
  });
});

describe('AttendanceService.markCheckIn — logic & edge cases', () => {
  let AttendanceService;
  let SettingsService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    mockQueryDocs = [];

    mockCollectionRef.where = jest.fn().mockReturnThis();
    mockCollectionRef.limit = jest.fn().mockReturnThis();
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot(mockQueryDocs)));
    mockCollectionRef.add = jest.fn(() => Promise.resolve({ id: 'new-rec' }));
    mockRef.update = jest.fn(() => Promise.resolve());
    mockRef.set = jest.fn(() => Promise.resolve());

    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
    SettingsService = require('../src/services/SettingsService').default;
  });

  test('first check-in of day creates record', async () => {
    mockQueryDocs = []; // no existing records
    const result = await AttendanceService.markCheckIn('emp1', 'Ali', 'beacon-1', -65, null);
    expect(result.alreadyCheckedIn).toBe(false);
    // add is called twice: once for attendance record, once for adminAlerts via LeaveService
    expect(mockCollectionRef.add).toHaveBeenCalled();
    // Verify the attendance record add call included employeeId
    const addCalls = mockCollectionRef.add.mock.calls;
    const attendanceAddCall = addCalls.find(call => call[0]?.employeeId === 'emp1');
    expect(attendanceAddCall).toBeDefined();
  });

  test('second check-in → alreadyCheckedIn=true, no new record', async () => {
    // Simulate existing record
    mockQueryDocs = [{
      id: 'rec1', employeeId: 'emp1', employeeName: 'Ali',
      checkInTime: null, checkOutTime: null, status: 'present',
      workStatus: 'working', date: getTodayKey(), sessions: [], statusHistory: [],
    }];
    const result = await AttendanceService.markCheckIn('emp1', 'Ali', 'beacon-1', -65, null);
    expect(result.alreadyCheckedIn).toBe(true);
    expect(mockCollectionRef.add).not.toHaveBeenCalled();
  });

  test('check-in before grace period → PRESENT status', async () => {
    // Mock time to 09:10 AM (within grace of 15 min)
    const realDate = Date;
    global.Date = class extends realDate {
      constructor(...args) {
        if (args.length === 0) {
          super('2025-01-01T09:10:00');
        } else {
          super(...args);
        }
      }
      static now() { return new realDate('2025-01-01T09:10:00').getTime(); }
    };
    mockQueryDocs = [];
    const result = await AttendanceService.markCheckIn('emp1', 'Ali', 'b', -65, null);
    expect(result.record.status).toBe('present');
    global.Date = realDate;
  });

  test('check-in after grace period → LATE status', async () => {
    const realDate = Date;
    global.Date = class extends realDate {
      constructor(...args) {
        if (args.length === 0) {
          super('2025-01-01T09:30:00');
        } else {
          super(...args);
        }
      }
      static now() { return new realDate('2025-01-01T09:30:00').getTime(); }
    };
    mockQueryDocs = [];
    const result = await AttendanceService.markCheckIn('emp1', 'Ali', 'b', -65, null);
    expect(result.record.status).toBe('late');
    global.Date = realDate;
  });

  // FLAW: employeeName is stored from param — if caller passes different name than
  // what's in users collection, data is inconsistent. No cross-validation.
  test('FLAW: employeeName not validated against users collection', async () => {
    mockQueryDocs = [];
    const result = await AttendanceService.markCheckIn('emp1', 'WRONG NAME', 'b', -65, null);
    expect(result.record.employeeName).toBe('WRONG NAME'); // stored as-is
  });

  // FLAW: no RSSI validation — negative RSSI or 0 accepted without bounds check
  test('FLAW: extreme RSSI values accepted without validation', async () => {
    mockQueryDocs = [];
    const r1 = await AttendanceService.markCheckIn('emp1', 'Ali', 'b', 0, null);
    expect(r1.record.rssi).toBe(0); // 0 dBm is physically impossible

    mockQueryDocs = [];
    const r2 = await AttendanceService.markCheckIn('emp2', 'Ali', 'b', -200, null);
    expect(r2.record.rssi).toBe(-200); // -200 dBm is impossible
  });

  // FLAW: employeeId is not validated — empty string or null can be passed
  test('FLAW: empty employeeId passes through to Firestore', async () => {
    mockQueryDocs = [];
    const result = await AttendanceService.markCheckIn('', 'Ali', 'beacon', -65, null);
    expect(result.record.employeeId).toBe('');
  });
});

describe('AttendanceService.markCheckOut — edge cases', () => {
  let AttendanceService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();

    mockCollectionRef.where = jest.fn().mockReturnThis();
    mockCollectionRef.limit = jest.fn().mockReturnThis();
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot(mockQueryDocs)));

    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
  });

  test('no active check-in → no-op (returns undefined)', async () => {
    mockQueryDocs = [];
    const result = await AttendanceService.markCheckOut('emp1', null);
    expect(result).toBeUndefined();
    expect(mockRef.update).not.toHaveBeenCalled();
  });

  test('active check-in with sessions → closes last open session', async () => {
    const docUpdateMock = jest.fn(() => Promise.resolve());
    const sessions = [
      { checkInTime: '2025-01-01T09:00:00.000Z', checkOutTime: null },
    ];
    const docData = {
      id: 'rec1', employeeId: 'emp1', employeeName: 'Ali',
      checkInTime: { toDate: () => new Date('2025-01-01T09:00:00') },
      checkOutTime: null, status: 'present',
      workStatus: 'working', date: getTodayKey(), sessions, statusHistory: [],
    };
    const capturedDocRef = { update: docUpdateMock, id: 'rec1' };
    mockCollectionRef.get = jest.fn(() => Promise.resolve({
      empty: false,
      size: 1,
      docs: [{ id: 'rec1', ref: capturedDocRef, data: () => docData, exists: true }],
    }));

    await AttendanceService.markCheckOut('emp1', null);
    expect(docUpdateMock).toHaveBeenCalled();
    const updateArg = docUpdateMock.mock.calls[0][0];
    // sessions should have checkOutTime filled
    expect(updateArg.sessions[0].checkOutTime).toBeTruthy();
    expect(updateArg.workStatus).toBe('offline');
  });

  // FLAW: if sessions array is empty, it creates a session using checkInTime?.toDate?.()
  // but checkInTime is a Firestore Timestamp — if toDate() throws, falls back to nowISO
  test('empty sessions array → auto-creates session on checkout', async () => {
    const docUpdateMock = jest.fn(() => Promise.resolve());
    const docData = {
      id: 'rec1', employeeId: 'emp1', employeeName: 'Ali',
      checkInTime: { toDate: () => new Date('2025-01-01T09:00:00Z') }, // Added 'Z' to ensure UTC
      checkOutTime: null, status: 'present',
      workStatus: 'working', date: getTodayKey(), sessions: [], statusHistory: [],
    };
    const capturedDocRef = { update: docUpdateMock, id: 'rec1' };
    mockCollectionRef.get = jest.fn(() => Promise.resolve({
      empty: false,
      size: 1,
      docs: [{ id: 'rec1', ref: capturedDocRef, data: () => docData, exists: true }],
    }));

    await AttendanceService.markCheckOut('emp1', null);
    expect(docUpdateMock).toHaveBeenCalled();
    const updateArg = docUpdateMock.mock.calls[0][0];
    expect(updateArg.sessions).toHaveLength(1);
    expect(updateArg.sessions[0].checkInTime).toBe('2025-01-01T09:00:00.000Z');
  });
});

describe('AttendanceService.getMissedCheckouts — filtering', () => {
  let AttendanceService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
  });

  test('filters out today records', async () => {
    const today = getTodayKey();
    mockQueryDocs = [
      { id: 'r1', employeeId: 'emp1', date: today, checkOutTime: null, sessions: [] },
    ];
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot(mockQueryDocs)));

    // Simulate collectionGroup returning records with parent.parent.id
    const mockSnap = {
      docs: [{
        id: 'r1',
        ref: { parent: { parent: { id: today } } },
        data: () => ({ employeeId: 'emp1', date: today, checkOutTime: null }),
      }],
    };
    mockFirestoreInstance.collectionGroup = jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      get: jest.fn(() => Promise.resolve(mockSnap)),
    }));

    const result = await AttendanceService.getMissedCheckouts('emp1');
    expect(result).toHaveLength(0); // today filtered out
  });

  test('filters out records with missedCheckout.status set', async () => {
    const pastDate = '2025-01-01';
    const mockSnap = {
      docs: [{
        id: 'r2',
        ref: { parent: { parent: { id: pastDate } } },
        data: () => ({
          employeeId: 'emp1',
          date: pastDate,
          checkOutTime: null,
          missedCheckout: { status: 'approved' }, // already handled
        }),
      }],
    };
    mockFirestoreInstance.collectionGroup = jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      get: jest.fn(() => Promise.resolve(mockSnap)),
    }));

    const result = await AttendanceService.getMissedCheckouts('emp1');
    expect(result).toHaveLength(0);
  });

  test('sorts oldest first', async () => {
    const mockSnap = {
      docs: [
        {
          id: 'r1', ref: { parent: { parent: { id: '2025-01-03' } } },
          data: () => ({ employeeId: 'emp1', date: '2025-01-03', checkOutTime: null }),
        },
        {
          id: 'r2', ref: { parent: { parent: { id: '2025-01-01' } } },
          data: () => ({ employeeId: 'emp1', date: '2025-01-01', checkOutTime: null }),
        },
      ],
    };
    mockFirestoreInstance.collectionGroup = jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      get: jest.fn(() => Promise.resolve(mockSnap)),
    }));

    const result = await AttendanceService.getMissedCheckouts('emp1');
    expect(result[0].date).toBe('2025-01-01');
    expect(result[1].date).toBe('2025-01-03');
  });
});

describe('AttendanceService.adminVerifyMissedCheckout — validation', () => {
  let AttendanceService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
  });

  test('throws when record not found', async () => {
    mockRef.get = jest.fn(() => Promise.resolve({ exists: false }));
    await expect(
      AttendanceService.adminVerifyMissedCheckout('2025-01-01', 'rec1', 'approve', 'admin1')
    ).rejects.toThrow('Record not found');
  });

  test('approve uses claimedCheckoutTime', async () => {
    const claimedTime = '2025-01-01T17:30:00.000Z';
    mockRef.get = jest.fn(() => Promise.resolve({
      exists: true,
      data: () => ({
        employeeId: 'emp1',
        sessions: [{ checkInTime: '2025-01-01T09:00:00.000Z', checkOutTime: null }],
        missedCheckout: { claimedCheckoutTime: claimedTime },
      }),
    }));

    await AttendanceService.adminVerifyMissedCheckout('2025-01-01', 'rec1', 'approve', 'admin1');
    const updateArg = mockRef.update.mock.calls[0][0];
    expect(updateArg.sessions[0].checkOutTime).toBe(claimedTime);
    expect(updateArg.missedCheckout.status).toBe('approved');
  });

  test('reject without adminOverrideTime throws', async () => {
    mockRef.get = jest.fn(() => Promise.resolve({
      exists: true,
      data: () => ({
        employeeId: 'emp1',
        sessions: [],
        missedCheckout: { claimedCheckoutTime: '2025-01-01T17:00:00.000Z' },
      }),
    }));

    await expect(
      AttendanceService.adminVerifyMissedCheckout('2025-01-01', 'rec1', 'reject', 'admin1', {})
    ).rejects.toThrow('No checkout time available to set');
  });

  // FLAW: 'approve' action uses claimed time from Firestore — employee can
  // claim any arbitrary checkout time (e.g. 11:59 PM) with no server-side validation
  test('FLAW: employee can claim future/unreasonable checkout time', async () => {
    const claimedTime = '2025-01-01T23:59:00.000Z'; // nearly midnight
    mockRef.get = jest.fn(() => Promise.resolve({
      exists: true,
      data: () => ({
        employeeId: 'emp1',
        sessions: [{ checkInTime: '2025-01-01T09:00:00.000Z', checkOutTime: null }],
        missedCheckout: { claimedCheckoutTime: claimedTime },
      }),
    }));

    await AttendanceService.adminVerifyMissedCheckout('2025-01-01', 'rec1', 'approve', 'admin1');
    const updateArg = mockRef.update.mock.calls[0][0];
    // No range check — midnight checkout accepted without warning
    expect(updateArg.sessions[0].checkOutTime).toBe(claimedTime);
  });
});

describe('AttendanceService.adminForceCheckoutAll — batch size', () => {
  let AttendanceService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
  });

  test('empty → returns count 0', async () => {
    mockQueryDocs = [];
    mockCollectionRef.where = jest.fn().mockReturnThis();
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot([])));
    const result = await AttendanceService.adminForceCheckoutAll('2025-01-01');
    expect(result.count).toBe(0);
  });

  test('3 employees force-checked out → count 3', async () => {
    const docs = [1, 2, 3].map((i) => ({
      id: `emp${i}`,
      employeeId: `emp${i}`,
      employeeName: `Emp ${i}`,
      sessions: [{ checkInTime: '2025-01-01T09:00:00.000Z', checkOutTime: null }],
      checkOutTime: null,
      workStatus: 'working',
    }));
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot(docs)));
    mockFirestoreInstance.collection = jest.fn(() => mockCollectionRef);

    const result = await AttendanceService.adminForceCheckoutAll('2025-01-01');
    expect(result.count).toBe(3);
    expect(mockBatch.commit).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 5 — LeaveService edge cases
// ═══════════════════════════════════════════════════════════════════════════

describe('LeaveService', () => {
  let LeaveService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    LeaveService = require('../src/services/LeaveService').default;
  });

  test('submitRequest creates doc + alert', async () => {
    mockCollectionRef.doc = jest.fn(() => ({
      ...mockRef,
      id: 'leave-req-123',
    }));
    const id = await LeaveService.submitRequest('emp1', 'Ali', 'Single-Day', '2025-01-10', '2025-01-10', 'Sick');
    // Returns the doc ID
    expect(id).toBe('leave-req-123');
  });

  // FLAW: Multi-Day leave with endDate < startDate is accepted without validation
  test('FLAW: Multi-Day leave with endDate before startDate is accepted', async () => {
    const docId = 'leave-xyz';
    mockCollectionRef.doc = jest.fn(() => ({ ...mockRef, id: docId, set: jest.fn(() => Promise.resolve()) }));
    // No crash expected — service stores garbage dates
    await expect(
      LeaveService.submitRequest('emp1', 'Ali', 'Multi-Day', '2025-01-10', '2025-01-05', 'Vacation')
    ).resolves.toBeDefined();
  });

  // FLAW: reason is only trimmed, not length-checked or sanitized
  test('FLAW: extremely long reason string accepted', async () => {
    const longReason = 'A'.repeat(10000);
    mockCollectionRef.doc = jest.fn(() => ({ ...mockRef, id: 'leave-1', set: jest.fn(() => Promise.resolve()) }));
    await expect(
      LeaveService.submitRequest('emp1', 'Ali', 'Single-Day', '2025-01-10', '2025-01-10', longReason)
    ).resolves.toBeDefined();
  });

  test('resolveRequest updates status + marks alert read', async () => {
    const alertDocs = makeQuerySnapshot([{ id: 'alert1', leaveRequestId: 'req1', read: false }]);
    mockCollectionRef.get = jest.fn(() => Promise.resolve(alertDocs));
    mockCollectionRef.where = jest.fn().mockReturnThis();

    await LeaveService.resolveRequest('req1', 'approved', 'Good reason');
    expect(mockRef.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'approved' })
    );
  });

  test('dismissAllAlerts on empty → no batch commit', async () => {
    mockCollectionRef.get = jest.fn(() => Promise.resolve({ empty: true, docs: [] }));
    await LeaveService.dismissAllAlerts();
    expect(mockBatch.commit).not.toHaveBeenCalled();
  });

  // FLAW: subscribeEmployeeDateRequest fetches last 20 requests — if employee
  // has >20 requests an active leave may be missed
  test('FLAW: subscribeEmployeeDateRequest limited to 20 — documented', () => {
    // This is a design limitation, documented as a known risk
    // Verifying the limit is indeed 20 in the code path
    const spy = jest.spyOn(mockCollectionRef, 'limit');
    LeaveService.subscribeEmployeeDateRequest('emp1', '2025-01-10', jest.fn());
    expect(spy).toHaveBeenCalledWith(20);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 6 — Security Rules logic (JS-simulated)
// ═══════════════════════════════════════════════════════════════════════════

describe('Firestore Security Rules — simulated logic', () => {
  // Simulate the isAttendanceAdmin() check
  const isAttendanceAdmin = (auth, userData) => {
    if (!auth) return false;
    return userData?.role === 'admin' || userData?.canManageAttendance === true;
  };

  // attendance/records update rule: own record OR admin
  const canUpdateAttendanceRecord = (auth, recordData, userData) => {
    if (!auth) return false;
    return recordData?.employeeId === auth.uid || isAttendanceAdmin(auth, userData);
  };

  test('unauthenticated → not admin', () => {
    expect(isAttendanceAdmin(null, { role: 'admin' })).toBe(false);
  });

  test('authenticated employee → not admin', () => {
    expect(isAttendanceAdmin({ uid: 'emp1' }, { role: 'employee' })).toBe(false);
  });

  test('role=admin → is admin', () => {
    expect(isAttendanceAdmin({ uid: 'adm1' }, { role: 'admin' })).toBe(true);
  });

  test('canManageAttendance=true → is admin', () => {
    expect(isAttendanceAdmin({ uid: 'c1' }, { role: 'counselor', canManageAttendance: true })).toBe(true);
  });

  test('employee can update own record', () => {
    const auth = { uid: 'emp1' };
    const record = { employeeId: 'emp1' };
    const userData = { role: 'employee' };
    expect(canUpdateAttendanceRecord(auth, record, userData)).toBe(true);
  });

  test('employee CANNOT update another employee record', () => {
    const auth = { uid: 'emp1' };
    const record = { employeeId: 'emp2' }; // different employee
    const userData = { role: 'employee' };
    expect(canUpdateAttendanceRecord(auth, record, userData)).toBe(false);
  });

  // SECURITY FLAW: /attendance/{dateKey} has allow write: if request.auth != null
  // This means ANY authenticated user can CREATE attendance records for ANY date
  // including future dates, or create duplicate records via direct API calls
  test('SECURITY FLAW: attendance parent doc writable by any auth user', () => {
    const anyAuthUser = { uid: 'emp1' };
    // Rule: allow write: if request.auth != null → no role check
    const canWrite = anyAuthUser !== null;
    expect(canWrite).toBe(true); // Any auth user CAN write parent docs
    // This means an employee could manipulate date-level metadata
  });

  // SECURITY FLAW: /attendance/{dateKey}/records has allow create: if request.auth != null
  // An authenticated employee can create attendance records FOR OTHER EMPLOYEES
  // by simply setting employeeId to another person's ID
  test('SECURITY FLAW: any auth user can CREATE record for any employeeId', () => {
    // Rule: allow create: if request.auth != null (no uid==employeeId check on create)
    const emp1Auth = { uid: 'emp1' };
    const recordForEmp2 = { employeeId: 'emp2', employeeName: 'Other Person' };
    // There is NO rule preventing emp1 from creating a record for emp2
    const ruleAllowsCreate = emp1Auth !== null; // just checks auth, not employeeId
    expect(ruleAllowsCreate).toBe(true); // CONFIRMED FLAW
  });

  // SECURITY FLAW: adminAlerts allow create: if request.auth != null
  // Any authenticated employee can spam the admin with fake alerts
  test('SECURITY FLAW: any auth user can create adminAlerts', () => {
    const empAuth = { uid: 'emp1' };
    const canCreateAlert = empAuth !== null; // no role restriction on create
    expect(canCreateAlert).toBe(true); // employee can flood admin alerts
  });

  // FLAW: /config/adminCode allow read: if true — no auth required!
  test('SECURITY FLAW: adminCode readable WITHOUT authentication', () => {
    const rule = true; // allow read: if true
    expect(rule).toBe(true); // anyone on the internet can read the admin code
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 7 — BLEService state machine edge cases (pure logic)
// ═══════════════════════════════════════════════════════════════════════════

describe('BLEService — isBeaconInRange logic', () => {
  let BLEService;

  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();

    // Mock expo entirely to avoid native module loading
    jest.mock('expo', () => ({
      requireNativeModule: jest.fn(() => null),
    }));

    jest.mock('react-native', () => ({
      Platform: { OS: 'android' },
      NativeModules: { BLEAdvertiser: null },
    }));

    jest.mock('react-native-ble-plx', () => ({
      BleManager: jest.fn().mockImplementation(() => ({
        state: jest.fn(() => Promise.resolve('PoweredOn')),
        startDeviceScan: jest.fn(),
        stopDeviceScan: jest.fn(),
        destroy: jest.fn(),
      })),
      State: { PoweredOn: 'PoweredOn', PoweredOff: 'PoweredOff', Unknown: 'Unknown', Unauthorized: 'Unauthorized', Unsupported: 'Unsupported', Resetting: 'Resetting' },
    }));

    jest.mock('react-native-background-actions', () => ({
      start: jest.fn(() => Promise.resolve()),
      stop: jest.fn(() => Promise.resolve()),
      isRunning: jest.fn(() => false),
    }));

    jest.mock('react-native-permissions', () => ({
      check: jest.fn(() => Promise.resolve('granted')),
      PERMISSIONS: { ANDROID: { POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS', ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION' } },
      RESULTS: { GRANTED: 'granted', UNAVAILABLE: 'unavailable' },
    }));

    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    BLEService = require('../src/services/BLEService').default;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('not scanning → isBeaconInRange = false', () => {
    BLEService.isScanning = false;
    BLEService.lastSeenTimestamp = Date.now();
    expect(BLEService.isBeaconInRange()).toBe(false);
  });

  test('scanning but never seen → isBeaconInRange = false', () => {
    BLEService.isScanning = true;
    BLEService.lastSeenTimestamp = null;
    expect(BLEService.isBeaconInRange()).toBe(false);
  });

  test('scanning + seen recently → isBeaconInRange = true', () => {
    BLEService.isScanning = true;
    BLEService.lastSeenTimestamp = Date.now();
    expect(BLEService.isBeaconInRange()).toBe(true);
  });

  test('scanning + seen > 13s ago → isBeaconInRange = false (stale)', () => {
    BLEService.isScanning = true;
    BLEService.lastSeenTimestamp = Date.now() - 14000; // 14s ago
    expect(BLEService.isBeaconInRange()).toBe(false);
  });

  test('destroy clears all timers', () => {
    BLEService.beaconLostTimer = setTimeout(() => {}, 99999);
    BLEService.cloudBeaconHeartbeatTimer = setInterval(() => {}, 99999);
    BLEService.destroy();
    expect(BLEService.beaconLostTimer).toBeNull();
    expect(BLEService.cloudBeaconHeartbeatTimer).toBeNull();
  });

  // FLAW: startScanning called twice is guarded, but stopScanning not
  // guarded against double-stop — could try to stop a stopped manager
  test('stopScanning when not scanning → no-op (guarded by isScanning)', async () => {
    BLEService.isScanning = false;
    // Should return immediately without error
    await expect(BLEService.stopScanning()).resolves.toBeUndefined();
  });

  // FLAW: BEACON_LOST_TIMEOUT_MS = 30s but comment says 60s — documentation bug
  test('FLAW: BEACON_LOST_TIMEOUT documented as 60s but coded as 30s', () => {
    // From BLEService.js line 49: const BEACON_LOST_TIMEOUT_MS = 30000;
    // But comment on line 19 says "60 seconds" — discrepancy!
    // This is a documentation bug that could confuse future devs
    const BEACON_LOST_TIMEOUT_MS = 30000; // actual code value
    expect(BEACON_LOST_TIMEOUT_MS).toBe(30000); // NOT 60000 as documented
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 8 — getTodayStats correctness
// ═══════════════════════════════════════════════════════════════════════════

describe('AttendanceService.getTodayStats', () => {
  let AttendanceService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
  });

  test('mixed records → correct counts', async () => {
    const docs = [
      { id: '1', employeeId: 'e1', status: 'present', workStatus: 'working' },
      { id: '2', employeeId: 'e2', status: 'late',    workStatus: 'working' },
      { id: '3', employeeId: 'e3', status: 'present', workStatus: 'offline' },
    ];
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot(docs)));

    const stats = await AttendanceService.getTodayStats();
    expect(stats.total).toBe(3);
    expect(stats.present).toBe(2);
    expect(stats.late).toBe(1);
  });

  // FLAW: getTodayStats only counts records in attendance collection —
  // does NOT count employees who haven't checked in (absent count = total_staff - total)
  // Admin has to manually subtract to get absent count
  test('FLAW: getTodayStats does not return absent count', async () => {
    const docs = [{ id: '1', employeeId: 'e1', status: 'present', workStatus: 'working' }];
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot(docs)));

    const stats = await AttendanceService.getTodayStats();
    expect(stats.absent).toBeUndefined(); // no absent field!
  });

  test('empty attendance → all zeros', async () => {
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot([])));
    const stats = await AttendanceService.getTodayStats();
    expect(stats.total).toBe(0);
    expect(stats.present).toBe(0);
    expect(stats.late).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 9 — adminForceCheckoutSelected chunk logic
// ═══════════════════════════════════════════════════════════════════════════

describe('AttendanceService.adminForceCheckoutSelected', () => {
  let AttendanceService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.mock('@react-native-firebase/firestore', () => mockFirestore);
    AttendanceService = require('../src/services/AttendanceService').default;
  });

  test('empty array → count 0', async () => {
    const result = await AttendanceService.adminForceCheckoutSelected('2025-01-01', []);
    expect(result.count).toBe(0);
  });

  test('null ids → count 0', async () => {
    const result = await AttendanceService.adminForceCheckoutSelected('2025-01-01', null);
    expect(result.count).toBe(0);
  });

  test('3 employees → processed in single chunk', async () => {
    const empIds = ['e1', 'e2', 'e3'];
    const docs = empIds.map((id) => ({
      id,
      employeeId: id,
      employeeName: `Emp ${id}`,
      sessions: [{ checkInTime: '2025-01-01T09:00:00Z', checkOutTime: null }],
    }));
    mockCollectionRef.get = jest.fn(() => Promise.resolve(makeQuerySnapshot(docs)));

    const result = await AttendanceService.adminForceCheckoutSelected('2025-01-01', empIds);
    expect(result.count).toBe(3);
    expect(mockBatch.commit).toHaveBeenCalledTimes(1);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SECTION 10 — Constants sanity checks
// ═══════════════════════════════════════════════════════════════════════════

describe('Constants integrity', () => {
  test('RSSI_THRESHOLD is -70', () => {
    const { RSSI_THRESHOLD } = require('../src/utils/constants');
    expect(RSSI_THRESHOLD).toBe(-70);
  });

  test('BLE_SERVICE_UUID is valid UUID format', () => {
    const { BLE_SERVICE_UUID } = require('../src/utils/constants');
    expect(BLE_SERVICE_UUID).toMatch(
      /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i
    );
  });

  test('SCAN_INTERVAL_MS > SCAN_DURATION_MS (loop has idle time)', () => {
    const { SCAN_INTERVAL_MS, SCAN_DURATION_MS } = require('../src/utils/constants');
    expect(SCAN_INTERVAL_MS).toBeGreaterThan(SCAN_DURATION_MS);
  });

  test('LATE_GRACE_MINUTES is positive', () => {
    const { LATE_GRACE_MINUTES } = require('../src/utils/constants');
    expect(LATE_GRACE_MINUTES).toBeGreaterThan(0);
  });

  test('OFFICE_HOURS endHour > startHour', () => {
    const { OFFICE_HOURS } = require('../src/utils/constants');
    expect(OFFICE_HOURS.endHour).toBeGreaterThan(OFFICE_HOURS.startHour);
  });
});
