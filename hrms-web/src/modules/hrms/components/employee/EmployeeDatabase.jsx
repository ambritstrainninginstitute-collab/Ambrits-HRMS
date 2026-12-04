import React, { useMemo, useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import EmployeeProfile from './EmployeeProfile';
import EmployeeAttendanceModal from '../attendance/EmployeeAttendanceModal';
import EmployeeSeparationModal from './EmployeeSeparationModal';
import { LIFECYCLE_STAGES } from './LifecycleTracker';
import HrmsIcon from '../common/HrmsIcon';
import ModalHero from '../common/ModalHero';
import { toast } from '../../../../components/Toast';
import DataTable from '../common/DataTable';
import { useAuth } from '../../../../context/AuthContext';
import { accessFor, canOpen } from '../../config/accessControl';
// Fresh random login password per hire, shown to the admin (no shared default in the bundle).
const randomPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#';
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => chars[n % chars.length]).join('');
};
import { syncWfhToLogin } from '../../services/loginAccountSync';
import { useHrmsConfig } from '../../config/HrmsConfig';
import { isSeparatedEmployee, separationStatusFor } from '../../services/hrmsAccountUtils';

export { isSeparatedEmployee }; // shared, date-aware rule (services/hrmsAccountUtils.js)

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
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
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
export default function EmployeeDatabase({ employees, setEmployees, selectedEmpId = null }) {
  const { config: hrmsCfg } = useHrmsConfig();
  const empTypes = Array.isArray(hrmsCfg?.employmentTypes) && hrmsCfg.employmentTypes.length ? hrmsCfg.employmentTypes : ['Full-Time', 'Part-Time', 'Work From Home', 'Contract', 'Internship'];
  const allEmployees =
    employees && employees.length ? employees : [];

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(selectedEmpId || null);
  const [selectedAttendanceEmp, setSelectedAttendanceEmp] = useState(null);
  const [separatingEmp, setSeparatingEmp] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { adminCreateUser, profile: login } = useAuth();
  // Salary follows the Payroll switch in Settings > User access: without it, no salary column, export field or new-hire salary box.
  const canSeePay = canOpen(accessFor(login), 'payroll');
  const [newEmpForm, setNewEmpForm] = useState({
    workFromHome: false,
    name: '',
    employeeId: '',
    email: '',
    personalEmail: '',
    password: randomPassword(),
    biometricNo: '',
    phone: '',
    department: 'Academic Faculty & Counseling',
    designation: 'Senior Counselor & Faculty Lead',
    manager: 'Rashad Ahmed',
    baseSalary: 45000,
    status: 'Probation',
    joiningDate: new Date().toISOString().slice(0, 10),
    employmentType: 'Full-Time',
    panNumber: '',
    dateOfBirth: '',
  });

  const handleExportCSV = () => {
    const headers = ['Employee ID', 'Name', 'Designation', 'Department', 'Email', 'Phone', 'Joined', ...(canSeePay ? ['Base Salary'] : []), 'Status'];
    const rows = filteredEmployees.map((e) => [
      e.employeeId || e.id || '',
      `"${(e.name || '').replace(/"/g, '""')}"`,
      `"${(e.designation || e.role || '').replace(/"/g, '""')}"`,
      `"${(e.department || '').replace(/"/g, '""')}"`,
      e.email || '',
      e.phone || '',
      e.joiningDate || '',
      ...(canSeePay ? [e.baseSalary ?? e.salary?.baseSalary ?? 0] : []),
      e.status || 'Active',
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Ambrits_Employees_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Roster Exported', `Downloaded ${filteredEmployees.length} employee records as CSV.`);
  };

  const handleCreateEmployee = async (e) => {
    e?.preventDefault?.();
    if (!newEmpForm.name.trim()) {
      toast.error('Validation Error', 'Employee name is required.');
      return;
    }
    if (!newEmpForm.email.trim()) {
      toast.error('Validation Error', 'Employee email is required.');
      return;
    }
    const emailLower = newEmpForm.email.trim().toLowerCase();
    const nameLower = newEmpForm.name.trim().toLowerCase();
    const dupe = allEmployees.find((emp) =>
      (emp.email || '').trim().toLowerCase() === emailLower ||
      (emp.name || '').trim().toLowerCase() === nameLower
    );
    if (dupe) {
      toast.error('Duplicate Employee', `${dupe.name} (${dupe.employeeId}) already exists with this name or email.`);
      return;
    }
    if (newEmpForm.password.length < 6) {
      toast.error('Validation Error', 'The password needs at least 6 characters.');
      return;
    }
    if (newEmpForm.personalEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmpForm.personalEmail.trim())) {
      toast.error('Validation Error', 'Enter the personal email in full, like name@gmail.com.');
      return;
    }
    setIsSubmitting(true);
    // The admin creates every login here (client's rule: only the admin creates or changes credentials): the login email +
    // password typed in this form, an AMB id from the shared counter. The biometric machine number links the person's scans to
    // this login; without it, their first scan would make a second, automatic account.
    let login;
    try {
      login = await adminCreateUser({
        name: newEmpForm.name, email: newEmpForm.email, password: newEmpForm.password, role: 'employee',
        employeeId: newEmpForm.employeeId.trim() || undefined, phone: newEmpForm.phone.trim(),
        jobTitle: newEmpForm.designation, department: newEmpForm.department, allowWFH: Boolean(newEmpForm.workFromHome),
        hikvisionId: newEmpForm.biometricNo.trim() || undefined,
        minCounter: Math.max(0, ...allEmployees.map((e) => Number(/^AMB-(\d+)$/i.exec(e.employeeId || '')?.[1]) || 0)),
      });
    } catch (err) {
      setIsSubmitting(false);
      toast.error('Login not created', err?.message || 'Could not create the login. Nothing was saved.');
      return;
    }
    const empId = login?.employeeId || newEmpForm.employeeId.trim() || `AMB-${String(allEmployees.length + 1).padStart(3, '0')}`;
    const newEmp = {
      id: empId,
      employeeId: empId,
      rawEmployeeId: empId,
      name: newEmpForm.name.trim(),
      email: newEmpForm.email.trim(),
      personalEmail: newEmpForm.personalEmail.trim(),
      phone: newEmpForm.phone.trim() || '—',
      department: newEmpForm.department,
      designation: newEmpForm.designation,
      role: newEmpForm.designation,
      manager: newEmpForm.manager,
      baseSalary: Number(newEmpForm.baseSalary) || 0,
      salary: {
        baseSalary: Number(newEmpForm.baseSalary) || 0,
        structure: 'Monthly Fixed Base',
        payDay: '10th of Month',
      },
      status: newEmpForm.status || 'Probation',
      ...(newEmpForm.probationEndDate ? { probationEndDate: newEmpForm.probationEndDate } : {}),
      joiningDate: newEmpForm.joiningDate || new Date().toISOString().slice(0, 10),
      employmentType: newEmpForm.employmentType || 'Full-Time',
      panNumber: newEmpForm.panNumber.trim().toUpperCase() || '',
      dateOfBirth: newEmpForm.dateOfBirth || '',
      profileComplete: true,
      createdAt: new Date().toISOString(),
      attendanceUid: login.uid,
      allowWFH: Boolean(newEmpForm.workFromHome),
      ...(newEmpForm.workFromHome ? { workLocation: 'Work from home' } : {}),
    };

    try {
      if (typeof db.addEmployee === 'function') {
        await db.addEmployee(newEmp);
      }
      if (typeof setEmployees === 'function') {
        setEmployees((prev) => [newEmp, ...prev]);
        try {
          const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
          const existing = raw ? JSON.parse(raw) : {};
          existing[newEmp.id] = newEmp;
          sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
        } catch (_) {}
      }
      toast.success('Employee Enrolled', login
        ? `${newEmp.name} (${newEmp.employeeId}) added. They can log in with their email and password ${newEmpForm.password}.`
        : `${newEmp.name} (${newEmp.employeeId}) added successfully.`);
      setIsAddModalOpen(false);
      setNewEmpForm({
        name: '',
        employeeId: '',
        email: '',
        personalEmail: '',
        password: randomPassword(),
        biometricNo: '',
        phone: '',
        department: 'Academic Faculty & Counseling',
        designation: 'Senior Counselor & Faculty Lead',
        manager: 'Rashad Ahmed',
        baseSalary: 45000,
        status: 'Probation',
        joiningDate: new Date().toISOString().slice(0, 10),
        employmentType: 'Full-Time',
        panNumber: '',
        dateOfBirth: '',
        workFromHome: false,
      });
    } catch (err) {
      console.warn('Failed to add employee:', err);
      toast.error('Enrollment Failed', err?.message || 'Could not save employee to database');
    } finally {
      setIsSubmitting(false);
    }
  };

  React.useEffect(() => {
    if (selectedEmpId) {
      setSelectedId(selectedEmpId);
    }
  }, [selectedEmpId]);

  // Unique departments derived from live data
  const departments = useMemo(() =>
    ['All', ...new Set(allEmployees.map(e => e.department).filter(Boolean))],
  [allEmployees]);

  // Live search + status + department filter
  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allEmployees.filter((emp) => {
      const matchesSearch =
        !query ||
        [emp.name, emp.employeeId, emp.department, emp.designation, emp.role, emp.email, emp.separationCategory, emp.separationRemarks]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      const matchesStatus =
        statusFilter === 'Separated'
          ? isSeparatedEmployee(emp)
          : statusFilter === 'All'
            ? !isSeparatedEmployee(emp)
            : statusFilter === 'Hardware'
              ? emp.isHardwareDiscovered && !emp.profileComplete && !isSeparatedEmployee(emp)
              : emp.status === statusFilter;
      const matchesDept = deptFilter === 'All' || emp.department === deptFilter;
      return matchesSearch && matchesStatus && matchesDept;
    });
  }, [allEmployees, search, statusFilter, deptFilter]);

  // Summary counts per lifecycle stage & archives
  const counts = useMemo(() => {
    const count = (stage) =>
      allEmployees.filter((emp) => emp.status === stage).length;
    const separated = allEmployees.filter(isSeparatedEmployee).length;
    const summary = {
      total: allEmployees.length - separated, // people working here now; leavers are counted under Separated
      separated,
    };
    LIFECYCLE_STAGES.forEach((stage) => {
      summary[stageKey(stage)] = count(stage);
    });
    return summary;
  }, [allEmployees]);

  // Handle corporate separation submission
  const handleConfirmSeparation = (separationData) => {
    if (!separatingEmp) return;
    const empId = separatingEmp.id || separatingEmp.employeeId;
    const prevEmployees = [...allEmployees];

    const updates = {
      status: separationStatusFor(separationData.separationCategory),
      separationCategory: separationData.separationCategory,
      separationDate: separationData.separationDate,
      // separatedAt marks someone as gone; serving notice is not that, so it is left unset (the date check does the rest)
      ...(separationStatusFor(separationData.separationCategory) === 'Notice Period' ? {} : { separatedAt: new Date().toISOString() }),
      rehireEligible: Boolean(separationData.rehireEligible),
      separationRemarks: separationData.remarks,
      separationHistory: [
        ...(separatingEmp.separationHistory || []),
        {
          action: 'Separated',
          category: separationData.separationCategory,
          date: separationData.separationDate,
          timestamp: new Date().toISOString(),
          rehireEligible: Boolean(separationData.rehireEligible),
          remarks: separationData.remarks,
        },
      ],
    };

    if (typeof setEmployees === 'function') {
      setEmployees((prev) => {
        const next = prev.map((e) =>
          e.id === empId || e.employeeId === empId ? { ...e, ...updates } : e
        );
        try {
          const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
          const existing = raw ? JSON.parse(raw) : {};
          existing[empId] = { ...(existing[empId] || {}), ...updates };
          sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
        } catch (e) {
          console.warn('Failed to cache separation override', e);
        }
        return next;
      });
    }

    if (typeof db.updateEmployee === 'function') {
      db.updateEmployee(empId, updates)
        .then(() => toast.success('Separation Recorded', `${separatingEmp.name} moved to Separated Talent Archive.`))
        .catch((err) => {
          console.warn('Failed to persist separation:', err);
          if (typeof setEmployees === 'function') setEmployees(prevEmployees);
          toast.error('Separation Failed', err?.message || 'Could not persist separation to database');
        });
    }

    setSeparatingEmp(null);
  };

  // Reactivate separated employee back to Active roster
  const handleReactivateEmployee = (emp) => {
    if (!emp) return;
    const empId = emp.id || emp.employeeId;
    const prevEmployees = [...allEmployees];

    const updates = {
      status: 'Active',
      separationCategory: null,
      separationDate: null,
      separatedAt: null,
      rehireEligible: true,
      separationRemarks: null,
      separationHistory: [
        ...(emp.separationHistory || []),
        {
          action: 'Reactivated',
          date: new Date().toISOString().slice(0, 10),
          timestamp: new Date().toISOString(),
          notes: 'Restored to Active status',
        },
      ],
    };

    if (typeof setEmployees === 'function') {
      setEmployees((prev) => {
        const next = prev.map((e) =>
          e.id === empId || e.employeeId === empId ? { ...e, ...updates } : e
        );
        try {
          const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
          const existing = raw ? JSON.parse(raw) : {};
          existing[empId] = { ...(existing[empId] || {}), ...updates };
          sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
        } catch (e) {
          console.warn('Failed to cache reactivate override', e);
        }
        return next;
      });
    }

    if (typeof db.updateEmployee === 'function') {
      db.updateEmployee(empId, updates)
        .then(() => toast.success('Employee Reactivated', `${emp.name} restored to Active status.`))
        .catch((err) => {
          console.warn('Failed to persist reactivation:', err);
          if (typeof setEmployees === 'function') setEmployees(prevEmployees);
          toast.error('Reactivation Failed', err?.message || 'Could not reactivate employee in database');
        });
    }
  };

  // Move an employee through the lifecycle (called from the profile modal)
  const handleStageChange = (id, updates) => {
    const prevEmployees = [...allEmployees];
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
    if (typeof db.updateEmployee === 'function') {
      db.updateEmployee(id, updates)
        .then(() => toast.success('Stage Updated', `Lifecycle stage updated to ${updates.status || 'new stage'}`))
        .catch(err => {
          console.warn('Failed to persist stage update:', err);
          if (typeof setEmployees === 'function') setEmployees(prevEmployees);
          toast.error('Stage Update Failed', err?.message || 'Could not save lifecycle stage to database');
        });
    }
  };

  // Update employee profile details in UI state and persist to Firestore
  const handleUpdateEmployee = (updated) => {
    if (!updated) return;
    const targetId = updated.id || updated.employeeId;
    const prevEmployees = [...allEmployees];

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

    if (typeof db.updateEmployee === 'function' && targetId) {
      const before = prevEmployees.find((emp) => emp.id === targetId || emp.employeeId === targetId);
      // Sync whenever the profile carries the setting, not only when it differs from this record: the login's copy can be ahead
      // (Shift rules toggled it), and a "Revoked" matching a stale HRMS value would otherwise never reach the login.
      const wfhChanged = Boolean(before) && updated.allowWFH !== undefined;
      db.updateEmployee(targetId, updated)
        // the employee app reads the WFH permission from the person's login record, so a change made here must reach it
        .then(() => (wfhChanged ? syncWfhToLogin(updated, updated.allowWFH) : null))
        .then(() => toast.success('Profile Saved', `${updated.name || 'Employee'} profile persisted to Firestore`))
        .catch(err => {
          console.warn('Could not persist employee update to Firestore:', err?.message || err);
          if (typeof setEmployees === 'function') setEmployees(prevEmployees);
          toast.error('Profile Save Failed', err?.message || 'Could not save employee to database. Rolling back.');
        });
    }
  };

  const selectedEmployee =
    allEmployees.find((emp) => (emp.id && emp.id === selectedId) || (emp.employeeId && emp.employeeId === selectedId)) || null;

  const columns = useMemo(() => [
    {
      key: 'name',
      header: 'Employee',
      render: (_, emp) => {
        const initials = (emp.name || '?')
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join('');
        return (
          <div
            className="hrms-emp-cell-name"
            onClick={() => setSelectedId(emp.id || emp.employeeId)}
            style={{ cursor: 'pointer' }}
            title="Open full profile"
          >
            {emp.avatar ? (
              <img src={emp.avatar} alt={emp.name} />
            ) : (
              <div className="hrms-avatar hrms-avatar-fallback">{initials}</div>
            )}
            <div>
              <strong>{emp.name}</strong>
              <small>{emp.employeeId}</small>
            </div>
          </div>
        );
      },
    },
    {
      key: 'role',
      header: 'Role',
      render: (_, emp) => {
        const isAdmin = (emp.role || '').toLowerCase() === 'admin' || (emp.department || '').toLowerCase() === 'administration' || emp.employeeId === 'EMP001';
        return (
          <span
            className="hrms-badge"
            style={
              isAdmin
                ? { background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', fontWeight: 800 }
                : { background: '#F1F5F9', color: '#475569', border: '1px solid #E2E8F0' }
            }
          >
            {isAdmin ? '👑 Admin' : 'Staff'}
          </span>
        );
      },
    },
    {
      key: 'designation',
      header: 'Designation',
      render: (_, emp) => emp.designation || emp.role || '—',
    },
    {
      key: 'department',
      header: 'Department',
      render: (val) => <span className="hrms-dept-pill">{val || '—'}</span>,
    },
    {
      key: 'email',
      header: 'Contact',
      render: (_, emp) => (
        <div>
          <div className="hrms-emp-email">{emp.email}</div>
          <div className="hrms-emp-phone">
            <HrmsIcon name="phone" size={12} />
            <span>{emp.phone || '—'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'joiningDate',
      header: 'Joined',
      render: (val) => formatDate(val),
    },
    {
      key: 'baseSalary',
      header: 'Base Salary',
      render: (_, emp) => {
        const isAdmin = (emp.role || '').toLowerCase() === 'admin' || (emp.department || '').toLowerCase() === 'administration' || emp.employeeId === 'EMP001';
        if (isAdmin) {
          return <span style={{ color: '#64748B', fontWeight: 600 }}>Director / Executive</span>;
        }
        const salary = emp.baseSalary ?? emp.salary?.baseSalary;
        return emp.notInAims || (salary == null && !emp.salary?.baseSalary) ? (
          <span style={{ color: '#DC2626', fontWeight: 700, background: '#FEE2E2', padding: '2px 6px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            ₹0 <small style={{ fontSize: 10 }}>⚠️ Set in Payroll</small>
          </span>
        ) : (
          <strong className="hrms-net-val">{formatINR(salary)}</strong>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (val, emp) => (
        <div>
          <span
            className={`hrms-badge ${STAGE_BADGE[val] || 'badge-draft'}`}
            onClick={(e) => { e.stopPropagation(); setSelectedId(emp.id || emp.employeeId); }}
            style={{ cursor: 'pointer' }}
            title="Click to view/update lifecycle stage"
          >
            {val || 'Active'}
          </span>
          {emp.isHardwareDiscovered && !emp.profileComplete && (
            <div style={{ marginTop: 4 }}>
              <span className="hrms-badge badge-warning" style={{ fontSize: '10px', padding: '2px 6px', background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                ⚡ Hardware Enrolled
              </span>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      sortable: false,
      render: (_, emp) => (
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
            className={`hrms-btn-sm ${emp.isHardwareDiscovered && !emp.profileComplete ? 'btn-primary' : 'btn-print'}`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedId(emp.id || emp.employeeId);
            }}
            style={emp.isHardwareDiscovered && !emp.profileComplete ? { fontWeight: 700 } : {}}
            title={emp.isHardwareDiscovered && !emp.profileComplete ? 'Complete HR Profile for Hardware Joiner' : 'Edit Employee Profile'}
          >
            <HrmsIcon name="edit" size={13} /> {emp.isHardwareDiscovered && !emp.profileComplete ? 'Complete Profile ✏️' : 'Edit / Profile'}
          </button>
          <button
            type="button"
            className="hrms-btn-sm"
            data-testid="delete-employee"
            onClick={(e) => {
              e.stopPropagation();
              if (!window.confirm(`Delete ${emp.name} (${emp.employeeId})? They will be removed from the employee list.`)) return;
              const id = emp.id || emp.employeeId;
              const prev = employees;
              if (typeof setEmployees === 'function') setEmployees(list => list.filter(x => (x.id || x.employeeId) !== id));
              db.updateEmployee(id, { deleted: true, deletedAt: new Date().toISOString() })
                .then(() => toast.success('Employee Deleted', `${emp.name} removed`))
                .catch(err => {
                  if (typeof setEmployees === 'function') setEmployees(prev);
                  toast.error('Delete Failed', err?.message || 'Could not delete employee');
                });
            }}
            style={{ background: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA', fontWeight: 600, padding: '4px 8px', borderRadius: 5, cursor: 'pointer' }}
            title="Delete this employee (e.g. added by mistake from the biometric machine)"
          >
            🗑 Delete
          </button>
          {!isSeparatedEmployee(emp) ? (
            <button
              type="button"
              className="hrms-btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                setSeparatingEmp(emp);
              }}
              style={{
                background: '#FEF2F2',
                color: '#DC2626',
                border: '1px solid #FECACA',
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: 5,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              title="Initiate Corporate Separation"
            >
              🚪 Separate
            </button>
          ) : (
            <button
              type="button"
              className="hrms-btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                handleReactivateEmployee(emp);
              }}
              style={{
                background: '#F0FDF4',
                color: '#166534',
                border: '1px solid #BBF7D0',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: 5,
                cursor: 'pointer',
              }}
              title="Restore employee back to Active status"
            >
              ↩️ Reactivate
            </button>
          )}
        </div>
      ),
    },
  ], []);

  const separatedColumns = useMemo(() => [
    {
      key: 'name',
      header: 'Employee',
      render: (_, emp) => {
        const initials = (emp.name || '?')
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join('');
        return (
          <div
            className="hrms-emp-cell-name"
            onClick={() => setSelectedId(emp.id || emp.employeeId)}
            style={{ cursor: 'pointer', direction: 'ltr', textAlign: 'left' }}
            title="Open full profile"
          >
            {emp.avatar ? (
              <img src={emp.avatar} alt={emp.name} />
            ) : (
              <div className="hrms-avatar hrms-avatar-fallback">{initials}</div>
            )}
            <div>
              <strong>{emp.name}</strong>
              <small>{emp.employeeId || emp.id}</small>
            </div>
          </div>
        );
      },
    },
    {
      key: 'departmentAndRole',
      header: 'Department & Role',
      render: (_, emp) => (
        <div style={{ direction: 'ltr', textAlign: 'left' }}>
          <div style={{ fontWeight: 600 }}>{emp.designation || emp.role || '—'}</div>
          <span className="hrms-dept-pill" style={{ marginTop: 2, display: 'inline-block' }}>
            {emp.department || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'separationCategory',
      header: 'Separation Category',
      render: (_, emp) => (
        <span
          className="hrms-badge"
          style={{
            background: emp.separationCategory === 'Absconded / Did Not Report' || emp.status === 'Absconded' ? '#FEE2E2' : '#FEF3C7',
            color: emp.separationCategory === 'Absconded / Did Not Report' || emp.status === 'Absconded' ? '#991B1B' : '#92400E',
            border: `1px solid ${emp.separationCategory === 'Absconded / Did Not Report' || emp.status === 'Absconded' ? '#FECACA' : '#FDE68A'}`,
            fontWeight: 700,
            direction: 'ltr',
            textAlign: 'left',
          }}
        >
          {emp.separationCategory || emp.status || 'Separated'}
        </span>
      ),
    },
    {
      key: 'separationDate',
      header: 'Date',
      render: (_, emp) => (
        <span style={{ fontSize: 13, color: '#475569', direction: 'ltr', textAlign: 'left' }}>
          {formatDate(emp.separationDate || emp.separatedAt || emp.relievedDate || emp.resignedDate)}
        </span>
      ),
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (_, emp) => (
        <div
          style={{
            maxWidth: 240,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            fontSize: 12,
            color: '#64748B',
            direction: 'ltr',
            textAlign: 'left',
          }}
          title={emp.separationRemarks || emp.remarks || emp.exitRemarks || '—'}
        >
          {emp.separationRemarks || emp.remarks || emp.exitRemarks || '—'}
        </div>
      ),
    },
    {
      key: 'rehireStatus',
      header: 'Rehire Status',
      render: (_, emp) => {
        const isEligible = emp.rehireEligible !== false;
        return (
          <span
            className="hrms-badge"
            style={{
              background: isEligible ? '#DCFCE7' : '#FEE2E2',
              color: isEligible ? '#166534' : '#991B1B',
              border: `1px solid ${isEligible ? '#BBF7D0' : '#FECACA'}`,
              fontWeight: 700,
              fontSize: 11,
              direction: 'ltr',
              textAlign: 'left',
            }}
          >
            {isEligible ? '✅ Eligible' : '🚫 Flagged'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      render: (_, emp) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, direction: 'ltr', textAlign: 'left' }}>
          <button
            type="button"
            className="hrms-btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              handleReactivateEmployee(emp);
            }}
            style={{
              background: '#F0FDF4',
              color: '#166534',
              border: '1px solid #BBF7D0',
              fontWeight: 700,
              padding: '5px 10px',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
            title="Restore employee back to Active roster"
          >
            ↩️ Restore to Active
          </button>
          <button
            type="button"
            className="hrms-btn-sm btn-print"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedId(emp.id || emp.employeeId);
            }}
            title="Inspect archived profile"
          >
            <HrmsIcon name="edit" size={13} /> Profile
          </button>
        </div>
      ),
    },
  ], []);

  const filterActions = (
    <div className="hrms-directory-filters" style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`hrms-filter-btn ${statusFilter === 'All' ? 'active' : ''}`}
          onClick={() => setStatusFilter('All')}
        >
          All ({counts.total})
        </button>
        {allEmployees.some(e => e.isHardwareDiscovered && !e.profileComplete) && (
          <button
            type="button"
            className={`hrms-filter-btn ${statusFilter === 'Hardware' ? 'active' : ''}`}
            onClick={() => setStatusFilter('Hardware')}
            style={{
              borderColor: '#F59E0B',
              color: statusFilter === 'Hardware' ? '#FFFFFF' : '#B45309',
              background: statusFilter === 'Hardware' ? '#D97706' : '#FEF3C7',
              fontWeight: 700,
            }}
          >
            ⚡ Hardware Joiners ({allEmployees.filter(e => e.isHardwareDiscovered && !e.profileComplete).length})
          </button>
        )}
        {LIFECYCLE_STAGES.map((stage) => (
          <button
            key={stage}
            type="button"
            className={`hrms-filter-btn ${statusFilter === stage ? 'active' : ''}`}
            onClick={() => setStatusFilter(stage)}
          >
            {stage} ({counts[stageKey(stage)]})
          </button>
        ))}
        <button
          type="button"
          className={`hrms-filter-btn ${statusFilter === 'Separated' ? 'active' : ''}`}
          onClick={() => setStatusFilter('Separated')}
          style={{
            borderColor: statusFilter === 'Separated' ? '#DC2626' : '#FECACA',
            color: statusFilter === 'Separated' ? '#FFFFFF' : '#991B1B',
            background: statusFilter === 'Separated' ? '#DC2626' : '#FEF2F2',
            fontWeight: 700,
          }}
        >
          📁 Separated Talent &amp; Archives ({counts.separated})
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
        <select
          className="hrms-input"
          style={{ fontSize: '12px', padding: '6px 10px', height: 32, minWidth: 160, direction: 'ltr', textAlign: 'left' }}
          value={deptFilter}
          onChange={e => setDeptFilter(e.target.value)}
        >
          {departments.map(d => (
            <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
          ))}
        </select>
        <button
          type="button"
          className="hrms-btn-sm btn-print"
          onClick={handleExportCSV}
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px' }}
        >
          <HrmsIcon name="download" size={13} /> Export CSV
        </button>
        <button
          type="button"
          className="hrms-btn-sm btn-primary"
          onClick={() => setIsAddModalOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', fontWeight: 700 }}
        >
          <HrmsIcon name="user" size={13} /> + Add Employee
        </button>
      </div>
    </div>
  );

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
          <strong>{counts.noticeperiod}</strong> On Notice
        </div>
        <div className="hrms-emp-summary-chip">
          <strong>{counts.relieved}</strong> Relieved
        </div>
        <div
          className="hrms-emp-summary-chip"
          onClick={() => setStatusFilter('Separated')}
          style={{ cursor: 'pointer', borderColor: statusFilter === 'Separated' ? '#DC2626' : undefined }}
          title="Filter by separated talent & archives"
        >
          <strong style={{ color: '#DC2626' }}>{counts.separated}</strong> Separated
        </div>
      </div>

      {/* Generic Data Table Component */}
      <DataTable
        columns={(statusFilter === 'Separated' ? separatedColumns : columns).filter((c) => canSeePay || c.key !== 'baseSalary')}
        data={filteredEmployees}
        searchKeys={['employeeId', 'name', 'department', 'designation', 'separationCategory']}
        searchPlaceholder={statusFilter === 'Separated' ? 'Search separated talent archive...' : 'Search name, ID, department, email...'}
        pageSize={12}
        actionSlot={filterActions}
        emptyMessage={statusFilter === 'Separated' ? 'No separated or archived employees found.' : `No employees match “${statusFilter}”.`}
      />

      {/* Full profile modal with lifecycle tracker */}
      {selectedEmployee && (
        <EmployeeProfile
          employee={selectedEmployee}
          onClose={() => setSelectedId(null)}
          onStageChange={handleStageChange}
          onUpdateEmployee={handleUpdateEmployee}
          onInitiateSeparation={(emp) => setSeparatingEmp(emp)}
          onReactivateEmployee={handleReactivateEmployee}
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

      {/* Corporate Separation Confirmation Modal */}
      {separatingEmp && (
        <EmployeeSeparationModal
          employee={separatingEmp}
          isOpen={Boolean(separatingEmp)}
          onClose={() => setSeparatingEmp(null)}
          onConfirm={handleConfirmSeparation}
        />
      )}

      {/* ── Add New Employee Modal ── */}
      {isAddModalOpen && (
        <div className="hrms-modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="hrms-modal-content hrms-modal-slim" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580, padding: 24 }}>
            <ModalHero inset={24} icon="user" title="Enroll New Employee" subtitle="Register staff directly into the Ambrits HRMS isolated database." onClose={() => setIsAddModalOpen(false)} />

            <form onSubmit={handleCreateEmployee} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>
                  Full Name *
                  <input
                    type="text"
                    required
                    className="hrms-cell-input"
                    placeholder="e.g. Farhan Siddiqui"
                    value={newEmpForm.name}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, name: e.target.value })}
                  />
                </label>
                <label>
                  Employee ID
                  <input
                    type="text"
                    className="hrms-cell-input"
                    placeholder={`e.g. AMB-${String(allEmployees.length + 1).padStart(3, '0')}`}
                    value={newEmpForm.employeeId}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, employeeId: e.target.value })}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 10 }}>
                <label>
                  Login email *
                  <input
                    type="email"
                    required
                    className="hrms-cell-input"
                    placeholder="e.g. farhan@ambrits.com"
                    value={newEmpForm.email}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, email: e.target.value })}
                  />
                </label>
                <label>
                  Personal email (offer letters &amp; HR mail go here)
                  <input
                    type="email"
                    className="hrms-cell-input"
                    data-testid="new-emp-personal-email"
                    placeholder="e.g. farhan@gmail.com"
                    value={newEmpForm.personalEmail}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, personalEmail: e.target.value })}
                  />
                </label>
                <label>
                  Phone Number
                  <input
                    type="tel"
                    className="hrms-cell-input"
                    placeholder="e.g. +91 98765 43210"
                    value={newEmpForm.phone}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, phone: e.target.value })}
                  />
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>
                  Department
                  <select
                    className="hrms-stage-select"
                    value={newEmpForm.department}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, department: e.target.value })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13 }}
                  >
                    <option value="Academic Faculty & Counseling">Academic Faculty &amp; Counseling</option>
                    <option value="Student Counseling & Admissions">Student Counseling &amp; Admissions</option>
                    <option value="Academic Faculty">Academic Faculty</option>
                    <option value="Overseas & PTE Faculty">Overseas &amp; PTE Faculty</option>
                    <option value="Campus Operations">Campus Operations</option>
                    <option value="Executive Leadership">Executive Leadership</option>
                  </select>
                </label>
                <label>
                  Designation / Role
                  <input
                    type="text"
                    className="hrms-cell-input"
                    placeholder="e.g. Faculty Trainer"
                    value={newEmpForm.designation}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, designation: e.target.value })}
                  />
                </label>
                <label>
                  Employment Type
                  <select
                    className="hrms-stage-select"
                    value={newEmpForm.employmentType}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, employmentType: e.target.value })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13 }}
                  >
                    {[...new Set([newEmpForm.employmentType, ...empTypes].filter(Boolean))].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>
                  Reporting Manager
                  <select
                    className="hrms-stage-select"
                    value={newEmpForm.manager}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, manager: e.target.value })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13 }}
                  >
                    <option value="Rashad Ahmed">Rashad Ahmed (Director)</option>
                    {allEmployees.map((e) => (
                      <option key={e.employeeId || e.id} value={e.name}>
                        {e.name} ({e.designation || e.department || 'Lead'})
                      </option>
                    ))}
                  </select>
                </label>
                {canSeePay && (
                <label>
                  Monthly Base Salary (₹)
                  <input
                    type="number"
                    min="0"
                    step="500"
                    className="hrms-cell-input"
                    placeholder="e.g. 45000"
                    value={newEmpForm.baseSalary}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, baseSalary: e.target.value })}
                  />
                </label>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>
                  Lifecycle Stage
                  <select
                    className="hrms-stage-select"
                    value={newEmpForm.status}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, status: e.target.value })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13 }}
                  >
                    <option value="Probation">Probation</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Active">Active</option>
                  </select>
                </label>
                <label>
                  Joining Date
                  <input
                    type="date"
                    className="hrms-cell-input"
                    value={newEmpForm.joiningDate}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, joiningDate: e.target.value })}
                  />
                </label>
              </div>
              {(newEmpForm.status || 'Probation') === 'Probation' && (
                <label style={{ display: 'block' }}>
                  Probation ends on (blank = company probation period). On that day they become Active by themselves.
                  <input type="date" className="hrms-cell-input" data-testid="new-emp-probation-end" min={newEmpForm.joiningDate}
                    value={newEmpForm.probationEndDate || ''} onChange={(e) => setNewEmpForm({ ...newEmpForm, probationEndDate: e.target.value })} />
                </label>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>
                  PAN Number
                  <input
                    type="text"
                    className="hrms-cell-input"
                    placeholder="e.g. ABCDE1234F"
                    maxLength={10}
                    value={newEmpForm.panNumber}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, panNumber: e.target.value.toUpperCase() })}
                  />
                </label>
                <label>
                  Date of Birth
                  <input
                    type="date"
                    className="hrms-cell-input"
                    value={newEmpForm.dateOfBirth}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, dateOfBirth: e.target.value })}
                  />
                </label>
              </div>

              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 12px', fontSize: 12.5, lineHeight: 1.4, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  data-testid="add-emp-wfh"
                  checked={newEmpForm.workFromHome}
                  onChange={(e) => setNewEmpForm({ ...newEmpForm, workFromHome: e.target.checked })}
                  style={{ marginTop: 2 }}
                />
                <span>
                  <strong>Works from home (no office, no biometric machine)</strong><br />
                  Lets them check in and out from the app without the biometric machine.
                </span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 10 }}>
                <label>
                  Login password *
                  <input
                    type="text"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="hrms-cell-input"
                    data-testid="new-emp-password"
                    value={newEmpForm.password}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, password: e.target.value })}
                  />
                  <small style={{ color: '#64748b' }}>At least 6 characters. Give it to the employee; only you can change it later (their profile &gt; Login &amp; password).</small>
                </label>
                <label>
                  Biometric machine number
                  <input
                    inputMode="numeric"
                    className="hrms-cell-input"
                    data-testid="new-emp-biometric"
                    placeholder="e.g. 12"
                    value={newEmpForm.biometricNo}
                    onChange={(e) => setNewEmpForm({ ...newEmpForm, biometricNo: e.target.value.replace(/\D/g, '') })}
                  />
                  <small style={{ color: '#64748b' }}>Their number on the fingerprint machine, so scans go to this login. Leave empty for work-from-home.</small>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                <button
                  type="button"
                  className="hrms-btn-sm btn-undo"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hrms-btn-sm btn-primary"
                  disabled={isSubmitting}
                  style={{ fontWeight: 700, padding: '7px 16px', opacity: isSubmitting ? 0.7 : 1 }}
                >
                  {isSubmitting ? 'Enrolling...' : 'Enroll Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}