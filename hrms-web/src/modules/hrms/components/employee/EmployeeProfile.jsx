import React, { useState, useEffect } from 'react';
import LifecycleTracker, { LIFECYCLE_STAGES } from './LifecycleTracker';
import HrmsIcon from '../common/HrmsIcon';
import { employeeProfileSchema } from '../../schemas/hrmsSchemas';
import { toast } from '../../../../components/Toast';
import LoginAccess from './LoginAccess';
import EmployeeSeparationModal from './EmployeeSeparationModal';
import { isOwnerAccount, separationStatusFor } from '../../services/hrmsAccountUtils';
import { probationEndOf } from '../../services/payrollRules';
import { useEmployees } from '../../context/EmployeeContext';
import { idOf, LOOP_MESSAGE, reportingOptions, reportingPatch, reportingValue, wouldCreateCycle } from '../organization/orgHierarchy';
import { useAuth } from '../../../../context/AuthContext';
import { accessFor, canOpen } from '../../config/accessControl';

const formatINR = (value) =>
  value == null || value === ''
    ? '—'
    : `₹${Number(value).toLocaleString('en-IN')}`;

const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const docBadge = (status = 'Pending') =>
  `hrms-badge hrms-status-badge badge-${status.toLowerCase()}`;

/**
 * File 11: EmployeeProfile
 * Master employee record profile modal with full editing support.
 *
 * Props:
 *   employee              = full employee object
 *   onClose               = function() — closes modal
 *   onStageChange         = function(id, updates) — lifecycle stage updates
 *   onUpdateEmployee      = function(updatedEmployee) — full employee details update (UI state)
 *   onInitiateSeparation  = function(employee) — trigger corporate separation
 *   onReactivateEmployee  = function(employee) — reactivate separated employee
 */
// The early return lives in this wrapper so the body's hooks always run in the same order (Rules of Hooks).
export default function EmployeeProfile(props) {
  return props.employee ? <EmployeeProfileBody {...props} /> : null;
}

