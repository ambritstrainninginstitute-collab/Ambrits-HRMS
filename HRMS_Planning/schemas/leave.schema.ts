/**
 * Leave Management Schemas
 * Covers: Leave types, policies, balances, requests, approval flows,
 * compensatory off, holiday calendar, and team calendar view.
 */

// ─── Leave Type ──────────────────────────────────────────────────────────────

export interface LeaveType {
  id: string;
  code: string;                 // e.g. 'CL', 'SL', 'EL', 'ML', 'PL'
  name: string;                 // e.g. 'Casual Leave', 'Sick Leave'
  description: string;

  /** Accrual rules */
  annualQuota: number;          // Total days per year
  accrualFrequency: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'UPFRONT';
  accrualPerPeriod: number;     // Days credited per accrual period
  maxAccumulation: number;      // Cap on balance (prevents hoarding)

  /** Carry forward */
  carryForwardEnabled: boolean;
  maxCarryForward: number;      // Max days to carry
  carryForwardExpiryMonths?: number; // Carried days expire after N months into new FY

  /** Encashment */
  encashmentAllowed: boolean;
  encashmentMinBalance?: number; // Minimum balance required before encashment
  encashmentMaxDays?: number;

  /** Usage rules */
  isPaid: boolean;              // Paid or unpaid (LOP)
  minDaysPerApplication: number;
  maxDaysPerApplication: number;
  requiresProof: boolean;       // e.g. Medical certificate for SL > 2 days
  proofRequiredAfterDays?: number;
  advanceNoticeDays?: number;   // Must apply X days before leave starts
  canBeHalfDay: boolean;
  canClubWithOtherLeaves: boolean;
  restrictedDuringProbation: boolean;
  genderApplicable?: 'MALE' | 'FEMALE' | 'ALL';

  /** Applicability */
  applicableEmploymentTypes: string[]; // ['FULL_TIME', 'PART_TIME']
  applicableAfterMonths: number;       // Available only after X months of service
  applicableDepartments: string[];     // ['*'] for all

  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Leave Policy ────────────────────────────────────────────────────────────

export interface LeavePolicy {
  id: string;
  name: string;                 // e.g. 'Standard India Policy', 'Internship Policy'
  description: string;
  financialYear: string;        // e.g. '2026-2027'

  leaveTypes: string[];         // LeaveType IDs included in this policy
  applicableToDepartments: string[];
  applicableToEmploymentTypes: string[];
  applicableToBranches: string[];

  /** Sandwich policy: If leave taken between two holidays, holidays count as leave */
  sandwichRuleEnabled: boolean;
  /** Negative balance: Allow employees to go negative (advance leave) */
  negativeBalanceAllowed: boolean;
  maxNegativeBalance: number;

  isDefault: boolean;           // Auto-assigned to new employees
  isActive: boolean;
  effectiveFrom: Date | string | number;
  effectiveTo?: Date | string | number;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Leave Balance ───────────────────────────────────────────────────────────

export interface LeaveBalance {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  financialYear: string;

  /** Balances */
  openingBalance: number;       // Start of FY (carry forward from prev year)
  credited: number;             // Accrued during this FY so far
  used: number;                 // Taken
  pendingApproval: number;      // Applied but not yet approved/rejected
  encashed: number;             // Converted to money
  lapsed: number;               // Expired carry-forward
  currentBalance: number;       // = opening + credited - used - encashed - lapsed

  /** Monthly breakdown for audit */
  monthlyLedger: Array<{
    month: string;              // 'YYYY-MM'
    accrued: number;
    used: number;
    closingBalance: number;
  }>;

  lastAccrualDate: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Leave Request ───────────────────────────────────────────────────────────

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  leavePolicyId: string;

  /** Leave period */
  startDate: Date | string | number;
  endDate: Date | string | number;
  totalDays: number;            // Auto-calculated excluding holidays/weekends
  isHalfDay: boolean;
  halfDaySession?: 'FIRST_HALF' | 'SECOND_HALF';

  /** Day-wise breakdown (for multi-day leaves spanning weekends/holidays) */
  dayWiseBreakdown: Array<{
    date: string;               // 'YYYY-MM-DD'
    type: 'FULL' | 'HALF' | 'HOLIDAY' | 'WEEKEND';
    isLeaveDay: boolean;
  }>;

  reason: string;
  proofDocumentUrls: string[];  // Medical certificate, etc.

  /** Contact during leave */
  emergencyContact?: string;
  delegateTo?: string;          // Employee ID who handles work during absence

  /** Approval */
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'REVOKED';
  approvalWorkflowId?: string;  // FK to ApprovalWorkflow
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  /** Cancellation */
  cancelledBy?: string;         // Employee can cancel before start date
  cancelledAt?: Date | string | number;
  cancellationReason?: string;

  /** Payroll impact */
  isLop: boolean;               // True if balance exhausted → Loss of Pay
  lopDays: number;

  appliedAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Compensatory Off ────────────────────────────────────────────────────────

export interface CompOffRequest {
  id: string;
  employeeId: string;

  /** Worked on */
  workedOnDate: Date | string | number;
  workedOnType: 'HOLIDAY' | 'WEEKEND' | 'OFF_DAY';
  hoursWorked: number;
  workDescription: string;

  /** Comp off to be taken */
  compOffDate?: Date | string | number;   // When employee wants to use it
  compOffDays: number;                     // 0.5 or 1
  expiryDate: Date | string | number;     // Comp off expires if not used

  /** Approval */
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'USED' | 'EXPIRED';
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  appliedAt: Date | string | number;
}

// ─── Holiday Calendar ────────────────────────────────────────────────────────

export interface HolidayCalendar {
  id: string;
  financialYear: string;
  branchId: string;             // Holidays can differ by branch/location
  name: string;                 // e.g. 'India - Maharashtra 2026-27'

  holidays: HolidayEntry[];
  totalHolidays: number;

  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface HolidayEntry {
  id: string;
  date: Date | string | number;
  name: string;                 // e.g. 'Diwali', 'Republic Day'
  type: 'NATIONAL' | 'STATE' | 'RESTRICTED' | 'COMPANY' | 'OPTIONAL';
  isOptional: boolean;          // If true, employee chooses whether to take it
  isFloater: boolean;           // Floater holiday — employee picks date
  applicableToDepartments: string[]; // ['*'] for all
  description?: string;
}

// ─── Work From Home ──────────────────────────────────────────────────────────

export interface WfhRequest {
  id: string;
  employeeId: string;

  startDate: Date | string | number;
  endDate: Date | string | number;
  totalDays: number;
  reason: string;

  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  appliedAt: Date | string | number;
}

// ─── Team Calendar View ──────────────────────────────────────────────────────
// Read-only projection used by managers to see team availability

export interface TeamCalendarEntry {
  employeeId: string;
  employeeName: string;
  date: string;                 // 'YYYY-MM-DD'
  status: 'PRESENT' | 'ON_LEAVE' | 'WFH' | 'HALF_DAY' | 'HOLIDAY' | 'WEEKEND' | 'COMP_OFF';
  leaveType?: string;           // CL, SL, EL, etc.
  note?: string;
}
