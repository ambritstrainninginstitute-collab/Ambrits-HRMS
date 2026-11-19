// Pure payroll rules shared by the adapter, the admin sheet and ESS. No database.
import { calculateStatutoryBreakdown } from './StatutoryPayrollCalculator';
import { isSeparatedEmployee } from './hrmsAccountUtils';

// A person's last working day, if one is on file. Reactivating someone clears it. No date = keep paying (never silently stop pay on missing data).
export function exitKeyOf(emp) {
  const d = String(emp?.separationDate || emp?.exitDate || (isSeparatedEmployee(emp) ? emp?.separatedAt : '') || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
}

// Fields that belong to ONE salary cycle. Salary structure (base, appraisal, HRA,
// allowances, PF/tax/PT, loan EMI) carries into the next cycle; these do not.
const PER_CYCLE_FIELDS = [
  'status', 'reviewedBy', 'approvedBy', 'paidDate', 'paidAt', 'txnId', 'payMethod', 'netSalary',
  'customBonus', 'customArrears', 'unusedLeaveBonus', 'customIncentive', 'lopDeduction', 'otherDeduction', 'customAdvance', 'overtimeHours', 'loanRecovered', 'paidLoanEmi',
  'cycleStartDate', 'cycleEndDate', 'cycleWindowLabel',
  'daysPresent', 'absentDays', 'daysWorked', 'lateArrivals', 'leavesTaken', 'workingDays',
  'lopDays', 'lopManual', 'coveredDays', 'leaveCover', 'paidLeaveDays', 'unpaidLeaveDays', 'paymentProof', 'paidBy', 'incentiveTyped',
];

// Does a saved hrms_payroll doc (one per employee, `pay-<id>`) belong to the cycle [startKey, endKey]?
// - Stamped doc (cycleEndDate saved): only when the stamp equals this cycle's end.
// - Legacy Paid doc (no stamp): salary is paid after its cycle ends, so a payment dated
//   after this cycle's end is this cycle's payment; an older one is a previous cycle's
//   (that payslip stays in hrms_payslips). No paidDate = cannot tell = previous cycle.
// - Legacy unpaid doc (no stamp): nothing was paid yet, so it stays with the current cycle.
export function savedBelongsToCycle(saved, startKey, endKey) {
  if (!saved) return false;
  if (saved.cycleEndDate) return saved.cycleEndDate === endKey;
  if (saved.status === 'Paid') return Boolean(saved.paidDate) && String(saved.paidDate) > endKey;
  return true;
}

// The saved doc as this cycle should see it: a previous cycle's doc keeps only its salary structure.
export function savedForCycle(saved, startKey, endKey) {
  if (!saved || savedBelongsToCycle(saved, startKey, endKey)) return saved;
  const out = { ...saved };
  PER_CYCLE_FIELDS.forEach((k) => { delete out[k]; });
  return out;
}

// The row moved on to the running cycle but its doc is still Paid for an earlier one: what Undo needs to reverse that payment.
// ponytail: only while the doc still holds that payment; an edit on the running cycle rolls it into previousCycle and Undo goes.
export function paidEarlierOf(saved, startKey, endKey) {
  if (saved?.status !== 'Paid' || savedBelongsToCycle(saved, startKey, endKey)) return null;
  const { cycleStartDate, cycleEndDate, cycleWindowLabel, paidDate, loanRecovered } = saved;
  return { cycleStartDate, cycleEndDate, cycleWindowLabel, paidDate, loanRecovered };
}

// Writing a new cycle onto a doc still holding a previous cycle: the per-cycle fields the
// patch does not set must be cleared, else the old Paid status comes back under the new stamp.
// The old values are kept under previousCycle so nothing paid is lost.
export function cycleRolloverFields(prev, patch) {
  if (!prev || !patch?.cycleEndDate || savedBelongsToCycle(prev, patch.cycleStartDate, patch.cycleEndDate)) return null;
  const old = PER_CYCLE_FIELDS.filter((k) => k in prev);
  return {
    clear: old.filter((k) => !(k in patch)),
    previousCycle: Object.fromEntries(old.map((k) => [k, prev[k]])),
  };
}

// AIMS incentive items inside the cycle. Undated items are never in a cycle: counting
// them "to be safe" paid the same incentive every cycle.
export const cycleIncentives = (items, startKey, endKey) =>
  (items || []).filter((i) => i.date && i.date >= startKey && i.date <= endKey);

// Live AIMS incentive fields for a saved row; an incentive HR saved by hand wins over AIMS.
export const withSavedIncentive = (saved, aims) =>
  (saved?.customIncentive != null ? { ...aims, customIncentive: Number(saved.customIncentive) } : aims);

// The sentence on the payslip explaining loss of pay, or null when there was none.
export function lopNote(d) {
  const days = Number(d?.lopDays) || 0;
  const amount = Number(d?.lopDeduction) || 0;
  const rs = `Rs. ${amount.toLocaleString('en-IN')}`;
  const dayWord = `${days} day${days === 1 ? '' : 's'}`;
  if (!days && !amount) return null;
  if (!amount) return `Loss of Pay for ${dayWord} of absence waived by management.`;
  if (d?.lopManual) return `Loss of Pay of ${rs} applied by management${days ? ` against ${dayWord} of absence` : ''}.`;
  if (d?.partialCycle) return `Loss of Pay of ${rs} for ${dayWord} not payable in this salary period.`;
  return `Loss of Pay of ${rs} for ${dayWord} of absence beyond the paid leave entitlement.`;
}

// Salary changes HR schedules ahead: emp.salaryPlan = [{ from: 'YYYY-MM-DD', base, note }]. A cycle pays the latest change
// that started on or before the cycle's first day, else emp.baseSalary; nothing is ever promoted, so past cycles stay right.
// An appraisal granted on or after that change still applies on top; an older one was for the old salary and is dropped.
// Probation pay: emp.probationSalary applies to cycles starting on or before the probation end (probationEndDate, else joining + days);
// a blank probationSalary changes nothing. A scheduled salaryPlan change still wins.
export function probationEndOf(emp, days = 90) { // 90 = the Settings default probation period
  if (emp?.probationEndDate) return String(emp.probationEndDate).slice(0, 10);
  const j = String(emp?.joiningDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(j)) return '';
  const d = new Date(`${j}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
// A hike (emp.appraisalPercentage) counts for a cycle only once its effective date (emp.appraisalDate) has arrived, i.e. is on or
// before the cycle's last day (endKey; the cycle's first day when not given). A hike dated later is returned as hikeScheduled and
// pays nothing yet, so a raise set for 1 January never changes November's salary.
export function salaryOn(emp, dayKey, probationDays = 90, endKey = dayKey) {
  const due = (emp?.salaryPlan || []).filter((p) => p?.from && p.from <= dayKey && Number(p.base) > 0)
    .sort((a, b) => a.from.localeCompare(b.from)).pop();
  const probEnd = Number(emp?.probationSalary) > 0 ? probationEndOf(emp, probationDays) : '';
  if (!due && probEnd && dayKey <= probEnd) return { base: Number(emp.probationSalary), appraisalPercentage: 0, change: null, probation: { until: probEnd, then: Number(emp.baseSalary) || 0 } };
  const pct = Number(emp?.appraisalPercentage) || 0;
  const hikeDate = String(emp?.appraisalDate || '').slice(0, 10);
  const live = !hikeDate || hikeDate <= String(endKey || dayKey);
  const hikeScheduled = pct > 0 && !live ? { pct, from: hikeDate } : null;
  if (!due) return { base: Number(emp?.baseSalary) > 0 ? Number(emp.baseSalary) : 0, appraisalPercentage: live ? pct : 0, change: null, ...(hikeScheduled ? { hikeScheduled } : {}) };
  const hikeAfter = emp.appraisalDate && emp.appraisalDate >= due.from;
  return { base: Number(due.base), appraisalPercentage: hikeAfter && live ? pct : 0, change: due, ...(hikeScheduled ? { hikeScheduled } : {}) };
}

// Arrears a back-dated salary change leaves: for each payroll payslip already paid for a cycle the plan now covers, the
// basic (with hike) it should have paid minus what it did. Typed payslips carry no cycle start and are not counted.
// ponytail: only shortfalls are summed (a back-dated cut is not recovered automatically; HR types an Other deduction).
export function arrearsDue(emp, slips = []) {
  let total = 0; const cycles = [];
  for (const s of slips) {
    const start = s?.data?.cycleStartDate;
    if (s?.source === 'manual' || !start) continue;
    const due = salaryOn(emp, start, 90, s.data.cycleEndDate || '9999-12-31'); // no end date on the slip: count the hike as before
    if (!due.change) continue;
    const should = due.base + Math.round((due.base * due.appraisalPercentage) / 100);
    const diff = should - (Number(s.data.baseSalary) || 0);
    if (diff > 0) { total += diff; cycles.push(s.monthKey); }
  }
  return { total, cycles };
}

// Text / NaN / Infinity in an amount counts as 0; money entered here is never negative (a minus would raise net pay).
const amt = (v, fb = 0) => { const n = v != null && v !== '' ? Number(v) : fb; return Number.isFinite(n) && n > 0 ? n : 0; };

// Gross − deductions = net, the one formula the admin sheet, payslip and ESS all use.
// components = extra per-employee components (overtime etc.), draftBase = unsaved base typed in the sheet.
export function payrollBreakdown(row = {}, components = {}, draftBase) {
  const c = components || {};
  const base = draftBase !== undefined && draftBase !== '' ? Number(draftBase) : (Number(row.baseSalary) || 0);
  const pct = Number(row.appraisalPercentage) || 0;
  const appraisal = pct > 0 && base > 0 ? Math.round((base * pct) / 100) : (Number(row.appraisalIncrement) || 0);
  const revisedBase = base + appraisal;
  const hra = amt(row.customHra, c.hra || 0);
  const allowances = amt(row.customAllowances, c.allowances || 0);
  // OT is paid only on hours HR enters (attendance-derived autoOvertimeHours is shown as a suggestion, never paid
  // silently). Rate = HR's, else revised base / (wage days x shift hours); x Settings multiplier.
  const otHours = amt(row.overtimeHours, c.overtimeHours || 0); // a typed minus sign must never cut pay
  const shiftHours = Number(row.shiftHours) || 0;
  const otRate = c.overtimeRate ?? (shiftHours > 0 ? revisedBase / ((Number(row.wageDays) || 26) * shiftHours) : 0);
  const overtime = Math.round(otHours * otRate * (Number(row.overtimeMultiplier) || 1));
  // Arrears: a back-dated salary change's difference for cycles already paid, its own line so it never replaces the bonus
  const gross = revisedBase + hra + allowances + amt(row.customBonus) + amt(row.customArrears) + amt(row.customIncentive) + overtime;
  const stat = calculateStatutoryBreakdown(revisedBase, gross, {
    pf: amt(row.customPf), tax: amt(row.customTax), esi: amt(row.customEsi), pt: amt(row.customPt),
  }, { overtime, autoCalculate: false });
  const loanBalance = loanBalanceOf(row.loan);
  const emi = amt(row.customLoanEmi, c.loanEmi || 0);
  // A Paid row shows what was paid: the EMI and net frozen at Mark Paid, not the loan balance or salary as they are now.
  const paid = row.status === 'Paid';
  const advanceRecovered = amt(row.customAdvance, c.advanceRecovered || 0);
  const otherDeductions = amt(row.lopDeduction) + amt(row.otherDeduction) + advanceRecovered + stat.totalEmployeeStatutory;
  // A tracked loan comes down only by what this pay can really hold back, and stops at 0 owed. The rest stays owed.
  const loanEmi = paid && row.paidLoanEmi != null ? amt(row.paidLoanEmi)
    : loanBalance == null ? emi : Math.min(emi, loanBalance, Math.max(0, gross - otherDeductions));
  const deductions = otherDeductions + loanEmi;
  const net = paid && row.netSalary != null && row.netSalary !== '' ? amt(row.netSalary) : Math.max(0, gross - deductions);
  return { appraisal, revisedBase, hra, allowances, overtime, otHours, loanEmi, loanBalance, advanceRecovered, gross, stat, deductions, net };
}

// Loan on the employee: { principal, emi, recovered }. Balance null = no loan record (plain EMI).
export const loanBalanceOf = (loan) => (Number(loan?.principal) > 0 ? Math.max(0, Number(loan.principal) - (Number(loan.recovered) || 0)) : null);
// Mark Paid adds the EMI deducted; undo passes it negative. Clamped to [0, principal].
export const loanAfterPayment = (loan, amount) => (loanBalanceOf(loan) == null ? null
  : { ...loan, recovered: Math.min(Number(loan.principal), Math.max(0, (Number(loan.recovered) || 0) + Number(amount || 0))) });

// OT hours in a cycle: worked hours beyond the scheduled shift, per day.
export const overtimeHoursInCycle = (days) =>
  Math.round((days || []).reduce((s, d) => s + Math.max(0, (Number(d.worked) || 0) - (Number(d.shift) || 0)), 0) * 100) / 100;

// Mark Paid: HR picks the real payment date and mode (it used to be "today" + "Bank Transfer" always).
// PAY_METHODS: every mode a payslip may carry (a manual payslip can document an old bank payment). Mark Paid offers UPI, Cash and Bank Transfer.
export const PAY_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Cheque'];
const MARK_PAID_METHODS = ['UPI', 'Cash', 'Bank Transfer'];
const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PROOF_MAX_BYTES = 10 * 1024 * 1024;
/** '' when fine. A UPI / Google Pay payment must carry its screenshot; cash needs nothing. */
export function paymentProofProblem(payMethod, file) {
  if (!MARK_PAID_METHODS.includes(payMethod)) return 'Pick UPI, Cash or Bank Transfer.';
  if (payMethod !== 'UPI') return '';
  if (!file) return 'Upload the UPI / Google Pay screenshot as proof.';
  if (!PROOF_TYPES.includes(file.type)) return 'The screenshot must be a JPG, PNG or WEBP image.';
  if (file.size > PROOF_MAX_BYTES) return 'The screenshot is over 10 MB.';
  return '';
}
export const AIMS_DOWN = 'AIMS not reachable — incentives unknown';
export const ATTENDANCE_DOWN = 'Attendance could not be read, so the pay cut is unknown';
// Why the last attendance check stopped a payment. 'unknown' = no sheet figures to compare with, so "changed" would send HR round in circles.
export const payGateMessage = (changedDays) => (changedDays.includes('unknown')
  ? 'This person\'s attendance could not be checked against the sheet. Press "Refresh cycle & incentives", then pay again. If this repeats, they are not on the current staff list: check their employee record.'
  : 'Attendance or leave for this person changed since this sheet was worked out. Check the updated figures, then pay again.');

export function paymentPatch({ paidDate, payMethod, employeeId, txnRef, aimsUnavailable, attendanceUnavailable, noPayBasis }, todayKey) {
  // Paid per day, but no attendance to count days from: paying now would pay the full month.
  if (noPayBasis) throw new Error('Joined or left in this cycle with no attendance found. Fix the attendance or type the deduction, then pay.');
  if (attendanceUnavailable) throw new Error(`${ATTENDANCE_DOWN}. Press "Refresh cycle & incentives" and try again.`);
  // An AIMS-linked row read while AIMS was down would pay (and freeze) incentive 0: refuse until AIMS answers.
  if (aimsUnavailable) throw new Error(`${AIMS_DOWN}. Mark Paid is blocked for this employee until AIMS answers: press "Refresh cycle & incentives".`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(paidDate || ''))) throw new Error('Pick the payment date.');
  if (new Date(`${paidDate}T00:00:00Z`).toISOString().slice(0, 10) !== paidDate) throw new Error('Payment date is not a real calendar date.');
  if (paidDate > todayKey) throw new Error('Payment date cannot be in the future.');
  if (!PAY_METHODS.includes(payMethod)) throw new Error('Pick the payment mode.');
  return { status: 'Paid', paidDate, payMethod, txnId: String(txnRef || '').trim() || `TXN-${paidDate.replace(/-/g, '')}-${String(employeeId || '00').slice(-2)}` };
}

// Adapter-side guard for hrms_payroll writes: every money field is a finite number >= 0 (overtime hours may be typed
// negative: the breakdown floors it). Text / NaN / Infinity / minus never reach the database.
const PAYROLL_MONEY = ['baseSalary', 'customHra', 'customAllowances', 'customBonus', 'customArrears', 'customIncentive', 'customPf', 'customTax', 'customEsi', 'customPt',
  'customLoanEmi', 'customAdvance', 'lopDeduction', 'otherDeduction', 'netSalary', 'loanRecovered'];
export function assertPayrollPatch(patch = {}) {
  [...PAYROLL_MONEY, 'overtimeHours'].forEach((k) => {
    if (patch[k] == null || patch[k] === '') return;
    const n = Number(patch[k]);
    if (!Number.isFinite(n) || (n < 0 && k !== 'overtimeHours')) throw new Error(`${k} must be a number, 0 or more.`);
  });
}
// A Paid row of THIS cycle is frozen: editing its money after the payslip was archived makes the sheet disagree with the payslip.
// Undo payment first. A Paid doc of an older cycle is just structure for the new cycle and stays editable.
export function paidRowLocked(saved, patch) {
  if (saved?.status !== 'Paid' || patch.status === 'Paid') return false;
  if (!('status' in patch) && !PAYROLL_MONEY.some((k) => k !== 'netSalary' && k !== 'loanRecovered' && k in patch) && !('overtimeHours' in patch)) return false;
  return !patch.cycleEndDate || savedBelongsToCycle(saved, patch.cycleStartDate, patch.cycleEndDate);
}

// Bank identity for sheet, Mark Paid, payslip and register: the profile's `bank` object wins, legacy flat fields fill gaps.
export const bankOf = (e) => ({
  bankName: e?.bank?.bankName || e?.bankName || '',
  accountNumber: String(e?.bank?.accountNumber || e?.bankAccount || ''),
  ifsc: e?.bank?.ifsc || e?.ifsc || '',
});
// What a payslip prints about the PERSON follows the profile: department and designation are the profile's current ones (an HR
// change in Employee Management shows at once, even on a payslip saved earlier). Bank details saved on the payslip win; only
// blanks are filled from the profile. Amounts are never touched.
export const withProfileBank = (d, emp) => {
  const have = bankOf(d); const prof = bankOf(emp);
  return {
    ...d,
    department: emp?.department || d.department, designation: emp?.designation || d.designation,
    bankName: have.bankName || prof.bankName, bankAccount: have.accountNumber || prof.accountNumber, ifsc: have.ifsc || prof.ifsc,
  };
};
export const maskAccount = (n) => { const s = String(n || ''); return s.length > 4 ? `${'X'.repeat(s.length - 4)}${s.slice(-4)}` : s; };
// Payslip row/employee shape: flat bankAccount/bankName/ifsc (a saved payslip has no `bank` object, so its own values print).
export const bankLine = (d) => {
  const b = bankOf(d);
  return [b.bankName, b.accountNumber && `A/C ${maskAccount(b.accountNumber)}`, b.ifsc && `IFSC ${b.ifsc}`].filter(Boolean).join(' · ') || 'Not on file';
};

// Salaries whose cycle has ended but are not marked Paid: the dashboard reminder for a payment made in cash/UPI and never entered.
export const overdueSalaries = (rows = [], todayKey, paidSlipIds = new Set()) => rows.filter((r) => r?.status !== 'Paid' && r?.cycleEndDate
  && String(r.cycleEndDate) < todayKey && !paidSlipIds.has(`${r.employeeId}_${String(r.cycleEndDate).slice(0, 7)}`));

// A salary set on the payroll sheet must also be the employee's salary. Rows whose employee record still has none (an earlier
// save that failed, or a salary typed before the record existed) return { employeeId, base } so it can be written once.
// Skipped: a row on a scheduled change or a probation salary (its base is not the permanent one), and a record that has a salary.
export const salaryBackfills = (payroll = [], employees = []) => payroll.flatMap((row) => {
  const emp = employees.find((e) => e.employeeId === row.employeeId);
  const base = Number(row.baseSalary) || 0;
  if (!emp || !(base > 0) || row.probation || row.salaryChange) return [];
  if (Number(emp.baseSalary) > 0 || Number(emp.salary?.baseSalary) > 0) return [];
  return [{ employeeId: emp.employeeId, docId: emp.id || emp.employeeId, base }];
});
