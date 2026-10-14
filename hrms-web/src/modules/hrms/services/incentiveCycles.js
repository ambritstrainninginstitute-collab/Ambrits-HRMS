// Incentive windows for the incentive popup.
//  - cycleForMonth: the past-cycles list. A counselor's own salary cycle, named by the month it is paid in (salary day 10:
//    "May" is 10 Apr to 9 May), using the same window code payroll uses so the popup and the payroll sheet cannot disagree.
//  - calendarMonth / calendarMonthInput: the month filter. Plain calendar month, 1st to last day. No salary cycle in it.
import { cycleDateKeys } from './HrmsFirestoreAdapter';

export function cycleForMonth(salaryDay, year, monthIndex, items = []) {
  // day 15 of the month: Date.setMonth() on the 31st overflows into the next month and skips or repeats cycles
  const { start, end, startKey, endKey } = cycleDateKeys(salaryDay, new Date(year, monthIndex, 15));
  const inCycle = items.filter((it) => it.date && it.date >= startKey && it.date <= endKey);
  return {
    start, end, startKey, endKey,
    items: inCycle,
    total: inCycle.reduce((sum, it) => sum + (it.amount || 0), 0),
    undated: items.filter((it) => !it.date).length, // no enrollment date, so it cannot be placed in any month
  };
}

// The calendar month itself, 1st to last day. This is how incentives are counted.
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function calendarMonth(year, monthIndex, items = []) {
  const start = new Date(year, monthIndex, 1);
  const end = new Date(year, monthIndex + 1, 0); // day 0 of the next month = the last day of this one
  const startKey = dayKey(start);
  const endKey = dayKey(end);
  const inMonth = items.filter((it) => it.date && it.date >= startKey && it.date <= endKey);
  return {
    start, end, startKey, endKey,
    items: inMonth,
    total: inMonth.reduce((sum, it) => sum + (it.amount || 0), 0),
    undated: items.filter((it) => !it.date).length,
  };
}

// 'YYYY-MM' as a month input gives it. null when it is not a real month, so a half-typed value shows everything.
export function calendarMonthInput(ym, items) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(ym || '');
  return m ? calendarMonth(Number(m[1]), Number(m[2]) - 1, items) : null;
}
