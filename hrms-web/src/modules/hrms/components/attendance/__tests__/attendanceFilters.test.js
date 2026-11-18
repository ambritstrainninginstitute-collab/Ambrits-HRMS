import { describe, it, expect } from 'vitest';
import { dayStatus, matchesStatus } from '../attendanceFilters';

describe('R2 attendance status filter', () => {
  it('classifies days', () => {
    expect(dayStatus({ status: 'Late' })).toBe('late');
    expect(dayStatus({ status: 'on_leave' })).toBe('leave');
    expect(dayStatus(null, { isWorkingDay: true })).toBe('absent');
    expect(dayStatus(null, { isWorkingDay: false })).toBe('holiday');
    expect(dayStatus(null, { isWorkingDay: true, isPast: false })).toBe('none');
  });
  it('last-90 + Absent keeps only absent days', () => {
    const days = [{ r: { status: 'present' } }, { r: null }, { r: { status: 'late' } }, { r: { status: 'absent' } }];
    expect(days.filter((d) => matchesStatus(dayStatus(d.r), 'absent'))).toHaveLength(2);
    expect(days.filter((d) => matchesStatus(dayStatus(d.r), ''))).toHaveLength(4);
  });
});
