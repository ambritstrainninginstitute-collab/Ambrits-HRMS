import React from 'react';

/**
 * PayrollTable — Monthly salary table with editable LOP, Bonus, Deduction cells.
 * 
 * Props:
 *   payrollData = array of payroll records from mockData.js
 *   onFieldChange = function(employeeId, fieldName, newValue)
 *   onMarkPaid = function(employeeId)
 *   onViewPayslip = function(payrollRecord)
 *   calculateNetPay = function(payrollRecord) => number
 * 
 * Columns: Emp ID | Name | Dept | Base Salary | Present/Days |
 *          LOP (editable) | Bonus (editable) | Deductions (editable) |
 *          Net Pay (auto) | Status | Actions
 * 
 * TODO (Naymeen): Build the full table. See guide Section 4, File 4.
 */
export default function PayrollTable({ payrollData, onFieldChange, onMarkPaid, onViewPayslip, calculateNetPay }) {
  return (
    <div className="hrms-table-container">
      {/* TODO: Build <table> with all columns */}
      {/* Editable cells: <input type="number"> for LOP, Bonus, Deductions */}
      {/* Yellow background (#fffde7) for editable cells */}
      {/* Red border for deductions, green border for bonus */}
      {/* ₹ formatting: amount.toLocaleString('en-IN') */}
      <p style={{ color: '#94a3b8', textAlign: 'center', padding: '40px' }}>
        🚧 PayrollTable — Build editable salary table (see guide Section 4, File 4)
      </p>
    </div>
  );
}
