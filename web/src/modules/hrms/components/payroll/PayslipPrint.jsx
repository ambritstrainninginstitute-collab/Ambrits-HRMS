import React from 'react';
import HrmsIcon from '../common/HrmsIcon';

const formatINR = (amount) =>
  `₹${(Number(amount) || 0).toLocaleString('en-IN')}`;

/**
 * File 5: PayslipPrint — MODULE 7 (Payroll Management)
 * A4-sized printable salary slip modal with the full salary structure:
 * Basic, HRA, Allowances, Bonus, Incentive, Overtime | LOP, Loan EMI,
 * Advance recovery, Tax, PF, Other deductions. Gross − Deductions = Net.
 *
 * Props:
 *   payslipData = {
 *     name, employeeId, department, workingDays, daysPresent,
 *     baseSalary, customBonus, customIncentive, lopDeduction, otherDeduction,
 *     hra, allowances, overtimeHours, overtimeRate,
 *     tax, pf, loanEmi, advanceRecovered, netPay
 *   }
 *   onClose = function to close the modal
 */
export default function PayslipPrint({ payslipData, onClose }) {
  if (!payslipData) {
    return null;
  }

  const d = payslipData;
  const num = (v) => Number(v) || 0;
  const overtimePay = num(d.overtimeHours) * num(d.overtimeRate);
  const grossEarnings =
    num(d.baseSalary) +
    num(d.hra) +
    num(d.allowances) +
    num(d.customBonus) +
    num(d.customIncentive) +
    overtimePay;
  const totalDeductions =
    num(d.lopDeduction) +
    num(d.otherDeduction) +
    num(d.tax) +
    num(d.pf) +
    num(d.loanEmi) +
    num(d.advanceRecovered);
  const netPay =
    d.netPay != null
      ? Number(d.netPay)
      : Math.max(0, grossEarnings - totalDeductions);

  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div
        className="hrms-modal-content hrms-payslip-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="payslip-a4-sheet">
          {/* Company header */}
          <div className="payslip-header">
            <div className="payslip-brand-logo">AMBRITS</div>
            <div className="payslip-company-details">
              <h2>Ambrits IELTS &amp; PTE Training Institute</h2>
              <p>Official Monthly Compensation Voucher • August 2026</p>
            </div>
          </div>

          {/* Employee details grid */}
          <div className="payslip-meta-grid">
            <div>
              <strong>Employee:</strong> {d.name}
            </div>
            <div>
              <strong>Employee ID:</strong> {d.employeeId}
            </div>
            <div>
              <strong>Department:</strong> {d.department}
            </div>
            <div>
              <strong>Working Days:</strong> {d.workingDays} Days
            </div>
            {d.daysPresent != null && (
              <div>
                <strong>Days Present:</strong> {d.daysPresent} Days
              </div>
            )}
          </div>

          {/* Earnings | Deductions 2-column table */}
          <table className="payslip-table">
            <thead>
              <tr>
                <th>Earnings</th>
                <th>Amount (₹)</th>
                <th>Deductions</th>
                <th>Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Basic Monthly Salary</td>
                <td>{formatINR(d.baseSalary)}</td>
                <td>Loss of Pay (LOP)</td>
                <td>{formatINR(d.lopDeduction)}</td>
              </tr>
              <tr>
                <td>House Rent Allowance (HRA)</td>
                <td>{formatINR(d.hra || 0)}</td>
                <td>Income Tax (TDS)</td>
                <td>{formatINR(d.tax || 0)}</td>
              </tr>
              <tr>
                <td>Other Allowances</td>
                <td>{formatINR(d.allowances || 0)}</td>
                <td>Provident Fund (PF)</td>
                <td>{formatINR(d.pf || 0)}</td>
              </tr>
              <tr>
                <td>Attendance Bonus</td>
                <td>{formatINR(d.customBonus)}</td>
                <td>Loan EMI</td>
                <td>{formatINR(d.loanEmi || 0)}</td>
              </tr>
              <tr>
                <td>Performance Incentive</td>
                <td>{formatINR(d.customIncentive)}</td>
                <td>Salary Advance Recovery</td>
                <td>{formatINR(d.advanceRecovered || 0)}</td>
              </tr>
              <tr>
                <td>Overtime ({num(d.overtimeHours)}h × {formatINR(d.overtimeRate || 0)})</td>
                <td>{formatINR(overtimePay)}</td>
                <td>Asset / Other Deductions</td>
                <td>{formatINR(d.otherDeduction)}</td>
              </tr>
              <tr className="payslip-total-row">
                <td>
                  <strong>Gross Earnings</strong>
                </td>
                <td>
                  <strong>{formatINR(grossEarnings)}</strong>
                </td>
                <td>
                  <strong>Total Deductions</strong>
                </td>
                <td>
                  <strong>{formatINR(totalDeductions)}</strong>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Net salary box */}
          <div className="payslip-net-box">
            <span>NET SALARY PAYABLE:</span>
            <span className="payslip-net-amount">{formatINR(netPay)}</span>
          </div>

          {/* Signature lines */}
          <div className="payslip-footer-signatures">
            <div className="sign-line">Employee Signature</div>
            <div className="sign-line">Authorized HR Signature</div>
          </div>

          {/* Actions (hidden while printing) */}
          <div className="payslip-actions no-print">
            <button className="btn-print-action" onClick={() => window.print()}>
              <HrmsIcon name="printer" size={16} /> Print Payslip (A4)
            </button>
            <button className="btn-close-action" onClick={onClose}>
              Close Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
