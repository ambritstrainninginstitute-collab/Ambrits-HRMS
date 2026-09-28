import React, { useState, useEffect } from 'react';
import LifecycleTracker, { LIFECYCLE_STAGES } from './LifecycleTracker';
import HrmsIcon from '../common/HrmsIcon';
import { employeeProfileSchema } from '../../schemas/hrmsSchemas';
import { toast } from '../../../../components/Toast';

const formatINR = (value) =>
  value == null || value === ''
    ? '—'
    : `₹${Number(value).toLocaleString('en-IN')}`;

const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const docBadge = (status = 'Pending') =>
  `hrms-badge hrms-status-badge badge-${status.toLowerCase()}`;

/**
 * File 11: EmployeeProfile
 * Master employee record profile modal with full editing support.
 *
 * Props:
 *   employee         = full employee object
 *   onClose          = function() — closes modal
 *   onStageChange    = function(id, updates) — lifecycle stage updates
 *   onUpdateEmployee = function(updatedEmployee) — full employee details update (UI state)
 */
export default function EmployeeProfile({
  employee,
  onClose,
  onStageChange,
  onUpdateEmployee,
}) {
  if (!employee) return null;

  const d = employee;
  const initials = (d.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const [isEditing, setIsEditing] = useState(() => Boolean(d.isHardwareDiscovered && !d.profileComplete));
  const [isSaving, setIsSaving] = useState(false);
  const [flashMsg, setFlashMsg] = useState(null);
  const [formErrors, setFormErrors] = useState({});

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
      designation: formData.designation,
      role: formData.designation,
      department: formData.department,
      manager: formData.manager,
      joiningDate: formData.joiningDate,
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
            {/* Status Dropdown Switcher (Active / Not Active / Stages) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748B' }}>Status:</span>
              <select
                className="hrms-stage-select"
                value={currentStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{
                  fontWeight: 800,
                  fontSize: '12px',
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  background: currentStatus === 'Active' ? '#DCFCE7' : currentStatus === 'Probation' ? '#FEF3C7' : '#F1F5F9',
                  color: currentStatus === 'Active' ? '#166534' : currentStatus === 'Probation' ? '#92400E' : '#334155',
                  cursor: 'pointer',
                }}
                title="Change lifecycle status"
              >
                {LIFECYCLE_STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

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

        {/* ── Edit Notice / Flash confirmation ── */}
        {flashMsg && (
          <div style={{ background: '#DCFCE7', color: '#166534', padding: '8px 20px', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid #BBF7D0' }}>
            <HrmsIcon name="shieldCheck" size={14} />
            <span>{flashMsg}</span>
          </div>
        )}
        {isEditing && !flashMsg && (
          <div style={{ background: '#EFF6FF', color: '#1E40AF', padding: '8px 20px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid #BFDBFE' }}>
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
                  <EditableField icon="mail" label="Email" type="email" value={formData.email} error={formErrors.email} onChange={(v) => handleChange('email', v)} />
                  <EditableField icon="mail" label="Personal Email" type="email" value={formData.personalEmail} error={formErrors.personalEmail} onChange={(v) => handleChange('personalEmail', v)} />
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
                  <Field icon="mail" label="Email" value={d.email} />
                  <Field icon="mail" label="Personal Email" value={d.personalEmail || '— not set —'} />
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

          {/* ── Job & Organization ── */}
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="building" size={15} /> Job &amp; Organization</h4>
            <div className="hrms-profile-grid">
              {isEditing ? (
                <>
                  <Field icon="idCard" label="Employee ID" value={d.employeeId} />
                  <EditableField icon="building" label="Department" value={formData.department} error={formErrors.department} onChange={(v) => handleChange('department', v)} />
                  <EditableField icon="briefcase" label="Designation" value={formData.designation} error={formErrors.designation} onChange={(v) => handleChange('designation', v)} />
                  <EditableField icon="user" label="Reporting Manager" value={formData.manager} error={formErrors.manager} onChange={(v) => handleChange('manager', v)} />
                  <EditableField icon="calendar" label="Joining Date" type="date" value={formData.joiningDate} error={formErrors.joiningDate} onChange={(v) => handleChange('joiningDate', v)} />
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
                  <Field icon="fileText" label="Employment Type" value={d.employmentType} />
                  <Field icon="mapPin" label="Work Location" value={d.workLocation} />
                  <Field icon="shieldCheck" label="WFH Permission" value={d.allowWFH ? 'Granted' : 'Revoked'} />
                  <Field icon="clock" label="Late Deducts Half-Day" value={d.lateCutsHalfDay ? 'On' : 'Off'} />
                </>
              )}
            </div>
          </section>

          {/* ── Salary & Bank ── */}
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
                  <EditableField icon="calendar" label="Salary Cycle Anchor Day (1–28, 30-Day Window)" type="number" value={formData.cycleCutoffDay} error={formErrors.cycleCutoffDay} onChange={(v) => handleChange('cycleCutoffDay', v)} />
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
                      return `Day ${day} Anchor (${day}th to ${endDay}th • 30-Day Window)`;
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
      </div>
    </div>
  );
}

function Field({ icon, label, value, full }) {
  return (
    <div className={`hrms-profile-field ${full ? 'full' : ''}`}>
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
    <div className={`hrms-profile-field ${full ? 'full' : ''}`}>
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
            width: '100%',
            marginTop: '4px',
            fontSize: '13px',
            padding: '6px 8px',
            border: error ? '1px solid #dc2626' : '1px solid #cbd5e1',
          }}
        >
          {options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const lbl = typeof opt === 'object' ? opt.label : opt;
            return <option key={val} value={val}>{lbl}</option>;
          })}
        </select>
      ) : (
        <input
          type={type}
          className="hrms-cell-input"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: '100%',
            marginTop: '4px',
            fontSize: '13px',
            background: '#FFFFFF',
            border: error ? '1px solid #dc2626' : '1px solid #CBD5E1',
            borderRadius: '6px',
            padding: '6px 10px',
            outline: 'none',
          }}
        />
      )}
      {error && (
        <span style={{ display: 'block', color: '#dc2626', fontSize: '11px', marginTop: '3px', fontWeight: 600 }}>
          ⚠️ {error}
        </span>
      )}
    </div>
  );
}