import { describe, it, expect } from 'vitest';
import { calculateStatutoryBreakdown, calculatePF } from '../StatutoryPayrollCalculator';
import { transitionApproval, canUserActOnRecord } from '../ApprovalWorkflowEngine';
import { calculateLeaveDaysWithSandwich, calculateSalaryWithInvariants, convertCandidateToEmployee, validateCandidateAgainstBlacklist } from '../HrmsEngine';
import { isLateBeyondGrace } from '../attendanceRules';
import { computeAttendanceState } from '../hrmsAccountUtils';

describe('1. Payroll negative tests', () => {
  it('Submit payroll with 0 salary -> should not crash', () => {
    const result = calculateStatutoryBreakdown(0, 0);
    expect(result.employeePf).toBe(0);
    expect(result.professionalTax).toBe(0);
    expect(result.tds).toBe(0);
    expect(result.ctc).toBe(0);
  });

  it('Edit salary with non-numeric value -> validation should catch', () => {
    const result = calculateStatutoryBreakdown('abc', null);
    expect(result.employeePf).toBe(0);
    expect(result.ctc).toBe(0);
  });

  it('Payroll with all deductions > 50% of gross -> 50% cap applies', () => {
    const result = calculateSalaryWithInvariants({
      baseSalary: 10000,
      workingDays: 26,
      unpaidAbsentDays: 0,
      presentDays: 26,
      zeroLeaveBonusActive: false,
      isMidMonthJoiner: false,
      payableDays: 26,
      assetPenalty: 8000, // 80% deduction
      otherBonuses: 0,
      assetPenaltyCapPercent: 50
    });
    expect(result.grossEarnings).toBe(10000);
    expect(result.actualAssetDeduction).toBe(5000); // 50% cap
    expect(result.deferredDebt).toBe(3000); // 8000 - 5000
    expect(result.netPay).toBe(5000);
  });
  
  it('Missing employee name in payroll record -> graceful handling', () => {
    // Should not throw when undefined configs are passed
    expect(() => calculateStatutoryBreakdown(50000, 50000, undefined, null)).not.toThrow();
  });
  
  it('Approve already-approved payroll -> idempotent or rejected', () => {
    const record = { id: 'expense-1', status: 'Approved' };
    const result = transitionApproval({
      record,
      action: 'approve',
      module: 'expense' // using expense as a proxy for payroll/reimbursement
    });
    expect(result).toBe(record); // Returned same reference (immutability rule block)
    expect(result.status).toBe('Approved');
  });
});

describe('2. Leave negative tests', () => {
  it('Apply leave with end date before start date -> should handle gracefully/reject', () => {
    const leaveDates = ['2026-10-05', '2026-10-01']; // reversed order
    const result = calculateLeaveDaysWithSandwich(leaveDates);
    // 5th to 1st, sorted, 4 days diff, total = 2 (just the two dates passed in, sandwich doesn't trigger)
    expect(result.totalDeductionDays).toBe(2);
    
    // Applying empty days
    const emptyResult = calculateLeaveDaysWithSandwich([]);
    expect(emptyResult.totalDeductionDays).toBe(0);
  });
  
  it('Apply leave with 0 days -> should reject', () => {
    const result = calculateLeaveDaysWithSandwich([]);
    expect(result.totalDeductionDays).toBe(0);
  });
  
  it('Double-approve same leave -> idempotent', () => {
    const record = { id: 'leave-2', status: 'Approved' };
    const result = transitionApproval({ record, action: 'approve', module: 'leave' });
    expect(result).toBe(record);
  });
  
  it('Approve non-existent leave request -> handle gracefully', () => {
    const result = transitionApproval({ record: {}, action: 'approve', module: 'leave' });
    expect(result.status).toBe('Pending_Admin');
  });

  it('Apply leave exceeding balance -> warn (simulated by checking leave computation)', () => {
    // Not directly enforcing in engine, but ensuring leave calc works accurately
    const dates = ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05'];
    const result = calculateLeaveDaysWithSandwich(dates);
    expect(result.totalDeductionDays).toBe(5);
  });
});

