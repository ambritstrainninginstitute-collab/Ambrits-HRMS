// web/src/modules/hrms/services/HrmsEngine.js
// Ambrits HRMS Pure Domain Engine — MAANG-grade business logic & statutory invariant enforcement

/**
 * 1. Weekend Sandwich Rule Calculator
 * In a 6-day academic institute (Mon-Sat, Sun off), taking leave on Friday AND Monday
 * causes Saturday and Sunday to be absorbed into the leave period.
 */
export function calculateLeaveDaysWithSandwich(leaveDates) {
  if (!leaveDates || leaveDates.length === 0) {
    return { totalDeductionDays: 0, sandwichPenaltyApplied: false, penalizedDates: [] };
  }

  const dates = leaveDates.map(d => new Date(d)).sort((a, b) => a - b);
  let totalDeductionDays = dates.length;
  let sandwichPenaltyApplied = false;
  const penalizedDates = [];

  for (let i = 0; i < dates.length - 1; i++) {
    const current = dates[i];
    const next = dates[i + 1];
    const diffDays = Math.round((next - current) / (1000 * 60 * 60 * 24));
    
    // Friday (day 5) to Monday (day 1 next week) = 3 days diff
    if (current.getDay() === 5 && next.getDay() === 1 && diffDays === 3) {
      totalDeductionDays += 2; // Saturday + Sunday penalty
      sandwichPenaltyApplied = true;
      penalizedDates.push(
        new Date(current.getTime() + 86400000).toISOString().split('T')[0], // Saturday
        new Date(current.getTime() + 172800000).toISOString().split('T')[0] // Sunday
      );
    }
  }

  return { totalDeductionDays, sandwichPenaltyApplied, penalizedDates };
}

/**
 * 2. Statutory Salary Invariant Engine
 * Enforces:
 * - 26-Day calendar pro-ration
 * - Zero-leave +1 day salary bonus for perfect 26/26 attendance
 * - Sec 7(3) Statutory 50% Asset Deduction Cap with carryover debt deferral
 * - Negative net pay bounding at zero
 */
export function calculateSalaryWithInvariants({
  baseSalary = 0,
  workingDays = 26,
  unpaidAbsentDays = 0,
  presentDays = 26,
  zeroLeaveBonusActive = true,
  isMidMonthJoiner = false,
  payableDays = 26,
  assetPenalty = 0,
  otherBonuses = 0,
  minimumFloor = 0,
  assetPenaltyCapPercent = 50,
}) {
  const perDayRate = workingDays > 0 ? baseSalary / workingDays : 0;

  let computedBase = baseSalary;
  if (isMidMonthJoiner) {
    computedBase = perDayRate * payableDays;
  }

  const lopAmount = perDayRate * unpaidAbsentDays;

  let bonusAmount = 0;
  const isZeroLeaveEligible =
    zeroLeaveBonusActive &&
    !isMidMonthJoiner &&
    Number(unpaidAbsentDays) === 0 &&
    Number(presentDays) >= Number(workingDays);

  if (isZeroLeaveEligible) {
    bonusAmount = perDayRate;
  }

  const grossEarnings = computedBase + bonusAmount + Number(otherBonuses || 0);

  // Statutory 50% deduction cap
  const maxAllowedAssetDeduction = grossEarnings * (assetPenaltyCapPercent / 100);
  let actualAssetDeduction = Number(assetPenalty || 0);
  let deferredDebt = 0;

  if (actualAssetDeduction > maxAllowedAssetDeduction) {
    deferredDebt = actualAssetDeduction - maxAllowedAssetDeduction;
    actualAssetDeduction = maxAllowedAssetDeduction;
  }

  const totalDeductions = lopAmount + actualAssetDeduction;
  let netPay = grossEarnings - totalDeductions;

  // Bounded at floor (cannot be negative)
  if (netPay < minimumFloor) {
    deferredDebt += (minimumFloor - netPay);
    netPay = minimumFloor;
  }

  return {
    computedBase: Math.round(computedBase),
    perDayRate: Math.round(perDayRate),
    lopAmount: Math.round(lopAmount),
    bonusAmount: Math.round(bonusAmount),
    grossEarnings: Math.round(grossEarnings),
    actualAssetDeduction: Math.round(actualAssetDeduction),
    deferredDebt: Math.round(deferredDebt),
    totalDeductions: Math.round(totalDeductions),
    netPay: Math.round(netPay),
    isZeroLeaveEligible,
  };
}

/**
 * 3. Candidate to Active Faculty Converter
 * Generates sequential AMB-XX ID and provisions employment record
 */
export function convertCandidateToEmployee(candidate, existingEmployees = []) {
  const existingNumbers = existingEmployees
    .map(e => parseInt((e.employeeId || '').replace(/\D/g, ''), 10))
    .filter(n => !isNaN(n));
  const nextNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
  const employeeId = `AMB-${String(nextNum).padStart(2, '0')}`;

  const cleanName = candidate.name || 'New Faculty';
  const emailSlug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '');

  return {
    id: `emp-${Date.now()}`,
    employeeId,
    name: cleanName,
    role: candidate.position || 'IELTS Faculty Trainer',
    department: candidate.department || 'IELTS Academic Faculty',
    email: candidate.email || `${emailSlug}@ambrits.com`,
    phone: candidate.phone || '',
    joiningDate: new Date().toISOString().split('T')[0],
    baseSalary: Math.max(0, Number(candidate.expectedSalary) || 50000),
    status: 'Probation',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 6, sick: 6, earned: 0, unpaid: 0 },
    performanceScore: 100,
  };
}

/**
 * 4. Blacklist Registry Validator
 */
export function validateCandidateAgainstBlacklist(candidate, blacklistedEmployees = []) {
  const match = blacklistedEmployees.find(b =>
    (b.phone && candidate.phone && b.phone.replace(/\D/g, '') === candidate.phone.replace(/\D/g, '')) ||
    (b.email && candidate.email && b.email.toLowerCase().trim() === candidate.email.toLowerCase().trim())
  );
  if (match) {
    return {
      allowed: false,
      reason: `Applicant matches blacklisted record: ${match.name} (${match.blacklistReason || 'Disciplinary misconduct'})`,
    };
  }
  return { allowed: true };
}

/**
 * 5. Emergency Attendance Punch Generator
 */
export function createEmergencyPunch({ employeeId, type, allowManualPunch, timestamp = new Date() }) {
  if (!allowManualPunch) {
    throw new Error('EMERGENCY_PUNCH_DISABLED: Biometric machine active. Manual web check-in is disabled.');
  }
  return {
    id: `punch-${Date.now()}`,
    employeeId,
    type, // 'clock_in' | 'clock_out'
    timestamp: timestamp.toISOString(),
    source: 'manual_admin_override',
    auditReason: 'Biometric device offline / Admin override authorization',
    verified: true,
  };
}
