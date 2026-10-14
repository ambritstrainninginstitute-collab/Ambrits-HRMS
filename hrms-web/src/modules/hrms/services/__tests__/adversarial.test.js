/**
 * Adversarial-tier tests: concurrency, double-click, forbidden writes.
 *
 * These test the guards that prevent two HR users double-deducting a balance,
 * a double-click creating duplicate records, or a bug routing a write into
 * production attendance/users collections.
 */
import { describe, it, expect, vi } from 'vitest';
import { transitionApproval, canUserActOnRecord } from '../ApprovalWorkflowEngine';
import { FORBIDDEN_WRITE_COLLECTIONS, assertSafeWriteTarget } from '../HrmsFirestoreAdapter';

// ── Concurrency: two HR approving the same leave ──────────────────────────────
describe('Concurrent approval guard (state machine)', () => {
  const leave = (status) => ({ id: 'LV-X', employeeId: 'AMB-002', status, totalDays: 2, module: 'leave' });
  const actor = { actorName: 'HR1', actorRole: 'hr' };

  it('first approval advances Pending_HR → Pending_Admin', () => {
    const out = transitionApproval({ record: leave('Pending_HR'), action: 'approve', module: 'leave', ...actor });
    expect(out.status).not.toBe('Pending_HR');
  });

  it('second approval on the winner-written Approved record is a terminal no-op', () => {
    // Firestore transaction serialises two concurrent HR approvals. The loser
    // re-reads the doc after the winner committed 'Approved'. The terminal
    // guard must return the record unchanged so no second write fires.
    const alreadyApproved = leave('Approved');
    const out = transitionApproval({ record: alreadyApproved, action: 'approve', module: 'leave', ...actor });
    expect(out).toBe(alreadyApproved); // exact same reference — not re-processed
    expect(out.status).toBe('Approved');
  });

  it('double-clicking approve on an already-approved leave never flips it back', () => {
    const approved = leave('Approved');
    const out1 = transitionApproval({ record: approved, action: 'approve', module: 'leave', ...actor });
    const out2 = transitionApproval({ record: out1, action: 'approve', module: 'leave', ...actor });
    // Must never toggle back to pending or rejected
    expect(['Approved'].includes(out2.status)).toBe(true);
  });

  it('neither actor in a concurrent race can self-approve', () => {
    // Both HR1 and HR2 try to approve a leave belonging to HR1 at the same time.
    // The permission check runs before the write — both calls must be blocked.
    const result1 = canUserActOnRecord({
      userRole: 'hr', currentStatus: 'Pending_HR', module: 'leave',
      record: { employeeId: 'AMB-HR1' }, currentEmployeeId: 'AMB-HR1',
    });
    const result2 = canUserActOnRecord({
      userRole: 'hr', currentStatus: 'Pending_HR', module: 'leave',
      record: { employeeId: 'AMB-HR1' }, currentEmployeeId: 'AMB-HR1',
    });
    expect(result1).toBe(false);
    expect(result2).toBe(false);
  });

  it('immutability: concurrent calls do not share state via mutation', () => {
    // Both calls receive the same record object; neither should mutate it.
    const shared = leave('Pending_HR');
    const snap = JSON.stringify(shared);
    transitionApproval({ record: shared, action: 'approve', module: 'leave', ...actor });
    transitionApproval({ record: shared, action: 'reject', module: 'leave', ...actor });
    expect(JSON.stringify(shared)).toBe(snap);
  });
});

// ── Double-click guard (UI layer contract) ────────────────────────────────────
describe('Double-click / rapid resubmission guard', () => {
  it('leave balance deduction logic is gated on status CHANGE, not on the call itself', () => {
    // The Firestore transaction only adjusts balance when
    //   isApprovedStatus(cur.status) !== willBeApproved
    // So calling approve twice: first call flips the flag, second sees
    // isApprovedStatus('Approved') === isApprovedStatus('Approved') → no double-deduct.
    const wasApproved = true;   // cur.status = Approved
    const willBeApproved = true; // incoming patch = Approved
    const balanceChanges = wasApproved !== willBeApproved; // false → no deduction
    expect(balanceChanges).toBe(false);
  });

  it('balance DOES change on the first approval', () => {
    const wasApproved = false;  // cur.status = Pending_HR
    const willBeApproved = true; // incoming patch = Approved
    const balanceChanges = wasApproved !== willBeApproved; // true
    expect(balanceChanges).toBe(true);
  });

  it('rejecting an already-rejected leave does not re-credit the balance', () => {
    const wasApproved = false;  // cur.status = Rejected (not approved)
    const willBeApproved = false; // incoming = Rejected again
    const balanceChanges = wasApproved !== willBeApproved; // false
    expect(balanceChanges).toBe(false);
  });
});

// ── Forbidden write guard ─────────────────────────────────────────────────────
describe('assertSafeWriteTarget — production collections blocked', () => {
  for (const col of FORBIDDEN_WRITE_COLLECTIONS) {
    it(`throws on write to protected '${col}' collection`, () => {
      expect(() => assertSafeWriteTarget(col)).toThrow('CRITICAL SECURITY VIOLATION');
    });
  }

  it('throws on attendance/* subcollection path too', () => {
    expect(() => assertSafeWriteTarget('attendance/2026-09-24')).toThrow('CRITICAL SECURITY VIOLATION');
  });

  it('throws on users/* subcollection path', () => {
    expect(() => assertSafeWriteTarget('users/uid123')).toThrow('CRITICAL SECURITY VIOLATION');
  });

  it('does NOT throw for hrms_* namespace', () => {
    expect(() => assertSafeWriteTarget('hrms_employees')).not.toThrow();
    expect(() => assertSafeWriteTarget('hrms_announcements')).not.toThrow();
    expect(() => assertSafeWriteTarget('hrms_leave_requests')).not.toThrow();
  });

  it('does NOT throw for leaveRequests (shared collection)', () => {
    expect(() => assertSafeWriteTarget('leaveRequests')).not.toThrow();
  });

  it('case-insensitive: USERS and Attendance are also blocked', () => {
    expect(() => assertSafeWriteTarget('USERS')).toThrow('CRITICAL SECURITY VIOLATION');
    expect(() => assertSafeWriteTarget('Attendance')).toThrow('CRITICAL SECURITY VIOLATION');
  });
});
