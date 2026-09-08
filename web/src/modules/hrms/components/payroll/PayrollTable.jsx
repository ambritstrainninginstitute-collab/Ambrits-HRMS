import React, { useState } from 'react';
import { initialPayrollRecords, initialPayrollComponents } from '../../mockData';
import PayslipPrint from './PayslipPrint';
import HrmsIcon from '../common/HrmsIcon';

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
  const earnings =
    (Number(row.baseSalary) || 0) +
    (Number(c.hra) || 0) +
    (Number(c.allowances) || 0) +
    (Number(row.customBonus) || 0) +
    (Number(row.customIncentive) || 0) +
    overtimePay;
  const deductions =
    (Number(row.lopDeduction) || 0) +
    (Number(row.otherDeduction) || 0) +
    (Number(c.tax) || 0) +
    (Number(c.pf) || 0) +
    (Number(c.loanEmi) || 0) +
    (Number(c.advanceRecovered) || 0);
  return Math.max(0, earnings - deductions);
};

const grossOf = (row) => {
  const c = componentsOf(row);
  const overtimePay = (Number(c.overtimeHours) || 0) * (Number(c.overtimeRate) || 0);
  return (
    (Number(row.baseSalary) || 0) +
    (Number(c.hra) || 0) +
    (Number(c.allowances) || 0) +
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
    payrollData && payrollData.length ? payrollData : initialPayrollRecords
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
            {rows.map((row) => {
              const c = componentsOf(row);
              const net = netPayOf(row);
              const statutory =
                (Number(c.tax) || 0) + (Number(c.pf) || 0) + (Number(c.loanEmi) || 0) + (Number(c.advanceRecovered) || 0);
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
                  <td>{formatINR((Number(c.hra) || 0) + (Number(c.allowances) || 0))}</td>
                  <td>
                    <strong>{formatINR(grossOf(row))}</strong>
                    {c.overtimeHours > 0 && (
                      <small className="hrms-ot-note">{c.overtimeHours}h OT</small>
                    )}
                  </td>
                  <td>
                    {row.daysPresent} / {row.workingDays}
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

                  {/* Statutory + loan deductions (from MODULE 7 components) */}
                  <td>
                    <span title="Income Tax + PF + Loan EMI + Advance recovery">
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
