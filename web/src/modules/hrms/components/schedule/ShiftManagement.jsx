import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import ScheduleEditor from '../../../../components/organisms/ScheduleEditor';
import {
  initialShifts,
  initialShiftAssignments,
  initialShiftSwaps,
} from '../../mockData';

const fmt12h = (h, m) => {
  if (h == null) return '—';
  const hour = Number(h);
  const min = Number(m || 0);
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(min).padStart(2, '0')} ${period}`;
};

const typeAccent = {
  General: 'grey',
  Morning: 'blue',
  Evening: 'orange',
  Night: 'night',
  Rotational: 'purple',
  Flexible: 'teal',
};

/**
 * MODULE 5 — Shift & Work Schedule
 * General/morning/night/rotational/flexible shifts, shift assignment,
 * weekly offs and the shift-swap queue.
 */
export default function ShiftManagement({ employees = [] }) {
  const [shifts, setShifts] = useState(initialShifts);
  const staff = useMemo(() => employees && employees.length > 0 ? employees : [], [employees]);

  const empMap = useMemo(() => {
    const m = {};
    staff.forEach((e) => {
      m[e.employeeId] = e.name;
    });
    return m;
  }, [staff]);

  const [assignments, setAssignments] = useState(() => {
    if (employees && employees.length > 0) {
      return employees.filter(e => e.status !== 'Relieved').map((e, idx) => ({
        id: `ASG-${e.employeeId || idx + 1}`,
        employeeId: e.employeeId,
        name: e.name,
        shiftId: e.shiftId || 'SHF-01',
        effectiveFrom: e.joiningDate || '2026-01-01',
      }));
    }
    return initialShiftAssignments;
  });

  useEffect(() => {
    if (employees && employees.length > 0) {
      setAssignments(employees.filter(e => e.status !== 'Relieved').map((e, idx) => ({
        id: `ASG-${e.employeeId || idx + 1}`,
        employeeId: e.employeeId,
        name: e.name,
        shiftId: e.shiftId || 'SHF-01',
        effectiveFrom: e.joiningDate || '2026-01-01',
      })));
    }
  }, [employees]);

  const [swaps, setSwaps] = useState(initialShiftSwaps);
  const [pendingDecision, setPendingDecision] = useState(null); // { id, decision }
  const [selectedEmpForSchedule, setSelectedEmpForSchedule] = useState(null);

  // STRICT READ-ONLY TAP: Live Institute Office Hours & Grace Period
  useEffect(() => {
    let active = true;
    db.getLiveShiftSettings().then((liveShift) => {
      if (active && liveShift) {
        setShifts(prev => prev.map(s => (s.name?.includes('General') || s.id === 'SHF-01') ? {
          ...s,
          start: liveShift.start,
          end: liveShift.end,
          graceMinutes: liveShift.graceMinutes,
        } : s));
      }
    }).catch(e => console.warn('[ShiftManagement] Live shift read:', e));
    return () => { active = false; };
  }, []);

  const shiftById = useMemo(
    () => Object.fromEntries(shifts.map((s) => [s.id, s])),
    [shifts],
  );

  const assignedEmployeeIds = new Set(assignments.map((a) => a.employeeId));
  const unassigned = staff
    .filter((e) => e.status !== 'Relieved' && !assignedEmployeeIds.has(e.employeeId))
    .map((e) => ({ id: e.employeeId, name: e.name }));

  const handleAssign = (employeeId, shiftId) => {
    if (!employeeId || !shiftId) return;
    setAssignments((prev) => [
      ...prev,
      {
        id: `ASG-${prev.length + 1}`,
        employeeId,
        name: empMap[employeeId] || employeeId,
        shiftId,
        effectiveFrom: new Date().toISOString().slice(0, 10),
      },
    ]);
  };

  const handleSwapDecision = (id, decision) => {
    setSwaps((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: decision, decidedBy: 'Ambrits Academic Director' }
          : s,
      ),
    );
    setPendingDecision(null);
  };

  const pendingSwaps = swaps.filter((s) => s.status === 'Pending');

  return (
    <div className="hrms-mod-grid">
      {/* ── Shift catalogue ── */}
      <div className="hrms-card hrms-span-2">
        <h3 className="hrms-card-title">
          <HrmsIcon name="clock" size={16} /> Shift Catalogue — All Types
        </h3>
        <p className="hrms-card-desc">
          General, morning, night, rotational and flexible shift windows with
          grace periods and weekly offs.
        </p>
        <div className="hrms-shift-grid">
          {shifts.map((s) => (
            <div key={s.id} className={`hrms-shift-card shift-${typeAccent[s.type] || 'grey'}`}>
              <div className="hrms-shift-card-head">
                <span className="hrms-shift-name">{s.name}</span>
                <span className={`hrms-badge badge-type-${(s.type || 'General').toLowerCase()}`}>
                  {s.type}
                </span>
              </div>
              <div className="hrms-shift-window">
                {s.start ? `${s.start} – ${s.end}` : 'Variable window'}
              </div>
              <div className="hrms-shift-meta">
                <span><HrmsIcon name="clock" size={12} /> {s.workingHours}h/day</span>
                <span><HrmsIcon name="shieldCheck" size={12} /> {s.graceMinutes}m grace</span>
                <span><HrmsIcon name="calendar" size={12} /> Off: {s.weeklyOff}</span>
              </div>
              {s.nightAllowance ? (
                <div className="hrms-shift-allow">Night allowance ₹{s.nightAllowance}/shift</div>
              ) : null}
              {s.rotationPattern ? (
                <div className="hrms-shift-allow">{s.rotationPattern}</div>
              ) : null}
              {s.coreHours ? (
                <div className="hrms-shift-allow">Core: {s.coreHours}</div>
              ) : null}
              <div className="hrms-shift-assigned">
                {assignments.filter((a) => a.shiftId === s.id).length} assigned
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Real-Time Faculty Schedules & Custom Work Rules ── */}
      <div className="hrms-card hrms-span-2">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 className="hrms-card-title" style={{ margin: 0 }}>
              <HrmsIcon name="users" size={16} /> Real-Time Faculty Schedules &amp; Custom Work Rules
            </h3>
            <p className="hrms-card-desc" style={{ margin: '4px 0 0 0' }}>
              Live work schedules from Firestore. Inspect or customize individual timings, grace periods, minimum hours, and off days.
            </p>
          </div>
          <span className="hrms-badge badge-paid">{staff.length} Faculty Profiles Loaded</span>
        </div>

        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Faculty Member</th>
                <th>Schedule Mode</th>
                <th>Working Window</th>
                <th>Grace &amp; Min Hours</th>
                <th>Weekly Off</th>
                <th>WFH Access</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((emp) => {
                const sched = emp.workSchedule || {};
                const isCustom = Boolean(sched.useCustomSchedule);
                let timingStr = '09:00 AM – 06:00 PM';
                if (isCustom && sched.startHour != null && sched.endHour != null) {
                  timingStr = `${fmt12h(sched.startHour, sched.startMinute)} – ${fmt12h(sched.endHour, sched.endMinute)}`;
                }

                // Off days calculation
                let offDaysStr = 'Sunday';
                if (sched.weeklySchedule) {
                  const offList = Object.entries(sched.weeklySchedule)
                    .filter(([_, v]) => v && v.isOff)
                    .map(([k]) => k.charAt(0).toUpperCase() + k.slice(1, 3));
                  if (offList.length > 0) offDaysStr = offList.join(', ');
                }

                return (
                  <tr key={emp.employeeId || emp.id}>
                    <td>
                      <strong>{emp.name}</strong> <code>{emp.employeeId || '—'}</code>
                      <br />
                      <small className="org-sub-text">{emp.designation || emp.role} · {emp.department}</small>
                    </td>
                    <td>
                      <span className={`hrms-badge ${isCustom ? 'badge-type-flexible' : 'badge-draft'}`}>
                        {isCustom ? 'Custom Schedule' : 'Standard Shift'}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: '#0F172A', fontSize: '13px' }}>{timingStr}</strong>
                    </td>
                    <td>
                      <span>{sched.lateGraceMinutes ?? 15}m grace</span>
                      <br />
                      <small className="org-sub-text">Min {sched.minWorkHours ?? 8}h/day</small>
                    </td>
                    <td>
                      <span className="hrms-badge badge-draft">{offDaysStr}</span>
                    </td>
                    <td>
                      <span className={`hrms-badge ${emp.allowWFH ? 'badge-paid' : 'badge-danger'}`}>
                        {emp.allowWFH ? 'Granted' : 'Revoked'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="hrms-btn-sm btn-print"
                        onClick={() => setSelectedEmpForSchedule(emp)}
                        style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px' }}
                      >
                        <HrmsIcon name="clock" size={12} /> View/Edit Rules
                      </button>
                    </td>
                  </tr>
                );
              })}
              {staff.length === 0 && (
                <tr>
                  <td colSpan={7} className="hrms-cell-muted">No faculty members found in current directory</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Swap queue ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="lifecycle" size={16} /> Shift Swaps
          {pendingSwaps.length > 0 && (
            <span className="hrms-count-chip">{pendingSwaps.length} pending</span>
          )}
        </h3>
        <div className="hrms-swap-list">
          {swaps.map((s) => (
            <div key={s.id} className={`hrms-swap-row swap-${s.status.toLowerCase()}`}>
              <div className="hrms-swap-main">
                <strong>{s.requesterName}</strong>
                <span className="hrms-swap-arrow">⇄ {s.targetName}</span>
                <small>{s.date} — {s.reason}</small>
              </div>
              {s.status === 'Pending' ? (
                <div className="hrms-swap-actions">
                  <button type="button" className="hrms-btn-sm btn-pay" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} title="Approvals locked in read-only testing mode">Approve (Locked)</button>
                  <button type="button" className="hrms-btn-sm btn-undo" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} title="Rejections locked in read-only testing mode">Reject (Locked)</button>
                </div>
              ) : (
                <span className={`hrms-badge ${s.status === 'Approved' ? 'badge-paid' : 'badge-danger'}`}>
                  {s.status}
                </span>
              )}
            </div>
          ))}
        </div>
        {pendingDecision && (
          <div className="hrms-swap-confirm">
            <HrmsIcon name="alertTriangle" size={14} />
            Confirm {pendingDecision.decision.toLowerCase()}?
            <button type="button" className="hrms-btn-sm btn-pay" onClick={() => handleSwapDecision(pendingDecision.id, pendingDecision.decision)}>Yes</button>
            <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setPendingDecision(null)}>Cancel</button>
          </div>
        )}
      </div>

      {/* ── Grace period policy ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="lightbulb" size={16} /> Grace Period Policy
        </h3>
        <p className="hrms-card-desc">
          Punches within the shift grace window are marked on-time. Beyond
          grace, the punch is flagged <strong>Late</strong> and flows into the
          attendance exceptions queue for regularization.
        </p>
        <div className="hrms-grace-list">
          {shifts.filter((s) => s.start).map((s) => (
            <div key={s.id} className="hrms-grace-row">
              <span>{s.name}</span>
              <span>until <strong>{s.start}</strong> +{s.graceMinutes}m</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Custom Schedule Editor Modal ── */}
      {selectedEmpForSchedule && (
        <ScheduleEditor
          employee={selectedEmpForSchedule}
          isOpen={Boolean(selectedEmpForSchedule)}
          onClose={() => setSelectedEmpForSchedule(null)}
          readOnly={true}
        />
      )}
    </div>
  );
}
