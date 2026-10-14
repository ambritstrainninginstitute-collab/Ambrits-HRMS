import SettingsService from '../../../services/SettingsService';

/** A record's check-in as a Date, whichever of the stored shapes it uses. */
export function checkInDate(rec, dateKey) {
  const d = rec.checkInTimeMs
    ? new Date(rec.checkInTimeMs)
    : rec.checkInTime?.toDate
    ? rec.checkInTime.toDate()
    : rec.checkInTime
    ? new Date(rec.checkInTime)
    : (rec.inTimeStr && dateKey ? new Date(`${dateKey}T${rec.inTimeStr}`) : null);
  return d && !isNaN(d.getTime()) ? d : null;
}

/**
 * True only when a check-in lands past the end of the employee's own grace
 * window. The biometric feed stores status:'late' for any punch after shift
 * start, so lateness has to be re-derived wherever it is reported. When the
 * punch time cannot be parsed we trust the stored flag rather than silently
 * clearing a real late mark.
 */
export function isLateBeyondGrace(emp, rec, dateKey, refDate) {
  const conf = SettingsService.getSettingsForUser(emp, refDate || new Date());
  const shiftStartMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
  const graceMins = conf.lateGraceMinutes ?? 15;
  const cit = checkInDate(rec, dateKey);
  if (!cit) return true;
  return cit.getHours() * 60 + cit.getMinutes() > shiftStartMins + graceMins;
}
