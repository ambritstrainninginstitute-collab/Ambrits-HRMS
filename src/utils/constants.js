// BLE service UUID — all admin beacons advertise this UUID so employees can find them
export const BLE_SERVICE_UUID = 'A07498CA-AD5B-474E-9D25-0C2CC7E59E57';

// RSSI threshold: -70 dBm ≈ 5–7 metres in an open office
// Lower the value (e.g. -80) to increase range; raise it (e.g. -60) to tighten range
export const RSSI_THRESHOLD = -70;

// How often the background scanner polls for BLE devices (milliseconds)
export const SCAN_INTERVAL_MS = 8000;

// Duration of each individual BLE scan pass (milliseconds)
export const SCAN_DURATION_MS = 5000;

// Firestore collection names
export const COLLECTIONS = {
  USERS: 'users',
  ATTENDANCE: 'attendance',
  BEACONS: 'beacons',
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

// Colors
export const COLORS = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  success: '#16A34A',
  warning: '#D97706',
  error: '#DC2626',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#1E293B',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  white: '#FFFFFF',
};
