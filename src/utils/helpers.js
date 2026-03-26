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

export const formatDate = (dateStr) => {
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy');
  } catch {
    return dateStr ?? '';
  }
};

/**
 * Format date with day of week: e.g. "Thursday, 26 Mar 2026"
 */
export const formatDateLong = (dateStr) => {
  try {
    return format(parseISO(dateStr), 'EEEE, dd MMM yyyy');
  } catch {
    return dateStr ?? '';
  }
};

/**
 * Format date with short day: e.g. "Thu 26 Mar"
 */
export const formatDateShort = (dateStr) => {
  try {
    return format(parseISO(dateStr), 'EEE dd MMM');
  } catch {
    return dateStr ?? '';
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
