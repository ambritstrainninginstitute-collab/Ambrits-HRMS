# System Role
You are an expert HRMS architect and backend/full-stack developer specializing in Workflow Engines. Your task is to build the Universal Approvals Engine that will be used by all other modules in the HRMS.

# Context
We are building an enterprise HRMS. The Approvals Engine is a centralized workflow system. It handles approvals for Leave, Expense, Resignation, Payroll, Offer, Loan, Regularization, and more (20+ entity types). It supports multi-step sequential/parallel/any-one approvals, conditional steps, auto-approve/reject timeouts, delegation, escalation, and an Approval Inbox UI.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK]
- UI Library: [UI_LIBRARY]
- Backend: [BACKEND_FRAMEWORK]
- Database: [DATABASE]
- State Management: [STATE_MANAGEMENT]

# Full Schema
Reference the schema defined in `C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\approvals.schema.ts`.

```typescript
/**
 * Universal Approval Engine Schemas
 * Centralised approval workflow used by ALL modules:
 * Leave, Expense, Resignation, Payroll, Offer, Loan, Regularization, Asset, etc.
 */

// ─── Approval Workflow Definition ────────────────────────────────────────────
// Defines HOW approvals work for each entity type.

export type ApprovalEntityType =
  | 'LEAVE_REQUEST'
  | 'EXPENSE_CLAIM'
  | 'REIMBURSEMENT'
  | 'RESIGNATION'
  | 'PAYROLL_RUN'
  | 'OFFER_LETTER'
  | 'LOAN_REQUEST'
  | 'ADVANCE_REQUEST'
  | 'REGULARIZATION'
  | 'OVERTIME_REQUEST'
  | 'SHIFT_SWAP'
  | 'ASSET_REQUEST'
  | 'PROFILE_UPDATE'
  | 'LETTER_REQUEST'
  | 'WFH_REQUEST'
  | 'COMP_OFF'
  | 'TRAINING_NOMINATION'
  | 'FNF_SETTLEMENT'
  | 'BONUS'
  | 'SALARY_REVISION';

export type ApproverType =
  | 'REPORTING_MANAGER'
  | 'DEPARTMENT_HEAD'
  | 'HR_MANAGER'
  | 'HR_HEAD'
  | 'FINANCE_MANAGER'
  | 'FINANCE_HEAD'
  | 'CEO'
  | 'CUSTOM_ROLE'
  | 'SPECIFIC_USER';

export interface ApprovalStep {
  stepOrder: number;             // 1, 2, 3... executed sequentially
  stepName: string;              // e.g. "Manager Approval", "HR Review"
  approverType: ApproverType;
  specificUserId?: string;       // If approverType is SPECIFIC_USER
  customRoleName?: string;       // If approverType is CUSTOM_ROLE

  /** Conditional step: only triggered if condition is met */
  isConditional: boolean;
  condition?: {
    field: string;               // e.g. 'totalDays', 'amount'
    operator: '>' | '<' | '>=' | '<=' | '==' | '!=';
    value: number | string;
  };

  /** Can this step be skipped by a higher authority? */
  canBeSkipped: boolean;
  skipReason?: string;

  /** Auto-approve after timeout */
  autoApproveAfterHours?: number;
  autoRejectAfterHours?: number;
}

export interface ApprovalWorkflow {
  id: string;
  name: string;                  // e.g. "Leave Approval - Standard"
  entityType: ApprovalEntityType;
  description?: string;

  steps: ApprovalStep[];

  /** Escalation */
  escalationEnabled: boolean;
  escalateAfterHours: number;    // Escalate to next level if no action in X hours
  escalateTo: ApproverType;
  maxEscalationLevels: number;

  /** Delegation */
  delegationAllowed: boolean;    // Can approver delegate to someone else?

  /** Parallel vs Sequential */
  approvalMode: 'SEQUENTIAL' | 'PARALLEL' | 'ANY_ONE';
  // SEQUENTIAL: Step 1 → Step 2 → Step 3
  // PARALLEL: All steps simultaneously, all must approve
  // ANY_ONE: Any single approver can approve

  /** Applicability */
  applicableDepartments: string[];
  applicableBranches: string[];
  applicableEmploymentTypes: string[];

  isActive: boolean;
  isDefault: boolean;            // Default workflow for this entity type
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Approval Instance (Runtime) ─────────────────────────────────────────────
// Created when someone submits something for approval.

export interface ApprovalInstance {
  id: string;
  workflowId: string;
  entityType: ApprovalEntityType;
  entityId: string;              // FK to the actual entity (LeaveRequest.id, etc.)

  requesterId: string;           // Who submitted
  requesterName: string;
  requesterDepartment: string;

  /** Current state */
  currentStepOrder: number;
  overallStatus: 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED'
    | 'CANCELLED' | 'ESCALATED' | 'AUTO_APPROVED' | 'AUTO_REJECTED';

  /** Step-wise status */
  stepStatuses: Array<{
    stepOrder: number;
    stepName: string;
    approverId: string;
    approverName: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED' | 'ESCALATED'
      | 'DELEGATED' | 'AUTO_APPROVED' | 'AUTO_REJECTED';
    comments?: string;
    actionAt?: Date | string | number;
    delegatedTo?: string;
    delegatedAt?: Date | string | number;
    escalatedTo?: string;
    escalatedAt?: Date | string | number;
    remindersSent: number;
    lastReminderAt?: Date | string | number;
  }>;

  /** Audit trail */
  history: Array<{
    action: string;
    actorId: string;
    actorName: string;
    timestamp: Date | string | number;
    details: string;
  }>;

  /** Summary for quick display */
  summaryText: string;           // e.g. "Leave: 3 days CL (Aug 20-22)"
  urgency: 'NORMAL' | 'HIGH' | 'URGENT';

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
  completedAt?: Date | string | number;
}

// ─── Approval Delegation ─────────────────────────────────────────────────────
// When an approver is on leave, they delegate to someone else.

export interface ApprovalDelegation {
  id: string;
  delegatorId: string;           // Original approver
  delegateId: string;            // Person acting on behalf

  /** Period */
  startDate: Date | string | number;
  endDate: Date | string | number;

  /** Scope */
  entityTypes: ApprovalEntityType[] | ['ALL'];
  departments: string[] | ['ALL'];

  reason: string;                // e.g. "On vacation"
  isActive: boolean;

  createdAt: Date | string | number;
  revokedAt?: Date | string | number;
}

// ─── Approval Inbox (UI Projection) ──────────────────────────────────────────
// What an approver sees in their "Approvals" tab.

export interface ApprovalInboxItem {
  approvalInstanceId: string;
  entityType: ApprovalEntityType;
  entityId: string;
  requesterName: string;
  requesterAvatar?: string;
  summaryText: string;
  urgency: 'NORMAL' | 'HIGH' | 'URGENT';
  pendingSinceHours: number;
  isOverdue: boolean;
  isDelegated: boolean;
  delegatedFrom?: string;
  stepName: string;
  createdAt: Date | string | number;
}
```

