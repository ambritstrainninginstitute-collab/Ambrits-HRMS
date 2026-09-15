import React from 'react';
import HrmsIcon from '../common/HrmsIcon';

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
 * File 5: PayslipPrint — Official Form XIX Government Standard Salary Slip
 * Configured specifically for Ambrits IELTS & PTE Training Institute.
 *
 * Salary Structure:
 * - Gross Earnings = Base Salary + Performance Incentive (+ Attendance Bonus if any)
 *   (HRA, Allowances, Overtime only show if explicitly set > 0)
 * - Deductions = Loss of Pay (LOP) + Other Deductions
 *   (TDS, PF, Loan, Advance only show if explicitly set > 0)
 * - Net Pay = Gross Earnings − Total Deductions
 */
export default function PayslipPrint({ payslipData, onClose }) {
  if (!payslipData) {
    return null;
  }

  const d = payslipData;
  const num = (v) => Number(v) || 0;
  const overtimePay = num(d.overtimeHours) * num(d.overtimeRate);

  // Dynamic earnings list: only include active lines
  const basicLabel = num(d.appraisalPercentage) > 0
    ? `Basic Monthly Salary (Incl. +${d.appraisalPercentage}% Appraisal${d.appraisalDate ? ' on ' + d.appraisalDate : ''})`
    : 'Basic Monthly Salary';
  const earningsList = [
    { label: basicLabel, amount: num(d.baseSalary) },
    { label: 'Performance Incentive', amount: num(d.customIncentive) },
  ];
  if (num(d.customBonus) > 0) earningsList.push({ label: 'Attendance Bonus', amount: num(d.customBonus) });
  const hraVal = d.customHra != null && d.customHra !== '' ? num(d.customHra) : num(d.hra);
  if (hraVal > 0) earningsList.push({ label: 'House Rent Allowance (HRA)', amount: hraVal });
  const allowVal = d.customAllowances != null && d.customAllowances !== '' ? num(d.customAllowances) : num(d.allowances);
  if (allowVal > 0) earningsList.push({ label: 'Special / Other Allowances', amount: allowVal });
  if (overtimePay > 0) earningsList.push({ label: `Overtime (${num(d.overtimeHours)}h × ${formatINR(d.overtimeRate || 0)})`, amount: overtimePay });

  // Dynamic deductions list: only include active lines
  const deductionsList = [
    { label: 'Loss of Pay (LOP)', amount: num(d.lopDeduction) },
  ];
  if (num(d.otherDeduction) > 0) deductionsList.push({ label: 'Asset / Recovery / Other Deductions', amount: num(d.otherDeduction) });
  if (num(d.tax) > 0) deductionsList.push({ label: 'Income Tax (TDS)', amount: num(d.tax) });
  if (num(d.pf) > 0) deductionsList.push({ label: 'Provident Fund (PF)', amount: num(d.pf) });
  if (num(d.esi) > 0) deductionsList.push({ label: 'Employee State Insurance (ESI)', amount: num(d.esi) });
  if (num(d.pt) > 0 || num(d.professionalTax) > 0) deductionsList.push({ label: 'Professional Tax (PT)', amount: num(d.pt || d.professionalTax) });
  const loanVal = d.customLoanEmi != null && d.customLoanEmi !== '' ? num(d.customLoanEmi) : num(d.loanEmi);
  if (loanVal > 0) deductionsList.push({ label: 'Loan EMI', amount: loanVal });
  const advVal = d.customAdvance != null && d.customAdvance !== '' ? num(d.customAdvance) : num(d.advanceRecovered);
  if (advVal > 0) deductionsList.push({ label: 'Salary Advance Recovery', amount: advVal });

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

  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div
        className="hrms-modal-content hrms-payslip-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 820 }}
      >
        <div className="payslip-a4-sheet" style={{ padding: '32px 36px' }}>
          {/* Government Standard Institute Header with Logo */}
          <div
            className="payslip-header"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              borderBottom: '2.5px solid #0f172a',
              paddingBottom: 16,
              marginBottom: 16,
            }}
          >
            <div style={{ flexShrink: 0 }}>
              <img
                src="/ambrits_logo.png"
                alt="Ambrits Institute"
                style={{ height: 60, width: 'auto', objectFit: 'contain', display: 'block' }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/logo.png';
                }}
              />
            </div>
            <div className="payslip-company-details" style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em', textTransform: 'uppercase' }}>
                    Ambrits IELTS &amp; PTE Training Institute
                  </h2>
                  <p style={{ margin: '3px 0 0 0', fontSize: 11.5, color: '#475569', fontWeight: 500 }}>
                    Official Academic &amp; Test Preparation Centre • Hyderabad, Telangana — 500029
                  </p>
                  <p style={{ margin: '2px 0 0 0', fontSize: 10.5, color: '#64748b', fontStyle: 'italic' }}>
                    Form XIX Register of Wages [Rule 26(2) of Minimum Wages / Payment of Wages Act]
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      border: '1px solid #bfdbfe',
                      borderRadius: 4,
                      padding: '3px 8px',
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.02em',
                    }}
                  >
                    PAY PERIOD: {payCycleLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Form XIX Employee Information Grid */}
          <div
            className="payslip-meta-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '10px 14px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '12px 16px',
              borderRadius: 6,
              fontSize: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Employee Name</span>
              <strong style={{ color: '#0f172a', fontSize: 13 }}>{d.name}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Employee ID</span>
              <strong style={{ color: '#2563eb', fontSize: 13 }}>{d.employeeId}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Designation</span>
              <strong style={{ color: '#0f172a' }}>{d.role || d.department || 'Faculty / Staff'}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Department</span>
              <strong style={{ color: '#0f172a' }}>{d.department}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Total Working Days</span>
              <strong>{d.workingDays || 26} Days</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Days Worked / Present</span>
              <strong style={{ color: '#16a34a' }}>{d.daysPresent != null ? d.daysPresent : (d.workingDays || 26)} Days</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Loss of Pay (LOP) Days</span>
              <strong style={{ color: num(d.lopDeduction) > 0 ? '#dc2626' : '#64748b' }}>
                {d.absentDays != null ? d.absentDays : 0} Day(s)
              </strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontSize: 10.5, display: 'block', textTransform: 'uppercase', fontWeight: 600 }}>Bank Account / Mode</span>
              <strong>{d.bankAccount || d.bankName || 'HDFC Bank (Direct Credit)'}</strong>
            </div>
          </div>

          {/* Form XIX 2-Column Earnings & Deductions Table */}
          <table className="payslip-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', width: '35%', background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '8px 12px', fontSize: 12, fontWeight: 700 }}>
                  EARNINGS &amp; ALLOWANCES
                </th>
                <th style={{ textAlign: 'right', width: '15%', background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '8px 12px', fontSize: 12, fontWeight: 700 }}>
                  AMOUNT (₹)
                </th>
                <th style={{ textAlign: 'left', width: '35%', background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '8px 12px', fontSize: 12, fontWeight: 700 }}>
                  DEDUCTIONS &amp; RECOVERIES
                </th>
                <th style={{ textAlign: 'right', width: '15%', background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '8px 12px', fontSize: 12, fontWeight: 700 }}>
                  AMOUNT (₹)
                </th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, idx) => (
                <tr key={idx} style={{ background: idx % 2 === 1 ? '#fafafa' : '#ffffff' }}>
                  <td style={{ padding: '8px 12px', border: '1px solid #e2e8f0', color: row.earning ? '#1e293b' : '#94a3b8' }}>
                    {row.earning ? row.earning.label : '—'}
                  </td>
                  <td style={{ padding: '8px 12px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: row.earning ? 600 : 400, color: row.earning ? '#0f172a' : '#94a3b8' }}>
                    {row.earning ? formatINR(row.earning.amount) : '—'}
                  </td>
                  <td style={{ padding: '8px 12px', border: '1px solid #e2e8f0', color: row.deduction ? '#1e293b' : '#94a3b8' }}>
                    {row.deduction ? row.deduction.label : '—'}
                  </td>
                  <td style={{ padding: '8px 12px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: row.deduction ? 600 : 400, color: row.deduction ? (row.deduction.amount > 0 ? '#dc2626' : '#64748b') : '#94a3b8' }}>
                    {row.deduction ? formatINR(row.deduction.amount) : '—'}
                  </td>
                </tr>
              ))}
              <tr className="payslip-total-row" style={{ background: '#f8fafc', fontWeight: 800 }}>
                <td style={{ padding: '10px 12px', border: '1px solid #cbd5e1', textTransform: 'uppercase', fontSize: 12 }}>
                  Gross Earnings (A)
                </td>
                <td style={{ padding: '10px 12px', border: '1px solid #cbd5e1', textAlign: 'right', color: '#0f172a', fontSize: 13 }}>
                  {formatINR(grossEarnings)}
                </td>
                <td style={{ padding: '10px 12px', border: '1px solid #cbd5e1', textTransform: 'uppercase', fontSize: 12 }}>
                  Total Deductions (B)
                </td>
                <td style={{ padding: '10px 12px', border: '1px solid #cbd5e1', textAlign: 'right', color: totalDeductions > 0 ? '#dc2626' : '#64748b', fontSize: 13 }}>
                  {formatINR(totalDeductions)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Form XIX Official Net Payable Box */}
          <div
            className="payslip-net-box"
            style={{
              background: '#f0fdf4',
              border: '1.5px solid #86efac',
              borderRadius: 6,
              padding: '14px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 20,
            }}
          >
            <div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d', display: 'block', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                Net Salary Payable (A − B)
              </span>
              <span style={{ fontSize: 11.5, color: '#166534', fontWeight: 600, display: 'block', marginTop: 2 }}>
                Amount in Words: <em>{netInWords}</em>
              </span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="payslip-net-amount" style={{ fontSize: 24, fontWeight: 900, color: '#15803d' }}>
                {formatINR(netPay)}
              </span>
            </div>
          </div>

          {/* Form XIX Legal Disclaimer & Signature Blocks with Seal */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 28, paddingTop: 12 }}>
            <div style={{ textAlign: 'center', width: 200 }}>
              <div style={{ borderTop: '1px dashed #64748b', paddingTop: 6, fontSize: 11, color: '#475569', fontWeight: 600 }}>
                Employee Signature
              </div>
              <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>Acknowledged &amp; Verified</div>
            </div>

            {/* Official Ambrits Institute Seal Stamp */}
            <div
              style={{
                border: '2px dashed #3b82f6',
                borderRadius: 8,
                padding: '8px 16px',
                textAlign: 'center',
                color: '#1d4ed8',
                background: '#eff6ff',
                transform: 'rotate(-2deg)',
              }}
            >
              <div style={{ fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                AMBRITS IELTS &amp; PTE ACADEMY
              </div>
              <div style={{ fontSize: 11, fontWeight: 900, color: '#2563eb', margin: '2px 0' }}>
                ★ VERIFIED PAYSLIP ★
              </div>
              <div style={{ fontSize: 8.5, color: '#64748b' }}>OFFICIAL PAYROLL DISBURSEMENT</div>
            </div>

            <div style={{ textAlign: 'center', width: 220 }}>
              <div style={{ borderTop: '1px dashed #64748b', paddingTop: 6, fontSize: 11, color: '#475569', fontWeight: 600 }}>
                Authorized HR / Director Signatory
              </div>
              <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>Ambrits Educational Management</div>
            </div>
          </div>

          <div style={{ marginTop: 20, paddingTop: 10, borderTop: '1px solid #f1f5f9', fontSize: 10, color: '#94a3b8', textAlign: 'center' }}>
            This is a computer-generated salary slip issued by Ambrits IELTS &amp; PTE Training Institute pursuant to Form XIX requirements. No alteration permitted.
          </div>

          {/* Action Buttons (Hidden during print) */}
          <div className="payslip-actions no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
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
