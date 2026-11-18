// One status filter for the day list and the calendar. The calendar's own day status wins (it knows holidays and weekly offs);
// the list passes the same keys. There is no stored "half day" status in attendance, so no Half day option is offered.
export const STATUS_OPTIONS = [
  ['', 'All statuses'], ['present', 'Present'], ['late', 'Late'], ['absent', 'Absent'], ['leave', 'Leave'], ['holiday', 'Holiday / Week off'],
];
export const dayStatus = (rec, { isWorkingDay = true, isPast = true } = {}) => {
  const st = String(rec?.status || '').toLowerCase();
  if (st === 'leave' || st === 'on_leave') return 'leave';
  if (st === 'holiday' || st === 'sunday') return 'holiday';
  if (st === 'late' || st === 'present' || st === 'absent') return st;
  if (!rec) return isWorkingDay ? (isPast ? 'absent' : 'none') : 'holiday';
  return 'none';
};
export const matchesStatus = (status, filter) => !filter || status === filter;
