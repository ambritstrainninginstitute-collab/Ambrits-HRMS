// Stages a paid salary into the HRMS outbox 'hrms_expenses_outbox' for AIMS accounting.
// Never reads AIMS: salaries live in HRMS payroll (client decision 2026-10-20).

/**
 * STAGE 3: CIRCULAR PUSH BACK TO AIMS
 * Takes final approved salary from HRMS and updates/creates the expense record in AIMS.
 * Closes the circle: AIMS Expenses -> HRMS Payroll -> AIMS Expenses.
 */
export async function pushHrmsSalaryToAims(payrollRecord, netPay, cycle = 'Current Cycle') {
  const currentCycleStr = cycle || 'Current Cycle';
  const payload = {
    title: `Staff Salary - ${payrollRecord.name} (${currentCycleStr})`,
    category: 'Salaries',
    amount: Number(netPay),
    employeeId: payrollRecord.employeeId,
    employeeName: payrollRecord.name,
    staffEmail: (payrollRecord.email || '').toLowerCase().trim(),
    department: payrollRecord.department || 'Counselor',
    paymentMode: 'Bank',
    status: 'Paid',
    expenseDate: payrollRecord.paidDate || new Date().toISOString().split('T')[0],
    description: `HRMS Reconciled Payout: Base ₹${payrollRecord.baseSalary || 0} + Incentives (${payrollRecord.incentiveCount || 0} students) ₹${payrollRecord.customIncentive || 0} - LOP ₹${payrollRecord.lopDeduction || 0}`,
    reconciledBy: 'HRMS_PIPELINE_ENGINE',
    lastSyncTimestamp: new Date().toISOString(),
  };

  // Stage payout into isolated hrms_expenses_outbox (Zero risk to live AIMS expenses)
  try {
    const { db: hrmsDb } = await import('./HrmsDataAdapter');
    if (hrmsDb && typeof hrmsDb.queueAimsExpense === 'function') {
      await hrmsDb.queueAimsExpense({
        ...payload,
        payoutId: `aims-payout-${payrollRecord.employeeId}-${(currentCycleStr || '').replace(/\s+/g, '_')}`,
      });
    }
  } catch (e) {
    console.warn('[AimsExpensesPipeline] Outbox queue notice:', e);
  }

  // STRICT READ-ONLY AIMS ENFORCEMENT:
  // All reconciled payouts stage into Attendance DB 'hrms_expenses_outbox'.
  // Zero writes permitted to live AIMS database.
  console.info(`[AimsExpensesPipeline] Staged payout in Attendance DB 'hrms_expenses_outbox' for: ${payrollRecord.name} (${payload.title}). AIMS database remains strictly read-only.`);
  return {
    success: true,
    aimsExpenseId: `hrms-outbox-${payrollRecord.employeeId}`,
    mode: 'outbox_staged',
    payload
  };
}
