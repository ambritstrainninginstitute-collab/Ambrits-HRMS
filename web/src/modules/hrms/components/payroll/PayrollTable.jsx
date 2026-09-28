import React, { useState } from 'react';
import { initialPayrollComponents } from '../../mockData';
import PayslipPrint from './PayslipPrint';
import HrmsIcon from '../common/HrmsIcon';
import { calculateStatutoryBreakdown } from '../../services/StatutoryPayrollCalculator';

const formatINR = (amount) =>
  `₹${(Number(amount) || 0).toLocaleString('en-IN')}`;

// Per-employee structured components from MODULE 7 (hra, allowances,
// overtime, tax, pf, loan, advance) keyed by employeeId.
const componentsOf = (row) => initialPayrollComponents[row.employeeId] || {};

// MODULE 7 formula: Gross (Basic + HRA + Allowances + Bonus + Incentive + OT)
// − Deductions (LOP + Other + Tax + PF + Loan EMI + Advance) = Net Salary.
const defaultNetPay = (row) => {
  const c = componentsOf(row);
  const overtimePay = (Number(c.overtimeHours) || 0) * (Number(c.overtimeRate) || 0);
  const hra = row.customHra != null ? Number(row.customHra) : (Number(c.hra) || 0);
  const allowances = row.customAllowances != null ? Number(row.customAllowances) : (Number(c.allowances) || 0);
  const loanEmi = row.customLoanEmi != null ? Number(row.customLoanEmi) : (Number(c.loanEmi) || 0);
  const advance = row.customAdvance != null ? Number(row.customAdvance) : (Number(c.advanceRecovered) || 0);
  const earnings =
    getRevisedBaseSalary(row) +
    hra +
    allowances +
    (Number(row.customBonus) || 0) +
    (Number(row.customIncentive) || 0) +
    overtimePay;
  const deductions =
    (Number(row.lopDeduction) || 0) +
    (Number(row.otherDeduction) || 0) +
    (Number(row.customTax != null ? row.customTax : (c.tax || 0)) || 0) +
    (Number(row.customPf != null ? row.customPf : (c.pf || 0)) || 0) +
    (Number(row.customPt != null ? row.customPt : (c.pt || 0)) || 0) +
    loanEmi +
    advance;
  return Math.round(Math.max(0, earnings - deductions));
};

const getAppraisalIncrement = (row) => {
  const base = Number(row?.baseSalary) || 0;
  const pct = Number(row?.appraisalPercentage) || 0;
  if (pct > 0 && base > 0) {
    return Math.round((base * pct) / 100);
  }
  return Number(row?.appraisalIncrement) || 0;
};

const getRevisedBaseSalary = (row) => {
  const base = Number(row?.baseSalary) || 0;
  return base + getAppraisalIncrement(row);
};

const grossOf = (row) => {
  const c = componentsOf(row);
  const overtimePay = (Number(c.overtimeHours) || 0) * (Number(c.overtimeRate) || 0);
  const hra = row.customHra != null ? Number(row.customHra) : (Number(c.hra) || 0);
  const allowances = row.customAllowances != null ? Number(row.customAllowances) : (Number(c.allowances) || 0);
  return (
    getRevisedBaseSalary(row) +
    hra +
    allowances +
    (Number(row.customBonus) || 0) +
    (Number(row.customIncentive) || 0) +
    overtimePay
  );
};

/**
 * File 4: PayrollTable
 * Monthly salary table with editable input cells. Net Pay updates live as you type.
 *
 * Props:
 *   payrollData      = array of payroll records from mockData.js
 *   onFieldChange    = function(employeeId, fieldName, newValue)
 *   onMarkPaid       = function(employeeId)
 *   onViewPayslip    = function(payrollRecord)
 *   calculateNetPay  = function(payrollRecord) => number
 *
 * When no props are provided the component runs standalone on mockData
 * (local state + a built-in payslip modal), so it can be previewed on its own.
 */
