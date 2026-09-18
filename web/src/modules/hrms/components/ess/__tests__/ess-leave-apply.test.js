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

describe('ESS leave balance ledger', () => {
  // Mirrors leaveBalanceRows in EmployeeSelfService.jsx.
  const FIELD = { CL: 'casual', SL: 'sick', EL: 'earned', LOP: 'unpaid' };
  const TYPES = [
    { id: 'CL', quota: 12 }, { id: 'SL', quota: 8 }, { id: 'EL', quota: 10 },
    { id: 'AL', quota: 15 }, { id: 'LOP', quota: 30 },
  ];

  function buildRows(leaveBalance, myLeave = []) {
    const pending = myLeave.filter((l) => String(l.status || '').toLowerCase().startsWith('pending'));
    return TYPES.map((t) => {
      const field = FIELD[t.id];
      const stored = field && leaveBalance[field] != null ? Number(leaveBalance[field]) : null;
      const remaining = stored != null ? Math.max(0, stored) : t.quota ?? null;
      const used = t.quota != null && remaining != null ? Math.max(0, t.quota - remaining) : 0;
      const pendingDays = pending.filter((l) => l.type === t.id)
        .reduce((s, l) => s + (Number(l.days) || 1), 0);
      return { ...t, used, pendingDays, remaining };
    });
  }

  it('reads the stored balance instead of deducting approved leave twice', () => {
    // Adapter already decremented casual 6 -> 4 when this 2-day leave was
    // approved. The ledger must show 4, not subtract the 2 days again to 2.
    const rows = buildRows(
      { casual: 4, sick: 6 },
      [{ type: 'CL', days: 2, status: 'Approved' }],
    );
    expect(rows.find((r) => r.id === 'CL').remaining).toBe(4);
  });

  it('agrees with the KPI tile, which reads the same stored field', () => {
    const balance = { casual: 6, sick: 6, unpaid: 0 };
    const rows = buildRows(balance, [{ type: 'CL', days: 2, status: 'Approved' }]);
    expect(rows.find((r) => r.id === 'CL').remaining).toBe(balance.casual);
  });

  it('never deducts pending leave from the remaining balance', () => {
    const rows = buildRows({ casual: 6 }, [{ type: 'CL', days: 3, status: 'Pending_Manager' }]);
    const cl = rows.find((r) => r.id === 'CL');
    expect(cl.remaining).toBe(6);
    expect(cl.pendingDays).toBe(3);
  });

  it('shows the full quota for types with no stored bucket', () => {
    // AL has no balance field — it must not borrow LOP's 'unpaid' figure.
    const rows = buildRows({ casual: 6, unpaid: 0 });
    expect(rows.find((r) => r.id === 'AL').remaining).toBe(15);
  });

  it('derives used days from quota minus remaining', () => {
    const rows = buildRows({ casual: 4 });
    expect(rows.find((r) => r.id === 'CL').used).toBe(8);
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
