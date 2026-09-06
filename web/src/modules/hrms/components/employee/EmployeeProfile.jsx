import React from 'react';
import LifecycleTracker from './LifecycleTracker';
import HrmsIcon from '../common/HrmsIcon';

const formatINR = (value) =>
  value == null || value === ''
    ? '—'
    : `₹${Number(value).toLocaleString('en-IN')}`;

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

const docBadge = (status = 'Pending') =>
  `hrms-badge hrms-status-badge badge-${status.toLowerCase()}`;

/**
 * File 11: EmployeeProfile
 * Full employee profile modal — the "master record" of the central database:
 * personal & contact, job & organization, salary & bank, documents, and the
 * lifecycle stepper (File 12).
 *
 * Props:
 *   employee      = full employee object (see mockData.js)
 *   onClose       = function() — closes the modal
 *   onStageChange = function(employeeId, updates) — forwarded to LifecycleTracker
 */
export default function EmployeeProfile({ employee, onClose, onStageChange }) {
  if (!employee) {
    return null;
  }

  const d = employee;
  const initials = (d.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const emergency = d.emergencyContact || {};

  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div
        className="hrms-modal-content hrms-profile-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Profile header ── */}
        <div className="hrms-profile-header">
          {d.avatar ? (
            <img className="hrms-avatar" src={d.avatar} alt={d.name} />
          ) : (
            <div className="hrms-avatar hrms-avatar-fallback">{initials}</div>
          )}
          <div>
            <h3 className="hrms-profile-name">{d.name}</h3>
            <p className="hrms-profile-role">
              {d.designation || d.role}
              <span className="hrms-profile-id"> • {d.employeeId}</span>
            </p>
          </div>
          <span
            className={`hrms-badge ${
              d.status === 'Notice Period'
                ? 'badge-notice'
                : d.status === 'Resigned' || d.status === 'Relieved'
                  ? 'badge-relieved'
                  : 'badge-paid'
            }`}
          >
            {d.status}
          </span>
          <button
            type="button"
            className="hrms-profile-close"
            onClick={onClose}
            aria-label="Close profile"
          >
            ✕
          </button>
        </div>

        <div className="hrms-profile-body">
          {/* ── Lifecycle ── */}
          <div className="hrms-profile-lifecycle">
            <h4>Employee Lifecycle</h4>
            <LifecycleTracker employee={d} onStageChange={onStageChange} />
          </div>

          {/* ── Personal & Contact ── */}
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="user" size={15} /> Personal &amp; Contact</h4>
            <div className="hrms-profile-grid">
              <Field icon="calendar" label="Date of Birth" value={formatDate(d.dateOfBirth)} />
              <Field icon="phone" label="Phone" value={d.phone} />
              <Field icon="mail" label="Email" value={d.email} />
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
            </div>
          </section>

          {/* ── Job & Organization ── */}
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="building" size={15} /> Job &amp; Organization</h4>
            <div className="hrms-profile-grid">
              <Field icon="idCard" label="Employee ID" value={d.employeeId} />
              <Field icon="building" label="Department" value={d.department} />
              <Field icon="briefcase" label="Designation" value={d.designation || d.role} />
              <Field icon="user" label="Manager" value={d.manager} />
              <Field icon="calendar" label="Joining Date" value={formatDate(d.joiningDate)} />
              <Field icon="fileText" label="Employment Type" value={d.employmentType} />
              <Field icon="mapPin" label="Work Location" value={d.workLocation} />
              {d.probationEndDate && (
                <Field
                  icon="calendar"
                  label="Probation Ends"
                  value={formatDate(d.probationEndDate)}
                />
              )}
              {d.exitReason && (
                <Field icon="logout" label="Exit Reason" value={d.exitReason} />
              )}
            </div>
          </section>

          {/* ── Salary & Bank ── */}
          <section className="hrms-profile-card">
            <h4><HrmsIcon name="wallet" size={15} /> Salary &amp; Bank</h4>
            <div className="hrms-salary-box">
              <span>Monthly Base Salary</span>
              <strong>
                {formatINR(d.baseSalary ?? d.salary?.baseSalary)}
              </strong>
            </div>
            <div className="hrms-profile-grid">
              <Field
                icon="wallet"
                label="Pay Structure"
                value={d.salary?.structure || d.salary?.type}
              />
              <Field icon="trendUp" label="Last Increment" value={d.salary?.lastIncrement} />
              <Field icon="calendar" label="Salary Credit" value={d.salary?.payDay} />
              <Field icon="building" label="Bank Name" value={d.bank?.bankName} />
              <Field icon="user" label="Account Holder" value={d.bank?.accountHolder} />
              <Field icon="creditCard" label="Account Number" value={d.bank?.accountNumber} />
              <Field icon="fileText" label="IFSC / Branch Code" value={d.bank?.ifsc} />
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