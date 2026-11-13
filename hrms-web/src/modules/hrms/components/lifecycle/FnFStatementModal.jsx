// web/src/modules/hrms/components/lifecycle/FnFStatementModal.jsx
// Statutory Full & Final (FnF) Settlement Statement & A4 Printable Clearance Certificate.

import React, { useEffect, useState } from 'react';
import { formatINR } from '../../config/hrmsDefaults';
import { computeFnF } from './offboardingRules';
import { db } from '../../services/HrmsDataAdapter';

export default function FnFStatementModal({
  employee = {},
  config = {},
  clearanceDepartments = [],
  allCleared = false,
  exitCase = {},
  onSave,
  onClose,
}) {
  // A settlement must not be saved on days nobody read: Save waits for this read and stays off if it fails.
  const [finalCycle, setFinalCycle] = useState({ status: 'loading' });
  useEffect(() => {
    const exitKey = String(exitCase.lastWorkingDate || '').slice(0, 10);
    if (!exitKey) { setFinalCycle({ status: 'ready', days: null }); return undefined; }
    let active = true;
    db.getLeaverFinalDays(employee, exitKey)
      .then((r) => { if (active) setFinalCycle({ status: 'ready', ...r }); })
      .catch((err) => { console.warn('[FnFStatementModal] final month read:', err?.message); if (active) setFinalCycle({ status: 'error' }); });
    return () => { active = false; };
  }, [employee.employeeId, exitCase.lastWorkingDate]);

  const {
    baseSalary, noticeRequired, perDayRate, tenureYears, daysServed, noticeShortfall, noticeShortfallDeduction,
    unavailedLeaves, leaveEncashmentAmount, isGratuityEligible, gratuityAmount, finalMonthPayableDays, finalMonthSalary,
    professionalTax,
  } = computeFnF(employee, exitCase, config, undefined, finalCycle.days);

  const finalMonthLabel = finalCycle.status === 'loading' ? 'reading attendance'
    : finalCycle.status === 'error' ? 'attendance could not be read'
    : finalCycle.paidOnSheet ? 'paid on the salary sheet'
    : finalCycle.days == null ? 'no attendance on file'
    : `${finalMonthPayableDays} Days`;

  // Asset damage / unreturned liability
  const unreturnedAssetsCost = clearanceDepartments
    .filter(d => !d.checked)
    .reduce((sum, d) => sum + (d.liabilityCost || 0), 0);

  // The salary sheet keeps a leaver's row through the exit cycle and pays (and deducts PT on) those days itself, so the
  // settlement carries only what the sheet does not: encashment, gratuity, notice and asset recoveries. Counting the final
  // month here as well paid it twice once both were settled.
  const totalGrossSettlement = leaveEncashmentAmount + gratuityAmount;
  const totalDeductions = noticeShortfallDeduction + unreturnedAssetsCost;
  const netPayable = Math.max(0, totalGrossSettlement - totalDeductions);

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
            {onSave && (
              <button type="button" className="hrms-btn-sm btn-primary" disabled={finalCycle.status !== 'ready'} onClick={() => onSave(netPayable)}>
                Save {formatINR(netPayable)} as F&F amount
              </button>
            )}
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
              AMBRITS TRAINING HUB
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
              Plot #42, Main Road, Somajiguda, Hyderabad - 500082, Telangana, India
            </p>
            <div style={{ marginTop: '8px', fontSize: '14px', fontWeight: 800, color: '#1f2937', textTransform: 'uppercase', letterSpacing: '1px' }}>
              FULL & FINAL SETTLEMENT & CLEARANCE CERTIFICATE
            </div>
            <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
              Settlement Date: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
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
                <td style={{ padding: '8px 12px' }}>{employee.joiningDate || employee.dateOfJoining || '—'}</td>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Last Working Day:</td>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: '#dc2626' }}>{exitCase.lastWorkingDate || '—'}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600, color: '#4b5563' }}>Tenure of Service:</td>
                <td style={{ padding: '8px 12px' }}>{tenureYears == null ? '—' : `${tenureYears} Years`}</td>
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
                <div>• Notice Period Served: <strong>{daysServed == null ? '— (resignation / last working day missing)' : `${daysServed} days`}</strong></div>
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
                    <td style={{ padding: '8px 12px' }} data-testid="fnf-final-month">Final Month Salary ({finalMonthLabel}): paid on the salary sheet, not in this total</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: '#6b7280' }}>({formatINR(finalMonthSalary)})</td>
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
                    <td style={{ padding: '8px 12px' }}>Professional Tax: deducted on the salary sheet, not in this total</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: '#6b7280' }}>({formatINR(professionalTax)})</td>
                  </tr>
                  <tr style={{ background: '#f3f4f6', fontWeight: 700 }}>
                    <td style={{ padding: '8px 12px' }}>Total Deductions (B):</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', color: '#b91c1c' }}>{formatINR(totalDeductions)}</td>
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
              {formatINR(netPayable)}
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
              <strong>Director</strong><br />
              Rasshad Ahmed
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
