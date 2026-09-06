import React, { useMemo, useState } from 'react';
import {
  initialShifts,
  initialBiometricDevices,
  initialAttendanceRegister,
  initialCorrections,
} from '../../mockData';
import HrmsIcon from '../common/HrmsIcon';
import EmployeeAttendanceModal from './EmployeeAttendanceModal';

/* ── helpers ─────────────────────────────────────────────────── */

const toMinutes = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return null;
  const parts = hhmm.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
};

const fmt12h = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return '—';
  const parts = hhmm.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return '—';
  const h = parts[0];
  const m = parts[1];
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
};

// Net worked minutes = out − in − break.
const workedMinutes = (row) => {
  const inM = toMinutes(row.inTime);
  const outM = toMinutes(row.outTime);
  if (inM == null || outM == null) return null;
  return Math.max(0, outM - inM - (row.breakMinutes || 0));
};

const fmtHours = (minutes) => {
  if (minutes == null) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
};

const shiftOf = (name) => initialShifts.find((s) => s.name === name) || initialShifts[0];

// Derive exception flags against the employee's shift window.
const deriveFlags = (row) => {
  const shift = shiftOf(row.shift);
  const flags = [];
  const inM = toMinutes(row.inTime);
  const outM = toMinutes(row.outTime);

  if (row.status === 'On Leave') return flags;

  if (inM == null && outM == null && row.status !== 'Absent') {
    flags.push('Missing Punch');
  }
  if (inM != null && inM > toMinutes(shift.start) + shift.graceMinutes) {
    flags.push('Late Arrival');
  }
  if (outM != null && outM < toMinutes(shift.end) - shift.graceMinutes) {
    flags.push('Early Departure');
  }
  return flags;
};

const STATUS_TONE = {
  Present: 'att-st-present',
  Late: 'att-st-late',
  'On Leave': 'att-st-leave',
  Absent: 'att-st-absent',
  'Half Day': 'att-st-half',
};

const SECTION_TABS = [
  { id: 'register', label: "Today's Register", icon: 'clock' },
  { id: 'corrections', label: 'Attendance Corrections', icon: 'clipboard' },
  { id: 'devices', label: 'Biometric Devices', icon: 'fingerPrint' },
  { id: 'shifts', label: 'Shifts & Rules', icon: 'calendar' },
];

/**
 * AttendanceManagement — Attendance & Time Management module.
 * Tracks working hours & attendance: check-in / check-out, status,
 * late arrivals, early departures, missing punches, working hours,
 * overtime, corrections (regularization), biometric devices and
 * web/mobile punch sources.
 */
