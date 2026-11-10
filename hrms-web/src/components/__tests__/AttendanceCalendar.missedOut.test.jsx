import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { format } from 'date-fns';
import AttendanceCalendar from '../AttendanceCalendar';

const month = new Date(2025, 0, 1); // past month, so every day is before today
const rec = (dateKey, extra) => ({ dateKey, status: 'Present', ...extra });

describe('AttendanceCalendar forgot-check-out mark', () => {
  it('marks only past days with check-in and no check-out', () => {
    render(<AttendanceCalendar initialMonth={month} showAdminActions={false} records={[
      rec('2025-01-06', { checkInTime: '09:00' }),                         // forgot -> ⚠️
      rec('2025-01-07', { checkInTime: '09:00', checkOutTime: '18:00' }),  // complete
      rec('2025-01-08', {}),                                               // no punch
    ]} />);
    expect(screen.getAllByTestId('missed-out')).toHaveLength(1);
  });

  it('does not mark today (employee may still check out)', () => {
    const today = new Date();
    const dk = format(today, 'yyyy-MM-dd');
    render(<AttendanceCalendar initialMonth={today} showAdminActions={false}
      records={[rec(dk, { checkInTime: '09:00' })]} />);
    expect(screen.queryByTestId('missed-out')).toBeNull();
  });
});
