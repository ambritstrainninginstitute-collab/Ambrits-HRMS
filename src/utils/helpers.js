import { format, isToday, parseISO } from 'date-fns';
import { WORK_START_HOUR, ATTENDANCE_STATUS, COLORS } from './constants';

/**
 * Returns today's date string in YYYY-MM-DD format (used as Firestore doc ID)
 */
export const getTodayKey = () => format(new Date(), 'yyyy-MM-dd');

/**
 * Format a Firestore Timestamp or JS Date for display
 */
export const formatTime = (timestamp) => {
  if (!timestamp) return '--:--';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return format(date, 'hh:mm a');
};

const toDateSafe = (val) => {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  if (typeof val.toDate === 'function') {
    try { return val.toDate(); } catch {}
  }
  if (typeof val === 'number') return new Date(val);
  if (typeof val === 'object') {
    if (typeof val.seconds === 'number') return new Date(val.seconds * 1000);
    if (typeof val._seconds === 'number') return new Date(val._seconds * 1000);
  }
  if (typeof val === 'string') {
    const parsed = parseISO(val);
    if (!isNaN(parsed.getTime())) return parsed;
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
};

export const formatDate = (val) => {
  try {
    const d = toDateSafe(val);
    return d ? format(d, 'dd-MM-yyyy') : (typeof val === 'string' ? val : '');
  } catch {
    return typeof val === 'string' ? val : '';
  }
};

/**
 * Format date with day of week: e.g. "Thursday, 20-08-2026"
 */
export const formatDateWithDay = (val) => {
  try {
    const d = toDateSafe(val);
    return d ? format(d, 'EEEE, dd-MM-yyyy') : (typeof val === 'string' ? val : '');
  } catch {
    return typeof val === 'string' ? val : '';
  }
};

/**
 * Format date with day of week: e.g. "Thursday, 26 Mar 2026"
 */
export const formatDateLong = (val) => {
  try {
    const d = toDateSafe(val);
    return d ? format(d, 'EEEE, dd MMM yyyy') : (typeof val === 'string' ? val : '');
  } catch {
    return typeof val === 'string' ? val : '';
  }
};

/**
 * Format date with short day: e.g. "Thu 26 Mar"
 */
export const formatDateShort = (val) => {
  try {
    const d = toDateSafe(val);
    return d ? format(d, 'EEE dd MMM') : (typeof val === 'string' ? val : '');
  } catch {
    return typeof val === 'string' ? val : '';
  }
};

/**
 * Determine attendance status based on check-in time
 */
export const getAttendanceStatus = (checkInTimestamp) => {
  if (!checkInTimestamp) return ATTENDANCE_STATUS.ABSENT;
  const date = checkInTimestamp.toDate ? checkInTimestamp.toDate() : new Date(checkInTimestamp);
  return date.getHours() >= WORK_START_HOUR + 1
    ? ATTENDANCE_STATUS.LATE
    : ATTENDANCE_STATUS.PRESENT;
};

/**
 * Returns a display colour string for a given attendance status
 */
export const statusColor = (status) => {
  switch (status) {
    case ATTENDANCE_STATUS.PRESENT: return COLORS.success;
    case ATTENDANCE_STATUS.LATE:    return COLORS.warning;
    case ATTENDANCE_STATUS.ABSENT:  return COLORS.error;
    default: return COLORS.textSecondary;
  }
};

export const statusBgColor = (status) => {
  switch (status) {
    case ATTENDANCE_STATUS.PRESENT: return COLORS.successLight;
    case ATTENDANCE_STATUS.LATE:    return COLORS.warningLight;
    case ATTENDANCE_STATUS.ABSENT:  return COLORS.errorLight;
    default: return COLORS.border;
  }
};

export const capitalize = (str = '') =>
  str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

/**
 * Get initials from a full name (up to 2 chars)
 */
export const getInitials = (name = '') => {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

/**
 * Returns how many minutes late a check-in was, given office start time + grace.
 * Returns 0 if on time.
 */
export const lateByMinutes = (checkInTimestamp, startHour = 9, startMinute = 0, grace = 15) => {
  if (!checkInTimestamp) return 0;
  const d = checkInTimestamp.toDate ? checkInTimestamp.toDate() : new Date(checkInTimestamp);
  const checkInMins = d.getHours() * 60 + d.getMinutes();
  const threshold = startHour * 60 + startMinute + grace;
  return Math.max(0, checkInMins - threshold);
};

/**
 * Format late duration minutes into human-readable string.
 * e.g. 75 → "1 hr 15 min", 30 → "30 min", 0 → "0 min"
 */
export const formatLateDuration = (minutes) => {
  if (!minutes || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m late`;
  if (hrs > 0) return `${hrs}h late`;
  return `${mins}m late`;
};

/**
 * Returns a display colour for a work status string.
 */
export const workStatusColor = (status) => {
  switch (status) {
    case 'working':      return COLORS.success;
    case 'on_break':     return COLORS.warning;
    case 'on_leave':     return COLORS.info;
    case 'overtime':     return COLORS.secondary;
    case 'client_visit': return '#0E7490'; // teal — field / off-site work
    default:             return COLORS.textMuted;
  }
};

/**
 * Returns a human-readable label for a work status string.
 */
export const workStatusLabel = (status) => {
  switch (status) {
    case 'working':      return 'Working';
    case 'on_break':     return 'On Break';
    case 'on_leave':     return 'On Leave';
    case 'overtime':     return 'Overtime';
    case 'client_visit': return 'Client Visit';
    case 'offline':      return 'Offline';
    default:             return 'Unknown';
  }
};

/**
 * Returns a dot emoji for a work status string.
 */
export const workStatusDot = (status) => {
  switch (status) {
    case 'working':      return '🟢';
    case 'on_break':     return '🟡';
    case 'on_leave':     return '🔵';
    case 'overtime':     return '🟣';
    case 'client_visit': return '🔴';
    default:             return '⚫';
  }
};

/**
 * Validates password strength for Play Store compliance.
 * Returns { valid: boolean, message: string }
 * Requirements: 8+ chars, 1 uppercase, 1 number, 1 special char
 */
export const validatePassword = (password) => {
  if (!password) {
    return { valid: false, message: 'Password is required.' };
  }
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number.' };
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character (!@#$%^&*...).' };
  }
  return { valid: true, message: 'Password is strong.' };
};
