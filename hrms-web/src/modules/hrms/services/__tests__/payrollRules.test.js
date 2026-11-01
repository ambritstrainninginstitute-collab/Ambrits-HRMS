import { paidEarlierOf } from '../payrollRules';
import { describe, it, expect } from 'vitest';
import {
  savedBelongsToCycle, savedForCycle, cycleRolloverFields, cycleIncentives,
  withSavedIncentive, payrollBreakdown, exitKeyOf,
} from '../payrollRules';
import { normalizeLeaveDoc } from '../HrmsFirestoreAdapter';

const S = '2026-09-10', E = '2026-10-09';

describe('payroll cycle rollover (one pay-<id> doc per employee)', () => {
  it('stamped doc belongs only to its own cycle', () => {
    expect(savedBelongsToCycle({ cycleEndDate: E, status: 'Paid' }, S, E)).toBe(true);
    expect(savedBelongsToCycle({ cycleEndDate: '2026-09-09', status: 'Paid' }, S, E)).toBe(false);
  });
  it('legacy Paid doc: paid after this cycle ended = this cycle, older = previous', () => {
    expect(savedBelongsToCycle({ status: 'Paid', paidDate: '2026-10-12' }, S, E)).toBe(true);
    expect(savedBelongsToCycle({ status: 'Paid', paidDate: '2026-09-12' }, S, E)).toBe(false);
    expect(savedBelongsToCycle({ status: 'Paid' }, S, E)).toBe(false);
  });
  it('legacy unpaid doc stays with the current cycle', () => {
    expect(savedBelongsToCycle({ status: 'In Review', customBonus: 500 }, S, E)).toBe(true);
  });
  it('previous-cycle doc keeps salary structure, drops status/bonus/paid fields', () => {
    const v = savedForCycle({ id: 'pay-A', status: 'Paid', customBonus: 900, customHra: 3000, baseSalary: 20000, cycleEndDate: '2026-09-09' }, S, E);
    expect(v).toEqual({ id: 'pay-A', customHra: 3000, baseSalary: 20000 });
  });
  it('rollover write clears old per-cycle fields and keeps them under previousCycle', () => {
    const r = cycleRolloverFields({ status: 'Paid', paidDate: '2026-09-12', customBonus: 900 }, { customBonus: 100, cycleStartDate: S, cycleEndDate: E });
    expect(r.clear.sort()).toEqual(['paidDate', 'status']);
    expect(r.previousCycle).toEqual({ status: 'Paid', paidDate: '2026-09-12', customBonus: 900 });
    expect(cycleRolloverFields({ cycleEndDate: E, status: 'Approved' }, { status: 'Paid', cycleStartDate: S, cycleEndDate: E })).toBeNull();
  });
});

describe('incentives', () => {
  const items = [{ date: '2026-09-20', amount: 100 }, { amount: 999 }, { date: '2026-08-01', amount: 50 }];
  it('undated and out-of-cycle items are excluded', () => {
    expect(cycleIncentives(items, S, E).map((i) => i.amount)).toEqual([100]);
  });
  it("HR's saved customIncentive wins over AIMS", () => {
    expect(withSavedIncentive({ customIncentive: 0 }, { customIncentive: 700, incentiveCount: 3 }).customIncentive).toBe(0);
    expect(withSavedIncentive({}, { customIncentive: 700 }).customIncentive).toBe(700);
  });
});

describe('net pay (admin and ESS share one formula)', () => {
  it('includes HRA, allowances, appraisal, statutory and loan deductions', () => {
    const b = payrollBreakdown({ baseSalary: 20000, appraisalPercentage: 10, customHra: 5000, customAllowances: 1000, customPf: 1800, customLoanEmi: 500, lopDeduction: 300 });
    expect(b.gross).toBe(28000);
    expect(b.net).toBe(28000 - 1800 - 500 - 300);
  });
  it('unsaved draft base overrides the row base', () => {
    expect(payrollBreakdown({ baseSalary: 1 }, {}, '10000').net).toBe(10000);
  });
  it('negative overtime hours never reduce pay', () => {
    const row = { baseSalary: 26000, shiftHours: 8, wageDays: 26 };
    expect(payrollBreakdown({ ...row, overtimeHours: -5 }).overtime).toBe(0);
    expect(payrollBreakdown({ ...row, overtimeHours: -5 }).gross).toBe(26000);
    expect(payrollBreakdown({ ...row, overtimeHours: 5 }).overtime).toBe(625);
  });
});

