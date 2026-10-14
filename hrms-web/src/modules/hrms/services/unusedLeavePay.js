// The "27th day": a salary cycle has 26 paid days plus one paid casual leave. An employee who takes no leave and has no
// absent day in the whole cycle did not use that paid day, so it is paid as one extra day of salary (base / divisor).
//
// Pure rule, no database: the payroll code hands it the facts and gets back an amount and a reason.

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Every date key from startKey to endKey, both included. Built from local dates so IST never shifts a day.
export function dateKeysBetween(startKey, endKey) {
  const [sy, sm, sd] = String(startKey).split('-').map(Number);
  const [ey, em, ed] = String(endKey).split('-').map(Number);
  if (![sy, sm, sd, ey, em, ed].every(Number.isFinite)) return [];
  const out = [];
  for (let d = new Date(sy, sm - 1, sd), end = new Date(ey, em - 1, ed); d <= end; d.setDate(d.getDate() + 1)) {
    out.push(keyOf(d));
    if (out.length > 400) break; // a cycle is about a month; this only stops a typo from looping for ever
  }
  return out;
}

// divisor comes from Settings (LOP divisor, normally 26). Anything outside 20..31 falls back to 26, as payroll does for LOP.
const safeDivisor = (d) => {
  const n = Math.trunc(Number(d));
  return n >= 20 && n <= 31 ? n : 26;
};

/**
 * @param enabled     the Settings switch. Off means nothing changes on any payslip.
 * @param baseSalary  the monthly salary the sheet pays (after any appraisal)
 * @param divisor     days a month is divided by (Settings: LOP divisor)
 * @param startKey    first day of THIS employee's salary cycle ('YYYY-MM-DD')
 * @param endKey      last day of it
 * @param todayKey    today; the cycle must be over, so a leave taken later in the cycle can still cancel the extra day
 * @param isWorkingDay (dateKey) => true when the employee is expected to work that day (their schedule, holidays and off days handled by the caller)
 * @param statusOn    (dateKey) => the employee's attendance status that day, lower case, '' when there is no record
 * @returns {{ amount: number, eligible: boolean, note: string }}
 *   Present and late both count as attended. A leave, an absent day, or no record at all on a working day cancels it.
 */
export function unusedLeaveDecision({ enabled, baseSalary, divisor, startKey, endKey, todayKey, isWorkingDay, statusOn }) {
  const none = (note) => ({ amount: 0, eligible: false, note });
  if (!enabled) return none('');
  const base = Number(baseSalary) || 0;
  if (base <= 0) return none('');
  if (!(todayKey > endKey)) return none('Decided after the salary cycle ends.');

  const workingDays = dateKeysBetween(startKey, endKey).filter((dk) => isWorkingDay(dk));
  if (workingDays.length === 0) return none('');

  const missed = workingDays.filter((dk) => {
    const st = String(statusOn(dk) || '').toLowerCase();
    return st !== 'present' && st !== 'late';
  });
  if (missed.length > 0) {
    return none(`No extra day: ${missed.length} working day${missed.length === 1 ? '' : 's'} without attendance (leave or absent).`);
  }

  const amount = Math.round(base / safeDivisor(divisor));
  return { amount, eligible: true, note: `Unused casual leave: 1 day (salary ÷ ${safeDivisor(divisor)}) = ₹${amount.toLocaleString('en-IN')}.` };
}
