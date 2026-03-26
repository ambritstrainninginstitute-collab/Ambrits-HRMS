import { format, isToday, parseISO } from 'date-fns';
import { WORK_START_HOUR, ATTENDANCE_STATUS } from './constants';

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
    return dateStr;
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
    case ATTENDANCE_STATUS.PRESENT: return '#16A34A';
    case ATTENDANCE_STATUS.LATE:    return '#D97706';
    case ATTENDANCE_STATUS.ABSENT:  return '#DC2626';
    default: return '#64748B';
  }
};

export const capitalize = (str = '') =>
  str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
