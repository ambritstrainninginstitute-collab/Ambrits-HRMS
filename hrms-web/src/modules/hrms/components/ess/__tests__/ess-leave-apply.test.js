import { describe, it, expect } from 'vitest';
import { buildLeaveBalanceRows } from '../../../services/leaveLedger';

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
  // The real function, not a copy — the old mirror encoded the same wrong
  // formula as the component, so it passed while staff saw "30 LOP used".
  const TYPES = [
    { id: 'CL', quota: 12 }, { id: 'SL', quota: 8 }, { id: 'EL', quota: 10 },
    { id: 'AL', quota: 15 }, { id: 'LOP', quota: 30 },
  ];
  const Y = '2026';
  const row = (rows, id) => rows.find((r) => r.id === id);

  it('no leave taken = 0 used for every type (the "30 LOP used" bug)', () => {
    const rows = buildLeaveBalanceRows(TYPES, { casual: 6, sick: 6, earned: 0, unpaid: 0 }, [], Y);
    for (const r of rows) expect(r.used).toBe(0);
    expect(row(rows, 'LOP').remaining).toBe(30);
  });

  it('counts used from approved requests of that type this year', () => {
    const rows = buildLeaveBalanceRows(TYPES, { casual: 4 }, [
      { type: 'CL', days: 2, status: 'Approved', startDate: '2026-03-02' },
      { type: 'LOP', days: 3, status: 'Approved', startDate: '2026-05-10' },
      { type: 'CL', days: 5, status: 'Approved', startDate: '2025-12-01' }, // last year
      { type: 'CL', days: 1, status: 'Rejected', startDate: '2026-04-01' },
    ], Y);
    expect(row(rows, 'CL').used).toBe(2);
    expect(row(rows, 'LOP').used).toBe(3);
    expect(row(rows, 'LOP').remaining).toBe(27);
  });

  it('reads the stored balance as remaining for CL/SL/EL (no double deduction)', () => {
    // Approval already took casual 6 -> 4; the ledger must not subtract again.
    const rows = buildLeaveBalanceRows(TYPES, { casual: 4, sick: 6 },
      [{ type: 'CL', days: 2, status: 'Approved', startDate: '2026-01-05' }], Y);
    expect(row(rows, 'CL').remaining).toBe(4);
  });

  it('never reads `unpaid` as an LOP balance, even when it has gone negative', () => {
    const rows = buildLeaveBalanceRows(TYPES, { unpaid: -3 }, [], Y);
    expect(row(rows, 'LOP').remaining).toBe(30);
    expect(row(rows, 'LOP').used).toBe(0);
  });

  it('pending leave is shown separately and never deducted', () => {
    const rows = buildLeaveBalanceRows(TYPES, { casual: 6 },
      [{ type: 'CL', days: 3, status: 'Pending_Manager', startDate: '2026-02-01' }], Y);
    expect(row(rows, 'CL').remaining).toBe(6);
    expect(row(rows, 'CL').pendingDays).toBe(3);
    expect(row(rows, 'CL').used).toBe(0);
  });

  it('types with no stored bucket use quota minus approved days', () => {
    const rows = buildLeaveBalanceRows(TYPES, {},
      [{ type: 'AL', days: 4, status: 'Approved', startDate: '2026-06-01' }], Y);
    expect(row(rows, 'AL').remaining).toBe(11);
  });

  it('a corrupted stored balance (non-numeric) falls back to quota-minus-used instead of showing NaN', () => {
    // FINDING: a garbage value in Firestore's leaveBalance.casual (bad import,
    // manual edit, legacy string field) used to flow straight through
    // Number()/Math.max into a literal "NaN days remaining" on the ESS screen.
    const rows = buildLeaveBalanceRows(TYPES, { casual: 'corrupted' }, [], Y);
    expect(Number.isFinite(row(rows, 'CL').remaining)).toBe(true);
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
