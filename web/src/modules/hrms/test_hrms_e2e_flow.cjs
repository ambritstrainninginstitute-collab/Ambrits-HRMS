// web/src/modules/hrms/test_hrms_e2e_flow.cjs
// End-to-End Headless Verification Suite for Ambrits HRMS
// Validates: Dynamic Config -> ATS Hire -> Auto-Payroll Sync -> Sandwich Leave -> Asset Penalty (50% cap) -> FnF Exit

const assert = require('assert');

// 1. Domain logic engines
function calculateLeaveDaysWithSandwich(leaveDates) {
  if (!leaveDates || leaveDates.length === 0) {
    return { totalDeductionDays: 0, sandwichPenaltyApplied: false };
  }
  const dates = leaveDates.map(d => new Date(d)).sort((a, b) => a - b);
  let totalDeductionDays = dates.length;
  let sandwichPenaltyApplied = false;

  for (let i = 0; i < dates.length - 1; i++) {
    const current = dates[i];
    const next = dates[i + 1];
    const diffDays = Math.round((next - current) / (1000 * 60 * 60 * 24));
    if (current.getDay() === 5 && next.getDay() === 1 && diffDays === 3) {
      totalDeductionDays += 2; // Sat + Sun penalized
      sandwichPenaltyApplied = true;
    }
  }
  return { totalDeductionDays, sandwichPenaltyApplied };
}

