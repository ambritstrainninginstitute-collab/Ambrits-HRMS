// web/src/modules/hrms/components/payroll/PayslipPrint.jsx
// A4 printable payslip — Ambrits IELTS & PTE Training Institute.
// Uses window.print() with @media print isolation.
// Opens as modal in screen; prints clean A4 page.

import React, { useRef } from 'react';
import { formatINR } from '../../config/hrmsDefaults';

// ── Number to Indian words ────────────────────────────────────────────────
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function numToWords(n) {
  n = Math.round(n || 0);
  if (n === 0) return 'Zero';
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + numToWords(n % 100) : '');
  if (n < 100000) return numToWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + numToWords(n % 1000) : '');
  if (n < 10000000) return numToWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + numToWords(n % 100000) : '');
  return numToWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + numToWords(n % 10000000) : '');
}

// ── Styles (all inline — no external CSS dependency for clean print) ───────
const S = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000, overflowY: 'auto', padding: '20px',
  },
  wrapper: {
    background: '#fff', borderRadius: '4px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)', width: '794px', // A4 width in px at 96dpi
  },
  toolbar: {
    display: 'flex', gap: '10px', justifyContent: 'flex-end',
    padding: '12px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0',
    borderRadius: '4px 4px 0 0',
  },
  btn: (bg) => ({
    padding: '8px 20px', border: 'none', borderRadius: '6px',
    fontWeight: 700, fontSize: '13px', cursor: 'pointer', background: bg, color: '#fff',
  }),
  sheet: {
    padding: '40px 48px', fontFamily: 'Arial, sans-serif', fontSize: '13px',
    color: '#1e293b', background: '#fff',
  },
  headerBand: {
    background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)',
    color: '#fff', padding: '20px 28px', borderRadius: '4px',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '24px',
  },
  logoBox: {
    width: '44px', height: '44px', background: 'rgba(255,255,255,0.15)',
    borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 900, fontSize: '16px', letterSpacing: '-1px', marginRight: '14px',
  },
  sectionTitle: {
    fontSize: '11px', fontWeight: 700, textTransform: 'uppercase',
    letterSpacing: '0.8px', color: '#64748b', borderBottom: '2px solid #e2e8f0',
    paddingBottom: '6px', marginBottom: '12px',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '8px 12px', background: '#f1f5f9', fontSize: '11px', fontWeight: 700, textAlign: 'left', color: '#475569', borderBottom: '1px solid #e2e8f0' },
  td: { padding: '8px 12px', fontSize: '13px', color: '#334155', borderBottom: '1px solid #f8fafc' },
  tdBold: { padding: '8px 12px', fontSize: '13px', fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #f8fafc' },
  netBox: {
    marginTop: '20px', background: '#0f172a', borderRadius: '6px',
    padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
};

export default function PayslipPrint({ payslipData, onClose, netPay, aimsIncentives }) {
  const sheetRef = useRef(null);

  if (!payslipData) return null;

  const {
    name = '—', employeeId = '—', department = '—', role = '—',
    baseSalary = 0, daysPresent = 0, workingDays = 26, absentDays = 0,
    leavesTaken = 0, lopDeduction = 0, customBonus = 0,
    customIncentive = 0, otherDeduction = 0,
    paidDate, status,
    bankAccount = 'XXXX XXXX XXXX', pan = '—', joiningDate = '—',
    cycle = 'August 2026',
  } = payslipData;

  // AIMS live incentives override static field if available
  const aimsTotal = aimsIncentives?.totalIncentive ?? customIncentive;
  const zeroBonusEligible = !payslipData.isMidMonthJoiner && daysPresent === workingDays && leavesTaken === 0;
  const zeroBonus = zeroBonusEligible ? Math.round(baseSalary / workingDays) : 0;

  // Mid-Month Joiner Pro-rated Base
  const effectiveBase = (payslipData.isMidMonthJoiner && payslipData.payableDays !== undefined)
    ? Math.round((baseSalary / workingDays) * payslipData.payableDays)
    : baseSalary;

  const grossEarnings = effectiveBase + zeroBonus + customBonus + aimsTotal;

  // 50% Statutory Cap on Deductions
  const maxAllowedDeductions = Math.round(grossEarnings * 0.5);
  const effectiveOtherDeduction = Math.min(otherDeduction || 0, Math.max(0, maxAllowedDeductions - (lopDeduction || 0)));
  const carryOverDebt = Math.max(0, (otherDeduction || 0) - effectiveOtherDeduction);
  const totalDeductions = (lopDeduction || 0) + effectiveOtherDeduction;

  const computedNet = netPay ?? Math.max(0, Math.round(grossEarnings - totalDeductions));

  const handlePrint = () => {
    const printContent = sheetRef.current.innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Payslip — ${name} — ${cycle}</title>
          <style>
            @page { size: A4; margin: 10mm; }
            body { margin: 0; font-family: Arial, sans-serif; font-size: 13px; color: #1e293b; }
            * { box-sizing: border-box; }
          </style>
        </head>
        <body>${printContent}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const slipNo = `AMB-${new Date().getFullYear()}-${employeeId || '001'}-${new Date().getMonth() + 1}`;

  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.wrapper} onClick={e => e.stopPropagation()}>

        {/* Toolbar */}
        <div style={S.toolbar}>
          <button style={S.btn('#64748b')} onClick={onClose}>✕ Close</button>
          <button style={S.btn('#0284c7')} onClick={handlePrint}>🖨️ Print / Save PDF</button>
        </div>

        {/* A4 Sheet */}
        <div style={S.sheet} ref={sheetRef}>

          {/* Institute Header */}
          <div style={S.headerBand}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div style={S.logoBox}>AH</div>
              <div>
                <div style={{ fontWeight: 900, fontSize: '17px', letterSpacing: '-0.5px' }}>
                  AMBRITS IELTS & PTE TRAINING INSTITUTE
                </div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>
                  Hyderabad, Telangana — ambrits.com
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '18px', fontWeight: 900 }}>SALARY SLIP</div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.7)', marginTop: '3px' }}>
                {cycle}
              </div>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.5)', marginTop: '2px' }}>
                Slip No: {slipNo}
              </div>
            </div>
          </div>

          {/* Employee Details */}
          <div style={{ marginBottom: '20px' }}>
            <div style={S.sectionTitle}>Employee Details</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0', border: '1px solid #e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
              {[
                ['Employee Name', name],
                ['Employee ID', employeeId],
                ['Department', department],
                ['Designation / Role', role],
                ['Bank Account No.', bankAccount],
                ['PAN', pan],
                ['Date of Joining', joiningDate],
                ['Payment Status', status === 'Paid' ? `✓ Paid on ${paidDate || '—'}` : 'Pending'],
              ].map(([label, value], i) => (
                <div key={i} style={{ padding: '8px 12px', borderRight: (i % 4 !== 3) ? '1px solid #e2e8f0' : 'none', borderBottom: i < 4 ? '1px solid #e2e8f0' : 'none', background: i % 8 < 4 ? '#f8fafc' : '#fff' }}>
                  <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>{label}</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Attendance Summary */}
          <div style={{ marginBottom: '20px' }}>
            <div style={S.sectionTitle}>Attendance Summary — {cycle}</div>
            <div style={{ display: 'flex', gap: '12px' }}>
              {[
                { label: 'Working Days', value: workingDays, color: '#2563eb' },
                { label: 'Days Present', value: daysPresent, color: '#16a34a' },
                { label: 'Absent / LOP', value: absentDays, color: '#dc2626' },
                { label: 'Leaves Taken', value: leavesTaken, color: '#f59e0b' },
                { label: '0-Leave Bonus', value: zeroBonusEligible ? 'Eligible ✓' : 'Not Eligible', color: zeroBonusEligible ? '#16a34a' : '#94a3b8' },
              ].map((item, i) => (
                <div key={i} style={{ flex: 1, padding: '10px', border: `1.5px solid ${item.color}20`, background: `${item.color}08`, borderRadius: '6px', textAlign: 'center' }}>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: item.color }}>{item.value}</div>
                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Earnings & Deductions Side by Side */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>

            {/* EARNINGS */}
            <div>
              <div style={S.sectionTitle}>Earnings</div>
              <table style={{ ...S.table, border: '1px solid #e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <thead>
                  <tr>
                    <th style={S.th}>Component</th>
                    <th style={{ ...S.th, textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={S.td}>Basic Salary</td>
                    <td style={{ ...S.td, textAlign: 'right' }}>{formatINR(baseSalary)}</td>
                  </tr>
                  {zeroBonus > 0 && (
                    <tr>
                      <td style={{ ...S.td, color: '#16a34a' }}>0-Leave Attendance Bonus</td>
                      <td style={{ ...S.td, textAlign: 'right', color: '#16a34a' }}>+{formatINR(zeroBonus)}</td>
                    </tr>
                  )}
                  {aimsTotal > 0 && (
                    <tr>
                      <td style={{ ...S.td, color: '#0284c7' }}>AIMS Performance Incentives</td>
                      <td style={{ ...S.td, textAlign: 'right', color: '#0284c7' }}>+{formatINR(aimsTotal)}</td>
                    </tr>
                  )}
                  {customBonus > 0 && (
                    <tr>
                      <td style={S.td}>Special Bonus</td>
                      <td style={{ ...S.td, textAlign: 'right' }}>+{formatINR(customBonus)}</td>
                    </tr>
                  )}
                  <tr style={{ background: '#f1f5f9' }}>
                    <td style={{ ...S.tdBold, borderTop: '2px solid #e2e8f0' }}>Gross Earnings</td>
                    <td style={{ ...S.tdBold, textAlign: 'right', borderTop: '2px solid #e2e8f0', color: '#2563eb' }}>{formatINR(grossEarnings)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* DEDUCTIONS */}
            <div>
              <div style={S.sectionTitle}>Deductions</div>
              <table style={{ ...S.table, border: '1px solid #e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                <thead>
                  <tr>
                    <th style={S.th}>Component</th>
                    <th style={{ ...S.th, textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lopDeduction > 0 ? (
                    <tr>
                      <td style={{ ...S.td, color: '#dc2626' }}>Loss of Pay (LOP) — {absentDays} day(s)</td>
                      <td style={{ ...S.td, textAlign: 'right', color: '#dc2626' }}>−{formatINR(lopDeduction)}</td>
                    </tr>
                  ) : (
                    <tr>
                      <td style={{ ...S.td, color: '#94a3b8' }}>Loss of Pay (LOP)</td>
                      <td style={{ ...S.td, textAlign: 'right', color: '#94a3b8' }}>Nil</td>
                    </tr>
                  )}
                  {otherDeduction > 0 && (
                    <tr>
                      <td style={{ ...S.td, color: '#dc2626' }}>
                        <div>Asset Recovery / Other</div>
                        {carryOverDebt > 0 && (
                          <small style={{ color: '#d97706', fontSize: '10px', display: 'block', fontWeight: 600 }}>
                            (Capped at 50% statutory limit; {formatINR(carryOverDebt)} deferred)
                          </small>
                        )}
                      </td>
                      <td style={{ ...S.td, textAlign: 'right', color: '#dc2626' }}>−{formatINR(effectiveOtherDeduction)}</td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ ...S.td, height: '36px' }}></td>
                    <td></td>
                  </tr>
                  <tr style={{ background: '#fef2f2' }}>
                    <td style={{ ...S.tdBold, borderTop: '2px solid #e2e8f0', color: '#dc2626' }}>Total Deductions</td>
                    <td style={{ ...S.tdBold, textAlign: 'right', borderTop: '2px solid #e2e8f0', color: '#dc2626' }}>−{formatINR(totalDeductions)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* NET SALARY BOX */}
          <div style={S.netBox}>
            <div>
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Net Salary Payable</div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '4px', fontStyle: 'italic' }}>
                {numToWords(computedNet)} Rupees Only
              </div>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 900, color: '#4ade80', letterSpacing: '-0.5px' }}>
              {formatINR(computedNet)}
            </div>
          </div>

          {/* Signatures */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '24px', marginTop: '36px', paddingTop: '24px', borderTop: '1px dashed #e2e8f0' }}>
            {['Employee Signature', 'HR Manager', 'Director / Principal'].map(label => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ height: '40px', borderBottom: '1.5px solid #94a3b8', marginBottom: '6px' }}></div>
                <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Footer Note */}
          <div style={{ marginTop: '20px', padding: '10px 14px', background: '#f8fafc', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
            <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8', textAlign: 'center' }}>
              This is a computer-generated payslip and does not require a physical signature. •
              Ambrits IELTS & PTE Training Institute, Hyderabad •
              Payroll processed via Ambrits HRMS Engine v2.0
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
