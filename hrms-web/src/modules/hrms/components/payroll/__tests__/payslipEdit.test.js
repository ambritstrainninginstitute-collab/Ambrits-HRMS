import { describe, it, expect } from 'vitest';
import { componentsOf, totalsOf, applyComponents } from '../payslipEdit';

describe('payslip edit: every amount editable, totals recomputed', () => {
  it('payroll payslip opens with its lines and its saved net', () => {
    const d = { baseSalary: 30000, customHra: 5000, hra: 4000, customIncentive: 2000, pf: 1800, pt: 200, lopDeduction: 1000, netPay: 34000 };
    const v = componentsOf(d);
    expect(v.hra).toBe(5000); // the override printed, so it is what is edited
    expect(totalsOf(v)).toEqual({ gross: 37000, deductions: 3000, net: 34000 });
  });
  it('typed payslip (gross + deductions only) opens on the same net', () => {
    const v = componentsOf({ baseSalary: 20000, grossSalary: 25000, totalDeductions: 1000, netPay: 24000 });
    expect(totalsOf(v)).toEqual({ gross: 25000, deductions: 1000, net: 24000 });
  });
  it('editing a line recomputes gross, deductions and net and keeps aliases in step', () => {
    const v = componentsOf({ baseSalary: 30000, netPay: 30000 });
    const out = applyComponents({ baseSalary: 30000, customHra: 1 }, { ...v, hra: '5000', pf: 1800 });
    expect(out).toMatchObject({ grossSalary: 35000, totalDeductions: 1800, netPay: 33200, netSalary: 33200, hra: 5000, customHra: 5000, customPf: 1800 });
  });
  it('refuses negative or impossible amounts', () => {
    expect(() => applyComponents({}, { baseSalary: -1 })).toThrow(/Basic/);
    expect(() => applyComponents({}, { baseSalary: 100, otherDeduction: 200 })).toThrow(/more than the gross/);
  });
});

describe('opening and saving with no change never moves the net (AIMS follows it)', () => {
  const shapes = {
    tracked_loan: { baseSalary: 30000, customLoanEmi: 5000, loanEmi: 2000, loanBalance: 2000, pf: 200, netPay: 27800 },
    overrides_differ: { baseSalary: 30000, customTax: 900, tax: 500, customPf: 100, pf: 300, netPay: 29200 },
    typed: { baseSalary: 20000, grossSalary: 25000, totalDeductions: 1000, netPay: 24000, source: 'manual' },
    missing_earning: { baseSalary: 20000, someUnknownBonus: 3000, netPay: 23000 },
  };
  it.each(Object.entries(shapes))('%s', (_, d) => {
    const v = componentsOf(d);
    expect(totalsOf(v).net).toBe(d.netPay);
    expect(applyComponents(d, v).netPay).toBe(d.netPay);
  });
});

import { planFromNextCycle } from '../payslipEdit';
describe('"From now on": new monthly salary from the next cycle', () => {
  it('adds a plan entry the day after the current cycle ends, replacing one on the same day, sorted', () => {
    expect(planFromNextCycle([{ from: '2027-01-10', base: 1 }, { from: '2026-12-10', base: 2 }], '2026-12-09', 32000))
      .toEqual([{ from: '2026-12-10', base: 32000, note: 'Payslip edit: from now on' }, { from: '2027-01-10', base: 1 }]);
  });
  it('month end rolls over', () => expect(planFromNextCycle([], '2026-12-31', 5)[0].from).toBe('2027-01-01'));
});