function EmployeeProfileBody({
  employee,
  onClose,
  onStageChange,
  onUpdateEmployee,
  onInitiateSeparation,
  onReactivateEmployee,
}) {
  const d = employee;
  const { employees } = useEmployees();
  // Salary and bank details follow the Payroll switch in Settings > User access: an HR admin without Payroll never sees them.
  let login = null;
  try { login = useAuth().profile; } catch { /* rendered outside the auth provider (unit tests): full view */ }
  const canSeePay = canOpen(accessFor(login), 'payroll');
  const currentReport = reportingValue(employees, idOf(d));
  const initials = (d.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const [isEditing, setIsEditing] = useState(() => Boolean(d.isHardwareDiscovered && !d.profileComplete));
  const [isSaving, setIsSaving] = useState(false);
  const [isSeparationModalOpen, setIsSeparationModalOpen] = useState(false);
  const [flashMsg, setFlashMsg] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  const isSeparated =
    d.status === 'Separated' ||
    d.status === 'Relieved' ||
    d.status === 'Absconded' ||
    Boolean(d.separatedAt);

  const cleanField = (val) => (!val || val === '—' || val === '-' ? '' : String(val));

  const [formData, setFormData] = useState(() => ({
    name: d.name || '',
    phone: cleanField(d.phone),
    email: d.email || '',
    personalEmail: d.personalEmail || '',
    dateOfBirth: d.dateOfBirth || '',
    panNumber: d.panNumber || '',
    address: cleanField(d.address),
    emergencyName: cleanField(d.emergencyContact?.name),
    emergencyPhone: cleanField(d.emergencyContact?.phone),
    emergencyRelation: cleanField(d.emergencyContact?.relation),
    employeeId: d.employeeId || d.id || '',
    department: d.department || '',
    designation: d.designation || d.role || '',
    manager: d.manager || '',
    joiningDate: d.joiningDate || '',
    probationEndDate: d.probationEndDate || '',
    probationSalary: d.probationSalary || '',
    employmentType: d.employmentType || 'Full-Time',
    workLocation: d.workLocation || 'Main Campus — Hyderabad',
    allowWFH: Boolean(d.allowWFH),
    lateCutsHalfDay: Boolean(d.lateCutsHalfDay),
    baseSalary: d.baseSalary ?? d.salary?.baseSalary ?? 0,
    salaryStructure: d.salary?.structure || d.salary?.type || 'Monthly Fixed Base',
    cycleCutoffDay: Number(d.salaryDay || d.workSchedule?.salaryDay || d.salary?.cycleCutoffDay || d.cycleCutoffDay || 10),
    payDay: d.salary?.payDay || '10th of Month',
    bankName: d.bank?.bankName || '',
    accountHolder: d.bank?.accountHolder || d.name || '',
    accountNumber: d.bank?.accountNumber || '',
    ifsc: d.bank?.ifsc || '',
    status: d.status || 'Active',
  }));

  useEffect(() => {
    if (!isEditing && employee) {
      setFormData({
        name: employee.name || '',
        phone: cleanField(employee.phone),
        email: employee.email || '',
        personalEmail: employee.personalEmail || '',
        dateOfBirth: employee.dateOfBirth || '',
        panNumber: employee.panNumber || '',
        address: cleanField(employee.address),
        emergencyName: cleanField(employee.emergencyContact?.name),
        emergencyPhone: cleanField(employee.emergencyContact?.phone),
        emergencyRelation: cleanField(employee.emergencyContact?.relation),
        employeeId: employee.employeeId || employee.id || '',
        department: employee.department || '',
        designation: employee.designation || employee.role || '',
        manager: employee.manager || '',
        joiningDate: employee.joiningDate || '',
        probationEndDate: employee.probationEndDate || '',
        probationSalary: employee.probationSalary || '',
        employmentType: employee.employmentType || 'Full-Time',
        workLocation: employee.workLocation || 'Main Campus — Hyderabad',
        allowWFH: Boolean(employee.allowWFH),
        lateCutsHalfDay: Boolean(employee.lateCutsHalfDay),
        baseSalary: employee.baseSalary ?? employee.salary?.baseSalary ?? 0,
        salaryStructure: employee.salary?.structure || employee.salary?.type || 'Monthly Fixed Base',
        cycleCutoffDay: Number(employee.salaryDay || employee.workSchedule?.salaryDay || employee.salary?.cycleCutoffDay || employee.cycleCutoffDay || 10),
        payDay: employee.salary?.payDay || '10th of Month',
        bankName: employee.bank?.bankName || '',
        accountHolder: employee.bank?.accountHolder || employee.name || '',
        accountNumber: employee.bank?.accountNumber || '',
        ifsc: employee.bank?.ifsc || '',
        status: employee.status || 'Active',
      });
    }
  }, [employee, isEditing]);

  const handleChange = (field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleStatusChange = (newStatus) => {
    setFormData((prev) => ({ ...prev, status: newStatus }));
    if (typeof onStageChange === 'function') {
      onStageChange(d.id || d.employeeId, { status: newStatus });
    }
    if (typeof onUpdateEmployee === 'function') {
      onUpdateEmployee({ ...d, status: newStatus });
    }
    setFlashMsg(`Status updated to ${newStatus}`);
    setTimeout(() => setFlashMsg(null), 3000);
  };

  const handleConfirmSeparation = (sepData) => {
    const status = separationStatusFor(sepData.separationCategory);
    const updates = {
      status,
      separationCategory: sepData.separationCategory,
      separationDate: sepData.separationDate,
      ...(status === 'Notice Period' ? {} : { separatedAt: new Date().toISOString() }),
      rehireEligible: Boolean(sepData.rehireEligible),
      separationRemarks: sepData.remarks,
      separationHistory: [
        ...(d.separationHistory || []),
        {
          action: 'Separated',
          category: sepData.separationCategory,
          date: sepData.separationDate,
          timestamp: new Date().toISOString(),
          rehireEligible: Boolean(sepData.rehireEligible),
          remarks: sepData.remarks,
        },
      ],
    };
    if (typeof onStageChange === 'function') {
      onStageChange(d.id || d.employeeId, updates);
    }
    if (typeof onUpdateEmployee === 'function') {
      onUpdateEmployee({ ...d, ...updates }, updates);
    }
    setIsSeparationModalOpen(false);
    setFlashMsg(`Corporate separation recorded for ${d.name}.`);
    setTimeout(() => setFlashMsg(null), 3000);
  };

  const handleReactivate = () => {
    if (typeof onReactivateEmployee === 'function') {
      onReactivateEmployee(d);
    } else {
      const updates = {
        status: 'Active',
        separationCategory: null,
        separationDate: null,
        separatedAt: null,
        rehireEligible: true,
        separationRemarks: null,
        separationHistory: [
          ...(d.separationHistory || []),
          {
            action: 'Reactivated',
            date: new Date().toISOString().slice(0, 10),
            timestamp: new Date().toISOString(),
            notes: 'Restored to Active status',
          },
        ],
      };
      if (typeof onStageChange === 'function') {
        onStageChange(d.id || d.employeeId, updates);
      }
      if (typeof onUpdateEmployee === 'function') {
        onUpdateEmployee({ ...d, ...updates });
      }
    }
    setFlashMsg(`Employee ${d.name} restored to Active.`);
    setTimeout(() => setFlashMsg(null), 3000);
  };

  const handleSave = (e) => {
    e?.preventDefault?.();
    
    // Zod validation check
    const validationResult = employeeProfileSchema.safeParse(formData);
    if (!validationResult.success) {
      const fieldErrors = {};
      validationResult.error.issues.forEach((issue) => {
        const path = issue.path[0];
        if (!fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      });
      setFormErrors(fieldErrors);
      toast.error('Validation Error', validationResult.error.issues[0]?.message || 'Please check the highlighted fields.');
      return;
    }
    setFormErrors({});

    // Only a real change touches the reporting fields: saving a phone number must not overwrite a manager HR has yet to place.
    const reportingChanged = formData.reportsTo !== undefined && formData.reportsTo !== currentReport;
    if (reportingChanged && wouldCreateCycle(employees, idOf(d), formData.reportsTo)) {
      setFormErrors({ manager: LOOP_MESSAGE });
      toast.error('Reporting loop', LOOP_MESSAGE);
      return;
    }

    const updated = {
      ...d,
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      personalEmail: formData.personalEmail ? formData.personalEmail.trim() : '',
      dateOfBirth: formData.dateOfBirth,
      panNumber: formData.panNumber ? formData.panNumber.trim().toUpperCase() : '',
      address: formData.address,
      emergencyContact: {
        ...(d.emergencyContact || {}),
        name: formData.emergencyName,
        phone: formData.emergencyPhone,
        relation: formData.emergencyRelation,
      },
      designation: formData.designation, // not `role` too: the rules refuse role writes on an employee record, which failed the whole save
      department: formData.department,
      manager: formData.manager,
      ...(reportingChanged ? reportingPatch(employees, formData.reportsTo) : {}),
      joiningDate: formData.joiningDate,
      probationEndDate: formData.probationEndDate || '',
      probationSalary: Number(formData.probationSalary) > 0 ? Number(formData.probationSalary) : null,
      employmentType: formData.employmentType,
      workLocation: formData.workLocation,
      allowWFH: Boolean(formData.allowWFH),
      lateCutsHalfDay: Boolean(formData.lateCutsHalfDay),
      baseSalary: Number(formData.baseSalary) || 0,
      salaryDay: Math.max(1, Math.min(28, Number(formData.cycleCutoffDay) || 10)),
      cycleCutoffDay: Math.max(1, Math.min(28, Number(formData.cycleCutoffDay) || 10)),
      workSchedule: {
        ...(d.workSchedule || {}),
        salaryDay: Math.max(1, Math.min(28, Number(formData.cycleCutoffDay) || 10)),
      },
      salary: {
        ...(d.salary || {}),
        baseSalary: Number(formData.baseSalary) || 0,
        structure: formData.salaryStructure,
        salaryDay: Math.max(1, Math.min(28, Number(formData.cycleCutoffDay) || 10)),
        cycleCutoffDay: Math.max(1, Math.min(28, Number(formData.cycleCutoffDay) || 10)),
        payDay: formData.payDay,
      },
      bank: {
        ...(d.bank || {}),
        bankName: formData.bankName,
        accountHolder: formData.accountHolder,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifsc,
      },
      status: formData.status,
      isHardwareDiscovered: Boolean(d.isHardwareDiscovered),
      profileComplete: true,
    };

    setIsSaving(true);
    try {
      if (typeof onUpdateEmployee === 'function') {
        onUpdateEmployee(updated);
      }
      if (typeof onStageChange === 'function' && formData.status !== d.status) {
        onStageChange(d.id || d.employeeId, { status: formData.status });
      }
      setIsEditing(false);
      setFlashMsg('Employee salary and details saved to Firestore successfully.');
      setTimeout(() => setFlashMsg(null), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const currentStatus = formData.status || d.status || 'Active';
  const emergency = d.emergencyContact || {};

  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div
        className="hrms-modal-content hrms-profile-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '850px', maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
      >
        {/* ── Profile header ── */}
        <div className="hrms-profile-header" style={{ padding: '16px 20px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {d.avatar ? (
              <img className="hrms-avatar" src={d.avatar} alt={d.name} />
            ) : (
              <div className="hrms-avatar hrms-avatar-fallback">{initials}</div>
            )}
            <div>
              <h3 className="hrms-profile-name" style={{ margin: 0, fontSize: '17px' }}>
                {isEditing ? formData.name : d.name}
              </h3>
              <p className="hrms-profile-role" style={{ margin: '2px 0 0 0', fontSize: '13px' }}>
                {isEditing ? formData.designation : (d.designation || d.role)}
                <span className="hrms-profile-id"> • {d.employeeId}</span>
              </p>
            </div>
          </div>

          <div className="hrms-profile-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
            {/* Status Dropdown Switcher (Active / Not Active / Stages) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.8)' }}>Status:</span>
              <select
                className="hrms-stage-select"
                value={currentStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{
                  direction: 'ltr',
                  textAlign: 'left',
                  fontWeight: 800,
                  fontSize: '12px',
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  background: currentStatus === 'Active' ? '#DCFCE7' : currentStatus === 'Probation' ? '#FEF3C7' : '#f3f4f6',
                  color: currentStatus === 'Active' ? '#166534' : currentStatus === 'Probation' ? '#92400E' : '#374151',
                  cursor: 'pointer',
                }}
                title="Change lifecycle status"
              >
                {LIFECYCLE_STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {/* Initiate Separation / Reactivate Button */}
            {!isSeparated ? (
              <button
                type="button"
                className="hrms-btn-sm"
                onClick={() => {
                  if (typeof onInitiateSeparation === 'function') {
                    onInitiateSeparation(d);
                  } else {
                    setIsSeparationModalOpen(true);
                  }
                }}
                style={{
                  background: '#FEF2F2',
                  color: '#DC2626',
                  border: '1px solid #FECACA',
                  fontWeight: 600,
                  padding: '6px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  direction: 'ltr',
                  textAlign: 'left',
                }}
                title="Initiate Corporate Separation"
              >
                🚪 Initiate Separation
              </button>
            ) : (
              <button
                type="button"
                className="hrms-btn-sm"
                onClick={handleReactivate}
                style={{
                  background: '#F0FDF4',
                  color: '#166534',
                  border: '1px solid #BBF7D0',
                  fontWeight: 700,
                  padding: '6px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  direction: 'ltr',
                  textAlign: 'left',
                }}
                title="Restore employee back to Active status"
              >
                ↩️ Reactivate Employee
              </button>
            )}

            {/* Edit / Save Actions */}
            {!isEditing ? (
              <button
                type="button"
                className="hrms-btn-sm btn-print"
                onClick={() => setIsEditing(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px' }}
              >
                <HrmsIcon name="edit" size={13} /> Edit Details
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  type="button"
                  className="hrms-btn-sm btn-pay"
                  onClick={handleSave}
                  disabled={isSaving}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', opacity: isSaving ? 0.7 : 1, cursor: isSaving ? 'not-allowed' : 'pointer' }}
                >
                  <HrmsIcon name="shieldCheck" size={13} /> {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="hrms-btn-sm btn-undo"
                  onClick={() => setIsEditing(false)}
                  style={{ padding: '6px 10px' }}
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              className="hrms-profile-close"
              onClick={onClose}
              aria-label="Close profile"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Prominent Separation Status Banner ── */}
        {isSeparated && (
          <div
            style={{
              background: '#FEF2F2',
              color: '#991B1B',
              padding: '12px 20px',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              borderBottom: '2px solid #FECACA',
              direction: 'ltr',
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <span style={{ fontSize: '20px', lineHeight: 1 }}>🛑</span>
              <div style={{ direction: 'ltr', textAlign: 'left' }}>
                <div style={{ fontWeight: 800, fontSize: '14px', color: '#991B1B', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span>Separated Talent Archive</span>
                  <span
                    className="hrms-badge"
                    style={{
                      background: '#FFFFFF',
                      color: '#991B1B',
                      border: '1px solid #FECACA',
                      fontWeight: 700,
                      fontSize: '11px',
                    }}
                  >
                    {d.separationCategory || d.status || 'Separated'}
                  </span>
                  <span
                    className="hrms-badge"
                    style={{
                      background: d.rehireEligible !== false ? '#DCFCE7' : '#FEE2E2',
                      color: d.rehireEligible !== false ? '#166534' : '#991B1B',
                      border: `1px solid ${d.rehireEligible !== false ? '#BBF7D0' : '#FECACA'}`,
                      fontWeight: 700,
                      fontSize: '11px',
                    }}
                  >
                    {d.rehireEligible !== false ? '✅ Eligible for Rehire' : '🚫 Flagged / Ineligible'}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#7F1D1D', marginTop: 4 }}>
                  <strong>Effective Date:</strong> {formatDate(d.separationDate || d.separatedAt || d.relievedDate || d.resignedDate)}
                  {(d.separationRemarks || d.remarks || d.exitRemarks) && (
                    <span style={{ marginLeft: 10 }}>
                      <strong>Remarks:</strong> {d.separationRemarks || d.remarks || d.exitRemarks}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="hrms-btn-sm"
              onClick={handleReactivate}
              style={{
                background: '#FFFFFF',
                color: '#166534',
                border: '1px solid #BBF7D0',
                fontWeight: 800,
                padding: '6px 14px',
                borderRadius: '6px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                direction: 'ltr',
                textAlign: 'left',
              }}
            >
              ↩️ Reactivate Employee
            </button>
          </div>
        )}

        {/* ── Edit Notice / Flash confirmation ── */}
        {flashMsg && (
          <div style={{ background: '#DCFCE7', color: '#166534', padding: '8px 20px', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid #BBF7D0' }}>
            <HrmsIcon name="shieldCheck" size={14} />
            <span>{flashMsg}</span>
          </div>
        )}
        {isEditing && !flashMsg && (
          <div style={{ background: '#eaf1fa', color: '#083a7d', padding: '8px 20px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid #c5d8ee' }}>
            <HrmsIcon name="lightbulb" size={14} />
            <span><strong>Edit Mode:</strong> Changes are saved to HRMS overlay. Original employee records remain protected.</span>
          </div>
        )}
        {d.isHardwareDiscovered && !d.profileComplete && (
          <div style={{ background: '#FEF3C7', color: '#92400E', padding: '10px 20px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #FDE68A' }}>
            <span style={{ fontSize: '16px' }}>⚡</span>
            <span><strong>Hikvision Hardware Biometric Enrolled:</strong> Name was automatically captured from biometric terminal. Please review and complete contact, department, designation, and salary details, then click <strong>Save Changes</strong>.</span>
          </div>
        )}

        <div className="hrms-profile-body" style={{ overflowY: 'auto', flex: 1, padding: '20px' }}>
          {/* ── Lifecycle ── */}
          <div className="hrms-profile-lifecycle">
            <h4>Employee Lifecycle</h4>
            <LifecycleTracker
              employee={{ ...d, status: currentStatus }}
              onStageChange={(id, updates) => {
                if (updates.status) handleStatusChange(updates.status);
              }}
            />
          </div>

          {/* ── Personal & Contact ── */}
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="user" size={15} /> Personal &amp; Contact</h4>
            <div className="hrms-profile-grid">
              {isEditing ? (
                <>
                  <EditableField icon="user" label="Full Name" value={formData.name} error={formErrors.name} onChange={(v) => handleChange('name', v)} />
                  <EditableField icon="calendar" label="Date of Birth" type="date" value={formData.dateOfBirth} error={formErrors.dateOfBirth} onChange={(v) => handleChange('dateOfBirth', v)} />
                  <EditableField icon="idCard" label="PAN Number" value={formData.panNumber} error={formErrors.panNumber} onChange={(v) => handleChange('panNumber', v.toUpperCase())} />
                  <EditableField icon="phone" label="Phone" value={formData.phone} error={formErrors.phone} onChange={(v) => handleChange('phone', v)} />
                  <Field icon="mail" label="Login email (change it under Login & password)" value={d.email} />
                  <EditableField icon="mail" label="Personal email (offer letters & HR mail go here)" type="email" value={formData.personalEmail} error={formErrors.personalEmail} onChange={(v) => handleChange('personalEmail', v)} />
                  <EditableField icon="mapPin" label="Address" value={formData.address} full error={formErrors.address} onChange={(v) => handleChange('address', v)} />
                  <EditableField icon="user" label="Emergency Contact Name" value={formData.emergencyName} error={formErrors.emergencyName} onChange={(v) => handleChange('emergencyName', v)} />
                  <EditableField icon="phone" label="Emergency Contact Phone" value={formData.emergencyPhone} error={formErrors.emergencyPhone} onChange={(v) => handleChange('emergencyPhone', v)} />
                  <EditableField icon="users" label="Emergency Relation" value={formData.emergencyRelation} error={formErrors.emergencyRelation} onChange={(v) => handleChange('emergencyRelation', v)} />
                </>
              ) : (
                <>
                  <Field icon="calendar" label="Date of Birth" value={formatDate(d.dateOfBirth)} />
                  <Field icon="idCard" label="PAN Number" value={d.panNumber || '—'} />
                  <Field icon="phone" label="Phone" value={d.phone} />
                  <Field icon="mail" label="Login email" value={d.email} />
                  <Field icon="mail" label="Personal email (offer letters & HR mail go here)" value={d.personalEmail || '— not set (add it so letters reach them) —'} />
                  <Field icon="mapPin" label="Address" value={d.address} full />
                  <Field
                    icon="phone"
                    label="Emergency Contact"
                    value={
                      emergency.name
                        ? `${emergency.name} (${emergency.relation || '—'}) — ${emergency.phone || '—'}`
                        : '—'
                    }
                    full
                  />
                </>
              )}
            </div>
          </section>

          <LoginAccess
            employee={d}
            onLoginEmailChanged={(email) => { setFormData((f) => ({ ...f, email })); onUpdateEmployee?.({ ...d, email }); }}
          />

          {/* ── Job & Organization ── */}
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="building" size={15} /> Job &amp; Organization</h4>
            <div className="hrms-profile-grid">
              {isEditing ? (
                <>
                  <Field icon="idCard" label="Employee ID" value={d.employeeId} />
                  <EditableField icon="building" label="Department" value={formData.department} error={formErrors.department} onChange={(v) => handleChange('department', v)} />
                  <EditableField icon="briefcase" label="Designation" value={formData.designation} error={formErrors.designation} onChange={(v) => handleChange('designation', v)} />
                  {!isOwnerAccount(d) && (
                    <EditableField
                      icon="user"
                      label="Reporting Manager"
                      value={formData.reportsTo ?? currentReport}
                      options={reportingOptions(employees, idOf(d))}
                      error={formErrors.manager}
                      onChange={(v) => handleChange('reportsTo', v)}
                    />
                  )}
                  <EditableField icon="calendar" label="Joining Date" type="date" value={formData.joiningDate} error={formErrors.joiningDate} onChange={(v) => handleChange('joiningDate', v)} />
                  <EditableField icon="calendar" label="Probation Ends (blank = company default)" type="date" value={formData.probationEndDate} onChange={(v) => handleChange('probationEndDate', v)} />
                  <EditableField icon="banknote" label="Probation Salary / month (blank = same as base)" type="number" value={formData.probationSalary} onChange={(v) => handleChange('probationSalary', v)} />
                  <EditableField
                    icon="fileText"
                    label="Employment Type"
                    value={formData.employmentType}
                    options={['Full-Time', 'Part-Time', 'Contract', 'Visiting Faculty', 'Intern']}
                    error={formErrors.employmentType}
                    onChange={(v) => handleChange('employmentType', v)}
                  />
                  <EditableField icon="mapPin" label="Work Location" value={formData.workLocation} error={formErrors.workLocation} onChange={(v) => handleChange('workLocation', v)} />
                  <EditableField
                    icon="shieldCheck"
                    label="WFH Permission"
                    value={formData.allowWFH ? 'Granted' : 'Revoked'}
                    options={[{ label: 'Granted', value: 'true' }, { label: 'Revoked', value: 'false' }]}
                    error={formErrors.allowWFH}
                    onChange={(v) => handleChange('allowWFH', v === 'true')}
                  />
                  <EditableField
                    icon="clock"
                    label="Late Deducts Half-Day"
                    value={formData.lateCutsHalfDay ? 'On' : 'Off'}
                    options={[{ label: 'On', value: 'true' }, { label: 'Off', value: 'false' }]}
                    error={formErrors.lateCutsHalfDay}
                    onChange={(v) => handleChange('lateCutsHalfDay', v === 'true')}
                  />
                </>
              ) : (
                <>
                  <Field icon="idCard" label="Employee ID" value={d.employeeId} />
                  <Field icon="building" label="Department" value={d.department} />
                  <Field icon="briefcase" label="Designation" value={d.designation || d.role} />
                  <Field icon="user" label="Manager" value={d.manager} />
                  <Field icon="calendar" label="Joining Date" value={formatDate(d.joiningDate)} />
                  {d.employeeId && <a data-testid="profile-payslips" href={`/hrms/payroll/payslip?emp=${encodeURIComponent(d.employeeId)}`} style={{ fontSize: 13, fontWeight: 700, color: '#0a4ca3' }}>Payslips (all months)</a>}
                  <Field icon="calendar" label="Probation Ends" value={d.probationEndDate ? formatDate(d.probationEndDate) : 'Company default'} />
                  {Number(d.probationSalary) > 0 && <Field icon="banknote" label="Probation Salary" value={`Rs ${Number(d.probationSalary).toLocaleString('en-IN')} until ${formatDate(probationEndOf(d))}, then Rs ${Number(d.baseSalary || d.salary?.baseSalary || 0).toLocaleString('en-IN')}`} />}
                  <Field icon="fileText" label="Employment Type" value={d.employmentType} />
                  <Field icon="mapPin" label="Work Location" value={d.workLocation} />
                  <Field icon="shieldCheck" label="WFH Permission" value={d.allowWFH ? 'Granted' : 'Revoked'} />
                  <Field icon="clock" label="Late Deducts Half-Day" value={d.lateCutsHalfDay ? 'On' : 'Off'} />
                </>
              )}
            </div>
          </section>

          {/* ── Salary & Bank ── */}
          {canSeePay && (
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="wallet" size={15} /> Salary &amp; Bank</h4>
            <div className="hrms-salary-box">
              <span>Monthly Base Salary</span>
              <strong>
                {formatINR(isEditing ? formData.baseSalary : (d.baseSalary ?? d.salary?.baseSalary))}
              </strong>
            </div>
            <div className="hrms-profile-grid">
              {isEditing ? (
                <>
                  <EditableField icon="wallet" label="Monthly Base Salary (₹)" type="number" value={formData.baseSalary} error={formErrors.baseSalary} onChange={(v) => handleChange('baseSalary', v)} />
                  <EditableField icon="fileText" label="Pay Structure" value={formData.salaryStructure} error={formErrors.salaryStructure} onChange={(v) => handleChange('salaryStructure', v)} />
                  <EditableField icon="calendar" label="Salary Credit Day" value={formData.payDay} error={formErrors.payDay} onChange={(v) => handleChange('payDay', v)} />
                  <EditableField icon="calendar" label="Salary Cycle Anchor Day (1–28)" type="number" value={formData.cycleCutoffDay} error={formErrors.cycleCutoffDay} onChange={(v) => handleChange('cycleCutoffDay', v)} />
                  <EditableField icon="building" label="Bank Name" value={formData.bankName} error={formErrors.bankName} onChange={(v) => handleChange('bankName', v)} />
                  <EditableField icon="user" label="Account Holder" value={formData.accountHolder} error={formErrors.accountHolder} onChange={(v) => handleChange('accountHolder', v)} />
                  <EditableField icon="creditCard" label="Account Number" value={formData.accountNumber} error={formErrors.accountNumber} onChange={(v) => handleChange('accountNumber', v)} />
                  <EditableField icon="fileText" label="IFSC / Branch Code" value={formData.ifsc} error={formErrors.ifsc} onChange={(v) => handleChange('ifsc', v)} />
                </>
              ) : (
                <>
                  <Field icon="wallet" label="Pay Structure" value={d.salary?.structure || d.salary?.type || 'Monthly Fixed Base'} />
                  <Field icon="trendUp" label="Last Increment" value={d.salary?.lastIncrement} />
                  <Field icon="calendar" label="Salary Credit Day" value={d.salary?.payDay || '10th of Month'} />
                  <Field
                    icon="calendar"
                    label="Salary Cycle (30 Days)"
                    value={(() => {
                      const day = Number(d.salaryDay || d.workSchedule?.salaryDay || d.salary?.cycleCutoffDay || d.cycleCutoffDay || 10);
                      const endDay = day - 1 === 0 ? 30 : day - 1;
                      return `Day ${day} Anchor (${day}th to ${endDay}th)`;
                    })()}
                  />
                  <Field icon="building" label="Bank Name" value={d.bank?.bankName} />
                  <Field icon="user" label="Account Holder" value={d.bank?.accountHolder} />
                  <Field icon="creditCard" label="Account Number" value={d.bank?.accountNumber} />
                  <Field icon="fileText" label="IFSC / Branch Code" value={d.bank?.ifsc} />
                </>
              )}
            </div>
          </section>
          )}

          {/* ── Documents ── */}
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="folder" size={15} /> Documents</h4>
            {d.documents && d.documents.length > 0 ? (
              <div className="hrms-doc-list">
                {d.documents.map((doc) => (
                  <div key={doc.name} className="hrms-doc-row">
                    <span>{doc.name}</span>
                    <span className={docBadge(doc.status)}>{doc.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="hrms-doc-empty">No documents on file.</p>
            )}
          </section>
        </div>

        {/* Corporate Separation Confirmation Modal */}
        {isSeparationModalOpen && (
          <EmployeeSeparationModal
            employee={d}
            isOpen={isSeparationModalOpen}
            onClose={() => setIsSeparationModalOpen(false)}
            onConfirm={handleConfirmSeparation}
          />
        )}
      </div>
    </div>
  );
}

function Field({ icon, label, value, full }) {
  return (
    <div className={`hrms-profile-field ${full ? 'full' : ''}`} style={{ direction: 'ltr', textAlign: 'left' }}>
      <span className="hrms-profile-label">
        {icon && <HrmsIcon name={icon} size={12} />}
        {label}
      </span>
      <span className="hrms-profile-value">{value || '—'}</span>
    </div>
  );
}

function EditableField({ icon, label, value, onChange, type = 'text', full, options = null, error = null }) {
  return (
    <div className={`hrms-profile-field ${full ? 'full' : ''}`} style={{ direction: 'ltr', textAlign: 'left' }}>
      <span className="hrms-profile-label">
        {icon && <HrmsIcon name={icon} size={12} />}
        {label}
      </span>
      {options ? (
        <select
          className="hrms-stage-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            direction: 'ltr',
            textAlign: 'left',
            width: '100%',
            marginTop: '4px',
            fontSize: '13px',
            padding: '6px 8px',
            border: error ? '1px solid #dc2626' : '1px solid #d1d5db',
          }}
        >
          {options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const lbl = typeof opt === 'object' ? opt.label : opt;
            return <option key={val} value={val} disabled={opt.disabled}>{lbl}</option>;
          })}
        </select>
      ) : (
        <input
          type={type}
          className="hrms-cell-input"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          style={{
            direction: 'ltr',
            textAlign: 'left',
            width: '100%',
            marginTop: '4px',
            fontSize: '13px',
            background: '#FFFFFF',
            border: error ? '1px solid #dc2626' : '1px solid #d1d5db',
            borderRadius: '6px',
            padding: '6px 10px',
            outline: 'none',
          }}
        />
      )}
      {error && (
        <span style={{ display: 'block', color: '#dc2626', fontSize: '11px', marginTop: '3px', fontWeight: 600, direction: 'ltr', textAlign: 'left' }}>
          ⚠️ {error}
        </span>
      )}
    </div>
  );
}
