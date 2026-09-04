# System Role
You are an expert HRMS architect and full-stack developer specialising in Attendance Extensions (Regularization, Overtime, Shift Management). Your task is to build a robust, scalable, and highly accessible module that extends the core attendance functionality.

# Context
We are building an enterprise HRMS. This module handles Attendance Regularization, Overtime Requests, Shift Definitions, Shift Rosters, Shift Swaps, On-Duty Requests (Field work/Client visits), and Monthly Attendance Summaries for payroll processing.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK]
- UI Library: [UI_LIBRARY]
- Backend: [BACKEND_FRAMEWORK]
- Database: [DATABASE]
- State Management: [STATE_MANAGEMENT]

# Full Schema
Reference the schema defined in `C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\attendance_ext.schema.ts`.

```typescript
/**
 * Attendance Extensions Schemas
 * Covers: Regularization requests, overtime requests, shift management.
 * Extends the existing attendance adapter in adapters.schema.ts.
 */

// ─── Attendance Regularization ───────────────────────────────────────────────

export interface RegularizationRequest {
  id: string;
  employeeId: string;

  /** Target date to fix */
  date: Date | string | number;

  /** Original record (what system captured) */
  originalClockIn?: string;      // HH:mm or null if missed
  originalClockOut?: string;
  originalStatus: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'MISSED_PUNCH';

  /** Corrected values (what employee claims) */
  correctedClockIn: string;
  correctedClockOut: string;
  correctedStatus: 'PRESENT' | 'HALF_DAY' | 'WFH';

  /** Reason */
  regularizationType: 'MISSED_PUNCH' | 'WRONG_TIME' | 'SYSTEM_ERROR'
    | 'BIOMETRIC_FAILURE' | 'FIELD_WORK' | 'CLIENT_VISIT' | 'OTHER';
  reason: string;
  proofDocumentUrls?: string[];  // Meeting invite, travel ticket, etc.

  /** Approval */
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvalInstanceId?: string;
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  /** Post-approval */
  attendanceRecordUpdated: boolean;

  appliedAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Overtime Request ────────────────────────────────────────────────────────

export interface OvertimeRequest {
  id: string;
  employeeId: string;

  /** OT period */
  date: Date | string | number;
  otStartTime: string;           // HH:mm
  otEndTime: string;
  totalOtHours: number;

  /** Classification */
  otType: 'PRE_APPROVED' | 'POST_FACTO'; // Requested before or after the fact
  reason: string;
  projectOrTaskId?: string;

  /** Compensation */
  compensationType: 'PAID' | 'COMP_OFF' | 'BOTH';
  otRateMultiplier?: number;     // e.g. 1.5x, 2x
  calculatedOtAmount?: number;
  compOffDaysGenerated?: number;

  /** Approval */
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PROCESSED';
  approvalInstanceId?: string;
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  /** Payroll link */
  payrollRunId?: string;         // Linked once processed in payroll

  appliedAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Shift Definition ────────────────────────────────────────────────────────

export interface ShiftDefinition {
  id: string;
  code: string;                  // e.g. 'GEN', 'MOR', 'EVE', 'NGT'
  name: string;                  // e.g. 'General Shift', 'Morning Shift'
  description?: string;

  /** Timing */
  startTime: string;             // HH:mm, e.g. '09:00'
  endTime: string;               // HH:mm, e.g. '18:00'
  breakStartTime?: string;       // Lunch break
  breakEndTime?: string;
  breakDurationMinutes: number;
  totalWorkHours: number;        // Excluding break
  isOvernight: boolean;          // e.g. Night shift: 22:00 - 06:00

  /** Grace period */
  lateGraceMinutes: number;      // Minutes after start time before marking "late"
  earlyLeaveGraceMinutes: number;

  /** Half day rules */
  halfDayCutoffTime: string;     // e.g. '13:00' — if employee leaves before this, half-day
  minHoursForFullDay: number;

  /** Overtime */
  otThresholdMinutes: number;    // Extra minutes beyond shift end to trigger OT

  /** Weekend definition for this shift */
  weekOff: string[];             // e.g. ['SATURDAY', 'SUNDAY'] or ['FRIDAY']
  alternateWeekOff?: {
    enabled: boolean;
    pattern: 'ALTERNATE_SATURDAY' | 'FIRST_AND_THIRD_SATURDAY' | 'CUSTOM';
    customDates?: string[];
  };

  /** Auto-assignment */
  defaultForDepartments?: string[];
  defaultForBranches?: string[];

  color: string;                 // Hex, for calendar display
  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Shift Roster ────────────────────────────────────────────────────────────

/** Daily assignment: specific date → specific shift */
export interface ShiftDailyAssignment {
  id: string;
  assignmentType: 'DAILY';
  employeeId: string;
  shiftId: string;
  shiftName: string;
  date: Date | string | number;
  isOverride: boolean;
  overrideReason?: string;
  assignedBy: string;
  assignedAt: Date | string | number;
}

/** Weekly assignment: entire week → same shift */
export interface ShiftWeeklyAssignment {
  id: string;
  assignmentType: 'WEEKLY';
  employeeId: string;
  shiftId: string;
  shiftName: string;
  weekStartDate: Date | string | number;
  weekEndDate: Date | string | number;
  isOverride: boolean;
  overrideReason?: string;
  assignedBy: string;
  assignedAt: Date | string | number;
}

export type ShiftRosterEntry = ShiftDailyAssignment | ShiftWeeklyAssignment;

export interface ShiftRoster {
  id: string;
  month: string;                 // 'YYYY-MM'
  departmentId: string;
  branchId: string;

  entries: ShiftRosterEntry[];

  status: 'DRAFT' | 'PUBLISHED' | 'LOCKED';
  publishedBy?: string;
  publishedAt?: Date | string | number;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Shift Swap Request ──────────────────────────────────────────────────────

export interface ShiftSwapRequest {
  id: string;

  requesterId: string;           // Employee requesting swap
  requesterShiftId: string;
  requesterDate: Date | string | number;

  targetEmployeeId: string;      // Employee to swap with
  targetShiftId: string;
  targetDate: Date | string | number;

  reason: string;

  /** Both parties must agree, then manager approves */
  targetEmployeeConsent: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  targetEmployeeConsentAt?: Date | string | number;

  /** Manager approval (after both parties agree) */
  status: 'PENDING_CONSENT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approvalInstanceId?: string;
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  /** Post-approval */
  rosterUpdated: boolean;

  requestedAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Attendance Summary (Monthly) ────────────────────────────────────────────
// Pre-computed monthly summary used by payroll.

export interface MonthlyAttendanceSummary {
  id: string;
  employeeId: string;
  month: string;                 // 'YYYY-MM'
  shiftId: string;

  totalCalendarDays: number;
  totalWorkingDays: number;      // Excluding weekends + holidays
  totalHolidays: number;
  totalWeekends: number;

  presentDays: number;
  absentDays: number;
  halfDays: number;
  lateDays: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;       // LOP
  wfhDays: number;
  compOffTaken: number;
  onDutyDays: number;            // Field work, client visits

  totalWorkedHours: number;
  totalOvertimeHours: number;
  averageDailyHours: number;

  regularizationCount: number;

  /** Payroll ready flag */
  isFinalized: boolean;
  finalizedBy?: string;
  finalizedAt?: Date | string | number;

  generatedAt: Date | string | number;
}

// ─── On-Duty Request (Field Work / Client Visit) ─────────────────────────────

export interface OnDutyRequest {
  id: string;
  employeeId: string;

  date: Date | string | number;
  startTime?: string;             // HH:mm
  endTime?: string;

  dutyType: 'CLIENT_VISIT' | 'FIELD_WORK' | 'TRAINING' | 'CONFERENCE' | 'OFFICIAL_TRAVEL' | 'OTHER';
  location: string;
  purpose: string;
  clientName?: string;

  /** Proof */
  proofDocumentUrls?: string[];   // Meeting invite, travel ticket, client email

  /** Approval */
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvalInstanceId?: string;
  approvedBy?: string;
  approvedAt?: Date | string | number;
  rejectionReason?: string;

  /** Post-approval */
  attendanceMarkedAsOnDuty: boolean;

  appliedAt: Date | string | number;
  updatedAt: Date | string | number;
}
```