export default function AttendanceManagement({
  register = initialAttendanceRegister,
  setRegister,
  registerDate,
  employees = [],
}) {
  const [section, setSection] = useState('register');
  // Local fallback state when the portal doesn't lift the register (e.g. demo gallery).
  const [localRegister, setLocalRegister] = useState(initialAttendanceRegister);
  const rows = setRegister ? register : localRegister;
  const setRows = setRegister || setLocalRegister;
  const [corrections, setCorrections] = useState(initialCorrections);
  const [selectedEmpForModal, setSelectedEmpForModal] = useState(null);

  const handleOpenHistory = (row) => {
    const matchedEmp = employees.find(
      (e) =>
        e.id === row.id ||
        e.id === row.employeeId ||
        e.employeeId === row.employeeId ||
        (row.name && e.name?.toLowerCase().trim() === row.name.toLowerCase().trim()),
    ) || {
      id: row.id || row.employeeId,
      employeeId: row.employeeId || row.id,
      name: row.name,
      role: row.role || 'Faculty Member',
      department: row.department || 'Academic Faculty',
    };
    setSelectedEmpForModal(matchedEmp);
  };

  // The register now spans multiple days; the header calendar picks the day.
  const dayRows = useMemo(
    () => (registerDate ? rows.filter((r) => r.date === registerDate) : rows),
    [rows, registerDate],
  );

  /* ── live edits to the punch register (check-in / check-out) ── */
  const handlePunchEdit = (id, field, value) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value || null } : row)),
    );
  };

  /* ── corrections queue decisions ── */
  const decideCorrection = (id, decision) => {
    setCorrections((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: decision, decidedBy: decision === 'Pending' ? null : 'HR Admin' }
          : c,
      ),
    );
  };

  /* ── KPIs (computed from the selected day's rows) ── */
  const kpis = useMemo(() => {
    const active = dayRows.filter((r) => r.status !== 'Absent');
    const present = dayRows.filter((r) => r.status === 'Present').length;
    const late = dayRows.filter((r) => r.status === 'Late' || deriveFlags(r).includes('Late Arrival')).length;
    const onLeave = dayRows.filter((r) => r.status === 'On Leave').length;
    const missingPunches = dayRows.filter((r) => deriveFlags(r).includes('Missing Punch')).length;
    const overtimeTotal = dayRows.reduce((sum, r) => sum + (r.overtimeMinutes || 0), 0);
    const worked = dayRows.map(workedMinutes).filter((m) => m != null);
    const avgWorked = worked.length
      ? Math.round(worked.reduce((a, b) => a + b, 0) / worked.length)
      : null;
    const pendingCorrections = corrections.filter((c) => c.status === 'Pending').length;
    const devicesOnline = initialBiometricDevices.filter((d) => d.status === 'Online').length;

    return {
      strength: `${present + late}/${dayRows.length}`,
      present,
      late,
      onLeave,
      missingPunches,
      overtimeTotal,
      avgWorked,
      pendingCorrections,
      devicesOnline,
      totalDevices: initialBiometricDevices.length,
    };
  }, [dayRows, corrections]);

  const devicesOnline = kpis.devicesOnline === kpis.totalDevices;

  return (
    <div className="att-page">
      {/* ── KPI strip ── */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Today's Strength</span>
          <span className="hrms-kpi-val">{kpis.strength}</span>
          <span className="hrms-kpi-sub">{kpis.present} present · {kpis.late} late</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">On Leave / Absent</span>
          <span className="hrms-kpi-val">{kpis.onLeave}</span>
          <span className="hrms-kpi-sub">Excused absences today</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Exceptions</span>
          <span className="hrms-kpi-val">{kpis.missingPunches + kpis.pendingCorrections}</span>
          <span className="hrms-kpi-sub">{kpis.missingPunches} missing punches · {kpis.pendingCorrections} corrections pending</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Avg Working Hours</span>
          <span className="hrms-kpi-val">{fmtHours(kpis.avgWorked)}</span>
          <span className="hrms-kpi-sub">{fmtHours(kpis.overtimeTotal)} overtime logged</span>
        </div>
      </div>

      {/* ── Biometric integration banner (mirrors the emergency card idiom) ── */}
      <div className={`hrms-emergency-card ${!devicesOnline ? 'warning-active' : ''}`}>
        <div className="hrms-emergency-info">
          <div className="hrms-emergency-icon">
            <HrmsIcon
              name={devicesOnline ? 'fingerPrint' : 'alertTriangle'}
              size={32}
              strokeWidth={1.6}
              style={{ color: devicesOnline ? '#16a34a' : '#dc2626' }}
            />
          </div>
          <div>
            <h3 className="hrms-emergency-title">
              Biometric Integration: {devicesOnline ? `${kpis.devicesOnline}/${kpis.totalDevices} Devices Online` : 'DEVICE OFFLINE — WEB/MOBILE FALLBACK IN USE'}
            </h3>
            <p className="hrms-emergency-desc">
              {devicesOnline
                ? 'Punches stream live from biometric hardware. Web & mobile punch are fallback-only channels.'
                : 'One or more devices are offline. Affected staff can punch via Web Punch or Mobile GPS; those punches are flagged for HR review.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          className={`hrms-toggle-btn ${devicesOnline ? 'btn-primary' : 'btn-danger'}`}
          onClick={() => setSection('devices')}
        >
          View Device Health
        </button>
      </div>

      {/* ── Section switcher ── */}
      <div className="org-section-tabs" role="tablist" aria-label="Attendance sections">
        {SECTION_TABS.map((tab) => {
          const badge =
            tab.id === 'corrections' && kpis.pendingCorrections > 0
              ? kpis.pendingCorrections
              : null;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              className={`org-section-tab ${section === tab.id ? 'active' : ''}`}
              onClick={() => setSection(tab.id)}
            >
              <HrmsIcon name={tab.icon} size={14} />
              <span>{tab.label}</span>
              {badge != null && <span className="att-tab-badge">{badge}</span>}
            </button>
          );
        })}
      </div>

      {/* ── TODAY'S REGISTER (filtered by the header calendar) ── */}
      {section === 'register' && (
        <div className="hrms-table-container">
          <table className="hrms-table att-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Shift</th>
                <th>In (edit)</th>
                <th>Out (edit)</th>
                <th>Break</th>
                <th>Worked</th>
                <th>Overtime</th>
                <th>Source</th>
                <th>Status</th>
                <th>Exceptions</th>
              </tr>
            </thead>
            <tbody>
              {dayRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="att-empty-row">
                    No attendance records for{' '}
                    <strong>
                      {new Date(registerDate).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </strong>
                    . Pick another date from the calendar above.
                  </td>
                </tr>
              )}
              {dayRows.map((row) => {
                const flags = deriveFlags(row);
                const worked = workedMinutes(row);
                return (
                  <tr key={row.id}>
                    <td
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleOpenHistory(row)}
                      title="Click to view full attendance history & calendar"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <div>
                          <strong style={{ color: '#004AAD' }}>{row.name}</strong>
                          <br />
                          <small className="org-sub-text">
                            <code>{row.employeeId}</code> · {row.department}
                          </small>
                        </div>
                        <button
                          type="button"
                          className="hrms-btn-sm btn-print"
                          style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenHistory(row);
                          }}
                        >
                          📅 History
                        </button>
                      </div>
                    </td>
                    <td><span className="hrms-dept-pill">{row.shift}</span></td>

                    {/* editable check-in */}
                    <td>
                      <input
                        type="time"
                        className="hrms-cell-input att-time-input"
                        value={row.inTime || ''}
                        onChange={(e) => handlePunchEdit(row.id, 'inTime', e.target.value)}
                        aria-label={`Check-in for ${row.name}`}
                      />
                    </td>

                    {/* editable check-out */}
                    <td>
                      <input
                        type="time"
                        className="hrms-cell-input att-time-input"
                        value={row.outTime || ''}
                        onChange={(e) => handlePunchEdit(row.id, 'outTime', e.target.value)}
                        aria-label={`Check-out for ${row.name}`}
                      />
                    </td>

                    <td>{row.breakMinutes ? `${row.breakMinutes}m` : '—'}</td>
                    <td><strong className="hrms-net-val">{fmtHours(worked)}</strong></td>
                    <td>
                      {row.overtimeMinutes > 0 ? (
                        <span className="att-ot-pill">+{fmtHours(row.overtimeMinutes)}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <span className={`att-source att-src-${row.punchSource.toLowerCase().replace(/\s+/g, '-')}`}>
                        {row.punchSource}
                      </span>
                    </td>
                    <td>
                      <span className={`hrms-badge ${STATUS_TONE[row.status] || 'badge-draft'}`}>
                        {row.status}
                      </span>
                    </td>
                    <td>
                      {flags.length === 0 && row.correctionStatus == null ? (
                        <span className="org-sub-text">—</span>
                      ) : (
                        <div className="att-flags">
                          {flags.map((flag) => (
                            <span key={flag} className="att-flag">{flag}</span>
                          ))}
                          {row.correctionStatus && (
                            <span
                              className="att-flag att-flag-info"
                              title={row.correctionReason || ''}
                            >
                              Correction: {row.correctionStatus}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── CORRECTIONS QUEUE ── */}
      {section === 'corrections' && (
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Date</th>
                <th>Type</th>
                <th>Reason</th>
                <th>Requested In / Out</th>
                <th>Status</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {corrections.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                    <br />
                    <small className="org-sub-text">
                      Submitted {new Date(c.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </small>
                  </td>
                  <td><span className="hrms-dept-pill">{c.date}</span></td>
                  <td>{c.type}</td>
                  <td className="att-reason-cell">{c.detail}</td>
                  <td>
                    {fmt12h(c.requestedIn)} → {fmt12h(c.requestedOut)}
                  </td>
                  <td>
                    <span
                      className={`hrms-badge ${
                        c.status === 'Approved'
                          ? 'badge-paid'
                          : c.status === 'Rejected'
                            ? 'badge-danger'
                            : 'badge-draft'
                      }`}
                    >
                      {c.status}
                    </span>
                    {c.decidedBy && (
                      <>
                        <br />
                        <small className="org-sub-text">by {c.decidedBy}</small>
                      </>
                    )}
                  </td>
                  <td>
                    {c.status === 'Pending' ? (
                      <div className="hrms-btn-group">
                        <button
                          type="button"
                          className="hrms-btn-sm btn-pay"
                          onClick={() => decideCorrection(c.id, 'Approved')}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="hrms-btn-sm btn-undo"
                          onClick={() => decideCorrection(c.id, 'Rejected')}
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="hrms-btn-sm btn-print"
                        onClick={() => decideCorrection(c.id, 'Pending')}
                      >
                        Reopen
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── BIOMETRIC DEVICES ── */}
      {section === 'devices' && (
        <div className="org-locations-grid">
          {initialBiometricDevices.map((dev) => {
            const online = dev.status === 'Online';
            return (
              <div key={dev.id} className={`hrms-card att-device-card ${!online ? 'att-device-offline' : ''}`}>
                <div className="org-location-head">
                  <span className={`org-location-icon ${online ? '' : 'att-device-icon-off'}`}>
                    <HrmsIcon name={online ? 'fingerPrint' : 'alertTriangle'} size={16} />
                  </span>
                  <div>
                    <h4 className="hrms-card-title">{dev.name}</h4>
                    <span className="org-location-type">{dev.model}</span>
                  </div>
                  <span className={`hrms-badge ${online ? 'badge-paid' : 'badge-danger'} att-device-badge`}>
                    {dev.status}
                  </span>
                </div>
                <p className="org-location-address">
                  <HrmsIcon name="mapPin" size={12} /> {dev.location}
                </p>
                <div className="org-location-meta">
                  <span>
                    <HrmsIcon name="clock" size={12} /> Last sync:{' '}
                    <strong>
                      {new Date(dev.lastSync).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </strong>
                  </span>
                  <span>
                    <HrmsIcon name="users" size={12} /> Punches today:{' '}
                    <strong>{dev.punchesToday}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── SHIFTS & RULES ── */}
      {section === 'shifts' && (
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Shift</th>
                <th>Start</th>
                <th>End</th>
                <th>Grace Period</th>
                <th>Working Hours</th>
                <th>Staff Assigned</th>
              </tr>
            </thead>
            <tbody>
              {initialShifts.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{fmt12h(s.start)}</td>
                  <td>{fmt12h(s.end)}</td>
                  <td>{s.graceMinutes} minutes</td>
                  <td>{s.workingHours} hours</td>
                  <td>
                    <span className="hrms-hrdash-chip">
                      {dayRows.filter((r) => r.shift === s.name).length} today
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="hrms-banner-info att-rules-banner">
            <HrmsIcon name="lightbulb" size={18} className="hrms-banner-ic" />{' '}
            <strong>Exception rules:</strong> a punch after <em>shift start + grace</em> marks{' '}
            <strong>Late Arrival</strong>; before <em>shift end − grace</em> marks{' '}
            <strong>Early Departure</strong>; a day with a single or no punch marks{' '}
            <strong>Missing Punch</strong> and routes to the corrections queue.
          </div>
        </div>
      )}

      {selectedEmpForModal && (
        <EmployeeAttendanceModal
          employee={selectedEmpForModal}
          isOpen={Boolean(selectedEmpForModal)}
          onClose={() => setSelectedEmpForModal(null)}
        />
      )}
    </div>
  );
}
