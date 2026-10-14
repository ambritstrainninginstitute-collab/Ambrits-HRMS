import React from 'react';
import HrmsIcon from '../common/HrmsIcon';

/**
 * File 2: EmployeeCard
 * A single card showing one employee's photo, name, role, department and status.
 *
 * Props:
 *   employee = {
 *     id, employeeId, name, role, department, email, phone,
 *     joiningDate, baseSalary, status ('Active' | 'On Notice'), avatar
 *   }
 */
export default function EmployeeCard({ employee }) {
  if (!employee) {
    return null;
  }

  const isOnNotice =
    employee.status === 'On Notice' ||
    employee.status === 'Notice' ||
    employee.status === 'NOTICE_PERIOD' ||
    employee.status === 'Notice Period';
  const initials = (employee.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="hrms-employee-card">
      <div className="hrms-employee-top">
        {employee.avatar ? (
          <img
            className="hrms-avatar"
            src={employee.avatar}
            alt={employee.name}
          />
        ) : (
          <div className="hrms-avatar hrms-avatar-fallback">{initials}</div>
        )}
        <div className="hrms-employee-heading">
          <h4 className="hrms-employee-name">{employee.name}</h4>
          <p className="hrms-employee-role">{employee.role}</p>
        </div>
      </div>

      <div className="hrms-employee-tags">
        <span className="hrms-dept-pill">{employee.department}</span>
        <span
          className={`hrms-status-badge ${
            isOnNotice ? 'status-notice' : 'status-active'
          }`}
        >
          <span
            className={`hrms-status-dot ${
              isOnNotice ? 'dot-notice' : 'dot-active'
            }`}
          />
          {employee.status}
        </span>
      </div>

      <div className="hrms-employee-contact">
        <span className="hrms-emp-contact-line">
          <HrmsIcon name="mail" size={12} /> {employee.email}
        </span>
        <span className="hrms-emp-contact-line">
          <HrmsIcon name="phone" size={12} /> {employee.phone}
        </span>
      </div>
    </div>
  );
}
