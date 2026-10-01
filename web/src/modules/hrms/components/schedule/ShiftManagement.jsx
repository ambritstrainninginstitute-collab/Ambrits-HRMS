import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import ScheduleEditor from '../../../../components/organisms/ScheduleEditor';
import { gracePolicyRows } from '../../services/gracePolicy';
import { initialShifts, initialShiftAssignments } from '../../mockData';
import SettingsService from '../../../../services/SettingsService';
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';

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
  const [shifts, setShifts] = useState([]);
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

  const [swaps, setSwaps] = useState([]);
  const [pendingDecision, setPendingDecision] = useState(null);
  const [selectedEmpForSchedule, setSelectedEmpForSchedule] = useState(null);

  // Live shifts from Firestore — seed defaults if collection empty
  useEffect(() => {
    // `alive` prevents the Firestore "INTERNAL ASSERTION FAILED" crash when the
    // awaited seed write resolves after the user has navigated away, and
    // `seeded` keeps the one-shot seed from retrying on later empty snapshots.
    let alive = true;
    let seeded = false;
    const unsub = onSnapshot(collection(firestore, 'hrms_shifts'), async snap => {
      if (!alive) return;
      // Publish the server state first so a denied seed can never leave the
      // shift list permanently empty.
      setShifts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      if (snap.empty && !seeded) {
        seeded = true;
        try {
          await Promise.all(initialShifts.map(s => setDoc(doc(firestore, 'hrms_shifts', s.id), s)));
        } catch (err) {
          if (alive) console.warn('[ShiftManagement] shifts seed failed:', err.message);
        }
      }
    }, err => { if (alive) console.warn('[ShiftManagement] shifts onSnapshot:', err.message); });
    return () => { alive = false; unsub(); };
  }, []);

  // Live swap requests from Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(firestore, 'hrms_shift_swaps'), snap => {
      setSwaps(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, err => console.warn('[ShiftManagement] swaps onSnapshot:', err.message));
    return unsub;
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
    const shift = shifts.find((s) => s.id === shiftId);
    const prevAssignments = [...assignments];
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
    if (typeof db.updateEmployee === 'function') {
      const emp = staff.find((e) => e.employeeId === employeeId || e.id === employeeId);
      if (emp) {
        db.updateEmployee(emp.id || emp.employeeId, {
          ...emp,
          workSchedule: {
            ...(emp.workSchedule || {}),
            shiftId,
            shiftName: shift?.name || shiftId,
          },
        })
          .then(() => toast.success('Shift Assigned', `${emp.name} assigned to ${shift?.name || shiftId}`))
          .catch((e) => {
            console.warn('[ShiftManagement] updateEmployee shift error:', e);
            setAssignments(prevAssignments);
            toast.error('Assignment Failed', e?.message || 'Could not save shift assignment');
          });
      }
    }
  };

  const handleSwapDecision = async (id, decision) => {
    try {
      await updateDoc(doc(firestore, 'hrms_shift_swaps', id), { status: decision, decidedAt: serverTimestamp() });
      toast.success(`Swap ${decision}`, '');
    } catch (e) {
      toast.error('Failed', e.message);
    }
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
                const isCustom = Boolean(sched.useCustomSchedule || emp.hikvisionId);
                const timingStr = SettingsService.getShiftSummary(emp);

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
                      <strong style={{ color: '#1f2937', fontSize: '13px' }}>{timingStr}</strong>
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
      {/* No swaps -> no card. An empty titled card read as broken. */}
      {swaps.length > 0 && (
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
                    <button type="button" className="hrms-btn-sm btn-pay" onClick={() => handleSwapDecision(s.id, 'Approved')}>Approve</button>
                    <button type="button" className="hrms-btn-sm btn-undo" onClick={() => handleSwapDecision(s.id, 'Rejected')}>Reject</button>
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
      )}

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
        {/* Per person, from each employee's real schedule (the same one attendance uses),
            not from the shift catalogue, whose seeded times can drift from reality. */}
        <div className="hrms-grace-list">
          {gracePolicyRows(staff).map((r) => (
            <div key={r.id} className="hrms-grace-row">
              <span>{r.name}</span>
              <span>until <strong>{r.start}</strong> +{r.graceMinutes}m</span>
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
          readOnly={false}
          onSave={() => setSelectedEmpForSchedule(null)}
        />
      )}
    </div>
  );
}
