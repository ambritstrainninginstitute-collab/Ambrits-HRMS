import React from 'react';

/**
 * EmployeeCard — A single card showing one employee's photo, name, role, and status.
 * 
 * Props:
 *   employee = { id, employeeId, name, role, department, email, phone, 
 *                joiningDate, baseSalary, status, avatar }
 * 
 * TODO (Naymeen): Build the card layout with avatar, name, role, department pill, status badge.
 */
export default function EmployeeCard({ employee }) {
  return (
    <div className="hrms-employee-card">
      {/* TODO: Round avatar image */}
      {/* TODO: Employee name (bold) */}
      {/* TODO: Role (smaller, grey) */}
      {/* TODO: Department pill badge */}
      {/* TODO: Status badge (green=Active, yellow=On Notice) */}
      {/* TODO: Email and phone */}
      <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>
        🚧 EmployeeCard — {employee.name} — Build this (see guide Section 4, File 2)
      </p>
    </div>
  );
}
