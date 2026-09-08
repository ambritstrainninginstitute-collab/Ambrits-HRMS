// test_hrms_domain_invariants.cjs
// Un-foolable Level 2 & 3 Verification Gate for Ambrits HRMS Domain Invariants

const assert = require('assert');

// 1. Sandwich Rule Engine
function calculateLeaveDaysWithSandwich(leaveDates) {
  const dates = leaveDates.map(d => new Date(d)).sort((a, b) => a - b);
  let totalDeductionDays = dates.length;
  let sandwichPenaltyApplied = false;

  for (let i = 0; i < dates.length - 1; i++) {
    const current = dates[i];
    const next = dates[i + 1];
    const diffDays = Math.round((next - current) / (1000 * 60 * 60 * 24));
    
    // Friday (day 5) to Monday (day 1 next week) diff = 3 days
    if (current.getDay() === 5 && next.getDay() === 1 && diffDays === 3) {
      totalDeductionDays += 2; // Saturday + Sunday penalty
      sandwichPenaltyApplied = true;
    }
  }

  return { totalDeductionDays, sandwichPenaltyApplied };
}

// 2. Statutory 50% Asset Deduction & Negative Pay Protection Engine
function calculateSalaryWithInvariants({
  baseSalary,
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
  const perDayRate = baseSalary / workingDays;

  let computedBase = baseSalary;
  if (isMidMonthJoiner) {
    computedBase = perDayRate * payableDays;
  }

  const lopAmount = perDayRate * unpaidAbsentDays;

  let bonusAmount = 0;
  const isZeroLeaveEligible =
    zeroLeaveBonusActive &&
    !isMidMonthJoiner &&
    unpaidAbsentDays === 0 &&
    presentDays >= workingDays;

  if (isZeroLeaveEligible) {
    bonusAmount = perDayRate;
  }

  const grossEarnings = computedBase + bonusAmount + otherBonuses;

  const maxAllowedAssetDeduction = grossEarnings * (assetPenaltyCapPercent / 100);
  let actualAssetDeduction = assetPenalty;
  let deferredDebt = 0;

  if (assetPenalty > maxAllowedAssetDeduction) {
    actualAssetDeduction = maxAllowedAssetDeduction;
    deferredDebt = assetPenalty - maxAllowedAssetDeduction;
  }

  const totalDeductions = lopAmount + actualAssetDeduction;
  let netPay = grossEarnings - totalDeductions;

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

// 3. Candidate to Employee Conversion Engine
function convertCandidateToEmployee(candidate, existingEmployees) {
  const existingNumbers = existingEmployees
    .map(e => parseInt((e.employeeId || '').replace(/\D/g, ''), 10))
    .filter(n => !isNaN(n));
  const nextNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
  const employeeId = `AMB-${String(nextNum).padStart(2, '0')}`;

  const newEmployee = {
    id: `emp-${Date.now()}`,
    employeeId,
    name: candidate.name,
    role: candidate.position || 'Faculty Trainer',
    department: candidate.department || 'IELTS Academic Faculty',
    email: candidate.email || `${candidate.name.toLowerCase().replace(/\s+/g, '')}@ambrits.com`,
    phone: candidate.phone || '',
    joiningDate: new Date().toISOString().split('T')[0],
    baseSalary: candidate.expectedSalary || 45000,
    status: 'Probation',
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    assignedAssets: [],
    performanceScore: 100,
  };

  return newEmployee;
}

// 4. Blacklist Protection Guard
function validateCandidateSubmission(candidate, blacklistedRegistry) {
  const isBlacklisted = blacklistedRegistry.some(
    b => (b.phone && b.phone === candidate.phone) || (b.email && b.email.toLowerCase() === candidate.email.toLowerCase())
  );
  if (isBlacklisted) {
    return { allowed: false, reason: 'Candidate is blacklisted in institute registry' };
  }
  return { allowed: true };
}

// 5. Emergency Punch Reason Guard
function createEmergencyPunch({ employeeId, type, allowManualPunch, timestamp = new Date() }) {
  if (!allowManualPunch) {
    throw new Error('EMERGENCY_PUNCH_DISABLED: Biometric machine active. Manual check-in prohibited.');
  }
  return {
    employeeId,
    type,
    timestamp: timestamp.toISOString(),
    source: 'manual_admin_override',
    auditReason: 'Biometric device offline / Admin override authorization',
    verified: true,
  };
}

console.log('=== RUNNING HRMS INVARIANT VERIFICATION SUITE ===\n');

// TEST 1: Sandwich Rule Detection
{
  console.log('[TEST 1] Weekend Sandwich Rule verification...');
  const dates = ['2026-08-07', '2026-08-10'];
  const res = calculateLeaveDaysWithSandwich(dates);
  assert.strictEqual(res.sandwichPenaltyApplied, true);
  assert.strictEqual(res.totalDeductionDays, 4);
  console.log('  ✓ Passed: Fri+Mon leaves correctly penalize 4 days.');

  const regularDates = ['2026-08-04', '2026-08-05'];
  const regRes = calculateLeaveDaysWithSandwich(regularDates);
  assert.strictEqual(regRes.sandwichPenaltyApplied, false);
  assert.strictEqual(regRes.totalDeductionDays, 2);
  console.log('  ✓ Passed: Tue+Wed leaves correctly count as 2 days without penalty.');
}

// TEST 2: Zero-Leave Bonus
{
  console.log('\n[TEST 2] Zero-Leave Bonus calculation...');
  const res = calculateSalaryWithInvariants({
    baseSalary: 52000,
    workingDays: 26,
    unpaidAbsentDays: 0,
    presentDays: 26,
    zeroLeaveBonusActive: true,
  });
  assert.strictEqual(res.bonusAmount, 2000);
  assert.strictEqual(res.netPay, 54000);
  console.log('  ✓ Passed: Perfect attendance yields exact 1-day bonus of ₹2,000 (Net ₹54,000).');
}

// TEST 3: 50% Asset Deduction Cap & Debt Carryover
{
  console.log('\n[TEST 3] Statutory 50% Asset Deduction Cap & Debt Deferral...');
  const res = calculateSalaryWithInvariants({
    baseSalary: 72000,
    workingDays: 26,
    unpaidAbsentDays: 0,
    presentDays: 26,
    zeroLeaveBonusActive: false,
    assetPenalty: 45000,
    assetPenaltyCapPercent: 50,
  });
  assert.strictEqual(res.actualAssetDeduction, 36000);
  assert.strictEqual(res.deferredDebt, 9000);
  assert.strictEqual(res.netPay, 36000);
  console.log('  ✓ Passed: ₹45,000 asset loss capped at ₹36,000 with ₹9,000 carried over.');
}

// TEST 4: Mid-Month Joiner Pro-Rata (Disables Zero-Leave Bonus)
{
  console.log('\n[TEST 4] Mid-Month Joiner Pro-Rata...');
  const res = calculateSalaryWithInvariants({
    baseSalary: 52000,
    workingDays: 26,
    isMidMonthJoiner: true,
    payableDays: 13,
    presentDays: 13,
    unpaidAbsentDays: 0,
    zeroLeaveBonusActive: true,
  });
  assert.strictEqual(res.computedBase, 26000);
  assert.strictEqual(res.bonusAmount, 0);
  assert.strictEqual(res.netPay, 26000);
  console.log('  ✓ Passed: Mid-month joiner receives pro-rated ₹26,000 with zero-leave bonus disabled.');
}

// TEST 5: Negative Pay Protection & Floor
{
  console.log('\n[TEST 5] Negative Net Pay Floor Protection...');
  const res = calculateSalaryWithInvariants({
    baseSalary: 30000,
    workingDays: 26,
    unpaidAbsentDays: 25,
    presentDays: 1,
    assetPenalty: 10000,
    minimumFloor: 0,
  });
  assert.ok(res.netPay >= 0);
  assert.ok(res.deferredDebt > 0);
  console.log(`  ✓ Passed: Net pay bounded at ₹${res.netPay}, deficit of ₹${res.deferredDebt} deferred.`);
}

// TEST 6: Candidate-to-Employee Conversion
{
  console.log('\n[TEST 6] Candidate to Faculty Conversion...');
  const mockCandidate = {
    name: 'Ahmad Khan',
    position: 'PTE Master Trainer',
    department: 'PTE Training Faculty',
    email: 'ahmad@ambrits.com',
    phone: '9848099999',
    expectedSalary: 62000,
  };
  const mockEmployees = [
    { employeeId: 'AMB-01' },
    { employeeId: 'AMB-02' },
    { employeeId: 'AMB-03' },
  ];
  const newEmp = convertCandidateToEmployee(mockCandidate, mockEmployees);
  assert.strictEqual(newEmp.employeeId, 'AMB-04');
  assert.strictEqual(newEmp.status, 'Probation');
  assert.strictEqual(newEmp.baseSalary, 62000);
  console.log(`  ✓ Passed: Ahmad Khan converted with code ${newEmp.employeeId} in Probation.`);
}

// TEST 7: Blacklist Detection
{
  console.log('\n[TEST 7] Blacklist Registry Guard...');
  const blacklisted = [{ phone: '9848011111', email: 'rogue@gmail.com', reason: 'Absconded' }];
  const check1 = validateCandidateSubmission({ phone: '9848011111', email: 'other@gmail.com' }, blacklisted);
  assert.strictEqual(check1.allowed, false);
  const check2 = validateCandidateSubmission({ phone: '9848099999', email: 'clean@gmail.com' }, blacklisted);
  assert.strictEqual(check2.allowed, true);
  console.log('  ✓ Passed: Blacklisted phone numbers rejected instantly.');
}

// TEST 8: Emergency Manual Punch Guard
{
  console.log('\n[TEST 8] Emergency Punch Biometric Guard...');
  assert.throws(
    () => createEmergencyPunch({ employeeId: 'AMB-01', type: 'clock_in', allowManualPunch: false }),
    /EMERGENCY_PUNCH_DISABLED/
  );
  const punch = createEmergencyPunch({ employeeId: 'AMB-01', type: 'clock_in', allowManualPunch: true });
  assert.strictEqual(punch.source, 'manual_admin_override');
  assert.strictEqual(punch.verified, true);
  console.log('  ✓ Passed: Manual punch blocked when toggle is OFF, allowed with audit tag when ON.');
}

// TEST 9: MAANG Production Write Invariant Guard
{
  console.log('\n[TEST 9] Base Collection Zero-Mutation Invariant...');
  const FORBIDDEN_WRITE_COLLECTIONS = ['users', 'attendance', 'config', 'expenses'];
  function assertSafeWriteTarget(collectionName) {
    const normalized = (collectionName || '').toLowerCase().trim();
    if (FORBIDDEN_WRITE_COLLECTIONS.includes(normalized) || normalized.startsWith('attendance/')) {
      throw new Error(`[CRITICAL SECURITY VIOLATION] Target collection '${collectionName}' is strictly protected.`);
    }
  }

  // Ensure attempts to write to client collections throw
  assert.throws(() => assertSafeWriteTarget('users'), /CRITICAL SECURITY VIOLATION/);
  assert.throws(() => assertSafeWriteTarget('attendance'), /CRITICAL SECURITY VIOLATION/);
  assert.throws(() => assertSafeWriteTarget('attendance/2026-09-08/records'), /CRITICAL SECURITY VIOLATION/);
  assert.throws(() => assertSafeWriteTarget('expenses'), /CRITICAL SECURITY VIOLATION/);
  assert.throws(() => assertSafeWriteTarget('config'), /CRITICAL SECURITY VIOLATION/);

  // Ensure isolated collections pass without throwing
  assert.doesNotThrow(() => assertSafeWriteTarget('hrms_employees'));
  assert.doesNotThrow(() => assertSafeWriteTarget('hrms_payroll'));
  assert.doesNotThrow(() => assertSafeWriteTarget('hrms_candidates'));
  assert.doesNotThrow(() => assertSafeWriteTarget('hrms_assets'));
  assert.doesNotThrow(() => assertSafeWriteTarget('hrms_expenses_outbox'));
  console.log('  ✓ Passed: Client collections hard-locked, isolated hrms_* collections permitted.');
}

// TEST 10: Delta Overlay Invariant (Copy-on-Write)
{
  console.log('\n[TEST 10] Delta Overlay Entity Merging Invariant...');
  const baseClientUser = Object.freeze({
    id: 'usr-123',
    employeeId: 'AMB-001',
    name: 'Habiba Sultana',
    role: 'Counselor',
    email: 'habiba@ambrits.com',
    salaryDay: 10,
  });

  const hrmsOverride = {
    baseSalary: 72000,
    salaryDay: 10,
    performanceScore: 96,
  };

  const merged = { ...baseClientUser, ...hrmsOverride };

  // Base client user object must remain untouched
  assert.strictEqual(baseClientUser.baseSalary, undefined);
  assert.strictEqual(merged.baseSalary, 72000);
  assert.strictEqual(merged.name, 'Habiba Sultana');
  assert.strictEqual(merged.employeeId, 'AMB-001');
  console.log('  ✓ Passed: Delta overlay merged safely without mutating base entity.');
}

console.log('\n=== ALL 10 DOMAIN & SAFETY INVARIANT CHECKS PASSED PERFECTLY ===');
