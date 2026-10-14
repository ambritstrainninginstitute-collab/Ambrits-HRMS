# System Role
You are an expert HRMS architect and full-stack developer. Your task is to build a fully integrated Expense & Project Management module.

# Context
We are building an enterprise HRMS. This module bridges Expense Claims and Project Timesheets. It handles Expense Policies, Line Items, Cash Advances, Mileage rules, Foreign Currency, Project definitions, Team Allocations, and Weekly Timesheets with approval workflows.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK]
- UI Library: [UI_LIBRARY]
- Backend: [BACKEND_FRAMEWORK]
- Database: [DATABASE]
- State Management: [STATE_MANAGEMENT]

# Full Schema
Reference the schemas defined in `C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\expense.schema.ts` AND `project.schema.ts`.

**(Note: Incorporating both schemas here. Read carefully.)**

```typescript
// ======== FROM expense.schema.ts ========

/**
 * Expense Claims Schemas
 * Covers: Expense policies, categories, claims, approvals, reimbursement.
 * Separate from payroll reimbursement — this is the employee-facing claim flow.
 */

// ─── Expense Policy ──────────────────────────────────────────────────────────

export interface ExpensePolicy {
  id: string;
  name: string;                  // e.g. "Standard Travel Policy"
  description: string;

  /** Limits */
  rules: Array<{
    categoryId: string;
    categoryName: string;
    maxAmountPerClaim: number;
    maxAmountPerMonth: number;
    maxAmountPerYear: number;
    requiresReceipt: boolean;
    receiptRequiredAbove?: number; // Receipt mandatory if amount > X
    requiresPreApproval: boolean;
    preApprovalAbove?: number;
    currency: string;
  }>;

  /** Applicability */
  applicableToDepartments: string[];
  applicableToDesignationLevels: number[];  // e.g. Level 3+ gets higher limits
  applicableToBranches: string[];

  /** Submission rules */
  submissionDeadlineDays: number; // Must submit within X days of expense
  monthlySubmissionDeadline: number; // Day of month (e.g. 5th)

  isDefault: boolean;
  isActive: boolean;
  effectiveFrom: Date | string | number;
  effectiveTo?: Date | string | number;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Expense Category ────────────────────────────────────────────────────────

export interface ExpenseCategory {
  id: string;
  code: string;                  // e.g. 'TRV', 'FD', 'COMM'
  name: string;                  // e.g. 'Travel', 'Food & Meals', 'Communication'
  description?: string;
  parentCategoryId?: string;     // For sub-categories
  glAccountCode?: string;        // Accounting GL mapping

  /** Subcategories */
  subcategories?: Array<{
    id: string;
    name: string;                // e.g. Under Travel: 'Flight', 'Train', 'Cab', 'Hotel'
    defaultCurrency?: string;
  }>;

  isActive: boolean;
  createdAt: Date | string | number;
}

// ─── Expense Claim ───────────────────────────────────────────────────────────

export interface ExpenseClaimItem {
  id: string;
  categoryId: string;
  categoryName: string;
  subcategoryId?: string;
  subcategoryName?: string;

  expenseDate: Date | string | number;
  description: string;
  amount: number;
  currency: string;
  exchangeRate?: number;         // If foreign currency
  amountInBaseCurrency: number;

  /** Receipt */
  receiptUrls: string[];
  receiptVerified: boolean;

  /** Mileage (for travel) */
  isMileageClaim: boolean;
  distanceKm?: number;
  ratePerKm?: number;

  /** Tax */
  gstAmount?: number;
  gstInvoiceNumber?: string;
  isTaxDeductible: boolean;

  /** Per-item approval */
  itemStatus: 'SUBMITTED' | 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED';
  approvedAmount: number;
  rejectionReason?: string;
}

export interface ExpenseClaim {
  id: string;
  claimNumber: string;           // Auto-generated, e.g. "EXP-2026-0089"
  employeeId: string;
  expensePolicyId: string;

  /** Claim period */
  periodStartDate: Date | string | number;
  periodEndDate: Date | string | number;

  /** Purpose */
  purpose: string;               // e.g. "Client meeting travel", "Team dinner"
  projectId?: string;            // Charge to project
  costCenterId?: string;         // Charge to cost center
  isTravelClaim: boolean;
  travelDetails?: {
    fromCity: string;
    toCity: string;
    travelDates: string;
    travelPurpose: string;
  };

  /** Line items */
  items: ExpenseClaimItem[];
  totalClaimedAmount: number;
  totalApprovedAmount: number;
  currency: string;

  /** Advance adjustment */
  advanceTaken: number;          // If employee took a cash advance
  advanceAdjusted: number;
  balancePayable: number;        // Total approved - advance adjusted
  balanceRecoverable: number;    // If advance > approved (employee owes company)

  /** Approval */
  status: 'DRAFT' | 'SUBMITTED' | 'MANAGER_APPROVED' | 'FINANCE_REVIEW'
    | 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED' | 'PAID' | 'CANCELLED';
  approvalInstanceId?: string;

  /** Payment */
  paymentMode?: 'SALARY_ADJUSTMENT' | 'SEPARATE_TRANSFER' | 'PETTY_CASH';
  paymentDate?: Date | string | number;
  paymentReferenceNumber?: string;
  payrollRunId?: string;         // If paid through payroll

  /** Audit */
  submittedAt?: Date | string | number;
  approvedAt?: Date | string | number;
  paidAt?: Date | string | number;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Cash Advance ────────────────────────────────────────────────────────────

export interface CashAdvance {
  id: string;
  employeeId: string;
  amount: number;
  currency: string;
  purpose: string;

  /** Approval */
  status: 'REQUESTED' | 'APPROVED' | 'DISBURSED' | 'SETTLED' | 'REJECTED';
  approvalInstanceId?: string;
  approvedBy?: string;
  approvedAt?: Date | string | number;

  /** Disbursement */
  disbursedDate?: Date | string | number;
  disbursementMode: 'BANK_TRANSFER' | 'CASH' | 'CHEQUE';

  /** Settlement */
  settledAgainstClaimId?: string;
  settledAmount: number;
  balanceAmount: number;         // Positive = company owes employee, Negative = employee owes
  settlementDeadline: Date | string | number;
  isOverdue: boolean;

  requestedAt: Date | string | number;
}

// ======== FROM project.schema.ts ========

/**
 * Project & Timesheet Schemas
 * Covers: Project definitions, team assignments, timesheet entries, approvals.
 * Feeds into: Payroll (billable hours), Performance (project-based reviews),
 * Expense (project-charged expenses).
 */

// ─── Project ─────────────────────────────────────────────────────────────────

export interface Project {
  id: string;
  code: string;                  // e.g. 'PRJ-001', 'AMBRITS-HRMS'
  name: string;
  description: string;

  /** Client / Stakeholder */
  clientName?: string;
  clientContactEmail?: string;
  isInternal: boolean;           // Internal project vs client project

  /** Ownership */
  projectManagerId: string;
  departmentId: string;
  sponsorId?: string;            // Executive sponsor

  /** Timeline */
  startDate: Date | string | number;
  plannedEndDate: Date | string | number;
  actualEndDate?: Date | string | number;
  totalPlannedHours: number;
  totalActualHours: number;

  /** Budget */
  budgetAmount?: number;
  actualCost?: number;
  currency: string;
  costCenterId?: string;

  /** Status */
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED' | 'ARCHIVED';
  healthStatus: 'GREEN' | 'AMBER' | 'RED';  // RAG status

  /** Milestones */
  milestones: Array<{
    id: string;
    name: string;
    targetDate: Date | string | number;
    completedDate?: Date | string | number;
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';
  }>;

  /** Tags */
  tags: string[];                // e.g. ['web', 'mobile', 'critical']

  /** Timesheet config */
  timesheetRequired: boolean;
  isBillable: boolean;
  billingRatePerHour?: number;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Project Assignment ──────────────────────────────────────────────────────

export interface ProjectAssignment {
  id: string;
  projectId: string;
  employeeId: string;

  role: string;                  // e.g. 'Developer', 'Tester', 'Lead', 'Consultant'
  allocationPercentage: number;  // 0-100, e.g. 50% on this project

  startDate: Date | string | number;
  endDate?: Date | string | number;

  plannedHours: number;
  actualHours: number;           // Auto-calculated from timesheets

  billingRate?: number;          // Per hour, may differ from project default
  isBillable: boolean;

  status: 'ACTIVE' | 'COMPLETED' | 'REMOVED';
  assignedBy: string;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Timesheet Entry ─────────────────────────────────────────────────────────

export interface TimesheetEntry {
  id: string;
  employeeId: string;
  projectId: string;
  projectAssignmentId: string;

  date: Date | string | number;

  /** Time logged */
  hoursWorked: number;           // Decimal, e.g. 3.5
  startTime?: string;            // HH:mm (optional, some orgs just track hours)
  endTime?: string;

  /** Categorisation */
  taskCategory: 'DEVELOPMENT' | 'TESTING' | 'DESIGN' | 'MEETING' | 'REVIEW'
    | 'DOCUMENTATION' | 'RESEARCH' | 'SUPPORT' | 'ADMIN' | 'TRAVEL' | 'OTHER';
  taskDescription: string;
  taskId?: string;               // External task tracker ID (Jira, Trello, etc.)

  /** Billing */
  isBillable: boolean;
  billingAmount?: number;        // hoursWorked * billingRate

  /** Approval */
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'LOCKED';
  rejectionReason?: string;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Timesheet (Weekly Wrapper) ──────────────────────────────────────────────

export interface WeeklyTimesheet {
  id: string;
  employeeId: string;
  weekStartDate: Date | string | number; // Monday
  weekEndDate: Date | string | number;   // Sunday

  entries: TimesheetEntry[];

  /** Summary */
  totalHours: number;
  totalBillableHours: number;
  totalNonBillableHours: number;

  /** Per-project breakdown */
  projectSummary: Array<{
    projectId: string;
    projectName: string;
    hours: number;
    billableHours: number;
  }>;

  /** Approval */
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PARTIALLY_APPROVED';
  approvalInstanceId?: string;
  submittedAt?: Date | string | number;
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  /** Lock */
  isLocked: boolean;             // Locked after payroll processing
  lockedAt?: Date | string | number;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}
```

