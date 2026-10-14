import { describe, it, expect } from 'vitest';
import { filterPayslips, years, monthKeyOf, monthName, emptyMessage } from '../payslipArchiveRows';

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
    expect(years(rows, new Date('2026-10-12'))).toEqual([2026, 2025, 2024, 2023, 2022]);
    expect(years([], new Date('2026-10-12'))[0]).toBe(2026);
    expect(years([{ year: 2019 }], new Date('2026-10-12'))).toContain(2019);
    expect(monthName(10)).toBe('October');
  });
  it('says exactly what is missing', () => {
    expect(emptyMessage({ year: '2026', month: '9', hasAny: true })).toBe('Payslip data not available for September 2026.');
    expect(emptyMessage({ month: '9', hasAny: false })).toBe('Payslip data not available for September (any year).');
    expect(emptyMessage({ year: '2024', hasAny: false })).toBe('Payslip data not available for 2024.');
    expect(emptyMessage({ hasAny: true })).toMatch(/No payslip matches/);
    expect(emptyMessage({ hasAny: false, admin: false })).toMatch(/appear here after each salary is paid/);
  });
  it('month key comes from the cycle end, then the paid date', () => {
    expect(monthKeyOf({ cycleEndDate: '2026-10-09', paidDate: '2026-10-12' })).toBe('2026-10');
    expect(monthKeyOf({ paidDate: '2026-11-02' })).toBe('2026-11');
    expect(monthKeyOf({})).toBe('');
  });
});
