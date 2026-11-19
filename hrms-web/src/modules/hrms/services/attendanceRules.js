import { format } from 'date-fns';
import SettingsService from '../../../services/SettingsService';
import { getEmployeeIdentityTokens } from './hrmsAccountUtils';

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

/** The same for the check-out. */
const checkOutDate = (rec, dateKey) =>
  checkInDate({ checkInTimeMs: rec.checkOutTimeMs, checkInTime: rec.checkOutTime, inTimeStr: rec.outTimeStr }, dateKey);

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

// Whole minutes, the way times are shown: 18:30:40 reads 18:30, so it is on time for an 18:30 end.
const toMinute = (ms) => Math.floor(ms / 60000);

// This day's working window in epoch minutes, or null when there is none. Hours are never assumed.
function shiftWindow(schedule, dateKey) {
  if (!schedule || schedule.isOff || schedule.startHour == null || schedule.endHour == null) return null;
  const at = (h, m) => toMinute(new Date(`${dateKey}T00:00:00`).setHours(Number(h), Number(m || 0), 0, 0));
  const start = at(schedule.startHour, schedule.startMinute);
  const end = at(schedule.endHour, schedule.endMinute);
  if (end === start) return null;
  return { start, end: end < start ? end + 24 * 60 : end }; // a night shift ends the next morning
}

// autoCheckedOut = midnight job, isAutoCheckedOut = the browser's stale-record sweep, autoCloseReason = those and an admin's
// force-checkout. Each admin correction clears only its own flag, so a corrected record can still carry the other one.
const closedBySystem = (rec) =>
  Boolean(rec.autoCheckedOut || rec.isAutoCheckedOut || rec.autoCloseReason) && !rec.editedByAdmin && !rec.correctedByAdmin;

// When the person really left, or null when nobody knows. The midnight job also closes biometric days that already have a
// checkout scan (the webhook leaves workStatus 'working') and overwrites the time; the last scan survives in lastScanTime.
function realCheckOut(rec, dateKey) {
  if (!closedBySystem(rec)) return checkOutDate(rec, dateKey);
  return rec.lastScanTime ? checkInDate({ checkInTime: rec.lastScanTime }, dateKey) : null;
}

/**
 * One person's day from all their records on it: a web check-in is stored under the employee id and the machine's punch under the
 * uid, so a day can hold two. The earliest arrival and the last departure stand, an empty record never hides a punch, an HR
 * correction is the answer, and hours come from one record only so a day is never counted twice.
 */
export function dayRecordOf(records = [], dateKey) {
  if (records.length < 2) return records[0];
  const corrected = records.find((r) => r.editedByAdmin || r.correctedByAdmin);
  if (corrected) return corrected;
  const firstBy = (time, sign) => records.filter((r) => time(r, dateKey)).sort((a, b) => sign * (time(a, dateKey) - time(b, dateKey)))[0];
  const inRec = firstBy(checkInDate, 1);
  const outRec = firstBy(realCheckOut, -1);
  if (!inRec && !outRec) return records[0];
  if (!inRec || !outRec || inRec === outRec) return outRec || inRec;
  return { ...outRec, checkInTime: inRec.checkInTime, checkInTimeMs: inRec.checkInTimeMs, inTimeStr: inRec.inTimeStr, status: inRec.status };
}

/**
 * One day against that day's shift, zero grace. `schedule` is SettingsService.getSettingsForUser(emp, that date).
 * Early = checkout before shift end. Worked = time inside the working window, so arriving early or staying late does not
 * make up for time missed inside it (except a coverLateTime person, who may stay the late minutes extra).
 * Unknown stays null: nothing here falls back to a default or to the stored hours.
 */