describe('leave normalization', () => {
  it('no employee id -> skipped (null), never AMB-001', () => {
    expect(normalizeLeaveDoc('x', { startDate: '2026-10-01' })).toBeNull();
  });
  it('keeps a custom leave type and does not default a missing date to today', () => {
    const l = normalizeLeaveDoc('y', { employeeId: 'E1', leaveType: 'Marriage Leave' });
    expect(l.type).toBe('Marriage Leave');
    expect(l.fromDate).toBeNull();
    expect(l.endDate).toBeNull();
    expect(normalizeLeaveDoc('z', { employeeId: 'E1', leaveType: 'sl', startDate: '2026-10-01' }).type).toBe('SL');
  });
});

describe('exitKeyOf: the last working day on file', () => {
  it('a separation or exit date is the last working day, notice period included', () => {
    expect(exitKeyOf({ status: 'Separated', separationDate: '2026-10-15' })).toBe('2026-10-15');
    expect(exitKeyOf({ status: 'Notice Period', separationDate: '2026-12-01' })).toBe('2026-12-01');
    expect(exitKeyOf({ status: 'Relieved', exitDate: '2026-10-20T00:00:00' })).toBe('2026-10-20');
  });
  it('no date on file: keep paying, never silently stop pay', () => {
    expect(exitKeyOf({ status: 'Separated' })).toBe('');
    expect(exitKeyOf({ status: 'Active' })).toBe('');
    expect(exitKeyOf({ status: 'Relieved', separationDate: null })).toBe('');
    expect(exitKeyOf({ status: 'Relieved', separationDate: 'junk' })).toBe('');
  });
});

describe('Paid row keeps the paid figures', () => {
  const row = { baseSalary: 20000, customLoanEmi: 1000, loan: { principal: 5000, recovered: 4000 } };
  it('before paying: EMI 1000, net 19000', () => {
    expect(payrollBreakdown(row)).toMatchObject({ loanEmi: 1000, net: 19000 });
  });
  it('after paying (loan now fully recovered, AIMS incentive changed): frozen EMI and net win', () => {
    const paid = { ...row, loan: { principal: 5000, recovered: 5000 }, customIncentive: 0, status: 'Paid', paidLoanEmi: 1000, netSalary: 19000 };
    expect(payrollBreakdown(paid)).toMatchObject({ loanEmi: 1000, net: 19000 });
    expect(payrollBreakdown({ ...paid, baseSalary: 25000 }).net).toBe(19000); // base edited on the employee after payment
    expect(payrollBreakdown({ ...paid, status: 'Pending' })).toMatchObject({ loanEmi: 0, net: 20000 }); // unpaid rows stay live
  });
  it('legacy Paid row without frozen fields still computes', () => {
    expect(payrollBreakdown({ ...row, status: 'Paid' }).net).toBe(19000);
  });
});

describe('paidEarlierOf: Undo stays reachable after the row moved to the running cycle', () => {
  const paid = { status: 'Paid', cycleStartDate: '2026-09-10', cycleEndDate: '2026-10-09', cycleWindowLabel: '10/09 – 09/10', paidDate: '2026-11-01', loanRecovered: 500, name: 'A' };
  it('a doc still Paid for the finished cycle names that cycle, on the running row', () => {
    expect(paidEarlierOf(paid, '2026-10-10', '2026-11-09')).toEqual({ cycleStartDate: '2026-09-10', cycleEndDate: '2026-10-09', cycleWindowLabel: '10/09 – 09/10', paidDate: '2026-11-01', loanRecovered: 500 });
  });
  it('nothing when the doc is for this cycle, not Paid, or missing', () => {
    expect(paidEarlierOf(paid, '2026-09-10', '2026-10-09')).toBeNull();
    expect(paidEarlierOf({ ...paid, status: 'Pending' }, '2026-10-10', '2026-11-09')).toBeNull();
    expect(paidEarlierOf(undefined, '2026-10-10', '2026-11-09')).toBeNull();
  });
});
