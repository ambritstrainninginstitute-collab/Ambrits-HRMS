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
