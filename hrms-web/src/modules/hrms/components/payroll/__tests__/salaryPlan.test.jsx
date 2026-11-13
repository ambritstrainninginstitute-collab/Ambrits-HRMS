// [money][white-box] Scheduled salary changes, one-click copy of a past payslip, and editing a draft payslip.
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { salaryOn } from '../../../services/payrollRules';
import { amountsOf } from '../payslipArchiveRows';
import PayslipPrint from '../PayslipPrint';
import SalaryPlanCard from '../SalaryPlanCard';

const updateEmployee = vi.fn().mockResolvedValue({});
vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { updateEmployee: (...a) => updateEmployee(...a) } }));

describe('salaryOn: which salary a cycle pays', () => {
  const emp = { baseSalary: 20000, appraisalPercentage: 10, appraisalDate: '2026-06-01',
    salaryPlan: [{ from: '2027-03-10', base: 30000 }, { from: '2027-01-10', base: 25000 }] };
  it('before any change: the salary and hike on record', () => {
    expect(salaryOn(emp, '2026-12-10')).toEqual({ base: 20000, appraisalPercentage: 10, change: null });
  });
  it('a cycle starting on or after a change pays it, latest first; an older hike is dropped', () => {
    expect(salaryOn(emp, '2027-01-10')).toMatchObject({ base: 25000, appraisalPercentage: 0 });
    expect(salaryOn(emp, '2027-02-10').base).toBe(25000);
    expect(salaryOn(emp, '2027-03-10').base).toBe(30000);
  });
  it('a cycle that started the day before the change keeps the old salary', () => {
    expect(salaryOn(emp, '2027-01-09').base).toBe(20000);
  });
  it('a hike granted after the change still applies on top', () => {
    expect(salaryOn({ ...emp, appraisalDate: '2027-02-01' }, '2027-02-10')).toMatchObject({ base: 25000, appraisalPercentage: 10 });
  });
  it('junk entries are ignored', () => {
    expect(salaryOn({ baseSalary: 1, salaryPlan: [{ from: '', base: 9 }, { from: '2020-01-01', base: 0 }, null] }, '2027-01-01').base).toBe(1);
    expect(salaryOn(null, '2027-01-01').base).toBe(0);
  });
});

describe('amountsOf: copying a saved payslip', () => {
  it('a typed payslip copies as typed', () => {
    expect(amountsOf({ netPay: 18000, data: { baseSalary: 15000, grossSalary: 20000 } })).toEqual({ basic: 15000, gross: 20000, deductions: 2000 });
  });
  it('a payroll payslip: gross from its parts, deductions make the same net', () => {
    expect(amountsOf({ netPay: 24500, data: { baseSalary: 22000, hra: 2000, allowances: 1000, customBonus: 500 } })).toEqual({ basic: 22000, gross: 25500, deductions: 1000 });
  });
});

describe('draft payslip editing', () => {
  const draft = { name: 'Asha', employeeId: 'E1', baseSalary: 20000, customHra: 0, netPay: 20000 };
  it('opens as the normal payslip; Edit amounts turns lines into boxes that save on blur', () => {
    const onEdit = vi.fn();
    render(<PayslipPrint payslipData={draft} onEdit={onEdit} onClose={() => {}} />);
    expect(screen.queryByTestId('slip-edit-customHra')).toBeNull();
    fireEvent.click(screen.getByTestId('payslip-edit-toggle'));
    const hra = screen.getByTestId('slip-edit-customHra'); // shown at 0 so it can be filled
    fireEvent.change(hra, { target: { value: '3000' } });
    fireEvent.blur(hra);
    expect(onEdit).toHaveBeenCalledWith('customHra', '3000');
    fireEvent.blur(screen.getByTestId('slip-edit-customPf')); // unchanged: no save
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
  it('a paid payslip (no onEdit) has no edit button', () => {
    render(<PayslipPrint payslipData={{ ...draft, status: 'Paid' }} onClose={() => {}} />);
    expect(screen.queryByTestId('payslip-edit-toggle')).toBeNull();
  });
});

describe('Scheduled salary changes card', () => {
  const emps = [{ id: 'd1', employeeId: 'E1', name: 'Asha', baseSalary: 20000, salaryPlan: [{ from: '2027-06-01', base: 30000 }] }];
  it('refuses a missing amount, then saves the plan sorted and tells the parent', async () => {
    const onSaved = vi.fn();
    render(<SalaryPlanCard employees={emps} onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'E1' } });
    fireEvent.change(screen.getByLabelText('Starts on'), { target: { value: '2027-01-01' } });
    fireEvent.click(screen.getByTestId('salary-plan-add'));
    expect(screen.getByRole('alert').textContent).toMatch(/new monthly salary/);
    expect(updateEmployee).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('New monthly salary'), { target: { value: '25000' } });
    fireEvent.click(screen.getByTestId('salary-plan-add'));
    const plan = [{ from: '2027-01-01', base: 25000, note: '' }, { from: '2027-06-01', base: 30000 }];
    await waitFor(() => expect(updateEmployee).toHaveBeenCalledWith('d1', { salaryPlan: plan }));
    expect(onSaved).toHaveBeenCalledWith('d1', plan);
  });
});

