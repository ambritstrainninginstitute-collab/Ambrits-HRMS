// Firestore collection names — must match the React Native app
export const COLLECTIONS = {
  USERS:      'users',
  ATTENDANCE: 'attendance',
  BEACONS:    'beacons',
};

export const ROLES = {
  ADMIN:    'admin',
  EMPLOYEE: 'employee',
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  LATE:    'late',
  ABSENT:  'absent',
};

export const LEAVE_REQUEST_STATUS = {
  PENDING:  'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const WORK_STATUS = {
  WORKING:      'working',
  ON_BREAK:     'on_break',
  ON_LEAVE:     'on_leave',
  OVERTIME:     'overtime',
  CLIENT_VISIT: 'client_visit',
  OFFLINE:      'offline',
};

// Design tokens
export const COLORS = {
  primary:        '#2563EB',
  primaryDark:    '#1D4ED8',
  primaryLight:   '#EFF6FF',
  secondary:      '#7C3AED',
  secondaryLight: '#F5F3FF',
  success:        '#059669',
  successLight:   '#ECFDF5',
  warning:        '#D97706',
  warningLight:   '#FFFBEB',
  error:          '#DC2626',
  errorLight:     '#FEF2F2',
  info:           '#0284C7',
  infoLight:      '#F0F9FF',
  background:     '#F8FAFC',
  surface:        '#FFFFFF',
  card:           '#FFFFFF',
  text:           '#0F172A',
  textSecondary:  '#475569',
  textMuted:      '#94A3B8',
  border:         '#E2E8F0',
  white:          '#FFFFFF',
};