export default function PayrollTable({
  payrollData,
  onFieldChange,
  onMarkPaid,
  onViewPayslip,
  calculateNetPay,
}) {
  const isControlled = typeof onFieldChange === 'function';
  const [localRows, setLocalRows] = useState(
    payrollData && payrollData.length ? payrollData : []
  );
  const [localPayslip, setLocalPayslip] = useState(null);

  const rows = isControlled ? payrollData : localRows;
  const netPayOf =
    typeof calculateNetPay === 'function' ? calculateNetPay : defaultNetPay;

  const handleFieldChange = (row, field, value) => {
    if (isControlled) {
      onFieldChange(row.employeeId, field, value);
    } else {
      setLocalRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)),
      );
    }
  };

  const handleMarkPaid = (row) => {
    if (typeof onMarkPaid === 'function') {
      onMarkPaid(row.employeeId);
    } else {
      setLocalRows((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                status: r.status === 'Paid' ? 'Draft' : 'Paid',
                paidDate:
                  r.status === 'Paid'
                    ? null
                    : new Date().toISOString().split('T')[0],
              }
            : r
        ),
      );
    }
  };

  const handleViewPayslip = (row) => {
    const record = { ...row, netPay: netPayOf(row) };
    if (typeof onViewPayslip === 'function') {
      onViewPayslip(record);
    } else {
      setLocalPayslip(record);
    }
  };

  return (
    <>
      <div className="hrms-table-container">
        <table className="hrms-table">
          <thead>
            <tr>
              <th>Emp ID</th>
              <th>Employee Name</th>
              <th>Department</th>
              <th>Basic</th>
              <th>Appraisal</th>
              <th>HRA + Allow.</th>
              <th>Gross (incl. OT)</th>
              <th>Present / Days</th>
              <th>LOP (₹)</th>
              <th>Bonus (₹)</th>
              <th>Other Ded. (₹)</th>
              <th>Tax + PF + Loan (₹)</th>
              <th>Net Pay (₹)</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan="10" className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                  No payroll records calculated for this cycle. Generate payroll from active attendance records.
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const c = componentsOf(row);
              const gross = grossOf(row);
              const statBreakdown = calculateStatutoryBreakdown(
                getRevisedBaseSalary(row),
                gross,
                {
                  pf: row.customPf != null ? Number(row.customPf) : 0,
                  tax: row.customTax != null ? Number(row.customTax) : 0,
                  pt: row.customPt != null ? Number(row.customPt) : 0,
                  esi: row.customEsi != null ? Number(row.customEsi) : 0,
                },
                { autoCalculate: false }
              );
              const net = netPayOf(row);
              const statutory =
                statBreakdown.totalEmployeeStatutory + (Number(c.loanEmi) || 0) + (Number(c.advanceRecovered) || 0);
              return (
                <tr key={row.id}>
                  <td>
                    <code>{row.employeeId}</code>
                    {row.notInAims && (
                      <span style={{ display: 'block', fontSize: 10, color: '#DC2626', fontWeight: 700 }}>
                        ⚠️ Not in AIMS
                      </span>
                    )}
                  </td>
                  <td>
                    <strong>{row.name}</strong>
                    {row.notInAims && (
                      <span style={{ marginLeft: 6, fontSize: 10, background: '#FEE2E2', color: '#DC2626', padding: '1px 4px', borderRadius: 4 }}>
                        ⚠️ Missing AIMS Salary
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="hrms-dept-pill">{row.department}</span>
                  </td>
                  <td>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', minWidth: 90 }}>
                      <span style={{ position: 'absolute', left: 6, fontSize: 11, color: '#64748B', fontWeight: 600 }}>₹</span>
                      <input
                        type="number"
                        className="hrms-cell-input salary-input"
                        style={{ paddingLeft: 18, width: '100%', fontWeight: 700 }}
                        placeholder="0"
                        value={row.baseSalary || ''}
                        onChange={(e) => handleFieldChange(row, 'baseSalary', e.target.value)}
                        title="Dynamic Salary — Enter client-configured base salary"
                      />
                    </div>
                  </td>
                  <td>
                    {Number(row.appraisalPercentage || 0) > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 11, background: '#D1FAE5', color: '#065F46', padding: '2px 6px', borderRadius: 10, fontWeight: 800 }}>
                          📈 +{row.appraisalPercentage}% {row.appraisalDate ? `(${row.appraisalDate})` : ''}
                        </span>
                        <span style={{ fontSize: 10, color: '#059669', fontWeight: 700 }}>
                          +₹{getAppraisalIncrement(row).toLocaleString('en-IN')} (Total: ₹{getRevisedBaseSalary(row).toLocaleString('en-IN')})
                        </span>
                      </div>
                    ) : (
                      <span style={{ color: '#94A3B8', fontSize: 11 }}>—</span>
                    )}
                  </td>
                  <td>{formatINR((Number(c.hra) || 0) + (Number(c.allowances) || 0))}</td>
                  <td>
                    <strong>{formatINR(grossOf(row))}</strong>
                    {c.overtimeHours > 0 && (
                      <small className="hrms-ot-note">{c.overtimeHours}h OT</small>
                    )}
                  </td>
                  <td title={row.leavesTaken > 0 ? `Present: ${row.daysPresent ?? '—'} | Leave: ${row.leavesTaken} | Working Days: ${row.workingDays}` : undefined}>
                    {row.daysPresent != null ? row.daysPresent : '—'}
                    {row.leavesTaken > 0 && <small style={{ color: '#64748b', marginLeft: 3 }}>+{row.leavesTaken}L</small>}
                    {' / '}{row.workingDays}
                  </td>

                  {/* Editable LOP — light red border */}
                  <td>
                    <input
                      type="number"
                      className="hrms-cell-input hrms-lop-input"
                      value={row.lopDeduction}
                      onChange={(e) =>
                        handleFieldChange(row, 'lopDeduction', e.target.value)
                      }
                    />
                  </td>

                  {/* Editable Bonus — light green border */}
                  <td>
                    <input
                      type="number"
                      className="hrms-cell-input hrms-bonus-input"
                      value={row.customBonus}
                      onChange={(e) =>
                        handleFieldChange(row, 'customBonus', e.target.value)
                      }
                    />
                  </td>

                  {/* Editable Other Deduction — light red border */}
                  <td>
                    <input
                      type="number"
                      className="hrms-cell-input hrms-lop-input"
                      value={row.otherDeduction}
                      onChange={(e) =>
                        handleFieldChange(row, 'otherDeduction', e.target.value)
                      }
                    />
                  </td>

                  {/* Statutory + loan deductions (PF + ESI + PT + TDS + Loan/Advance) */}
                  <td>
                    <span
                      title={`Statutory Breakdown: PF: ₹${statBreakdown.employeePf} | ESI: ₹${statBreakdown.employeeEsi} | PT: ₹${statBreakdown.professionalTax} | TDS: ₹${statBreakdown.tds}${c.loanEmi ? ` | Loan EMI: ₹${c.loanEmi}` : ''}`}
                      style={{ cursor: 'help', borderBottom: '1px dotted #94a3b8' }}
                    >
                      {formatINR(statutory)}
                    </span>
                  </td>

                  {/* Net Pay — auto-calculated (Gross − all Deductions) */}
                  <td>
                    <strong className="hrms-net-val">{formatINR(net)}</strong>
                  </td>

                  <td>
                    <span
                      className={`hrms-badge ${
                        row.status === 'Paid'
                          ? 'badge-paid'
                          : row.status === 'Approved'
                          ? 'badge-approved'
                          : 'badge-draft'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>

                  <td>
                    <div className="hrms-btn-group">
                      <button
                        className="hrms-btn-sm btn-print"
                        onClick={() => handleViewPayslip(row)}
                      >
                        <HrmsIcon name="fileText" size={14} /> Payslip
                      </button>
                      <button
                        className={`hrms-btn-sm ${
                          row.status === 'Paid' ? 'btn-undo' : 'btn-pay'
                        }`}
                        onClick={() => handleMarkPaid(row)}
                      >
                        {row.status === 'Paid' ? 'Undo' : 'Mark Paid'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Standalone fallback modal (only when onViewPayslip is not provided) */}
      {localPayslip && (
        <PayslipPrint
          payslipData={localPayslip}
          onClose={() => setLocalPayslip(null)}
        />
      )}
    </>
  );
}
