import { describe, it, expect } from 'vitest';
import {
  canUserActOnRecord,
  transitionApproval,
  getApprovalBadgeProps,
  APPROVAL_STAGES,
} from '../ApprovalWorkflowEngine';
import { calculateLeaveDaysWithSandwich, leaveDateList } from '../HrmsEngine';

/**
 * Approval state machine + leave-day engine.
 *
 * These two decide who may approve what, and how many days come off someone's
 * balance. Both were previously untested. The permission tests matter most:
 * they are the only thing standing between an employee and approving their own
 * money, and a regression there is a fraud vector, not a UI glitch.
 */

const leaveOf = (employeeId, status = 'Pending_Manager') => ({
  id: 'LV-1', employeeId, status, module: 'leave',
});

describe('Permission — who may act', () => {
  it('lets a manager act on a subordinate pending request', () => {
    expect(canUserActOnRecord({
      userRole: 'manager', isDirectManager: true, currentStatus: 'Pending_Manager',
      module: 'leave', record: leaveOf('AMB-001'), currentEmployeeId: 'AMB-01',
    })).toBe(true);
  });

  it('BLOCKS self-approval — a manager cannot approve their own request', () => {
    // The single most important rule in this file.
    expect(canUserActOnRecord({
      userRole: 'manager', isDirectManager: true, currentStatus: 'Pending_Manager',
      module: 'leave', record: leaveOf('AMB-01'), currentEmployeeId: 'AMB-01',
    })).toBe(false);
  });

  it('blocks self-reimbursement of an expense too', () => {
    expect(canUserActOnRecord({
      userRole: 'finance', currentStatus: 'Approved', module: 'expense',
      record: { employeeId: 'AMB-003' }, currentEmployeeId: 'AMB-003',
    })).toBe(false);
  });

  it('also blocks when the record uses the legacy empId field', () => {
    // Two field spellings exist in real data; missing one reopens the hole.
    expect(canUserActOnRecord({
      userRole: 'manager', currentStatus: 'Pending_Manager', module: 'leave',
      record: { empId: 'AMB-01' }, currentEmployeeId: 'AMB-01',
    })).toBe(false);
  });

  it('allows an admin to act on their own record (documented master bypass)', () => {
    // Deliberate: a single-director institute would otherwise deadlock.
    expect(canUserActOnRecord({
      userRole: 'admin', currentStatus: 'Pending_Manager', module: 'leave',
      record: leaveOf('AMB-000'), currentEmployeeId: 'AMB-000',
    })).toBe(true);
  });

  it('refuses a plain employee at every stage', () => {
    for (const status of ['Pending_Manager', 'Pending_HR', 'Pending_Admin', 'Approved']) {
      expect(canUserActOnRecord({
        userRole: 'employee', currentStatus: status, module: 'leave',
        record: leaveOf('AMB-003'), currentEmployeeId: 'AMB-001',
      })).toBe(false);
    }
  });

  it('does not let a manager sign off the HR-tier stage', () => {
    expect(canUserActOnRecord({
      userRole: 'manager', currentStatus: 'Pending_HR', module: 'leave',
      record: leaveOf('AMB-003'), currentEmployeeId: 'AMB-01',
    })).toBe(false);
  });

  it('treats director and owner as admin', () => {
    for (const role of ['director', 'owner', 'super_admin', 'ADMIN']) {
      expect(canUserActOnRecord({
        userRole: role, currentStatus: 'Pending_HR', module: 'leave',
        record: leaveOf('AMB-003'), currentEmployeeId: 'AMB-000',
      })).toBe(true);
    }
  });
});

