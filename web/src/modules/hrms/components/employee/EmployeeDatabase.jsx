import React, { useMemo, useState } from 'react';
import { initialEmployees } from '../../mockData';
import { db } from '../../services/HrmsDataAdapter';
import EmployeeProfile from './EmployeeProfile';
import EmployeeAttendanceModal from '../attendance/EmployeeAttendanceModal';
import { LIFECYCLE_STAGES } from './LifecycleTracker';
import HrmsIcon from '../common/HrmsIcon';

const formatINR = (value) =>
  value == null || value === '' ? '—' : `₹${Number(value).toLocaleString('en-IN')}`;

const formatDate = (dateString) => {
  if (!dateString) {
    return '—';
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

// Lifecycle stage → badge colour class (green default reused from payroll).
const STAGE_BADGE = {
  Probation: 'badge-probation',
  Confirmed: 'badge-confirmed',
  Active: 'badge-paid',
  'Notice Period': 'badge-notice',
  Resigned: 'badge-danger',
  Relieved: 'badge-relieved',
};

const stageKey = (stage) => stage.toLowerCase().replace(/[\s&]/g, '');

/**
 * File 10: EmployeeDatabase
 * The central employee database. Searchable + status-filterable table of every
 * employee with a live summary bar, plus the full profile modal (File 11) and
 * lifecycle stepper (File 12) behind each row.
 *
 * Props:
 *   employees    = array of employee objects (falls back to mockData.initialEmployees)
 *   setEmployees = state setter so lifecycle stage changes persist (optional)
 */
export default function EmployeeDatabase({ employees, setEmployees }) {
  const allEmployees =
    employees && employees.length ? employees : initialEmployees;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [selectedAttendanceEmp, setSelectedAttendanceEmp] = useState(null);

  // Live search + status filter
  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allEmployees.filter((emp) => {
      const matchesSearch =
        !query ||
        [emp.name, emp.employeeId, emp.department, emp.designation, emp.role, emp.email]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      const matchesStatus =
        statusFilter === 'All' || emp.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allEmployees, search, statusFilter]);

  // Summary counts per lifecycle stage
  const counts = useMemo(() => {
    const count = (stage) =>
      allEmployees.filter((emp) => emp.status === stage).length;
    const summary = { total: allEmployees.length };
    LIFECYCLE_STAGES.forEach((stage) => {
      summary[stageKey(stage)] = count(stage);
    });
    return summary;
  }, [allEmployees]);

  // Move an employee through the lifecycle (called from the profile modal)
  const handleStageChange = (id, updates) => {
    if (typeof setEmployees === 'function') {
      setEmployees((prev) => {
        const next = prev.map((emp) =>
          emp.id === id || emp.employeeId === id ? { ...emp, ...updates } : emp,
        );
        try {
          const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
          const existing = raw ? JSON.parse(raw) : {};
          existing[id] = { ...(existing[id] || {}), ...updates };
          sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
        } catch (e) {
          console.warn('Failed to cache lifecycle stage override', e);
        }
        return next;
      });
    }
  };

  // Update employee profile details in UI state and persist to Firestore
  const handleUpdateEmployee = (updated) => {
    if (!updated) return;
    const targetId = updated.id || updated.employeeId;
    if (typeof db.updateEmployee === 'function' && targetId) {
      db.updateEmployee(targetId, updated).catch(err => {
        console.warn('Could not persist employee update to Firestore:', err?.message || err);
      });
    }
    if (typeof setEmployees === 'function') {
      setEmployees((prev) => {
        const next = prev.map((emp) =>
          emp.id === targetId || emp.employeeId === targetId ? updated : emp,
        );
        try {
          const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
          const existing = raw ? JSON.parse(raw) : {};
          existing[targetId] = { ...(existing[targetId] || {}), ...updated };
          sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
        } catch (e) {
          console.warn('Failed to cache employee details override', e);
        }
        return next;
      });
    }
  };

  const selectedEmployee =
    allEmployees.find((emp) => emp.id === selectedId) || null;

  return (
    <div className="hrms-emp-db-page">
      {/* Summary bar */}
      <div className="hrms-emp-summary">
        <div className="hrms-emp-summary-chip">
          <strong>{counts.total}</strong> Total Employees
        </div>
        <div className="hrms-emp-summary-chip">
          <strong>{counts.active}</strong> Active
        </div>
        <div className="hrms-emp-summary-chip">
          <strong>{counts.probation}</strong> On Probation
        </div>
        <div className="hrms-emp-summary-chip">
          <strong>{counts.confirmed}</strong> Confirmed
        </div>
        <div className="hrms-emp-summary-chip">
          <strong>{counts.notice}</strong> On Notice
        </div>
        <div className="hrms-emp-summary-chip">
          <strong>{counts.relieved}</strong> Relieved
        </div>
      </div>

      {/* Search + status filters */}
      <div className="hrms-emp-toolbar">
        <input
          type="text"
          className="hrms-directory-search"
          placeholder="Search by name, employee ID, department, designation or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="hrms-directory-filters">
          <button
            type="button"
            className={`hrms-filter-btn ${
              statusFilter === 'All' ? 'active' : ''
            }`}
            onClick={() => setStatusFilter('All')}
          >
            All ({counts.total})
          </button>
          {LIFECYCLE_STAGES.map((stage) => (
            <button
              key={stage}
              type="button"
              className={`hrms-filter-btn ${
                statusFilter === stage ? 'active' : ''
              }`}
              onClick={() => setStatusFilter(stage)}
            >
              {stage} ({counts[stageKey(stage)]})
            </button>
          ))}
        </div>
      </div>

      {/* Employee database table */}
      {filteredEmployees.length === 0 ? (
        <div className="hrms-directory-empty">
          No employees match “{search || statusFilter}”. Try a different search
          or filter.
        </div>
      ) : (
        <div className="hrms-table-container">
          <table className="hrms-table hrms-emp-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Designation</th>
                <th>Department</th>
                <th>Contact</th>
                <th>Joined</th>
                <th>Base Salary</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp) => {
                const initials = (emp.name || '?')
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0].toUpperCase())
                  .join('');
                return (
                  <tr
                    key={emp.id}
                    className="hrms-emp-row"
                    onClick={() => setSelectedId(emp.id)}
                    title="Open full profile"
                  >
                    <td>
                      <div className="hrms-emp-cell-name">
                        {emp.avatar ? (
                          <img src={emp.avatar} alt={emp.name} />
                        ) : (
                          <div className="hrms-avatar hrms-avatar-fallback">
                            {initials}
                          </div>
                        )}
                        <div>
                          <strong>{emp.name}</strong>
                          <small>{emp.employeeId}</small>
                        </div>
                      </div>
                    </td>
                    <td>{emp.designation || emp.role}</td>
                    <td>
                      <span className="hrms-dept-pill">{emp.department}</span>
                    </td>
                    <td>
                      <div className="hrms-emp-email">{emp.email}</div>
                      <div className="hrms-emp-phone">
                        <HrmsIcon name="phone" size={12} />
                        <span>{emp.phone}</span>
                      </div>
                    </td>
                    <td>{formatDate(emp.joiningDate)}</td>
                    <td>
                      {emp.notInAims || (emp.baseSalary == null && !emp.salary?.baseSalary) ? (
                        <span style={{ color: '#DC2626', fontWeight: 700, background: '#FEE2E2', padding: '2px 6px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          ₹0 <small style={{ fontSize: 10 }}>⚠️ Not in AIMS</small>
                        </span>
                      ) : (
                        <strong className="hrms-net-val">
                          {formatINR(emp.baseSalary ?? emp.salary?.baseSalary)}
                        </strong>
                      )}
                    </td>
                    <td>
                      <span
                        className={`hrms-badge ${
                          STAGE_BADGE[emp.status] || 'badge-draft'
                        }`}
                      >
                        {emp.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          className="hrms-btn-sm btn-print"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAttendanceEmp(emp);
                          }}
                          title="View Attendance History & Calendar"
                        >
                          <HrmsIcon name="calendar" size={13} /> Attendance
                        </button>
                        <button
                          type="button"
                          className="hrms-btn-sm btn-print"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(emp.id);
                          }}
                        >
                          <HrmsIcon name="edit" size={13} /> Edit / Profile
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="hrms-directory-count">
        Showing {filteredEmployees.length} of {allEmployees.length} employees
      </div>

      {/* Full profile modal with lifecycle tracker */}
      {selectedEmployee && (
        <EmployeeProfile
          employee={selectedEmployee}
          onClose={() => setSelectedId(null)}
          onStageChange={handleStageChange}
          onUpdateEmployee={handleUpdateEmployee}
        />
      )}

      {/* Employee Attendance History & Calendar Drill-Down Modal */}
      {selectedAttendanceEmp && (
        <EmployeeAttendanceModal
          employee={selectedAttendanceEmp}
          isOpen={Boolean(selectedAttendanceEmp)}
          onClose={() => setSelectedAttendanceEmp(null)}
        />
      )}
    </div>
  );
}