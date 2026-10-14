
// Hardware biometric setup start date (July 27, 2026) — attendance before this date is invalid
export const HARDWARE_START_DATE = '2026-07-27';

// Legacy BLE & Scanner constants (kept for backward compatibility & beacon simulations)
export const RSSI_THRESHOLD = -100;
export const BLE_SERVICE_UUID = '4FAFC201-1FB5-459E-8FCC-C5C9C331914B';
export const SCAN_INTERVAL_MS = 10000;
export const SCAN_DURATION_MS = 4000;

// Firestore collection names
export const COLLECTIONS = {
  USERS: 'users',
  ATTENDANCE: 'attendance',
};

// User roles
export const ROLES = {
  ADMIN: 'admin',
  EMPLOYEE: 'employee',
};

// Attendance status values
export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  LATE: 'late',
  ABSENT: 'absent',
};

// Work start hour (24h). Check-ins after this are marked LATE
export const WORK_START_HOUR = 9; // 09:00

// Office hours configuration
export const OFFICE_HOURS = {
  startHour: 9,
  startMinute: 0,
  endHour: 18,
  endMinute: 0,
};

// Grace period in minutes before check-in is considered LATE
export const LATE_GRACE_MINUTES = 15;

// Leave request status values
export const LEAVE_REQUEST_STATUS = {
  PENDING:  'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

// Work status values
export const WORK_STATUS = {
  WORKING:      'working',
  ON_BREAK:     'on_break',
  ON_LEAVE:     'on_leave',
  OVERTIME:     'overtime',
  CLIENT_VISIT: 'client_visit',
  OFFLINE:      'offline',
};

// Colors — full professional palette
export const COLORS = {
  primary: '#004AAD',
  primaryDark: '#003680',
  primaryLight: '#E6EDF7',
  secondary: '#7C3AED',
  secondaryLight: '#F5F3FF',
  success: '#7ED957',
  successLight: '#F2FBEF',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEF2F2',
  info: '#0284C7',
  infoLight: '#F0F9FF',
  background: 'transparent',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  white: '#FFFFFF',
};