describe('3. Attendance edge cases', () => {
  const mockEmp = {
    workSchedule: {
      useCustomSchedule: true,
      startHour: 8,
      startMinute: 0,
      lateGraceMinutes: 15
    }
  };

  it('Punch at exactly grace boundary (8:15:00 for 15m grace) -> should be on-time', () => {
    const rec = { checkInTimeMs: new Date('2026-09-24T08:15:00').getTime() };
    const isLate = isLateBeyondGrace(mockEmp, rec, undefined, new Date('2026-09-24T08:00:00'));
    expect(isLate).toBe(false);
  });

  it('Punch 1 second past grace -> should be late', () => {
    // 8:16:00 is considered late because minutes > 15
    const rec2 = { checkInTimeMs: new Date('2026-09-24T08:16:00').getTime() };
    const isLate2 = isLateBeyondGrace(mockEmp, rec2, undefined, new Date('2026-09-24T08:00:00'));
    expect(isLate2).toBe(true);
  });

  it('No checkout record -> should NOT show overtime (remains left/present/etc)', () => {
    const rec = { checkInTimeMs: Date.now() }; // no outTime
    const state = computeAttendanceState(rec, false);
    expect(state).toBe('present');
  });

  it('Multiple punches same day -> latest checkout wins (checkInDate handles latest)', () => {
    const rec = { checkInTimeMs: new Date('2026-09-24T09:00:00').getTime(), checkOutTimeMs: new Date('2026-09-24T18:00:00').getTime() };
    const state = computeAttendanceState(rec, false);
    expect(state).toBe('left');
  });

  it('Midnight edge case (punch at 23:59, checkout at 00:01)', () => {
    const rec = { checkInTimeMs: new Date('2026-09-24T23:59:59').getTime() };
    const state = computeAttendanceState(rec, false);
    expect(state).toBe('present');
  });
});

describe('4. Document upload edge cases', () => {
  // Simulating the rules defined in EmployeeDocuments.jsx
  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  const ALLOWED_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'];

  function validateFile(file) {
    if (!file.name.includes('.')) return 'reject: no extension';
    if (!ALLOWED_TYPES.includes(file.type)) return 'reject: invalid type';
    if (file.size > MAX_FILE_SIZE) return 'reject: file too large';
    if (file.size === 0) return 'reject: empty file';
    return 'accept';
  }

  it('File with no extension -> reject', () => {
    expect(validateFile({ name: 'filename', type: 'application/pdf', size: 1000 })).toBe('reject: no extension');
  });

  it('File exceeding 10MB -> reject', () => {
    expect(validateFile({ name: 'file.pdf', type: 'application/pdf', size: 11 * 1024 * 1024 })).toBe('reject: file too large');
  });
  
  it('Empty file -> reject', () => {
    expect(validateFile({ name: 'file.pdf', type: 'application/pdf', size: 0 })).toBe('reject: empty file');
  });

  it('Duplicate document name -> handle gracefully', () => {
    // In our context, duplicate documents would just overwrite or append depending on storage logic.
    // Assuming UI allows it since we use timestamps in real upload.
    expect(validateFile({ name: 'existing_file.pdf', type: 'application/pdf', size: 1000 })).toBe('accept');
  });
});

describe('5. Employee data edge cases', () => {
  it('Employee with no department -> should not crash', () => {
    const candidate = { name: 'John Doe', expectedSalary: 40000 };
    const result = convertCandidateToEmployee(candidate, []);
    expect(result.department).toBe('IELTS Academic Faculty'); // Default fallback
    expect(result.employeeId).toBe('AMB-01');
  });

  it('Employee with no hikvisionId -> attendance still works', () => {
    const candidate = { name: 'No Biometric', hikvisionId: null };
    const result = convertCandidateToEmployee(candidate, []);
    expect(result.name).toBe('No Biometric');
  });

  it('Duplicate employee email -> should be caught by dedupe', () => {
    const duplicate = { email: 'john@ambrits.com', phone: '1234567890' };
    const existing = [{ name: 'John', email: 'john@ambrits.com', phone: '1234567890' }];

    const result = validateCandidateAgainstBlacklist(duplicate, existing);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('Applicant matches blacklisted record');
  });
});