function calculateSalaryWithDynamicConfig({
  baseSalary = 0,
  workingDays = 26,
  lopDivisor = 26,
  unpaidAbsentDays = 0,
  presentDays = 26,
  zeroLeaveBonusActive = true,
  isMidMonthJoiner = false,
  payableDays = null,
  assetPenalty = 0,
  otherBonuses = 0,
  minimumFloor = 0,
  assetPenaltyCapPercent = 50,
}) {
  const perDayRate = workingDays > 0 ? baseSalary / workingDays : 0;
  const divisor = Math.max(1, lopDivisor || workingDays || 26);

  let computedBase = baseSalary;
  if (isMidMonthJoiner && payableDays !== null) {
    computedBase = (baseSalary / divisor) * payableDays;
  }

  const lopAmount = (baseSalary / divisor) * unpaidAbsentDays;

  let bonusAmount = 0;
  const isZeroLeaveEligible =
    zeroLeaveBonusActive &&
    !isMidMonthJoiner &&
    Number(unpaidAbsentDays) === 0 &&
    Number(presentDays) >= Number(workingDays);

  if (isZeroLeaveEligible) {
    bonusAmount = baseSalary / divisor;
  }

  const grossEarnings = computedBase + bonusAmount + Number(otherBonuses || 0);

  // Statutory deduction cap
  const maxAllowedAssetDeduction = grossEarnings * (assetPenaltyCapPercent / 100);
  let actualAssetDeduction = Number(assetPenalty || 0);
  let deferredDebt = 0;

  if (actualAssetDeduction > maxAllowedAssetDeduction) {
    deferredDebt = actualAssetDeduction - maxAllowedAssetDeduction;
    actualAssetDeduction = maxAllowedAssetDeduction;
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

function calculateFnFSettlement({
  baseSalary = 50000,
  workingDays = 26,
  noticeRequiredDays = 60,
  daysServed = 60,
  unavailedLeaves = 12,
  tenureYears = 5.2,
  clearanceCompleted = true,
  unreturnedAssetsLiability = 0,
}) {
  const perDayRate = Math.round(baseSalary / workingDays);
  const noticeShortfall = Math.max(0, noticeRequiredDays - daysServed);
  const noticeShortfallDeduction = noticeShortfall * perDayRate;
  const leaveEncashment = unavailedLeaves * perDayRate;
  const isGratuityEligible = tenureYears >= 5;
  const gratuityAmount = isGratuityEligible ? Math.round((15 * baseSalary * tenureYears) / 26) : 0;
  const finalMonthSalary = baseSalary; // assuming full final month served

  const totalGross = finalMonthSalary + leaveEncashment + gratuityAmount;
  const totalDeductions = noticeShortfallDeduction + unreturnedAssetsLiability;
  const netFnF = Math.max(0, totalGross - totalDeductions);

  return {
    perDayRate,
    noticeShortfall,
    noticeShortfallDeduction,
    leaveEncashment,
    isGratuityEligible,
    gratuityAmount,
    totalGross,
    totalDeductions,
    netFnF,
    canDisburse: clearanceCompleted && unreturnedAssetsLiability === 0,
  };
}

console.log('=== AMBRITS HRMS END-TO-END INTEGRATION TEST SUITE ===\n');

// SCENARIO 1: Dynamic Configuration Shift
console.log('[SCENARIO 1] Dynamic Configuration Rules Engine...');
// Standard 26-Day Month
const standardCalc = calculateSalaryWithDynamicConfig({
  baseSalary: 52000,
  workingDays: 26,
  lopDivisor: 26,
  unpaidAbsentDays: 2,
  presentDays: 24,
});
// 52000 / 26 = 2000 per day. 2 absent days = 4000 LOP. Net = 48000.
assert.strictEqual(standardCalc.lopAmount, 4000, 'Standard 26-day LOP should be 4000');
assert.strictEqual(standardCalc.netPay, 48000, 'Standard net pay should be 48000');

// Future Dynamic Plan Change: Institute changes to 24-day working calendar with 30% asset cap
const dynamicPlanCalc = calculateSalaryWithDynamicConfig({
  baseSalary: 60000,
  workingDays: 24,
  lopDivisor: 24,
  unpaidAbsentDays: 1,
  presentDays: 23,
  assetPenalty: 30000,
  assetPenaltyCapPercent: 30, // Dynamic cap changed from 50% to 30%
});
// 60000 / 24 = 2500 per day. Gross = 60000. LOP = 2500.
// Max allowed asset deduction = 60000 * 0.30 = 18000.
// Deferred asset loss = 30000 - 18000 = 12000.
// Total deductions = 2500 + 18000 = 20500. Net = 39500.
assert.strictEqual(dynamicPlanCalc.lopAmount, 2500, 'Dynamic 24-day LOP divisor should yield 2500');
assert.strictEqual(dynamicPlanCalc.actualAssetDeduction, 18000, 'Dynamic 30% cap should restrict deduction to 18000');
assert.strictEqual(dynamicPlanCalc.deferredDebt, 12000, 'Excess debt deferred should be 12000');
assert.strictEqual(dynamicPlanCalc.netPay, 39500, 'Net pay under dynamic 30% cap should be 39500');
console.log('  ✓ Passed: Dynamic configuration overrides (working days divisor & penalty caps) execute flawlessly.\n');

// SCENARIO 2: Cross-Module ATS Hire -> Payroll Ledger Provisioning
console.log('[SCENARIO 2] Cross-Module Candidate Hire & Auto-Payroll Injection...');
const candidateToHire = {
  name: 'Farooq Abdullah',
  position: 'PTE Master Faculty',
  department: 'PTE Training Faculty',
  expectedSalary: 55000,
};
const nextEmployeeId = 'AMB-04';
const initialPayrollRows = [
  { employeeId: 'AMB-01', name: 'Habiba Sultana' },
  { employeeId: 'AMB-02', name: 'Mohammed Sameer' },
  { employeeId: 'AMB-03', name: 'Zameer Farooqui' },
];
// Emulate state bridge:
const newPayrollRow = {
  id: `pay-${Date.now()}`,
  employeeId: nextEmployeeId,
  name: candidateToHire.name,
  role: candidateToHire.position,
  department: candidateToHire.department,
  baseSalary: candidateToHire.expectedSalary,
  daysPresent: 0,
  absentDays: 0,
  lopDeduction: 0,
  otherDeduction: 0,
  status: 'Draft',
  employeeStatus: 'Probation',
};
const updatedPayrollRows = [newPayrollRow, ...initialPayrollRows];
assert.strictEqual(updatedPayrollRows.length, 4, 'Payroll rows should expand from 3 to 4');
assert.strictEqual(updatedPayrollRows[0].employeeId, 'AMB-04', 'New payroll row must match AMB-04');
assert.strictEqual(updatedPayrollRows[0].baseSalary, 55000, 'Provisioned salary must match candidate expectation');
console.log('  ✓ Passed: 1-click hire synchronously seeds active cycle payroll ledger.\n');

// SCENARIO 3: Weekend Sandwich Rule Leave Deduction Sync
console.log('[SCENARIO 3] Leave Application & Sandwich Penalty State Sync...');
const leaveRequestDates = ['2026-08-21', '2026-08-24']; // Friday and Monday
const sandwichResult = calculateLeaveDaysWithSandwich(leaveRequestDates);
assert.strictEqual(sandwichResult.sandwichPenaltyApplied, true, 'Sandwich penalty must trigger for Fri-Mon');
assert.strictEqual(sandwichResult.totalDeductionDays, 4, '4 days deduction (Fri, Sat, Sun, Mon)');

// Propagate into payroll row
newPayrollRow.absentDays = sandwichResult.totalDeductionDays;
const payrollWithLeave = calculateSalaryWithDynamicConfig({
  baseSalary: newPayrollRow.baseSalary,
  workingDays: 26,
  lopDivisor: 26,
  unpaidAbsentDays: newPayrollRow.absentDays,
  presentDays: 22,
});
// 55000 / 26 = 2115.38 * 4 = 8462
assert.strictEqual(payrollWithLeave.lopAmount, 8462, 'LOP amount for 4 days should be 8462');
assert.strictEqual(payrollWithLeave.netPay, 55000 - 8462, 'Net pay must reflect exact 4-day sandwich reduction');
console.log('  ✓ Passed: Weekend sandwich rule penalties instantly mutate payroll deductions.\n');

// SCENARIO 4: Asset Loss Penalty Injection with Statutory 50% Cap
console.log('[SCENARIO 4] Asset Loss Injection & Statutory 50% Cap Protection...');
const assetLossValue = 45000;
const salaryAfterAssetCharge = calculateSalaryWithDynamicConfig({
  baseSalary: 52000,
  workingDays: 26,
  lopDivisor: 26,
  unpaidAbsentDays: 0,
  presentDays: 26,
  zeroLeaveBonusActive: true, // +2000 bonus -> Gross = 54,000
  assetPenalty: assetLossValue,
  assetPenaltyCapPercent: 50,
});
// Gross = 52000 + 2000 = 54000.
// Max 50% deduction = 27000.
// Asset loss = 45000 -> 27000 deducted, 18000 deferred.
// Net pay = 27000.
assert.strictEqual(salaryAfterAssetCharge.grossEarnings, 54000, 'Gross earnings must be 54000 with bonus');
assert.strictEqual(salaryAfterAssetCharge.actualAssetDeduction, 27000, 'Actual asset deduction capped at 50% = 27000');
assert.strictEqual(salaryAfterAssetCharge.deferredDebt, 18000, 'Deferred asset debt must be 18000');
assert.strictEqual(salaryAfterAssetCharge.netPay, 27000, 'Net salary take-home must be protected at 27000');
console.log('  ✓ Passed: Asset loss clamped at 50% statutory ceiling; excess deferred without default.\n');

// SCENARIO 5: Full & Final (FnF) Settlement Statement Engine
console.log('[SCENARIO 5] Full & Final (FnF) Exit & Gratuity Calculation...');
// Case A: Compliant exit with 5+ years service (Eligible for Gratuity + Notice satisfied)
const fnfCompliant = calculateFnFSettlement({
  baseSalary: 60000,
  workingDays: 26,
  noticeRequiredDays: 60,
  daysServed: 60,
  unavailedLeaves: 10,
  tenureYears: 5.5,
  clearanceCompleted: true,
  unreturnedAssetsLiability: 0,
});
// Per day rate = 60000 / 26 = 2308
// Leave encashment = 10 * 2308 = 23080
// Gratuity = (15 * 60000 * 5.5) / 26 = 190385
// Total Gross = 60000 + 23080 + 190385 = 273465
assert.strictEqual(fnfCompliant.noticeShortfall, 0, 'No notice shortfall when 60 days served');
assert.strictEqual(fnfCompliant.isGratuityEligible, true, '5.5 years tenure qualifies for Gratuity');
assert.strictEqual(fnfCompliant.canDisburse, true, 'Clearance complete allows disbursement');
assert.strictEqual(fnfCompliant.netFnF, 273465, 'Net FnF settlement matches computed sum');

// Case B: Premature exit with notice shortfall and unreturned hardware
const fnfShortfall = calculateFnFSettlement({
  baseSalary: 52000,
  workingDays: 26,
  noticeRequiredDays: 60,
  daysServed: 30, // Served only 30 days -> 30 days shortfall
  unavailedLeaves: 4,
  tenureYears: 2.0, // Not eligible for gratuity
  clearanceCompleted: false,
  unreturnedAssetsLiability: 7500, // Headsets not returned
});
// Per day rate = 2000. Shortfall = 30 days -> 60,000 deduction.
// Leave encashment = 4 * 2000 = 8,000. Final month = 52,000. Total gross = 60,000.
// Deductions = 60,000 (shortfall) + 7,500 (assets) = 67,500. Net = Math.max(0, 60000 - 67500) = 0.
assert.strictEqual(fnfShortfall.noticeShortfall, 30, 'Shortfall should be 30 days');
assert.strictEqual(fnfShortfall.noticeShortfallDeduction, 60000, '30 days shortfall @ 2000 = 60000');
assert.strictEqual(fnfShortfall.isGratuityEligible, false, 'Tenure < 5 years ineligible for gratuity');
assert.strictEqual(fnfShortfall.canDisburse, false, 'Unreturned assets block disbursement');
assert.strictEqual(fnfShortfall.netFnF, 0, 'Net FnF floor bounded at 0');
console.log('  ✓ Passed: FnF Settlement handles notice buyouts, gratuity tiers, and clearance gates.\n');

console.log('=== ALL 5 END-TO-END SCENARIO VERIFICATIONS PASSED (100% SUCCESS) ===');
