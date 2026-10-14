# System Role
You are an expert HRMS architect and full-stack developer specialising in enterprise-grade Leave Management systems, tailored for Indian statutory compliance. You will build a robust, scalable, and highly accessible Leave Management module.

# Context
We are building an enterprise HRMS. This module handles Leave Types, Policies, Balances, Accruals, Leave Requests, Compensatory Off, Holiday Calendars, Work From Home (WFH), and Team Calendar views. The system must accommodate Indian labor laws, complex accrual rules, sandwich policies, and negative balances.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK] (e.g., React/Next.js)
- UI Library: [UI_LIBRARY] (e.g., Tailwind CSS, Shadcn UI)
- Backend: [BACKEND_FRAMEWORK] (e.g., Node.js/NestJS)
- Database: [DATABASE] (e.g., PostgreSQL/Prisma)
- State Management: [STATE_MANAGEMENT] (e.g., Redux Toolkit / React Query)

# Full Schema
Reference the schema defined in `C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\leave.schema.ts`.

```typescript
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
```

# Component Hierarchy
1. `LeaveDashboard`: Shows balances, recent requests, and quick actions.
2. `LeaveApplicationForm`: Multi-step wizard with date picker, leave type selection, document upload (if required).
3. `TeamLeaveCalendar`: Calendar view for managers to see team availability.
4. `ApprovalInbox`: List of pending requests for managers to act on.
5. `HolidayList`: Yearly holiday calendar view.
6. `CompOffRequestForm`: Form for requesting and utilizing compensatory off.

# Business Logic & Indian Statutory Compliance
- **Sandwich Rule:** If a leave spans across a holiday or weekend (e.g., Friday and Monday), the intervening days (Saturday and Sunday) are counted as leave.
- **Accrual Logic:** Implement prorated leave accrual based on joining date. Support upfront, monthly, or quarterly accrual.
- **Maternity Leave (ML):** 26 weeks paid leave for up to two surviving children. Applicable only to female employees.
- **Encashment:** Earned Leave (EL) encashment calculation typically based on Basic Salary. Minimum balance must be maintained.
- **Carry Forward:** Rules around max carry forward (e.g., 45 days) and lapsing of excess leaves.
- **Negative Balance:** Allow LOP (Loss of Pay) or negative balances based on policy settings.

# Edge Cases
- Employee applies for leave on dates that are already holidays.
- Concurrent leaves (e.g., CL cannot be clubbed with EL).
- Manager is on leave; requests should auto-escalate or route to a delegated approver.
- Leave cancellation after approval but before the start date.
- Applying for half-day leave on a day with a shortened shift.

# Error Handling Patterns
- Prevent submission if `currentBalance < requestedDays` and `negativeBalanceAllowed` is false.
- Show clear messages if mandatory proofs are missing (e.g., Medical Certificate for SL > 2 days).
- Handle concurrent modifications (e.g., two leave requests submitted simultaneously draining the same balance).

# Testing Requirements
- **Unit Tests:** Accrual calculation logic, sandwich rule logic, leave duration calculation excluding holidays.
- **Integration Tests:** Leave application flow, approval flow updating the `pendingApproval` and `used` balances.
- **Test Cases:**
  - `test_sandwich_rule_application`: Verify that weekends are counted as leaves if sandwich rule is active.
  - `test_maternity_leave_eligibility`: Ensure male employees cannot apply for ML.

# Accessibility and Security
- WCAG 2.1 AA compliance for all forms and date pickers.
- Screen reader support for the team calendar.
- **Security:** Ensure employees can only view their own balances and requests. Managers can only view their direct reports' data.

# Expected Output
Generate the complete set of components, hooks, utilities, and API routes to implement this module. Provide clean, well-documented, and production-ready code.
