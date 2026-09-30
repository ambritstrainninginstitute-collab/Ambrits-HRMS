// web/src/modules/hrms/components/lifecycle/FnFStatementModal.jsx
// Statutory Full & Final (FnF) Settlement Statement & A4 Printable Clearance Certificate.

import React from 'react';
import { formatINR } from '../../config/hrmsDefaults';

export default function FnFStatementModal({
  employee = {},
  config = {},
  clearanceDepartments = [],
  allCleared = false,
  onClose,
}) {
  const baseSalary = Number(employee.baseSalary) || 45000;
  const workingDays = config.calendarPolicy?.workingDaysPerMonth || config.workingDaysPerMonth || 26;
  const noticeRequired = config.exitPolicy?.noticePeriodDays || config.noticePeriodDays || 60;
  const perDayRate = Math.round(baseSalary / workingDays);

  const joiningDate = new Date(employee.joiningDate || '2022-11-01');
  const exitDate = new Date(employee.expectedExitDate || new Date().toISOString().split('T')[0]);
  const tenureYears = Math.max(0, Math.round(((exitDate - joiningDate) / (1000 * 60 * 60 * 24 * 365.25)) * 10) / 10);

  // Notice Period calculations
  const noticeStart = new Date(employee.noticeStartDate || '2026-08-15');
  const daysServed = Math.max(0, Math.floor((exitDate - noticeStart) / (1000 * 60 * 60 * 24)));
  const noticeShortfall = Math.max(0, noticeRequired - daysServed);
  const noticeShortfallDeduction = noticeShortfall * perDayRate;

  // Leave encashment (unavailed leaves)
  const unavailedLeaves = (employee.leaveBalance?.casual || 0) + (employee.leaveBalance?.sick || 0);
  const leaveEncashmentAmount = unavailedLeaves * perDayRate;

  // Gratuity calculation (Payment of Gratuity Act 1972: >= 5 years = 15 days salary per year of service)
  const isGratuityEligible = tenureYears >= 5;
  const gratuityAmount = isGratuityEligible ? Math.round((15 * baseSalary * tenureYears) / 26) : 0;

  // Final month payable days (pro-rated to exit date in cycle)
  const finalMonthPayableDays = Math.min(workingDays, exitDate.getDate());
  const finalMonthSalary = Math.round((baseSalary / workingDays) * finalMonthPayableDays);

  // Asset damage / unreturned liability
  const unreturnedAssetsCost = clearanceDepartments
    .filter(d => !d.checked)
    .reduce((sum, d) => sum + (d.liabilityCost || 0), 0);

  // Total Gross Settlement vs Total Deductions
  const totalGrossSettlement = finalMonthSalary + leaveEncashmentAmount + gratuityAmount;
  const totalDeductions = noticeShortfallDeduction + unreturnedAssetsCost;
  const netFnFSettlement = Math.max(0, totalGrossSettlement - totalDeductions);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 9999, padding: '20px', backdropFilter: 'blur(3px)'
    }}>
      <div style={{
        background: '#fff', borderRadius: '10px', width: '100%', maxWidth: '820px',
        maxHeight: '90vh', overflowY: 'auto', padding: '32px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
        position: 'relative', border: '1px solid #d1d5db'
      }}>
        {/* Modal Top Actions (Hidden when printing) */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #e5e7eb', paddingBottom: '14px' }}>
          <div>
            <span style={{ fontSize: '11px', background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, textTransform: 'uppercase' }}>
              Final Exit Settlement
            </span>
            <h3 style={{ margin: '4px 0 0 0', fontSize: '18px', fontWeight: 800 }}>Full & Final (FnF) Settlement Statement</h3>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={handlePrint}
              style={{
                background: '#0284c7', color: '#fff', border: 'none', padding: '8px 16px',
                borderRadius: '6px', fontWeight: 700, fontSize: '13px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              🖨️ Print Statement (A4)
            </button>
            <button
              onClick={onClose}
              style={{
                background: '#f3f4f6', color: '#4b5563', border: 'none', padding: '8px 16px',
                borderRadius: '6px', fontWeight: 700, fontSize: '13px', cursor: 'pointer'
              }}
            >
              ✕ Close
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div id="fnf-print-area">
          {/* Header */}
          <div style={{ textAlign: 'center', borderBottom: '2px solid #1f2937', paddingBottom: '14px', marginBottom: '20px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: '#1f2937', letterSpacing: '0.5px' }}>
              AMBRITS IELTS & PTE TRAINING INSTITUTE
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
              Plot #42, Main Road, Somajiguda, Hyderabad - 500082, Telangana, India
            </p>
            <div style={{ marginTop: '8px', fontSize: '14px', fontWeight: 800, color: '#1f2937', textTransform: 'uppercase', letterSpacing: '1px' }}>
              FULL & FINAL SETTLEMENT & CLEARANCE CERTIFICATE
            </div>
            <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
              Settlement Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
          </div>

          {/* Employee Meta Grid */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px', fontSize: '12px' }}>
            <tbody>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600, width: '25%', color: '#4b5563' }}>Employee Name:</td>
                <td style={{ padding: '8px 12px', fontWeight: 700, width: '25%', color: '#1f2937' }}>{employee.name || 'Faculty Member'}</td>
                <td style={{ padding: '8px 12px', fontWeight: 600, width: '25%', color: '#4b5563' }}>Employee ID:</td>
                <td style={{ padding: '8px 12px', fontWeight: 700, width: '25%', color: '#1f2937' }}>{employee.employeeId || 'AMB-001'}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Designation:</td>
                <td style={{ padding: '8px 12px' }}>{employee.role || 'Senior IELTS Trainer'}</td>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Department:</td>
                <td style={{ padding: '8px 12px' }}>{employee.department || 'IELTS Academic Faculty'}</td>
              </tr>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Date of Joining:</td>
                <td style={{ padding: '8px 12px' }}>{employee.joiningDate || '2022-11-01'}</td>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Last Working Day:</td>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: '#dc2626' }}>{employee.expectedExitDate || '2026-10-15'}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Tenure of Service:</td>
                <td style={{ padding: '8px 12px' }}>{tenureYears} Years</td>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Last Drawn Base Salary:</td>
                <td style={{ padding: '8px 12px', fontWeight: 700 }}>{formatINR(baseSalary)} / mo</td>
              </tr>
            </tbody>
          </table>

          {/* Notice Compliance & Clearance Section */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
            <div style={{ border: '1px solid #e5e7eb', borderRadius: '6px', padding: '12px', background: '#f9fafb' }}>
              <div style={{ fontWeight: 700, fontSize: '12.5px', marginBottom: '6px', color: '#1f2937' }}>
                Notice Period Compliance ({noticeRequired} Days Required)
              </div>
              <div style={{ fontSize: '11.5px', color: '#4b5563', lineHeight: '1.6' }}>
                <div>• Notice Period Required: <strong>{noticeRequired} days</strong></div>
                <div>• Notice Period Served: <strong>{daysServed} days</strong></div>
                <div>• Shortfall in Notice: <strong style={{ color: noticeShortfall > 0 ? '#dc2626' : '#15803d' }}>{noticeShortfall} days</strong></div>
                {noticeShortfall > 0 ? (
                  <div style={{ color: '#b91c1c', marginTop: '4px' }}>
                    Shortfall recovery: {noticeShortfall} days × {formatINR(perDayRate)} = {formatINR(noticeShortfallDeduction)}
                  </div>
                ) : (
                  <div style={{ color: '#15803d', marginTop: '4px' }}>Full mandatory notice served.</div>
                )}
              </div>
            </div>

            <div style={{ border: '1px solid #e5e7eb', borderRadius: '6px', padding: '12px', background: '#f9fafb' }}>
              <div style={{ fontWeight: 700, fontSize: '12.5px', marginBottom: '6px', color: '#1f2937' }}>
                4-Department Handover Status
              </div>
              <div style={{ fontSize: '11.5px', color: '#4b5563', lineHeight: '1.6' }}>
                {clearanceDepartments.map(d => (
                  <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{d.name}:</span>
                    <strong style={{ color: d.checked ? '#15803d' : '#b45309' }}>
                      {d.checked ? '✓ Cleared' : 'Pending'}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Breakdown: Earnings vs Deductions */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
            {/* Final Earnings Table */}
            <div style={{ border: '1px solid #d1d5db', borderRadius: '6px', overflow: 'hidden' }}>
              <div style={{ background: '#1f2937', color: '#fff', padding: '8px 12px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>
                A. Settlement Earnings (Payable)
              </div>
              <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px 12px' }}>Final Month Salary ({finalMonthPayableDays} Days)</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>{formatINR(finalMonthSalary)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px 12px' }}>Leave Encashment ({unavailedLeaves} Leaves @ {formatINR(perDayRate)})</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>{formatINR(leaveEncashmentAmount)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px 12px' }}>
                      Gratuity {isGratuityEligible ? `(${tenureYears} yrs service)` : '(Not eligible < 5 yrs)'}
                    </td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>{formatINR(gratuityAmount)}</td>
                  </tr>
                  <tr style={{ background: '#f3f4f6', fontWeight: 700 }}>
                    <td style={{ padding: '8px 12px' }}>Total Gross Payable (A):</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: '#15803d' }}>{formatINR(totalGrossSettlement)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Deductions Table */}
            <div style={{ border: '1px solid #d1d5db', borderRadius: '6px', overflow: 'hidden' }}>
              <div style={{ background: '#991b1b', color: '#fff', padding: '8px 12px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>
                B. Recoveries & Deductions
              </div>
              <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px 12px' }}>Notice Shortfall Buyout ({noticeShortfall} Days)</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>{formatINR(noticeShortfallDeduction)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px 12px' }}>Damaged / Unreturned Assets</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>{formatINR(unreturnedAssetsCost)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '8px 12px' }}>Statutory Taxes & Professional Tax</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>₹200</td>
                  </tr>
                  <tr style={{ background: '#f3f4f6', fontWeight: 700 }}>
                    <td style={{ padding: '8px 12px' }}>Total Deductions (B):</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: '#b91c1c' }}>{formatINR(totalDeductions + 200)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Net Settlement Banner */}
          <div style={{
            background: '#f9fafb', border: '2px solid #1f2937', borderRadius: '8px',
            padding: '16px 20px', display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', marginBottom: '32px'
          }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                NET FINAL SETTLEMENT AMOUNT (A - B)
              </div>
              <div style={{ fontSize: '12px', color: '#4b5563' }}>
                Disbursement Mode: {employee.bank?.accountNumber ? `Direct Bank NEFT Transfer to ${employee.bank.bankName || 'Bank'} A/C ending in ${String(employee.bank.accountNumber).slice(-4)}` : 'Direct Bank NEFT / Corporate Salary Account Transfer'}
              </div>
            </div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: '#1f2937' }}>
              {formatINR(Math.max(0, netFnFSettlement - 200))}
            </div>
          </div>

          {/* 4 Signatures Block */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', textAlign: 'center', marginTop: '40px' }}>
            <div style={{ borderTop: '1px solid #9ca3af', paddingTop: '8px', fontSize: '11px', color: '#4b5563' }}>
              <strong>Employee Signature</strong><br />
              {employee.name || 'Employee'}
            </div>
            <div style={{ borderTop: '1px solid #9ca3af', paddingTop: '8px', fontSize: '11px', color: '#4b5563' }}>
              <strong>HR Coordinator</strong><br />
              HR Operations Lead
            </div>
            <div style={{ borderTop: '1px solid #9ca3af', paddingTop: '8px', fontSize: '11px', color: '#4b5563' }}>
              <strong>Accounts & Finance</strong><br />
              Accounts Head
            </div>
            <div style={{ borderTop: '1px solid #9ca3af', paddingTop: '8px', fontSize: '11px', color: '#4b5563' }}>
              <strong>Director & Authorized Signatory</strong><br />
              Rashad Ahmed
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
