import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import {
  initialShifts,
  initialShiftAssignments,
  initialShiftSwaps,
} from '../../mockData';

const EMP_NAMES = {
  'AMB-101': 'Sameer Khan',
  'AMB-102': 'Habiba Tariq',
  'AMB-103': 'Al Hannan',
  'AMB-104': 'Zameer Ahmed',
  'AMB-105': 'Nimra Yousaf',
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
  const staff = useMemo(() => {
    if (employees && employees.length > 0) return employees;
    return Object.entries(EMP_NAMES).map(([id, name]) => ({ employeeId: id, name }));
  }, [employees]);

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

  // STRICT READ-ONLY TAP: Live Institute Office Hours & Grace Period
  useEffect(() => {
    let active = true;
    db.getLiveShiftSettings().then((liveShift) => {
      if (active && liveShift) {
        setShifts(prev => prev.map(s => s.name === 'General' ? {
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
          ? { ...s, status: decision, decidedBy: 'Dr. Farooq Ahmed' }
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

      {/* ── Assignments ── */}
      <div className="hrms-card hrms-span-2">
        <h3 className="hrms-card-title">
          <HrmsIcon name="users" size={16} /> Shift Assignment
        </h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Assigned Shift</th>
                <th>Window</th>
                <th>Weekly Off</th>
                <th>Effective From</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => {
                const shift = shiftById[a.shiftId];
                return (
                  <tr key={a.id}>
                    <td><strong>{a.name}</strong> <code>{a.employeeId}</code></td>
                    <td>
                      <select
                        className="hrms-stage-select"
                        value={a.shiftId}
                        onChange={(e) =>
                          setAssignments((prev) =>
                            prev.map((x) =>
                              x.id === a.id ? { ...x, shiftId: e.target.value } : x,
                            ),
                          )
                        }
                      >
                        {shifts.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </td>
                    <td>{shift && shift.start ? `${shift.start} – ${shift.end}` : 'Variable'}</td>
                    <td>{shift ? shift.weeklyOff : '—'}</td>
                    <td>{a.effectiveFrom}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {unassigned.length > 0 && (
          <div className="hrms-inline-assign">
            <select
              className="hrms-stage-select"
              defaultValue=""
              onChange={(e) => {
                const shiftSel = document.getElementById('assign-shift');
                handleAssign(e.target.value, shiftSel ? shiftSel.value : null);
                e.target.value = '';
              }}
            >
              <option value="">Assign employee…</option>
              {unassigned.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
            <select className="hrms-stage-select" id="assign-shift" defaultValue="SHF-01">
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}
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
                  <button type="button" className="hrms-btn-sm btn-pay" onClick={() => setPendingDecision({ id: s.id, decision: 'Approved' })}>Approve</button>
                  <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setPendingDecision({ id: s.id, decision: 'Rejected' })}>Reject</button>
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
    </div>
  );
}
