import { describe, it, expect } from 'vitest';
import { salaryDayOf, salaryCycleEndingIn, calcPayrollCycleWindow } from '../salaryCycle';

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
describe('one salary cycle everywhere', () => {
  it('salary day: HR copy first, then the attendance copy, then 10', () => {
    expect(salaryDayOf({ salaryDay: 19, workSchedule: { salaryDay: 10 } })).toBe(19);
    expect(salaryDayOf({ workSchedule: { salaryDay: 6 } })).toBe(6);
    expect(salaryDayOf({})).toBe(10);
    expect(salaryDayOf({ salaryDay: 45 })).toBe(10);
  });
  it('attendance cycle for November = payroll cycle ending in November (10 Oct - 9 Nov)', () => {
    const c = salaryCycleEndingIn(10, new Date(2026, 10, 18));
    expect([key(c.start), key(c.end)]).toEqual(['2026-10-10', '2026-11-09']);
    const p = calcPayrollCycleWindow(10, new Date(2026, 10, 1)); // payroll's window containing 1 Nov
    expect([key(p.start), key(p.end)]).toEqual([key(c.start), key(c.end)]);
  });
});
