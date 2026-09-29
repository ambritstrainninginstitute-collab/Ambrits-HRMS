// web/src/modules/hrms/services/ApprovalWorkflowEngine.js
/**
 * MAANG-grade Multi-Level Hierarchical Approval Engine for Ambrits HRMS.
 * Supports multi-tier approval chains:
 *
 * 1. Leave Approval Chain:
 *    [Employee Submit] -> Pending_Manager (Tier 1) -> Pending_HR / Pending_Admin (Tier 2) -> Approved / Rejected
 *
 * 2. Expense Claim Chain:
 *    [Employee Submit] -> Pending_Manager (Tier 1) -> Pending_Finance / Pending_Admin (Tier 2) -> Approved -> Reimbursed
 */

export const APPROVAL_STAGES = {
  LEAVE: {
    SUBMITTED: 'Pending_Manager',
    TIER_1_APPROVED: 'Pending_Admin', // or Pending_HR
    FINAL_APPROVED: 'Approved',
    REJECTED: 'Rejected',
    CANCELLED: 'Cancelled',
  },
  EXPENSE: {
    DRAFT: 'Draft',
    SUBMITTED: 'Pending_Manager',
    TIER_1_APPROVED: 'Pending_Finance',
    FINAL_APPROVED: 'Approved',
    REIMBURSED: 'Reimbursed',
    REJECTED: 'Rejected',
  },
};

/**
 * Validates whether the user's role allows action on the current stage.
 */
export function canUserActOnRecord({ userRole, isDirectManager = false, currentStatus, module = 'leave', record = null, currentEmployeeId = null }) {
  const role = (userRole || '').toLowerCase().trim();
  const isAdmin = role === 'admin' || role === 'director' || role === 'owner' || role === 'super_admin';

  // Prevent self-approval: non-admin employees/managers cannot approve or
  // reimburse their own claims. Draft is exempt — submitting your OWN draft
  // is normal authorship, not self-approval, and is checked separately below.
  if (!isAdmin && currentStatus !== 'Draft' && record && currentEmployeeId && (record.employeeId === currentEmployeeId || record.empId === currentEmployeeId)) {
    return false;
  }

  // Admins always have master bypass permission
  if (isAdmin) return true;

  if (module === 'leave') {
    if (currentStatus === 'Pending_Manager' || currentStatus === 'Pending') {
      return isDirectManager || role === 'manager' || role === 'lead';
    }
    if (currentStatus === 'Pending_HR' || currentStatus === 'Pending_Admin') {
      return role === 'hr' || isAdmin;
    }
    return false;
  }

  if (module === 'expense') {
    if (currentStatus === 'Draft') {
      // Only the creator can submit their own draft — self-approval guard
      // above already blocks acting on records you don't own for every
      // other status; Draft needs the same check, inverted (must be own).
      if (!record || !currentEmployeeId) return false;
      return record.employeeId === currentEmployeeId || record.empId === currentEmployeeId;
    }
    if (currentStatus === 'Pending_Manager') {
      return isDirectManager || role === 'manager' || role === 'lead';
    }
    if (currentStatus === 'Pending_Finance' || currentStatus === 'Pending_Admin' || currentStatus === 'Pending_HR') {
      return role === 'finance' || role === 'accountant' || role === 'hr' || isAdmin;
    }
    if (currentStatus === 'Approved') {
      // Payout stage
      return role === 'finance' || role === 'accountant' || isAdmin;
    }
    return false;
  }

  return false;
}

/**
 * Transitions an entity (Leave or Expense) through the state machine.
 * Enforces terminal state immutability and records audit history.
 */
