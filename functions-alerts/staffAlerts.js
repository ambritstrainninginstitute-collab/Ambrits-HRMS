'use strict';
// Phone alerts to admins: an employee punched in or out, or filed a leave request. Pure functions; index.js does the sending.

const PUNCH_WINDOW_MS = 15 * 60 * 1000; // a punch time further from now is a replay, an import or an HR edit, not a punch happening now
const DOUBLE_SCAN_MS = 10 * 60 * 1000; // the machine turns any later scan into the "out": one this soon after "in" is a second tap

const timeMs = (v) => {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  const ms = typeof v === 'number' ? v : new Date(v).getTime();
  return Number.isNaN(ms) ? 0 : ms;
};
const inOf = (r) => (r ? timeMs(r.checkInTimeMs) || timeMs(r.checkInTime) : 0);
const outOf = (r) => (r ? timeMs(r.checkOutTimeMs) || timeMs(r.checkOutTime) : 0);
const clock = (ms) => new Date(ms).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
const nameOf = (r) => String(r.employeeName || r.name || r.userName || '').trim() || 'An employee';

// attendance/{date}/records/{id} before -> after: the alert for a punch that just happened, or null.
function punchAlert(before, after, now, { id = '', date = '' } = {}) {
  if (!after || after.autoCheckedOut || after.isVirtual || after.editedByAdmin || after.correctedByAdmin) return null;
  const fresh = (ms) => ms > 0 && Math.abs(now - ms) <= PUNCH_WINDOW_MS;
  const inMs = inOf(after);
  const outMs = outOf(after);
  const name = nameOf(after);
  // One "out" per person per day on the phone: a later scan replaces the earlier one instead of stacking.
  if (outMs && outMs !== outOf(before) && fresh(outMs) && outMs - inMs >= DOUBLE_SCAN_MS) {
    return { title: `${name} punched out`, body: `at ${clock(outMs)}`, tag: `punch-out-${id}-${date}`, link: '/hrms/attendance' };
  }
  if (inMs && !inOf(before) && fresh(inMs)) {
    return { title: `${name} punched in`, body: `at ${clock(inMs)}`, tag: `punch-in-${id}-${date}`, link: '/hrms/attendance' };
  }
  return null;
}

const ddmmyyyy = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(d || ''); };

// A new leaveRequests doc: the alert while it still waits for approval (HR's own direct grants are already approved: none).
function leaveAlert(d, id = '') {
  if (!d || !/^pending/i.test(String(d.status || ''))) return null;
  const days = Number(d.totalDays || d.days) || 1;
  const from = d.fromDate || d.startDate;
  const to = d.toDate || d.endDate;
  const when = from ? (to && to !== from ? `${ddmmyyyy(from)} to ${ddmmyyyy(to)}` : ddmmyyyy(from)) : '';
  const type = String(d.leaveType || d.type || '').trim();
  const body = [`${days} day${days === 1 ? '' : 's'}${type ? ` ${type}` : ''}`, when].filter(Boolean).join(', ');
  return { title: `Leave request: ${nameOf(d)}`, body, tag: `leave-${id}`, link: '/hrms/leave' };
}

// Phones Firebase says are gone (app removed, data cleared, re-installed): every alert was still sent to them.
const GONE = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];
const deadTokens = (tokens, responses = []) => tokens.filter((_, i) => GONE.includes(responses[i]?.error?.code));

module.exports = { punchAlert, leaveAlert, deadTokens, PUNCH_WINDOW_MS, DOUBLE_SCAN_MS };
