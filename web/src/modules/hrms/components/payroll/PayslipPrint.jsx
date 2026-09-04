import React from 'react';

/**
 * PayslipPrint — A4-sized printable salary slip modal.
 * 
 * Props:
 *   payslipData = { name, employeeId, department, workingDays, daysPresent,
 *                   baseSalary, customBonus, customIncentive,
 *                   lopDeduction, otherDeduction, netPay }
 *   onClose = function to close the modal
 * 
 * TODO (Naymeen): Build printable A4 payslip. See guide Section 4, File 5.
 */
export default function PayslipPrint({ payslipData, onClose }) {
  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="payslip-a4-sheet">
          {/* TODO: Company header "Ambrits IELTS & PTE Training Institute" */}
          {/* TODO: Month "August 2026" */}
          {/* TODO: Employee details grid */}
          {/* TODO: 2-column table: Earnings | Deductions */}
          {/* TODO: NET SALARY PAYABLE row */}
          {/* TODO: Signature lines */}
          {/* TODO: Print button → window.print() */}
          {/* TODO: Close button → onClose() */}
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: '40px' }}>
            🚧 PayslipPrint — Build A4 payslip layout (see guide Section 4, File 5)
          </p>
        </div>
      </div>
    </div>
  );
}
