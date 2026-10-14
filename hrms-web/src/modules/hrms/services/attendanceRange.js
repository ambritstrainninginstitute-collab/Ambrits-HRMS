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
];

// Returns { start, end, label }. `end` never passes today: future days have no attendance to show.
// The salary cycle is payroll's own window (calcPayrollCycleWindow), so this popup and the payroll sheet agree.
export function attendanceRange(type, employee, now = new Date()) {
  const today = endOfDay(now);
  let start, end, title;
  if (type === 'salary_cycle') {
    ({ start, end } = calcPayrollCycleWindow(salaryDayOf(employee), now));
    title = 'Salary Cycle';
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
  const dates = `${format(start, sameYear ? 'd MMM' : 'd MMM yyyy')} – ${format(end, 'd MMM yyyy')}`;
  const soFar = end > today;
  return {
    start,
    end: soFar ? today : end,
    // a month's name already says which dates; the others need them spelled out
    label: type === 'this_month' ? `${title}${soFar ? ' (so far)' : ''}` : `${title} (${dates}${soFar ? ', so far' : ''})`,
  };
}