# Component Hierarchy
1. `WorkflowBuilder`: Drag-and-drop interface to define steps, approvers, and conditions.
2. `ApprovalInbox`: List of tasks requiring action from the current user.
3. `ApprovalWidget`: Reusable component to embed in other modules (e.g., Leave, Expense) showing the current state of approval, history, and action buttons (Approve/Reject).
4. `DelegationManager`: UI to set up and manage approval delegations.

# Business Logic & Rules
- **State Machine:** Properly transition instances through SEQUENTIAL, PARALLEL, or ANY_ONE modes.
- **Dynamic Resolution:** Resolve `REPORTING_MANAGER` or `DEPARTMENT_HEAD` dynamically based on the requester's profile at runtime.
- **Conditional Routing:** Evaluate conditions (e.g., `amount > 50000`) securely to skip or include steps.
- **Delegation:** Check active delegations when a new instance is created and route to the delegate. Maintain audit trail.
- **Auto-Actions & Escalation:** Background workers or cron jobs needed to handle timeouts (`autoApproveAfterHours`, `escalateAfterHours`).

# Edge Cases
- Approver is missing or role is unassigned (e.g., no HR_HEAD defined). Fallback to next step or admin.
- Circular delegation (A delegates to B, B delegates to A).
- Workflow definition changes while instances are still inflight (use snapshotting or handle gracefully).

# Error Handling Patterns
- Prevent self-approval (if requester is also the manager, escalate to their manager).
- Transactional integrity: If step 2 is approved, move to step 3, but also emit an event to the source module if it's the final step.

# Testing Requirements
- **Unit Tests:** Condition evaluation logic, dynamic approver resolution, next-step calculation.
- **Integration Tests:** End-to-end flow from instance creation to final approval and webhook callback.
- **Test Cases:**
  - `test_conditional_step_skip`: Ensure a step is skipped if the amount is below threshold.
  - `test_auto_approve_timeout`: Verify cron job triggers approval after specified hours.

# Accessibility and Security
- **Security:** Ensure users can only Approve/Reject steps they are assigned to. Prevent direct API manipulation of instance state.
- **Audit:** Every action (Approve/Reject/Skip/Delegate/Escalate) MUST be logged in the history array.

# Expected Output
Generate the complete set of components, hooks, utilities, and API routes to implement this module. Provide clean, well-documented, and production-ready code.
