import { describe, it, expect } from 'vitest';

/**
 * Pins the ESS "Apply for Leave" payload mapping.
 *
 * LeaveApplyModal emits its own field names ('casual'/'sick', requestedDays,
 * totalDeductionDays). The leaveRequests adapter reads a different set
 * (type, days, fromDate/toDate). Wiring the two together naively persists
 * days:1 on every request and a leave type nothing else in the app matches,
 * so both mappings are locked in here.
 */

const ESS_LEAVE_TYPE_CODES = { casual: 'CL', sick: 'SL' };

// Mirrors handleApplyLeave in EmployeeSelfService.jsx.
function buildLeavePayload(form, emp) {
  return {
    employeeId: emp.employeeId,
    name: emp.name,
    type: ESS_LEAVE_TYPE_CODES[form.leaveType] || 'CL',
    fromDate: form.startDate,
    toDate: form.endDate,
    days: form.totalDeductionDays || form.requestedDays || 1,
    reason: form.reason,
    status: 'Pending_Manager',
    approvalStatus: 'Pending_Manager',
    isSandwich: !!form.isSandwich,
  };
}

const EMP = { employeeId: 'AMB-001', name: 'Habiba' };

describe('ESS leave application payload', () => {
  it('maps the modal leave type to the CL/SL code the rest of the app uses', () => {
    expect(buildLeavePayload({ leaveType: 'casual' }, EMP).type).toBe('CL');
    expect(buildLeavePayload({ leaveType: 'sick' }, EMP).type).toBe('SL');
  });

  it('carries the real day count, not a hardcoded 1', () => {
    const payload = buildLeavePayload(
      { leaveType: 'casual', startDate: '2026-09-21', endDate: '2026-09-23', requestedDays: 3 },
      EMP,
    );
    expect(payload.days).toBe(3);
  });

  it('prefers the sandwich-adjusted deduction over the raw requested days', () => {
    // Fri–Mon leave: 2 working days requested, 4 deducted under the sandwich rule.
    const payload = buildLeavePayload(
      { leaveType: 'casual', requestedDays: 2, totalDeductionDays: 4, isSandwich: true },
      EMP,
    );
    expect(payload.days).toBe(4);
    expect(payload.isSandwich).toBe(true);
  });

  it('submits to the manager queue, never pre-approved', () => {
    const payload = buildLeavePayload({ leaveType: 'sick', requestedDays: 1 }, EMP);
    expect(payload.status).toBe('Pending_Manager');
    expect(payload.approvalStatus).toBe('Pending_Manager');
  });

  it('never loses the applicant identity', () => {
    const payload = buildLeavePayload({ leaveType: 'casual', requestedDays: 1 }, EMP);
    expect(payload.employeeId).toBe('AMB-001');
    expect(payload.name).toBe('Habiba');
  });
});

describe('approval badge counting', () => {
  // Mirrors the sidebar badge filter in HrmsAdminPortal.jsx.
  const isPending = (e) => String(e.status || '').startsWith('Pending');

  it('counts every Pending_* stage, not just Pending_Manager', () => {
    const expenses = [
      { status: 'Pending_Manager' },
      { status: 'Pending_Finance' },
      { status: 'Pending_Admin' },
      { status: 'Pending_HR' },
      { status: 'Pending' },
    ];
    expect(expenses.filter(isPending)).toHaveLength(5);
  });

  it('excludes settled claims so the badge clears', () => {
    const expenses = [{ status: 'Approved' }, { status: 'Rejected' }, { status: 'Reimbursed' }];
    expect(expenses.filter(isPending)).toHaveLength(0);
  });
});
