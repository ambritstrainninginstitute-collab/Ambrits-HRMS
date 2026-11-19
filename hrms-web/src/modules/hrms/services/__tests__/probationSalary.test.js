import { describe, it, expect } from 'vitest';
import { salaryOn, probationEndOf } from '../payrollRules';

const emp = { baseSalary: 30000, probationSalary: 27000, probationEndDate: '2026-11-09' };
describe('R8 probation salary', () => {
  it('27,000 for a cycle starting before / on the end date, 30,000 the day after', () => {
    expect(salaryOn(emp, '2026-10-10').base).toBe(27000);
    expect(salaryOn(emp, '2026-11-09').base).toBe(27000);
    expect(salaryOn(emp, '2026-11-10').base).toBe(30000); // cutoff-day-10 employee: next cycle starts 10 Nov
  });
  it('carries the until/then note for the sheet', () => expect(salaryOn(emp, '2026-10-10').probation).toEqual({ until: '2026-11-09', then: 30000 }));
  it('blank probationSalary = today behaviour', () => {
    expect(salaryOn({ baseSalary: 30000, probationEndDate: '2026-11-09' }, '2026-10-10')).toMatchObject({ base: 30000, change: null });
    expect(salaryOn({ baseSalary: 30000, probationEndDate: '2026-11-09' }, '2026-10-10').probation).toBeUndefined();
  });
  it('a due salaryPlan entry wins', () => {
    expect(salaryOn({ ...emp, salaryPlan: [{ from: '2026-10-01', base: 33000 }] }, '2026-10-10').base).toBe(33000);
  });
  it('no end date -> joining + company days; editing the end date moves the switch', () => {
    expect(probationEndOf({ joiningDate: '2026-10-01' }, 14)).toBe('2026-10-15');
    expect(salaryOn({ ...emp, probationEndDate: '2026-12-09' }, '2026-11-10').base).toBe(27000);
    expect(probationEndOf({})).toBe('');
  });
});

import { salaryBackfills } from '../payrollRules';
describe('salary set on the payroll sheet reaches the employee record', () => {
  const emps = [{ employeeId: 'E1', id: 'doc1' }, { employeeId: 'E2', id: 'doc2', baseSalary: 20000 }, { employeeId: 'E3', id: 'doc3' }, { employeeId: 'E4', id: 'doc4' }];
  it('only a sheet salary the record lacks is written; probation / scheduled-change rows and set records are left alone', () => {
    const rows = [
      { employeeId: 'E1', baseSalary: 30000 },
      { employeeId: 'E2', baseSalary: 25000 },
      { employeeId: 'E3', baseSalary: 18000, probation: { until: '2027-01-01' } },
      { employeeId: 'E4', baseSalary: 0 },
      { employeeId: 'E9', baseSalary: 5000 },
    ];
    expect(salaryBackfills(rows, emps)).toEqual([{ employeeId: 'E1', docId: 'doc1', base: 30000 }]);
  });
});