export function earlyLeaveForDay(rec, schedule, dateKey, onApprovedLeave = false) {
  const notJudged = { leftEarly: false, minutesEarly: 0, workedMinutes: null, windowMinutes: null, shortMinutes: null };
  const shift = shiftWindow(schedule, dateKey);
  if (!shift || onApprovedLeave || rec.workStatus === 'on_leave' || /leave/i.test(rec.status)) return notJudged;

  const windowMinutes = shift.end - shift.start;
  const inAt = checkInDate(rec, dateKey);
  const outAt = realCheckOut(rec, dateKey);
  const inMin = inAt && toMinute(inAt.getTime());
  const outMin = outAt && toMinute(outAt.getTime());
  if (!outAt || (inAt && outMin < inMin)) return { ...notJudged, windowMinutes };

  const leftEarly = outMin < shift.end;
  const early = { leftEarly, minutesEarly: leftEarly ? shift.end - outMin : 0, windowMinutes };
  if (!inAt) return { ...early, workedMinutes: null, shortMinutes: null };

  const creditEnd = schedule.coverLateTime ? shift.end + Math.max(0, inMin - shift.start) : shift.end;
  const workedMinutes = Math.max(0, Math.min(outMin, creditEnd) - Math.max(inMin, shift.start));
  return { ...early, workedMinutes, shortMinutes: windowMinutes - workedMinutes };
}

/** The machine, from what it sent today. Nothing measures whether it is switched on, so nothing here claims it. */
export function devicePunchesToday(records = []) {
  const punches = records.filter((r) => r.devicePunch || r.platform === 'biometric');
  const times = punches.flatMap((r) => [checkInDate(r), realCheckOut(r)]).filter(Boolean).map((d) => d.getTime());
  return { punchesToday: punches.length, lastPunchMs: times.length ? Math.max(...times) : null };
}

// 12-hour clock with AM/PM everywhere HR reads a time (the data underneath stays 24-hour)
const clock = (h, m) => `${Number(h) % 12 || 12}:${String(m || 0).padStart(2, '0')} ${Number(h) < 12 ? 'AM' : 'PM'}`;

/**
 * One person's month. `recordsByDate` is what AttendanceService.getRecordsInRange returns, `leaves` the normalizeLeaveDoc
 * list. `days` holds the days that were early or short; earlyCount counts the early ones only.
 */
export function earlyLeaveSummary(emp, recordsByDate, leaves = []) {
  const { matchesRecord } = getEmployeeIdentityTokens(emp);
  // Ids only: the shared matcher also accepts an exact name, and two staff can share one.
  const isOwn = (r) => matchesRecord({ ...r, employeeName: '', userName: '', name: '', displayName: '' });
  // A normalized leave holds the uid in employeeId (the mobile app files under it) and its own doc id in id.
  const approved = leaves.filter((l) => String(l.status).toLowerCase() === 'approved' && isOwn({ userId: l.employeeId, ...l }));

  const days = [];
  Object.keys(recordsByDate || {}).sort().forEach((dateKey) => {
    const rec = dayRecordOf(recordsByDate[dateKey].filter(isOwn), dateKey);
    if (!rec) return;
    const schedule = SettingsService.getSettingsForUser(emp, new Date(`${dateKey}T00:00:00`));
    const onLeave = approved.some((l) => l.fromDate && dateKey >= l.fromDate && dateKey <= (l.toDate || l.fromDate));
    const day = earlyLeaveForDay(rec, schedule, dateKey, onLeave);
    if (!day.leftEarly && !(day.shortMinutes > 0)) return;
    const inAt = checkInDate(rec, dateKey);
    const outAt = realCheckOut(rec, dateKey);
    days.push({
      dateKey,
      window: `${clock(schedule.startHour, schedule.startMinute)} – ${clock(schedule.endHour, schedule.endMinute)}`,
      inTime: inAt && format(inAt, 'h:mm a'),
      outTime: outAt && format(outAt, 'h:mm a'),
      ...day,
    });
  });

  const total = (field) => days.reduce((sum, d) => sum + (d[field] || 0), 0);
  return {
    earlyCount: days.filter((d) => d.leftEarly).length,
    totalMinutesEarly: total('minutesEarly'),
    shortDays: days.filter((d) => d.shortMinutes > 0).length,
    totalShortMinutes: total('shortMinutes'),
    days,
  };
}
