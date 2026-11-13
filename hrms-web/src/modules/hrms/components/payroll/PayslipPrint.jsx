import React, { useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { lopNote } from '../../services/payrollRules';
import { dmy } from './payslipArchiveRows';

const PAYSLIP_COMPANY = 'Ambrits Training Hub';
const PAYSLIP_ADDRESS = 'Mehdipatnam, Hyderabad, Telangana — 500028';

const formatINR = (amount) =>
  `₹${(Number(amount) || 0).toLocaleString('en-IN')}`;

function convertINRToWords(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 'Zero Rupees Only';

  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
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

/**
 * PayslipPrint — the employee's monthly payslip for Ambrits Training Hub, on screen and as an A4 print.
 * Formal, black on white; the look lives in HrmsPortal.css (.payslip-*).
 *
 * Salary Structure:
 * - Gross Earnings = Base Salary + Performance Incentive (+ Attendance Bonus if any)
 *   (HRA, Allowances, Overtime only show if explicitly set > 0)
 * - Deductions = Loss of Pay (LOP) + Other Deductions
 *   (TDS, PF, Loan, Advance only show if explicitly set > 0)
 * - Net Pay = Gross Earnings − Total Deductions
 */
// onEdit(field, value): a draft (unpaid) payslip opened by HR. Its amounts become inputs that save to the payroll row
// (the same save as the sheet's cells), and the parent re-renders the payslip from that row, so totals follow at once.
export default function PayslipPrint({ payslipData, onClose, onEdit }) {
  const [editMode, setEditMode] = useState(false);
  if (!payslipData) {
    return null;
  }

  const d = payslipData;
  const num = (v) => Number(v) || 0;
  const editing = typeof onEdit === 'function' && editMode;
  // Lines HR can type in a draft, shown even at 0 so they can be filled; others still show only when they have an amount.
  const keep = (l) => l.amount > 0 || (editing && l.field);
  const cell = (l) => (editing && l.field ? (
    <input key={`${l.field}-${l.amount}`} type="number" min="0" className="hrms-cell-input" data-testid={`slip-edit-${l.field}`} aria-label={l.label}
      defaultValue={l.amount} style={{ width: 110, textAlign: 'right' }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onBlur={(e) => { if (Number(e.target.value) !== l.amount) onEdit(l.field, e.target.value); }} />
  ) : formatINR(l.amount));
  const overtimePay = d.overtimePay != null ? num(d.overtimePay) : num(d.overtimeHours) * num(d.overtimeRate);

  // Dynamic earnings list: only include active lines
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

  const grossEarnings = earningsList.reduce((sum, item) => sum + item.amount, 0);
  const totalDeductions = deductionsList.reduce((sum, item) => sum + item.amount, 0);
  const netPay = d.netPay != null ? Number(d.netPay) : Math.max(0, grossEarnings - totalDeductions);

  // Pad the shorter list so the table rows align nicely
  const maxRows = Math.max(earningsList.length, deductionsList.length, 2);
  const tableRows = [];
  for (let i = 0; i < maxRows; i++) {
    tableRows.push({
      earning: earningsList[i] || null,
      deduction: deductionsList[i] || null,
    });
  }

  const currentMonthYear = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const payCycleLabel = d.cycleWindowLabel || d.cycle || currentMonthYear;
  const netInWords = convertINRToWords(netPay);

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
    ['Bank Account', d.bankAccount || d.bankName || 'Not on file'],
    ['Paid On', d.paidDate ? dmy(d.paidDate) : 'Not paid yet'],
    ['Payment Mode', d.payMethod || '—'],
    ['Reference No.', d.txnId || '—'],
  ];

  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div
        className="hrms-modal-content hrms-payslip-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 820 }}
      >
        {editing && (
          <div className="hrms-flow-banner no-print" data-testid="payslip-draft-banner" style={{ marginBottom: 10 }}>
            <HrmsIcon name="lightbulb" size={14} />
            <span><strong>Draft:</strong> change any amount below; it saves to the payroll sheet at once and the net follows. Basic salary is set in the sheet or scheduled in Appraisals; the paid date is set at Mark Paid.</span>
          </div>
        )}
        <div className="payslip-a4-sheet">
          <div className="payslip-frame">
            <div className="payslip-head">
              <div className="payslip-brand">
                <img src="/ambrits_training_hub_logo.png" alt="Ambrits Training Hub" />
                <div>
                  <div className="payslip-company">{PAYSLIP_COMPANY}</div>
                  <div className="payslip-address">{PAYSLIP_ADDRESS}</div>
                </div>
              </div>
              <div className="payslip-title">
                <strong>Payslip</strong>
                <span>Pay period: {payCycleLabel}</span>
              </div>
            </div>

            <div className="payslip-details">
              {details.map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            {lopNote(d) && <p data-testid="lop-note" style={{ margin: '8px 0', fontSize: 12 }}>{lopNote(d)}</p>}

            <table className="payslip-table">
              <thead>
                <tr>
                  <th style={{ width: '32%' }}>Earnings</th>
                  <th className="amt split" style={{ width: '18%' }}>Amount (₹)</th>
                  <th style={{ width: '32%' }}>Deductions</th>
                  <th className="amt" style={{ width: '18%' }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, idx) => (
                  <tr key={idx}>
                    <td>{row.earning ? row.earning.label : ''}</td>
                    <td className="amt split">{row.earning ? cell(row.earning) : ''}</td>
                    <td>{row.deduction ? row.deduction.label : ''}</td>
                    <td className="amt">{row.deduction ? cell(row.deduction) : ''}</td>
                  </tr>
                ))}
                <tr className="payslip-total-row">
                  <td>Total Earnings</td>
                  <td className="amt split">{formatINR(grossEarnings)}</td>
                  <td>Total Deductions</td>
                  <td className="amt">{formatINR(totalDeductions)}</td>
                </tr>
              </tbody>
            </table>

            <div className="payslip-net">
              <div>
                <div className="payslip-net-label">Net Salary Payable</div>
                <div className="payslip-net-words">{netInWords}</div>
              </div>
              <div className="payslip-net-amount">{formatINR(netPay)}</div>
            </div>
          </div>

          <div className="payslip-sign">
            <div aria-hidden="true" />
            <div className="payslip-stamp-col">
              <img className="payslip-stamp" src="/ambrits_stamp_seal.png" alt="Company stamp" />
            </div>
            <div>
              <div className="for">For {PAYSLIP_COMPANY}</div>
              <div className="payslip-seal">
                <img className="payslip-signature" src="/ambrits_signature.png" alt="Authorised signature" />
              </div>
              <div className="line">Authorised Signatory</div>
            </div>
          </div>
          <p className="payslip-note">This is a computer-generated payslip.</p>

          {/* Action Buttons (Hidden during print) */}
          <div className="payslip-actions no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
            {typeof onEdit === 'function' && (
              <button type="button" className="hrms-btn-sm btn-pay" data-testid="payslip-edit-toggle" onClick={() => setEditMode((v) => !v)}>
                {editMode ? 'Done editing' : 'Edit amounts'}
              </button>
            )}
            <button
              className="btn-print-action"
              onClick={() => window.print()}
              style={{
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                padding: '8px 18px',
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <HrmsIcon name="printer" size={16} /> Print / Save PDF (A4)
            </button>
            <button
              className="btn-close-action"
              onClick={onClose}
              style={{
                background: '#f1f5f9',
                border: '1px solid #cbd5e1',
                padding: '8px 16px',
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
