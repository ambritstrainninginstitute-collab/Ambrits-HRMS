import { describe, it, expect } from 'vitest';
import { filterPayslips, years, monthKeyOf, monthName } from '../payslipArchiveRows';

const rows = [
  { id: 'a', employeeId: 'E1', name: 'Asha', year: 2026, month: 10 },
  { id: 'b', employeeId: 'E2', name: 'Bilal', year: 2026, month: 9 },
  { id: 'c', employeeId: 'E1', name: 'Asha', year: 2025, month: 12 },
];
describe('payslip archive helpers', () => {
  it('filters by year, month and name/id', () => {
    expect(filterPayslips(rows, { year: '2026' }).map((r) => r.id)).toEqual(['a', 'b']);
    expect(filterPayslips(rows, { year: '2026', month: '9' }).map((r) => r.id)).toEqual(['b']);
    expect(filterPayslips(rows, { q: 'asha' }).map((r) => r.id)).toEqual(['a', 'c']);
    expect(filterPayslips(rows, { q: 'e2' }).map((r) => r.id)).toEqual(['b']);
    expect(filterPayslips(rows, {}).length).toBe(3);
  });
  it('lists years newest first and names months', () => {
    expect(years(rows)).toEqual([2026, 2025]);
    expect(monthName(10)).toBe('October');
  });
  it('month key comes from the cycle end, then the paid date', () => {
    expect(monthKeyOf({ cycleEndDate: '2026-10-09', paidDate: '2026-10-12' })).toBe('2026-10');
    expect(monthKeyOf({ paidDate: '2026-11-02' })).toBe('2026-11');
    expect(monthKeyOf({})).toBe('');
  });
});