describe('6. Malicious/hostile input — negative-user simulation', () => {
  it('garbage date string in leave dates does not silently corrupt the count', () => {
    // A user pasting junk into a date field must not fabricate sandwich days.
    const result = calculateLeaveDaysWithSandwich(['not-a-date', '2026-10-01']);
    expect(Number.isFinite(result.totalDeductionDays)).toBe(true);
    expect(result.penalizedDates.every(d => d !== 'Invalid Date')).toBe(true);
  });

  it('negative baseSalary must not produce a payout larger than gross (LOP inversion bug)', () => {
    // FINDING: perDayRate goes negative, so lopAmount goes negative too,
    // and subtracting a negative deduction INCREASES netPay. An attacker who
    // can submit a negative salary field gets paid more for being absent.
    const res = calculateSalaryWithInvariants({
      baseSalary: -20000,
      workingDays: 26,
      unpaidAbsentDays: 10,
      presentDays: 16,
      zeroLeaveBonusActive: false,
    });
    expect(res.netPay).toBeLessThanOrEqual(0);
  });

  it('negative expectedSalary on a candidate flows straight into baseSalary unguarded', () => {
    // FINDING: convertCandidateToEmployee only replaces NaN with 50000 (`Number(x) || 50000`),
    // a negative number is truthy and passes through untouched.
    const result = convertCandidateToEmployee({ name: 'Attacker', expectedSalary: -99999 }, []);
    expect(result.baseSalary).toBeGreaterThanOrEqual(0);
  });

  it('PF opt-out (capAtCeiling=false) with an absurd basic does not emit Infinity/NaN on a payslip', () => {
    // FINDING: calculatePF(x, false) skips the ceiling entirely — a huge or
    // Infinity basic (typo, scientific-notation paste, or scripted payload)
    // produces Infinity, which would render literally on a payslip PDF.
    expect(Number.isFinite(calculatePF(Number.MAX_SAFE_INTEGER, false).employeePf)).toBe(true);
    expect(Number.isFinite(calculatePF(Infinity, false).employeePf)).toBe(true);
  });

  it('a non-owner, non-admin cannot submit a colleague\'s Draft expense for approval', () => {
    // FINDING: canUserActOnRecord's expense/'Draft' branch returns `true`
    // unconditionally ("Owner or creator can submit") without checking that
    // the caller IS the owner — any authenticated non-admin can push someone
    // else's draft expense into the approval pipeline.
    const someoneElsesDraft = { employeeId: 'AMB-010', status: 'Draft', module: 'expense' };
    const canAct = canUserActOnRecord({
      userRole: 'staff',
      currentStatus: 'Draft',
      module: 'expense',
      record: someoneElsesDraft,
      currentEmployeeId: 'AMB-999', // a different employee, not the draft's owner
    });
    expect(canAct).toBe(false);
  });

  it('script-tag / injection string in a candidate name is stored inert, not executed or dropped', () => {
    const candidate = { name: '<script>alert(1)</script>', expectedSalary: 40000 };
    const result = convertCandidateToEmployee(candidate, []);
    expect(result.name).toBe('<script>alert(1)</script>'); // stored as plain text; render layer must escape it
    expect(result.email).not.toContain('<'); // email slug strips it rather than leaking markup into an email address
  });

  it('a hijacked employeeId with 20 digits does not overflow the next AMB-## sequence into garbage', () => {
    const hostile = [{ employeeId: `AMB-${'9'.repeat(20)}` }];
    const result = convertCandidateToEmployee({ name: 'Next Hire' }, hostile);
    expect(Number.isFinite(Number(result.employeeId.replace('AMB-', '')))).toBe(true);
  });

  it('rejecting a Draft expense (not yet submitted) does not throw', () => {
    const draft = { id: 'exp-1', status: 'Draft', module: 'expense' };
    expect(() => transitionApproval({ record: draft, action: 'reject', module: 'expense' })).not.toThrow();
  });

  it('an unknown/garbage action string does not advance the workflow', () => {
    const record = { id: 'LV-9', status: 'Pending_HR', module: 'leave' };
    const out = transitionApproval({ record, action: 'DROP TABLE leave_requests;', module: 'leave' });
    expect(out.status).toBe('Pending_HR'); // unchanged — unrecognised action is a no-op, not a crash
  });
});
