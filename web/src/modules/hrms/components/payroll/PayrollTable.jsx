// web/src/modules/hrms/components/payroll/PayrollTable.jsx
// Interactive Payroll Table with in-line edits, status toggles, and Payslip trigger.

import React from 'react';
import { formatINR } from '../../config/hrmsDefaults';

export default function PayrollTable({
  payrollData = [],
  onFieldChange,
  onMarkPaid,
  onViewPayslip,
  calculateNetPay,
  onSyncRowToAims,
}) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
            Faculty & Staff Salary Register (Cycle B: 11th - 10th)
          </h3>
          <span style={{ fontSize: '12px', color: '#64748b' }}>
            Yellow cells are inline-editable. Net Pay auto-recomputes in real-time. Reconciled against AIMS expenses.
          </span>
        </div>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#0284c7', background: '#e0f2fe', padding: '4px 10px', borderRadius: '4px' }}>
          {payrollData.length} Staff Records
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              <th style={{ padding: '12px 14px' }}>Staff Member</th>
              <th style={{ padding: '12px 14px' }}>Dept & Role</th>
              <th style={{ padding: '12px 14px' }}>Base Salary</th>
              <th style={{ padding: '12px 14px', textAlign: 'center' }}>Days (P/26)</th>
              <th style={{ padding: '12px 14px', background: '#fefce8' }}>LOP Deduction</th>
              <th style={{ padding: '12px 14px', background: '#fefce8' }}>Custom Bonus</th>
              <th style={{ padding: '12px 14px', background: '#fefce8' }}>Other Deductions</th>
              <th style={{ padding: '12px 14px', textAlign: 'right' }}>Calculated Net</th>
              <th style={{ padding: '12px 14px', textAlign: 'center' }}>AIMS Budget</th>
              <th style={{ padding: '12px 14px', textAlign: 'center' }}>Variance</th>
              <th style={{ padding: '12px 14px', textAlign: 'center' }}>Status</th>
              <th style={{ padding: '12px 14px', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {payrollData.map((row) => {
              const net = calculateNetPay ? calculateNetPay(row) : (row.netPay || 0);
              const isPaid = row.status === 'Paid';
              const aimsBudget = row.aimsBudgetedAmount;
              const hasAims = aimsBudget !== null && aimsBudget !== undefined;
              const variance = hasAims ? (net - aimsBudget) : 0;

              return (
                <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {row.name}
                      {(row.status === 'Notice Period' || row.employeeStatus === 'Notice Period') && (
                        <span style={{ fontSize: '10px', background: '#fee2e2', color: '#b91c1c', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>
                          FnF Pending
                        </span>
                      )}
                    </div>
                    <small style={{ color: '#94a3b8' }}>{row.employeeId}</small>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ color: '#334155' }}>{row.department}</div>
                    <small style={{ color: '#64748b' }}>{row.role}</small>
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 600, color: '#334155' }}>
                    {formatINR(row.baseSalary)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <span style={{ fontWeight: 700, color: row.daysPresent === 26 ? '#16a34a' : '#f59e0b' }}>
                      {row.daysPresent ?? 26}
                    </span>
                    <span style={{ color: '#94a3b8' }}>/26</span>
                  </td>
                  
                  {/* Inline Editable: LOP (Locked if Paid) */}
                  <td style={{ padding: '8px 10px', background: isPaid ? '#f8fafc' : '#fffde7' }}>
                    <input
                      type="number"
                      disabled={isPaid}
                      value={row.lopDeduction ?? ''}
                      onChange={(e) => onFieldChange && onFieldChange(row.id, 'lopDeduction', e.target.value)}
                      placeholder="0"
                      title={isPaid ? 'Record is Paid and locked' : 'Edit LOP Deduction'}
                      style={{
                        width: '80px', padding: '6px 8px', border: `1px solid ${isPaid ? '#cbd5e1' : '#fcd34d'}`,
                        borderRadius: '4px', background: isPaid ? '#f1f5f9' : '#fff', fontSize: '12px',
                        color: isPaid ? '#64748b' : '#dc2626', fontWeight: 600,
                        cursor: isPaid ? 'not-allowed' : 'text'
                      }}
                    />
                  </td>

                  {/* Inline Editable: Bonus (Locked if Paid) */}
                  <td style={{ padding: '8px 10px', background: isPaid ? '#f8fafc' : '#fffde7' }}>
                    <input
                      type="number"
                      disabled={isPaid}
                      value={row.customBonus ?? ''}
                      onChange={(e) => onFieldChange && onFieldChange(row.id, 'customBonus', e.target.value)}
                      placeholder="0"
                      title={isPaid ? 'Record is Paid and locked' : 'Edit Bonus'}
                      style={{
                        width: '80px', padding: '6px 8px', border: `1px solid ${isPaid ? '#cbd5e1' : '#86efac'}`,
                        borderRadius: '4px', background: isPaid ? '#f1f5f9' : '#fff', fontSize: '12px',
                        color: isPaid ? '#64748b' : '#16a34a', fontWeight: 600,
                        cursor: isPaid ? 'not-allowed' : 'text'
                      }}
                    />
                  </td>

                  {/* Inline Editable: Deductions (Locked if Paid) */}
                  <td style={{ padding: '8px 10px', background: isPaid ? '#f8fafc' : '#fffde7' }}>
                    <input
                      type="number"
                      disabled={isPaid}
                      value={row.otherDeduction ?? ''}
                      onChange={(e) => onFieldChange && onFieldChange(row.id, 'otherDeduction', e.target.value)}
                      placeholder="0"
                      title={isPaid ? 'Record is Paid and locked' : 'Edit Other Deductions'}
                      style={{
                        width: '80px', padding: '6px 8px', border: `1px solid ${isPaid ? '#cbd5e1' : '#fca5a5'}`,
                        borderRadius: '4px', background: isPaid ? '#f1f5f9' : '#fff', fontSize: '12px',
                        color: isPaid ? '#64748b' : '#dc2626', fontWeight: 600,
                        cursor: isPaid ? 'not-allowed' : 'text'
                      }}
                    />
                  </td>

                  <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 800, fontSize: '14px', color: '#0f172a' }}>
                    {formatINR(net)}
                  </td>

                  {/* AIMS Budgeted Column */}
                  <td style={{ padding: '12px 14px', textAlign: 'center', fontSize: '12px', color: '#475569' }}>
                    {hasAims ? formatINR(aimsBudget) : <span style={{ color: '#94a3b8' }}>—</span>}
                  </td>

                  {/* Variance Column */}
                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    {hasAims ? (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: variance === 0 ? '#dcfce7' : (variance > 0 ? '#eff6ff' : '#fef2f2'),
                        color: variance === 0 ? '#15803d' : (variance > 0 ? '#1d4ed8' : '#b91c1c'),
                      }}>
                        {variance === 0 ? '±₹0' : (variance > 0 ? `+${formatINR(variance)}` : `-${formatINR(Math.abs(variance))}`)}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: '11px' }}>—</span>
                    )}
                  </td>

                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'center' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '3px 8px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 700,
                        background: isPaid ? '#dcfce7' : '#fef3c7',
                        color: isPaid ? '#166534' : '#92400e',
                      }}>
                        {isPaid ? 'Paid' : (row.status || 'Draft')}
                      </span>
                      {row.aimsSyncStatus && (
                        <small style={{ fontSize: '9.5px', color: '#64748b', fontWeight: 600 }}>
                          AIMS: {row.aimsSyncStatus}
                        </small>
                      )}
                    </div>
                  </td>

                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                      <button
                        onClick={() => onViewPayslip && onViewPayslip(row)}
                        title="View & Print A4 Payslip"
                        style={{
                          padding: '6px 10px',
                          border: '1px solid #0284c7',
                          borderRadius: '4px',
                          background: '#f0f9ff',
                          color: '#0284c7',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                        Payslip
                      </button>

                      <button
                        onClick={() => onMarkPaid && onMarkPaid(row.id)}
                        title={isPaid ? 'Mark as Unpaid / Draft' : 'Approve & Mark Paid'}
                        style={{
                          padding: '6px 10px',
                          border: 'none',
                          borderRadius: '4px',
                          background: isPaid ? '#64748b' : '#16a34a',
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {isPaid ? 'Undo' : 'Mark Paid'}
                      </button>

                      {onSyncRowToAims && (
                        <button
                          onClick={() => onSyncRowToAims(row.id)}
                          title="Push salary record to AIMS Expenses"
                          style={{
                            padding: '6px 8px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '4px',
                            background: '#fff',
                            color: '#334155',
                            fontSize: '10.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Sync AIMS
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