# Component Hierarchy
1. `ExpenseClaimForm`: Complex form with line-item management, receipt upload, and policy violation warnings.
2. `CashAdvanceForm`: Form to request advance, with settlement tracking.
3. `TimesheetGrid`: Weekly grid view (Days horizontally, Projects/Tasks vertically) for easy time entry.
4. `ProjectDashboard`: Manager view showing project health, burn down, actuals vs budget.
5. `ApprovalQueue`: Unified view for managers to approve Timesheets and Expenses.

# Business Logic & Rules
- **Expense Policies:** Hard block or warn if an item exceeds `maxAmountPerClaim` defined in the applicable policy.
- **Cash Advance Settlement:** When processing an expense claim, automatically deduct any open advances.
- **Timesheets:** `totalHours` per day across all projects shouldn't wildly exceed standard working hours without warning (prevent 24h entries).
- **Billing Calculation:** Calculate `billingAmount` dynamically based on project/assignment rate and hours worked.
- **Foreign Currency:** Support FX rate calculation for expenses incurred abroad to normalize into base currency.

# Edge Cases
- Employee claims an expense against a project they were removed from.
- Timesheet submitted across a month boundary affecting two different payroll periods.
- Receipt required but not attached for an item exactly AT the threshold amount.

# Error Handling Patterns
- Validate against policy bounds in real-time on the frontend to provide immediate feedback.
- Handle orphaned timesheet entries gracefully if a project is deleted (soft delete recommended).

# Testing Requirements
- **Unit Tests:** Expense policy limits check, Cash advance settlement math, Timesheet weekly roll-up calculations.
- **Integration Tests:** Timesheet approval workflow.
- **Test Cases:**
  - `test_expense_policy_violation`: Ensure claim blocks if meal > threshold.
  - `test_advance_adjustment`: Ensure balance Payable is correct when Advance > Approved Amount.

# Accessibility and Security
- Timesheet grid must be navigable via keyboard (arrow keys).
- **Security:** Strict authorization logic ensuring only allocated members can log time to a project.

# Expected Output
Generate the complete set of components, hooks, utilities, and API routes to implement this module. Provide clean, well-documented, and production-ready code.
