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

import { monthRange, buildManualPayslip } from '../payslipArchiveRows';
describe('past payslips in bulk + bank details', () => {
  it('lists every month in a range, across a year end', () => {
    expect(monthRange('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
    expect(monthRange('2026-03', '')).toEqual(['2026-03']);
    expect(monthRange('2026-03', '2026-01')).toEqual(['2026-03']);
  });
  it('keeps the typed bank account and reference number', () => {
    const p = buildManualPayslip({ employee: { employeeId: 'E1' }, monthKey: '2026-01', gross: 100, paidDate: '2026-01-31', payMethod: 'Bank Transfer', bankAccount: ' 123 ', txnId: 'UTR9' }, '2026-11-12');
    expect(p).toMatchObject({ bankAccount: '123', txnId: 'UTR9', netPay: 100 });
  });
});

import { vi } from 'vitest';
vi.mock('../../../../../config/firebase', () => ({ functions: {} }));
import { payslipMailData } from '../../../services/hrMailClient';
describe('payslip mail', () => {
  it('names the pay month and the paid figures', () => {
    const m = payslipMailData({ to: 'a@b.co', payslip: { name: 'Asha', cycleEndDate: '2026-10-09', netPay: 25000, paidDate: '2026-10-12', payMethod: 'Bank Transfer', txnId: 'UTR9' } });
    expect(m.kind).toBe('payslip');
    expect(m.payload.subject).toBe('Payslip for October 2026 - Ambrits Training Hub');
    expect(m.payload.body).toMatch(/Dear Asha[\s\S]*Net pay: Rs. 25,000[\s\S]*Paid on: 12-10-2026[\s\S]*Bank Transfer[\s\S]*UTR9/);
  });
});

import { editTrail } from '../payslipArchiveRows';
describe('R5 edit trail', () => {
  it('one row per changed field, none when unchanged', () => {
    expect(editTrail({ paidDate: '2026-10-01', payMethod: 'Cash' }, { paidDate: '2026-09-30', payMethod: 'Cash' }, 'hr@x', '2026-11-16'))
      .toEqual([{ at: '2026-11-16', by: 'hr@x', field: 'paidDate', from: '2026-10-01', to: '2026-09-30' }]);
    expect(editTrail({ txnId: 'A' }, { txnId: 'A' }, 'hr@x', 't')).toEqual([]);
  });
});

describe('R1 employee filter', () => {
  const rows = [{ employeeId: 'A', year: 2026, month: 10, name: 'Asha' }, { employeeId: 'A', year: 2025, month: 3, name: 'Asha' }, { employeeId: 'B', year: 2026, month: 10, name: 'Ben' }];
  it('employeeId x year x month', () => {
    expect(filterPayslips(rows, { employeeId: 'A' })).toHaveLength(2);
    expect(filterPayslips(rows, { employeeId: 'A', year: 2026 })).toHaveLength(1);
    expect(filterPayslips(rows, { employeeId: 'A', year: 2026, month: 3 })).toHaveLength(0);
    expect(filterPayslips(rows, {})).toHaveLength(3);
  });
});

import { paymentsByDay } from '../payslipArchiveRows';
describe('payment log by date', () => {
  const rows = [
    { name: 'B', paidDate: '2026-11-12', netPay: 100 }, { name: 'A', paidDate: '2026-11-12', netPay: 50 },
    { name: 'C', data: { paidDate: '2026-10-05' }, netPay: 70 }, { name: 'D', netPay: 1 },
  ];
  it('newest day first, each day totalled, names sorted, undated last', () => {
    expect(paymentsByDay(rows)).toEqual([
      { day: '2026-11-12', list: [rows[1], rows[0]], total: 150 },
      { day: '2026-10-05', list: [rows[2]], total: 70 },
      { day: '', list: [rows[3]], total: 1 },
    ]);
  });
  it('date range', () => expect(paymentsByDay(rows, { from: '2026-11-01' }).map((d) => d.day)).toEqual(['2026-11-12']));
});
