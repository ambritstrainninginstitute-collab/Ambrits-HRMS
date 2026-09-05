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
}) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
            Faculty & Staff Salary Register (Cycle B: 11th - 10th)
          </h3>
          <span style={{ fontSize: '12px', color: '#64748b' }}>
            Yellow cells are inline-editable. Net Pay auto-recomputes in real-time.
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
              <th style={{ padding: '12px 14px', textAlign: 'center' }}>Status</th>
              <th style={{ padding: '12px 14px', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {payrollData.map((row) => {
              const net = calculateNetPay ? calculateNetPay(row) : (row.netPay || 0);
              const isPaid = row.status === 'Paid';

              return (
                <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{row.name}</div>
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
                  
                  {/* Inline Editable: LOP */}
                  <td style={{ padding: '8px 10px', background: '#fffde7' }}>
                    <input
                      type="number"
                      value={row.lopDeduction ?? ''}
                      onChange={(e) => onFieldChange && onFieldChange(row.id, 'lopDeduction', e.target.value)}
                      placeholder="0"
                      style={{
                        width: '80px', padding: '6px 8px', border: '1px solid #fcd34d',
                        borderRadius: '4px', background: '#fff', fontSize: '12px', color: '#dc2626', fontWeight: 600
                      }}
                    />
                  </td>

                  {/* Inline Editable: Bonus */}
                  <td style={{ padding: '8px 10px', background: '#fffde7' }}>
                    <input
                      type="number"
                      value={row.customBonus ?? ''}
                      onChange={(e) => onFieldChange && onFieldChange(row.id, 'customBonus', e.target.value)}
                      placeholder="0"
                      style={{
                        width: '80px', padding: '6px 8px', border: '1px solid #86efac',
                        borderRadius: '4px', background: '#fff', fontSize: '12px', color: '#16a34a', fontWeight: 600
                      }}
                    />
                  </td>

                  {/* Inline Editable: Deductions */}
                  <td style={{ padding: '8px 10px', background: '#fffde7' }}>
                    <input
                      type="number"
                      value={row.otherDeduction ?? ''}
                      onChange={(e) => onFieldChange && onFieldChange(row.id, 'otherDeduction', e.target.value)}
                      placeholder="0"
                      style={{
                        width: '80px', padding: '6px 8px', border: '1px solid #fca5a5',
                        borderRadius: '4px', background: '#fff', fontSize: '12px', color: '#dc2626', fontWeight: 600
                      }}
                    />
                  </td>

                  <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 800, fontSize: '14px', color: '#0f172a' }}>
                    {formatINR(net)}
                  </td>

                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '3px 8px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: isPaid ? '#dcfce7' : '#fef3c7',
                      color: isPaid ? '#166534' : '#92400e',
                    }}>
                      {isPaid ? '✓ Paid' : (row.status || 'Draft')}
                    </span>
                  </td>

                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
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
                        }}
                      >
                        📄 Payslip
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