# Component Hierarchy
1. `RegularizationForm`: To submit missing punches or correct attendance.
2. `ShiftRosterGrid`: A matrix view showing employees vs. days, indicating assigned shifts.
3. `OvertimeRequestModal`: To claim OT.
4. `ShiftSwapBoard`: Interface for employees to propose/accept shift swaps.
5. `OnDutyApplication`: Form for field work/client visits.
6. `MonthlyAttendanceSummaryView`: For HR/Payroll to verify attendance before processing.

# Business Logic & Rules
- **Shift Definitions:** Handle overnight shifts (e.g., 10 PM to 6 AM) properly in date logic.
- **Grace Periods:** Lateness calculations must strictly follow `lateGraceMinutes` and `earlyLeaveGraceMinutes`.
- **Shift Swap:** Requires a 3-step handshake: Requester proposes -> Target consents -> Manager approves.
- **Overtime:** Differentiate between pre-approved OT and post-facto OT. OT compensation can be monetary or Comp-Off.
- **Monthly Summary:** Pre-compute days properly for payroll (Paid Days = Present + Paid Leave + Holidays + Weekends).

# Edge Cases
- Employee forgets to clock out on an overnight shift.
- Shift swap requested on a date that is a holiday for one of the employees.
- Regularizing attendance for a past month that is already locked for payroll.

# Error Handling Patterns
- Reject regularization if the date is beyond the permissible past window (e.g., 7 days).
- Warn manager if assigning overlapping shifts to an employee in the roster.

# Testing Requirements
- **Unit Tests:** Grace period logic, OT hour calculation, overnight shift duration.
- **Integration Tests:** Shift swap workflow, regularization approval updating the underlying attendance record.
- **Test Cases:**
  - `test_overnight_shift_hours`: Ensure 10PM to 6AM calculates as 8 hours.
  - `test_shift_swap_consent_rejection`: Ensure flow terminates if target employee declines.

# Accessibility and Security
- Ensure the Shift Roster Grid is keyboard navigable.
- **Security:** Roster modifications are restricted to Managers/HR. Employees can only view their own roster and swap with peers in the same department/branch.

# Expected Output
Generate the complete set of components, hooks, utilities, and API routes to implement this module. Provide clean, well-documented, and production-ready code.