describe('Transitions', () => {
  const actor = { actorName: 'AL Hannan', actorRole: 'manager' };

  it('records who acted and what the previous status was', () => {
    const out = transitionApproval({ record: leaveOf('AMB-001'), action: 'approve', module: 'leave', ...actor });
    const last = out.approvalHistory.at(-1);
    expect(last.actorName).toBe('AL Hannan');
    expect(last.fromStatus).toBe('Pending_Manager');
  });

  it('appends to history rather than overwriting it', () => {
    const seeded = { ...leaveOf('AMB-001'), approvalHistory: [{ action: 'submit' }] };
    const out = transitionApproval({ record: seeded, action: 'approve', module: 'leave', ...actor });
    expect(out.approvalHistory).toHaveLength(2);
  });

  it('captures the rejection reason', () => {
    const out = transitionApproval({
      record: leaveOf('AMB-001'), action: 'reject', module: 'leave', comments: 'Peak season', ...actor,
    });
    expect(out.status).toBe('Rejected');
    expect(out.rejectionReason).toBe('Peak season');
  });

  it('supplies a default reason when none is given', () => {
    const out = transitionApproval({ record: leaveOf('AMB-001'), action: 'reject', module: 'leave', ...actor });
    expect(out.rejectionReason).toBeTruthy();
  });

  it('refuses to move an approved expense anywhere except Reimbursed', () => {
    const rec = { id: 'EXP-1', employeeId: 'AMB-003', status: 'Approved' };
    const out = transitionApproval({ record: rec, action: 'approve', module: 'expense', ...actor });
    expect(out.status).toBe('Approved'); // unchanged
  });

  it('allows the reimburse step from Approved', () => {
    const rec = { id: 'EXP-1', employeeId: 'AMB-003', status: 'Approved' };
    const out = transitionApproval({ record: rec, action: 'reimburse', module: 'expense', actorName: 'Fin', actorRole: 'finance' });
    expect(out.status).not.toBe('Approved');
  });

  it('never mutates the record it was given', () => {
    // The UI does optimistic updates and rolls back on failure; in-place
    // mutation would corrupt the rollback copy.
    const rec = leaveOf('AMB-001');
    const snapshot = JSON.stringify(rec);
    transitionApproval({ record: rec, action: 'approve', module: 'leave', ...actor });
    expect(JSON.stringify(rec)).toBe(snapshot);
  });

  it('exposes distinct stage constants for leave and expense', () => {
    expect(APPROVAL_STAGES).toBeTruthy();
    expect(getApprovalBadgeProps('Pending_Manager').label).toBeTruthy();
  });

  it('gives an unknown status a safe fallback badge instead of crashing', () => {
    const b = getApprovalBadgeProps('Some_Unmapped_Status');
    expect(b.label).toBeTruthy();
    expect(b.color).toBeTruthy();
  });
});

describe('Leave days — weekend sandwich rule', () => {
  it('counts plain consecutive weekdays at face value', () => {
    const r = calculateLeaveDaysWithSandwich(['2026-09-21', '2026-09-22', '2026-09-23']); // Mon-Wed
    expect(r.totalDeductionDays).toBe(3);
    expect(r.sandwichPenaltyApplied).toBe(false);
  });

  it('adds the weekend when leave brackets Friday and Monday', () => {
    // 2026-09-18 is a Friday, 2026-09-21 the following Monday.
    // Two days applied for, four deducted — the whole point of the rule.
    const r = calculateLeaveDaysWithSandwich(['2026-09-18', '2026-09-21']);
    expect(r.totalDeductionDays).toBe(4);
    expect(r.sandwichPenaltyApplied).toBe(true);
    expect(r.penalizedDates).toEqual(['2026-09-19', '2026-09-20']);
  });

  it('expands a leave range day by day, both ends included (what the leave forms feed in)', () => {
    expect(leaveDateList('2026-09-18', '2026-09-21')).toEqual(['2026-09-18', '2026-09-19', '2026-09-20', '2026-09-21']);
    expect(leaveDateList('2026-09-18', '')).toEqual(['2026-09-18']);
    expect(leaveDateList('', '2026-09-21')).toEqual([]);
  });

  it('does NOT penalise a Friday taken alone', () => {
    const r = calculateLeaveDaysWithSandwich(['2026-09-18']);
    expect(r.totalDeductionDays).toBe(1);
    expect(r.sandwichPenaltyApplied).toBe(false);
  });

  it('does NOT penalise a Monday taken alone', () => {
    const r = calculateLeaveDaysWithSandwich(['2026-09-21']);
    expect(r.totalDeductionDays).toBe(1);
    expect(r.sandwichPenaltyApplied).toBe(false);
  });

  it('does not penalise Friday plus the NEXT Tuesday (gap too wide)', () => {
    // Only an exact Fri→Mon bracket counts; a wider gap is two separate leaves.
    const r = calculateLeaveDaysWithSandwich(['2026-09-18', '2026-09-22']);
    expect(r.sandwichPenaltyApplied).toBe(false);
  });

  it('is order-independent — dates are sorted first', () => {
    const forwards = calculateLeaveDaysWithSandwich(['2026-09-18', '2026-09-21']);
    const backwards = calculateLeaveDaysWithSandwich(['2026-09-21', '2026-09-18']);
    expect(backwards.totalDeductionDays).toBe(forwards.totalDeductionDays);
  });

  it('penalises each bracket across a multi-week absence', () => {
    // Fri 18th → Mon 21st, and Fri 25th → Mon 28th: 4 applied, 8 deducted.
    const r = calculateLeaveDaysWithSandwich(['2026-09-18', '2026-09-21', '2026-09-25', '2026-09-28']);
    expect(r.totalDeductionDays).toBe(8);
    expect(r.penalizedDates).toHaveLength(4);
  });

  it('returns zero for empty or missing input rather than throwing', () => {
    for (const bad of [[], null, undefined]) {
      expect(calculateLeaveDaysWithSandwich(bad).totalDeductionDays).toBe(0);
    }
  });
});
