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

// ─── Timesheet Approval Summary (Manager View) ──────────────────────────────

export interface TimesheetApprovalQueue {
  managerId: string;
  pendingTimesheets: Array<{
    timesheetId: string;
    employeeId: string;
    employeeName: string;
    weekStartDate: Date | string | number;
    totalHours: number;
    projectNames: string[];
    submittedAt: Date | string | number;
    pendingSinceHours: number;
  }>;
  totalPending: number;
}