export function transitionApproval({
  record,
  action, // 'submit' | 'approve' | 'direct_approve' | 'reject' | 'reimburse'
  actorName = 'Authorized Reviewer',
  actorRole = 'Manager',
  comments = '',
  module = 'leave',
}) {
  const currentStatus = record.status || 'Pending';

  // Terminal state guards: prevent re-mutation
  if (currentStatus === 'Rejected' || currentStatus === 'Reimbursed') {
    console.warn(`[ApprovalEngine] Blocked re-mutation: ${record.id || 'record'} is in terminal state '${currentStatus}'`);
    return record;
  }

  if (module === 'leave' && currentStatus === 'Approved') {
    console.warn(`[ApprovalEngine] Blocked re-mutation: Leave ${record.id || ''} is already Approved`);
    return record;
  }

  if (module === 'expense' && currentStatus === 'Approved' && action !== 'reimburse') {
    console.warn(`[ApprovalEngine] Blocked invalid action '${action}': Approved expense can only transition to 'Reimbursed'`);
    return record;
  }

  const now = new Date().toISOString();
  const historyEntry = {
    action,
    actorName,
    actorRole,
    fromStatus: currentStatus,
    timestamp: now,
    comments: comments || '',
  };

  const updatedHistory = Array.isArray(record.approvalHistory)
    ? [...record.approvalHistory, historyEntry]
    : [historyEntry];

  // Rejection transition
  if (action === 'reject') {
    return {
      ...record,
      status: 'Rejected',
      rejectedBy: actorName,
      rejectedAt: now,
      rejectionReason: comments || 'Rejected during review',
      approvalHistory: updatedHistory,
      updatedAt: now,
    };
  }

  // Draft submission
  if (action === 'submit' && currentStatus === 'Draft') {
    return {
      ...record,
      status: 'Pending_Manager',
      submittedAt: now,
      approvalHistory: updatedHistory,
      updatedAt: now,
    };
  }

  // Master direct administrative signoff
  if (action === 'direct_approve') {
    return {
      ...record,
      status: 'Approved',
      finalApprover: actorName,
      approvedAt: now,
      finalNotes: comments || 'Direct Administrative Signoff',
      approvalHistory: updatedHistory,
      updatedAt: now,
    };
  }

  // Anything past this point advances a status — require a recognised
  // approve action so a garbage/unknown action string can't fall through
  // and get treated as an approval.
  if (action !== 'approve' && action !== 'reimburse') {
    console.warn(`[ApprovalEngine] Ignored unrecognised action '${action}' on ${record.id || 'record'}`);
    return record;
  }

  if (module === 'leave') {
    if (currentStatus === 'Pending_Manager' || currentStatus === 'Pending') {
      // Tier 1 Manager Approved -> Advance to Final HR/Admin Review
      return {
        ...record,
        status: 'Pending_Admin',
        managerApprover: actorName,
        managerApprovedAt: now,
        managerNotes: comments,
        approvalHistory: updatedHistory,
        updatedAt: now,
      };
    }
    // Tier 2 Admin/HR Final Signoff
    return {
      ...record,
      status: 'Approved',
      finalApprover: actorName,
      approvedAt: now,
      finalNotes: comments,
      approvalHistory: updatedHistory,
      updatedAt: now,
    };
  }

  if (module === 'expense') {
    if (currentStatus === 'Pending_Manager') {
      // Manager approved -> moves to Finance/Admin
      return {
        ...record,
        status: 'Pending_Finance',
        managerApprover: actorName,
        managerApprovedAt: now,
        managerNotes: comments,
        approvalHistory: updatedHistory,
        updatedAt: now,
      };
    }
    if (currentStatus === 'Pending_Finance' || currentStatus === 'Pending_Admin' || currentStatus === 'Pending_HR' || currentStatus === 'Pending') {
      return {
        ...record,
        status: 'Approved',
        financeApprover: actorName,
        approvedAt: now,
        approvalHistory: updatedHistory,
        updatedAt: now,
      };
    }
    if (action === 'reimburse' || currentStatus === 'Approved') {
      return {
        ...record,
        status: 'Reimbursed',
        reimbursedBy: actorName,
        reimbursedAt: now,
        paymentReference: comments || record.paymentReference || `TXN-EXP-${Date.now().toString().slice(-6)}`,
        approvalHistory: updatedHistory,
        updatedAt: now,
      };
    }
  }

  return { ...record, status: currentStatus, approvalHistory: updatedHistory, updatedAt: now };
}

/**
 * Returns formatted status badge styling and human readable label.
 */
export function getApprovalBadgeProps(status) {
  switch (status) {
    case 'Pending_Manager':
      return { label: 'Tier 1: Manager Review', color: '#d97706', bg: '#fef3c7', icon: 'clock' };
    case 'Pending_HR':
    case 'Pending_Admin':
      return { label: 'Tier 2: HR/Admin Review', color: '#2563eb', bg: '#dbeafe', icon: 'shieldCheck' };
    case 'Pending_Finance':
      return { label: 'Tier 2: Finance Review', color: '#7c3aed', bg: '#ede9fe', icon: 'banknote' };
    case 'Approved':
      return { label: 'Fully Approved', color: '#16a34a', bg: '#dcfce7', icon: 'check' };
    case 'Reimbursed':
      return { label: 'Reimbursed / Paid', color: '#047857', bg: '#a7f3d0', icon: 'check' };
    case 'Rejected':
      return { label: 'Rejected', color: '#dc2626', bg: '#fee2e2', icon: 'x' };
    default:
      return { label: status || 'Pending', color: '#64748b', bg: '#f1f5f9', icon: 'clock' };
  }
}