import { arrearsDue } from '../../../services/payrollRules';
import { registerRows, REGISTER_HEADER } from '../payslipArchiveRows';

describe('arrearsDue: a back-dated salary change', () => {
  const emp = { baseSalary: 20000, salaryPlan: [{ from: '2026-08-10', base: 23000 }] };
  const paid = (monthKey, start, base, extra = {}) => ({ monthKey, data: { cycleStartDate: start, baseSalary: base }, ...extra });
  it('sums the shortfall of every paid cycle the change now covers; earlier cycles and typed payslips do not count', () => {
    const slips = [paid('2026-08', '2026-07-10', 20000), paid('2026-09', '2026-08-10', 20000), paid('2026-10', '2026-09-10', 20000),
      paid('2026-11', '2026-10-10', 23000), { monthKey: '2026-12', source: 'manual', data: { baseSalary: 1 } }];
    expect(arrearsDue(emp, slips)).toEqual({ total: 6000, cycles: ['2026-09', '2026-10'] });
  });
  it('a hike granted after the change is part of what should have been paid', () => {
    expect(arrearsDue({ ...emp, appraisalPercentage: 10, appraisalDate: '2026-08-20' }, [paid('2026-09', '2026-08-10', 20000)]).total).toBe(5300);
  });
  it('a cut is not turned into a negative arrear', () => {
    expect(arrearsDue({ baseSalary: 20000, salaryPlan: [{ from: '2026-08-10', base: 15000 }] }, [paid('2026-09', '2026-08-10', 20000)]).total).toBe(0);
  });
});

describe('salary register', () => {
  it('one line per payslip, every component, net = gross - deductions; typed ones marked and not booked in AIMS', () => {
    const rows = registerRows([
      { employeeId: 'E1', name: 'Asha', monthKey: '2026-10', cycleLabel: '10 Sep - 9 Oct', netPay: 23300, paidDate: '2026-10-12', payMethod: 'UPI', paidBy: 'hr@x',
        data: { baseSalary: 22000, hra: 1000, customArrears: 500, lopDeduction: 200, txnId: 'U1' } },
      { employeeId: 'E2', name: 'Bilal', monthKey: '2026-09', netPay: 9000, paidDate: '2026-09-30', payMethod: 'Cash', source: 'manual', data: { baseSalary: 8000, grossSalary: 10000 } },
      { employeeId: 'E3', name: 'C', monthKey: '2026-10', netPay: 1, aimsSyncFailed: { error: 'x' }, data: { baseSalary: 1 } },
    ]);
    const col = (r, name) => r[REGISTER_HEADER.indexOf(name)];
    expect(rows[0].length).toBe(REGISTER_HEADER.length);
    expect([col(rows[0], 'Arrears'), col(rows[0], 'Gross'), col(rows[0], 'Total deductions'), col(rows[0], 'Net paid')]).toEqual([500, 23500, 200, 23300]);
    expect([col(rows[0], 'Paid on'), col(rows[0], 'Reference'), col(rows[0], 'AIMS')]).toEqual(['12/10/2026', 'U1', 'Booked']);
    expect([col(rows[1], 'Gross'), col(rows[1], 'Total deductions'), col(rows[1], 'Source'), col(rows[1], 'AIMS')]).toEqual([10000, 1000, 'Recorded later (typed)', 'Not booked']);
    expect(col(rows[2], 'AIMS')).toBe('FAILED - retry');
  });
});
