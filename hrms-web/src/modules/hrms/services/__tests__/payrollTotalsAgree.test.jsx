// @vitest-environment jsdom
// [money] The dashboard and the reports must show the sheet's gross and net (payrollBreakdown), not their own sums.
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';

vi.mock('../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: null }, storage: {}, functions: 'FN' }));
vi.mock('../HrmsDataAdapter', () => ({ db: new Proxy({}, { get: (_t, k) => (k === 'subscribeToLiveLeaves' || k === 'then' ? undefined : String(k).startsWith('subscribe') ? () => () => {} : async () => []) }) }));
vi.mock('../../../../components/Toast', () => ({ toast: { success: () => {}, error: () => {}, info: () => {} } }));
vi.mock('../../components/attendance/EmployeeAttendanceModal', () => ({ default: () => null }));
vi.mock('../../../../services/AttendanceService', () => ({ default: new Proxy({}, { get: () => async () => ({}) }), computeWorkBreak: () => ({}), fmtMins: () => '' }));
vi.mock('../../../../services/SettingsService', () => ({ default: { isEmployeeWorkingOnDate: () => true, getSettingsForUser: () => ({}), isHoliday: () => false, getHolidayDetails: () => null } }));

import HRDashboard from '../../components/dashboard/HRDashboard';
import HRReports from '../../components/reports/HRReports';
import { payrollBreakdown } from '../payrollRules';

afterEach(cleanup);

const row = {
  id: 'pay-E1', employeeId: 'E1', name: 'A', department: 'X', status: 'Pending', baseSalary: 20000, appraisalPercentage: 10,
  customHra: 3000, customAllowances: 1000, customTax: 500, customPf: 800, customLoanEmi: 1000,
};
const dash = (payroll) => render(<HRDashboard employees={[]} attendance={[]} approvals={[]} liveLeaves={[]} positions={[]} candidates={[]} payroll={payroll} />);
const payTab = (payroll) => {
  const v = render(<HRReports employees={[]} attendanceRegister={[]} payroll={payroll} candidates={[]} />);
  fireEvent.click(v.getByText('Payroll Summary'));
  return v;
};

describe('payroll totals', () => {
  it('the formula itself: gross 26,000, net 23,700', () => {
    expect(payrollBreakdown(row)).toMatchObject({ gross: 26000, deductions: 2300, net: 23700 });
  });
  it('dashboard "Net this cycle" is the sheet net', () => {
    expect(dash([row]).container.textContent).toContain('₹23,700');
  });
  it('dashboard counts a paid row at the net actually paid', () => {
    expect(dash([{ ...row, status: 'Paid', netSalary: 9999 }]).container.textContent).toContain('₹9,999');
  });
  it('reports payroll tab shows the sheet gross and net', () => {
    const text = payTab([row]).container.textContent;
    expect(text).toContain('₹26,000');
    expect(text).toContain('₹23,700');
  });
  it('reports count a paid row at the net actually paid', () => {
    expect(payTab([{ ...row, status: 'Paid', netSalary: 9999 }]).container.textContent).toContain('₹9,999');
  });
});
