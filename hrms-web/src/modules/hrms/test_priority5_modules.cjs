// Attendance-App/web/src/modules/hrms/test_priority5_modules.cjs
const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');

async function runTests() {
  console.log('=== VERIFYING PRIORITY 5 & 6 AUDIT FIXES: STATUTORY PAYROLL & APPROVAL ENGINE ===\n');

  // Dynamic import of real production modules
  const statutoryPath = pathToFileURL(path.resolve(__dirname, 'services/StatutoryPayrollCalculator.js')).href;
  const workflowPath = pathToFileURL(path.resolve(__dirname, 'services/ApprovalWorkflowEngine.js')).href;

  const {
    calculatePF,
    calculateESI,
    calculatePT,
    calculateEstimatedTDS,
    calculateStatutoryBreakdown,
  } = await import(statutoryPath);

  const {
    transitionApproval,
    canUserActOnRecord,
  } = await import(workflowPath);

  // ── TEST 1: Provident Fund (PF) Calculation & Ceilings ────────────────────
  console.log('[TEST 1] Provident Fund (PF) Statutory Calculation');
  const pfZero = calculatePF(0);
  assert.strictEqual(pfZero.employeePf, 0);
  assert.strictEqual(pfZero.employerPf, 0);

  const pfStandard = calculatePF(10000);
  assert.strictEqual(pfStandard.employeePf, 1200, 'PF on ₹10,000 basic must be ₹1,200');

  const pfCapped = calculatePF(40000);
  assert.strictEqual(pfCapped.employeePf, 1800, 'PF on ₹40,000 basic must cap at statutory ₹1,800');
  console.log('  ✓ Passed: PF accurately caps at statutory ₹1,800 limit.\n');

  // ── TEST 2: ESI Wage Thresholds & Overtime Exclusion ──────────────────────
  console.log('[TEST 2] Employee State Insurance (ESI) & Overtime Exclusion (Sec 2(22))');
  const esiNormal = calculateESI(18000, 0);
  assert.strictEqual(esiNormal.isEligible, true);
  assert.strictEqual(esiNormal.employeeEsi, 135, '0.75% of 18,000 is 135');

  const esiIneligible = calculateESI(25000, 0);
  assert.strictEqual(esiIneligible.isEligible, false);
  assert.strictEqual(esiIneligible.employeeEsi, 0);

  // ESI Act Section 2(22): If gross is ₹23,000 with ₹3,000 OT, eligibility wage = ₹20,000 <= ₹21,000
  const esiWithOT = calculateESI(23000, 3000);
  assert.strictEqual(esiWithOT.isEligible, true, 'Base wages <= 21,000 must retain ESI eligibility despite overtime');
  assert.strictEqual(esiWithOT.employeeEsi, 173, '0.75% of 23,000 is 173');
  console.log('  ✓ Passed: ESI Act Section 2(22) overtime exclusion verified.\n');

  // ── TEST 3: Professional Tax (PT) Slabs & Float Gap Fix ───────────────────
  console.log('[TEST 3] Professional Tax (PT) Boundary & Float Gap Verification');
  assert.strictEqual(calculatePT(12000), 0, '<= 15,000 must be ₹0');
  assert.strictEqual(calculatePT(15000), 0, '15,000 must be ₹0');
  assert.strictEqual(calculatePT(15000.50), 150, '15,000.50 must fall into 150 slab without gap bug');
  assert.strictEqual(calculatePT(20000), 150, '20,000 must be ₹150');
  assert.strictEqual(calculatePT(20000.25), 200, '> 20,000 must be ₹200');
  assert.strictEqual(calculatePT(50000), 200, 'High income must be ₹200');
  console.log('  ✓ Passed: Professional Tax closed boundary slabs execute with zero gaps.\n');

  // ── TEST 4: TDS Calculation & Section 87A Marginal Relief ─────────────────
  console.log('[TEST 4] New Tax Regime TDS & Section 87A Marginal Relief');
  // Monthly 50,000 -> Annual 6,00,000 - 75,000 SD = 5,25,000 taxable (<= 7L -> tax = 0)
  const tdsZero = calculateEstimatedTDS(50000);
  assert.strictEqual(tdsZero, 0, 'Taxable <= 7,00,000 must be 0 via Sec 87A rebate');

  // Monthly 65,000 -> Annual 7,80,000 - 75,000 SD = 7,05,000 taxable (Marginal relief applies)
  // Standard tax before relief: (7,05,000 - 7,00,000)*10% + 20,000 = 20,500
  // Excess income over 7L: 5,000 -> Tax capped at 5,000 + 4% cess = 5,200 -> ~433/mo
  const tdsMarginal = calculateEstimatedTDS(65000);
  assert.strictEqual(tdsMarginal, 433, 'Marginal relief must cap tax at excess over 7L');
  console.log('  ✓ Passed: Section 87A rebate and marginal relief verified.\n');

  // ── TEST 5: Full Statutory Breakdown Integration ──────────────────────────
  console.log('[TEST 5] Full Statutory Breakdown Integration');
  const breakdown = calculateStatutoryBreakdown(20000, 25000, {}, { overtime: 0 });
  assert.strictEqual(breakdown.employeePf, 1800, 'PF capped at 1,800');
  assert.strictEqual(breakdown.employeeEsi, 0, 'Gross 25,000 > 21,000 not eligible');
  assert.strictEqual(breakdown.professionalTax, 200, 'Gross 25,000 > 20,000 is 200');
  assert.strictEqual(breakdown.totalEmployeeStatutory, 1800 + 0 + 200 + breakdown.tds);
  console.log('  ✓ Passed: calculateStatutoryBreakdown matches composite rules.\n');

  // ── TEST 6: Multi-Level Approval State Machine & Terminal Immutability ────
  console.log('[TEST 6] Multi-Level Approval Transitions & Re-Mutation Protection');

  // 6a: Normal multi-level flow (leave)
  let leave = { id: 'LV-01', status: 'Pending_Manager' };
  leave = transitionApproval({ record: leave, action: 'approve', actorName: 'Mgr John', actorRole: 'Manager', module: 'leave' });
  assert.strictEqual(leave.status, 'Pending_Admin', 'Manager approval advances to Pending_Admin');
  assert.strictEqual(leave.managerApprover, 'Mgr John');

  leave = transitionApproval({ record: leave, action: 'approve', actorName: 'Dir Rashad', actorRole: 'Director', module: 'leave' });
  assert.strictEqual(leave.status, 'Approved', 'Admin approval advances to Approved');
  assert.strictEqual(leave.finalApprover, 'Dir Rashad');

  // 6b: Terminal protection: Approved leave cannot be flipped to Rejected
  const leaveAttempt = transitionApproval({ record: leave, action: 'reject', actorName: 'Hacker', actorRole: 'Manager', module: 'leave' });
  assert.strictEqual(leaveAttempt.status, 'Approved', 'Approved leave must be immutable against re-mutation');

  // 6c: Terminal protection: Rejected expense cannot be approved
  let exp = { id: 'EXP-01', status: 'Pending_Manager' };
  exp = transitionApproval({ record: exp, action: 'reject', actorName: 'Mgr John', actorRole: 'Manager', module: 'expense' });
  assert.strictEqual(exp.status, 'Rejected');

  const expAttempt = transitionApproval({ record: exp, action: 'approve', actorName: 'Admin', actorRole: 'Admin', module: 'expense' });
  assert.strictEqual(expAttempt.status, 'Rejected', 'Rejected claim must be immutable against re-approval');

  // 6d: Expense Draft -> submit -> Manager -> Finance -> Approved -> Reimbursed
  let draftExp = { id: 'EXP-02', status: 'Draft' };
  draftExp = transitionApproval({ record: draftExp, action: 'submit', actorName: 'Alice', module: 'expense' });
  assert.strictEqual(draftExp.status, 'Pending_Manager');

  draftExp = transitionApproval({ record: draftExp, action: 'approve', actorName: 'Mgr John', module: 'expense' });
  assert.strictEqual(draftExp.status, 'Pending_Finance');

  draftExp = transitionApproval({ record: draftExp, action: 'approve', actorName: 'Fin Mary', module: 'expense' });
  assert.strictEqual(draftExp.status, 'Approved');

  draftExp = transitionApproval({ record: draftExp, action: 'reimburse', actorName: 'Fin Mary', module: 'expense' });
  assert.strictEqual(draftExp.status, 'Reimbursed');

  const reReimburse = transitionApproval({ record: draftExp, action: 'reimburse', actorName: 'Fin Mary', module: 'expense' });
  assert.strictEqual(reReimburse.status, 'Reimbursed', 'Reimbursed state is final');

  // 6e: Direct administrative signoff
  let directLeave = { id: 'LV-02', status: 'Pending_Manager' };
  directLeave = transitionApproval({ record: directLeave, action: 'direct_approve', actorName: 'Rashad Ahmed (Owner)', module: 'leave' });
  assert.strictEqual(directLeave.status, 'Approved');
  console.log('  ✓ Passed: Hierarchical approvals, direct signoff, and terminal state immutability verified.\n');

  // ── TEST 7: Claimant Self-Approval Prevention ──────────────────────────────
  console.log('[TEST 7] Claimant Self-Approval Prevention Guard');
  const ownExpense = { id: 'EXP-99', employeeId: 'AMB-05', status: 'Pending_Manager' };
  const canSelfApprove = canUserActOnRecord({
    userRole: 'manager',
    isDirectManager: true,
    currentStatus: 'Pending_Manager',
    module: 'expense',
    record: ownExpense,
    currentEmployeeId: 'AMB-05',
  });
  assert.strictEqual(canSelfApprove, false, 'Claimant must NOT be allowed to approve own expense');

  const canOtherManagerApprove = canUserActOnRecord({
    userRole: 'manager',
    isDirectManager: true,
    currentStatus: 'Pending_Manager',
    module: 'expense',
    record: ownExpense,
    currentEmployeeId: 'AMB-02',
  });
  assert.strictEqual(canOtherManagerApprove, true, 'Different manager can approve');

  const canAdminOverride = canUserActOnRecord({
    userRole: 'admin',
    currentStatus: 'Pending_Manager',
    module: 'expense',
    record: ownExpense,
    currentEmployeeId: 'AMB-05',
  });
  assert.strictEqual(canAdminOverride, true, 'Admin always maintains override permission');
  console.log('  ✓ Passed: Self-approval prohibited for employees and managers, override preserved for admins.\n');

  console.log('====================================================================');
  console.log('=== ALL AUDIT TESTS & INVARIANTS PASSED WITH 100% COMPLIANCE ===');
  console.log('====================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
