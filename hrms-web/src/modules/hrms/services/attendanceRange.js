import { format, subDays, startOfDay, endOfDay, startOfMonth, endOfMonth } from 'date-fns';
import { calcPayrollCycleWindow } from './HrmsFirestoreAdapter';

// One place decides the dates for the staff attendance popup. The fetch, the stats, the log, the CSV and the heading all
// read this, so the heading can never describe a different period than the numbers under it.
export const salaryDayOf = (e) => Number(e?.salaryDay || e?.workSchedule?.salaryDay || e?.cycleCutoffDay || 10);

export const RANGE_TABS = [
  { id: 'last_30', label: 'Last 30 Days' },
  { id: 'salary_cycle', label: 'Salary Cycle' },
  { id: 'this_month', label: 'This Month' },
  { id: 'all', label: 'Last 60 Days' },
  { id: 'last_90', label: 'Last 90 Days' },
];

// Returns { start, end, label }. `end` never passes today: future days have no attendance to show.
// The salary cycle is payroll's own window (calcPayrollCycleWindow), so this popup and the payroll sheet agree.
// cyclesBack picks an earlier salary cycle: each step asks for the cycle holding the day before the current one's start.
export function attendanceRange(type, employee, now = new Date(), cyclesBack = 0) {
  const today = endOfDay(now);
  let start, end, title;
  if (type === 'salary_cycle') {
    ({ start, end } = calcPayrollCycleWindow(salaryDayOf(employee), now));
    for (let i = 0; i < cyclesBack; i += 1) ({ start, end } = calcPayrollCycleWindow(salaryDayOf(employee), subDays(start, 1)));
    title = cyclesBack ? 'Past Salary Cycle' : 'Salary Cycle';
  } else if (type === 'last_90') {
    start = startOfDay(subDays(now, 89)); end = today;
    title = 'Last 90 Days';
  } else if (type === 'this_month') {
    start = startOfMonth(now); end = endOfMonth(now);
    title = format(now, 'MMMM yyyy');
  } else if (type === 'all') {
    start = startOfDay(subDays(now, 59)); end = today;
    title = 'Last 60 Days';
  } else {
    start = startOfDay(subDays(now, 29)); end = today;
    title = 'Last 30 Days';
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const dates = `${format(start, 'dd/MM/yyyy')} – ${format(end, 'dd/MM/yyyy')}`;
  const soFar = end > today;
  return {
    start,
    end: soFar ? today : end,
    // a month's name already says which dates; the others need them spelled out
    label: type === 'this_month' ? `${title}${soFar ? ' (so far)' : ''}` : `${title} (${dates}${soFar ? ', so far' : ''})`,
  };
}
