import { bankLine } from '../../services/payrollRules';
import { dmy } from './payslipArchiveRows';

// One payslip, worked out once: the on-screen payslip (PayslipPrint) and the PDF that goes by email both read this, so the
// two can never show different lines or totals.
export const PAYSLIP_COMPANY = 'Ambrits Training Hub';
export const PAYSLIP_ADDRESS = 'Mehdipatnam, Hyderabad, Telangana — 500028';

export const formatINR = (amount) => `₹${(Number(amount) || 0).toLocaleString('en-IN')}`;

export function convertINRToWords(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 'Zero Rupees Only';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function inWords(num) {
    if (num === 0) return '';
    if (num < 20) return a[num] + ' ';
    if (num < 100) return b[Math.floor(num / 10)] + (num % 10 !== 0 ? '-' + a[num % 10] : '') + ' ';
    if (num < 1000) return a[Math.floor(num / 100)] + ' Hundred ' + (num % 100 !== 0 ? 'and ' + inWords(num % 100) : '');
    return '';
  }
  let str = '';
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = n % 1000;
  if (crore > 0) str += inWords(crore) + 'Crore ';
  if (lakh > 0) str += inWords(lakh) + 'Lakh ';
  if (thousand > 0) str += inWords(thousand) + 'Thousand ';
  if (hundred > 0) str += inWords(hundred);
  return 'Rupees ' + str.trim() + ' Only';
}

// Salary structure: Gross = base + incentive (+ bonus, arrears, HRA, allowances, overtime when set); Deductions = LOP + the
// others when set; Net = Gross − Deductions. `editing` also keeps the lines HR can type in a draft, even at 0.
export function buildPayslipModel(d, { editing = false } = {}) {
  const num = (v) => Number(v) || 0;
  const keep = (l) => l.amount > 0 || (editing && l.field);
  const overtimePay = d.overtimePay != null ? num(d.overtimePay) : num(d.overtimeHours) * num(d.overtimeRate);
  const basicLabel = num(d.appraisalPercentage) > 0
    ? `Basic Monthly Salary (Incl. +${d.appraisalPercentage}% Appraisal${d.appraisalDate ? ' on ' + dmy(d.appraisalDate) : ''})`
    : 'Basic Monthly Salary';
  // The bonus is the unused-leave day when it is exactly what the rule earned; anything HR typed over it stays "Attendance Bonus".
  const bonusIsUnusedLeave = num(d.unusedLeaveBonus) > 0 && num(d.customBonus) === num(d.unusedLeaveBonus);
  const hraVal = d.customHra != null && d.customHra !== '' ? num(d.customHra) : num(d.hra);
  const allowVal = d.customAllowances != null && d.customAllowances !== '' ? num(d.customAllowances) : num(d.allowances);
  const earningsList = [
    { label: basicLabel, amount: num(d.baseSalary) },
    { label: 'Performance Incentive', amount: num(d.customIncentive), field: 'customIncentive' },
    { label: bonusIsUnusedLeave ? 'Unused Casual Leave Pay (1 day)' : 'Attendance Bonus', amount: num(d.customBonus), field: 'customBonus' },
    { label: 'Arrears (salary revision)', amount: num(d.customArrears), field: 'customArrears' },
    { label: 'House Rent Allowance (HRA)', amount: hraVal, field: 'customHra' },
    { label: 'Special / Other Allowances', amount: allowVal, field: 'customAllowances' },
    { label: d.overtimeRate ? `Overtime (${num(d.overtimeHours)}h × ${formatINR(d.overtimeRate)})` : `Overtime (${num(d.overtimeHours)}h)`, amount: overtimePay },
  ].filter((l, i) => i === 0 || i === 1 || keep(l));

  // loanBalance set = loanEmi is already capped at what is owed (payrollBreakdown)
  const loanVal = d.loanBalance == null && d.customLoanEmi != null && d.customLoanEmi !== '' ? num(d.customLoanEmi) : num(d.loanEmi);
  const advVal = d.customAdvance != null && d.customAdvance !== '' ? num(d.customAdvance) : num(d.advanceRecovered);
  const deductionsList = [
    { label: 'Loss of Pay (LOP)', amount: num(d.lopDeduction), field: 'lopDeduction' },
    { label: 'Asset / Recovery / Other Deductions', amount: num(d.otherDeduction), field: 'otherDeduction' },
    { label: 'Income Tax (TDS)', amount: num(d.tax), field: 'customTax' },
    { label: 'Provident Fund (PF)', amount: num(d.pf), field: 'customPf' },
    { label: 'Employee State Insurance (ESI)', amount: num(d.esi) },
    { label: 'Professional Tax (PT)', amount: num(d.pt || d.professionalTax), field: 'customPt' },
    // a loan with a balance is capped by its plan: its EMI is set in the loan dialog, not typed here
    { label: d.loanBalance != null ? `Loan EMI (balance before: ${formatINR(d.loanBalance)})` : 'Loan EMI', amount: loanVal, ...(d.loanBalance == null ? { field: 'customLoanEmi' } : {}) },
    { label: 'Salary Advance Recovery', amount: advVal, field: 'customAdvance' },
  ].filter((l, i) => i === 0 || keep(l));

  const grossEarnings = earningsList.reduce((s, i) => s + i.amount, 0);
  const totalDeductions = deductionsList.reduce((s, i) => s + i.amount, 0);
  const netPay = d.netPay != null ? Number(d.netPay) : Math.max(0, grossEarnings - totalDeductions);

  // Pad the shorter list so the table rows align
  const maxRows = Math.max(earningsList.length, deductionsList.length, 2);
  const rows = Array.from({ length: maxRows }, (_, i) => ({ earning: earningsList[i] || null, deduction: deductionsList[i] || null }));

  const payCycleLabel = d.cycleWindowLabel || d.cycle || new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  // Every field is always shown; a missing value reads "—" so a blank is visible, never silently dropped.
  const details = [
    ['Employee Name', d.name || '—'],
    ['Employee ID', d.employeeId || '—'],
    ['Designation', d.designation || d.role || d.department || 'Faculty / Staff'],
    ['Department', d.department || '—'],
    ['Working Days', d.workingDays ?? '—'],
    ['Days Present', d.daysPresent ?? '—'],
    ['Days Absent', d.absentDays ?? '—'],
    ['Paid Leave Used', d.absentDays != null ? (Number(d.coveredDays) || 0) + (Number(d.paidLeaveDays) || 0) : '—'],
    [d.partialCycle ? 'Days Not Payable (part period)' : 'Loss of Pay (LOP) Days', d.lopDays ?? d.absentDays ?? '—'],
    ['Bank Account', bankLine(d)],
    ['Paid On', d.paidDate ? dmy(d.paidDate) : 'Not paid yet'],
    ['Payment Mode', d.payMethod || '—'],
    ['Reference No.', d.txnId || '—'],
  ];
  return { earningsList, deductionsList, grossEarnings, totalDeductions, netPay, netInWords: convertINRToWords(netPay), rows, payCycleLabel, details };
}
