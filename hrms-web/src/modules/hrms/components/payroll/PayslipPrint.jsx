import React, { useEffect, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { lopNote, withProfileBank } from '../../services/payrollRules';
import { db } from '../../services/HrmsDataAdapter';
import { buildPayslipModel, formatINR, PAYSLIP_COMPANY, PAYSLIP_ADDRESS } from './payslipModel';

/**
 * PayslipPrint — the employee's monthly payslip for Ambrits Training Hub, on screen and as an A4 print.
 * Formal, black on white; the look lives in HrmsPortal.css (.payslip-*). The lines and totals come from payslipModel,
 * the same source as the emailed PDF.
 */
// onEdit(field, value): a draft (unpaid) payslip opened by HR. Its amounts become inputs that save to the payroll row
// (the same save as the sheet's cells), and the parent re-renders the payslip from that row, so totals follow at once.
export default function PayslipPrint({ payslipData, onClose, onEdit }) {
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState(null);
  const empId = payslipData?.employeeId;
  const needsBank = Boolean(payslipData) && !(payslipData.bankName && payslipData.ifsc);
  useEffect(() => {
    if (!empId || !needsBank) return;
    let live = true;
    Promise.resolve().then(() => db.getEmployees()).then((r) => live && setProfile((r || []).find((e) => e.employeeId === empId) || null)).catch(() => {});
    return () => { live = false; };
  }, [empId, needsBank]);
  if (!payslipData) {
    return null;
  }

  const d = withProfileBank(payslipData, profile); // a payslip saved without bank details shows the ones on the profile
  const editing = typeof onEdit === 'function' && editMode;
  const cell = (l) => (editing && l.field ? (
    <input key={`${l.field}-${l.amount}`} type="number" min="0" className="hrms-cell-input" data-testid={`slip-edit-${l.field}`} aria-label={l.label}
      defaultValue={l.amount} style={{ width: 110, textAlign: 'right' }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onBlur={(e) => { if (Number(e.target.value) !== l.amount) onEdit(l.field, e.target.value); }} />
  ) : formatINR(l.amount));
  const { rows: tableRows, grossEarnings, totalDeductions, netPay, netInWords, payCycleLabel, details } = buildPayslipModel(d, { editing });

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
