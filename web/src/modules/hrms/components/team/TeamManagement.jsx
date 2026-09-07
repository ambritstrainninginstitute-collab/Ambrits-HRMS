import React, { useEffect, useMemo, useRef, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import {
  MANAGER_ID,
  initialEmployees,
  initialApprovals,
  initialAttendanceToday,
  initialAttendanceRegister,
  initialLeaveRequests,
  initialLeaveTypes,
  initialTeamGoals,
  initialFeedback,
} from '../../mockData';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';

const LEAVE_COLORS = Object.fromEntries(
  initialLeaveTypes.map((t) => [t.id, t.color]),
);

const LEAVE_NAMES = Object.fromEntries(
  initialLeaveTypes.map((t) => [t.id, t.name]),
);

const safeStars = (rating) => {
  const r = typeof rating === 'number' && !isNaN(rating) ? Math.min(5, Math.max(0, Math.round(rating))) : 0;
  return `${'★'.repeat(r)}${'☆'.repeat(5 - r)}`;
};

const getInitialsSafe = (name) => {
  if (!name || typeof name !== 'string') return 'MG';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'MG';
};

/**
 * MODULE 9 — Manager / Team Management
 * Manager sees team members, team attendance, team leave, pending approvals
 * and performance information. Manager actions: approve leave, review
 * attendance, approve requests, set goals, provide feedback.
 */
export default function TeamManagement({
  employees = initialEmployees,
  attendanceRegister = initialAttendanceRegister,
  attendanceToday = initialAttendanceToday,
}) {
  const staff = useMemo(() => (employees && employees.length > 0 ? employees : initialEmployees), [employees]);
  const [selectedManagerId, setSelectedManagerId] = useState(() => {
    const found = staff.find((e) => e.employeeId === MANAGER_ID);
    if (found) return MANAGER_ID;
    const lead = staff.find((e) => e.role === 'admin' || (e.designation && String(e.designation).toLowerCase().includes('lead')) || (e.department && String(e.department).includes('IELTS')));
    return lead ? (lead.employeeId || lead.id) : (staff[0]?.employeeId || staff[0]?.id || MANAGER_ID);
  });

  const manager = useMemo(() => {
    return staff.find((e) => (e.employeeId || e.id) === selectedManagerId) || staff[0] || { name: 'Faculty Lead', employeeId: 'AMB-MGR', designation: 'Lead Trainer' };
  }, [staff, selectedManagerId]);

  // Team = direct reports or same department or manager's self
  const team = useMemo(() => {
    const mgrNameLower = String(manager?.name || '').toLowerCase();
    const mgrId = String(manager?.employeeId || manager?.id || '').toLowerCase();
    const reports = staff.filter((e) => {
      if (!e || e.status === 'Relieved') return false;
      const eMgr = typeof e.manager === 'string' ? e.manager.toLowerCase() : (e.manager?.name ? String(e.manager.name).toLowerCase() : '');
      const matchesMgr = Boolean(eMgr && (eMgr.includes(mgrNameLower) || (mgrId && eMgr.includes(mgrId))));
      const matchesDept = Boolean(e.department && manager?.department && e.department === manager.department);
      const isSelf = Boolean((e.employeeId && e.employeeId === manager?.employeeId) || (e.id && e.id === manager?.id));
      return matchesMgr || matchesDept || isSelf;
    });
    return reports.length > 0 ? reports : staff.slice(0, 8);
  }, [staff, manager]);

  const teamIds = useMemo(() => new Set(team.map((t) => t.employeeId || t.id).filter(Boolean)), [team]);
  const teamAttendanceToday = useMemo(() => {
    const todayList = (attendanceToday && attendanceToday.length > 0) ? attendanceToday : initialAttendanceToday;
    return (todayList || []).filter((a) => a && (teamIds.has(a.employeeId) || teamIds.has(a.userId) || teamIds.has(a.id)));
  }, [attendanceToday, teamIds]);

  // ── Manager-action state ──
  // Team leave requests (approve / reject updates state live)
  const [teamLeave, setTeamLeave] = useState(() =>
    initialLeaveRequests.filter((r) => teamIds.has(r.employeeId))
  );

  useEffect(() => {
    setTeamLeave(initialLeaveRequests.filter((r) => teamIds.has(r.employeeId)));
  }, [teamIds]);

  // General requests awaiting the manager (leave + regularization from the approvals queue)
  const [requests, setRequests] = useState(
    initialApprovals.filter(
      (a) => (a.type === 'Leave Request' || a.type === 'Regularization') && a.status !== 'Done',
    ),
  );

  // Attendance review: late arrivals, missing punches (in OR out on a worked
  // day) and pending corrections need the manager's review.
  const needsAttention = (r) =>
    r.status === 'Late' ||
    r.correctionStatus === 'Pending Review' ||
    (r.status === 'Present' && !r.outTime);

  const [attendanceReview, setAttendanceReview] = useState(() => {
    const regList = (attendanceRegister && attendanceRegister.length > 0) ? attendanceRegister : initialAttendanceRegister;
    const rows = regList.filter((r) => teamIds.has(r.employeeId));
    return rows.map((r) => ({ ...r, reviewed: !needsAttention(r) }));
  });

  useEffect(() => {
    const regList = (attendanceRegister && attendanceRegister.length > 0) ? attendanceRegister : initialAttendanceRegister;
    const rows = regList.filter((r) => teamIds.has(r.employeeId));
    if (rows.length > 0) {
      setAttendanceReview(rows.map((r) => ({ ...r, reviewed: !needsAttention(r) })));
    }
  }, [attendanceRegister, teamIds]);

  const teamGoals = initialTeamGoals.filter((g) => g.team === 'IELTS Instruction Pod');
  const [goals, setGoals] = useState(teamGoals);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [fbForm, setFbForm] = useState({ employeeId: '', note: '', rating: 4 });
  const [flash, setFlash] = useState(null); // transient action confirmation

  // Section refs for the Manager Actions hub
  const leaveRef = useRef(null);
  const attRef = useRef(null);
  const reqRef = useRef(null);
  const goalRef = useRef(null);

  const scrollTo = (ref) =>
    ref.current && ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const showFlash = (msg) => {
    setFlash(msg);
    setTimeout(() => setFlash(null), 2500);
  };

  const decideLeave = (id, status) => {
    setTeamLeave((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, status, approver: status === 'Approved' ? manager.name : l.approver }
          : l,
      ),
    );
    showFlash(`Leave ${status.toLowerCase()} — balance updated`);
  };

  const decideRequest = (id, decision) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    showFlash(`Request ${decision.toLowerCase()}d`);
  };

  const markReviewed = (id) => {
    setAttendanceReview((prev) =>
      prev.map((r) => (r.id === id ? { ...r, reviewed: true } : r)),
    );
    showFlash('Attendance record marked reviewed');
  };

  const addGoal = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const title = fd.get('title');
    if (!title) return;
    setGoals((prev) => [
      ...prev,
      {
        id: `GOAL-${prev.length + 10}`,
        team: 'IELTS Instruction Pod',
        title,
        dueDate: fd.get('dueDate') || '2026-12-31',
        owner: selectedManagerId,
        progress: 0,
        status: 'On Track',
      },
    ]);
    e.target.reset();
    showFlash('Goal set for the team');
  };

  const addFeedback = (e) => {
    e.preventDefault();
    if (!fbForm.employeeId || !fbForm.note) return;
    const emp = staff.find((x) => x.employeeId === fbForm.employeeId);
    setFeedback((prev) => [
      {
        id: `FBK-${prev.length + 10}`,
        employeeId: fbForm.employeeId,
        employeeName: emp ? emp.name : fbForm.employeeId,
        from: manager.name,
        date: new Date().toISOString().slice(0, 10),
        rating: Number(fbForm.rating),
        note: fbForm.note,
      },
      ...prev,
    ]);
    setFbForm({ employeeId: '', note: '', rating: 4 });
    showFlash('Feedback recorded');
  };

  const presentCount = teamAttendanceToday.filter(
    (a) => a.state === 'present' || a.state === 'late',
  ).length;

  const pendingLeave = teamLeave.filter((l) => l.status === 'Pending');
  const needsReview = attendanceReview.filter((r) => !r.reviewed);

  // ── Performance information per member ──
  const performance = useMemo(
    () =>
      team.map((m) => {
        const fb = feedback.filter((f) => f.employeeId === m.employeeId);
        const avgRating = fb.length
          ? fb.reduce((s, f) => s + f.rating, 0) / fb.length
          : null;
        const ownedGoals = goals.filter((g) => g.owner === m.employeeId);
        const avgProgress = ownedGoals.length
          ? Math.round(
              ownedGoals.reduce((s, g) => s + g.progress, 0) / ownedGoals.length,
            )
          : null;
        const approvedLeaveDays = teamLeave
          .filter((l) => l.employeeId === m.employeeId && l.status === 'Approved')
          .reduce((s, l) => s + l.days, 0);
        const today = teamAttendanceToday.find((a) => a.employeeId === m.employeeId);
        return {
          ...m,
          avgRating,
          feedbackCount: fb.length,
          ownedGoals,
          avgProgress,
          approvedLeaveDays,
          todayState: today ? today.state : 'no record',
        };
      }),
    [team, feedback, goals, teamLeave, teamAttendanceToday],
  );

  const MANAGER_ACTIONS = [
    { label: 'Approve Leave', icon: 'calendar', hint: `${pendingLeave.length} pending`, ref: leaveRef },
    { label: 'Review Attendance', icon: 'fingerPrint', hint: `${needsReview.length} to review`, ref: attRef },
    { label: 'Approve Requests', icon: 'clipboard', hint: `${requests.length} in queue`, ref: reqRef },
    { label: 'Set Goals', icon: 'trendUp', hint: `${goals.length} active`, ref: goalRef },
  ];

  return (
    <div className="hrms-mod-stack">
      {/* ── Manager Switcher Header ── */}
      <div className="hrms-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '15px' }}>
            {getInitialsSafe(manager?.name)}
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>{manager.name} — Manager / Lead</h4>
            <span style={{ fontSize: '12px', color: '#64748b' }}><code>{manager.employeeId}</code> • {manager.designation} • {manager.department}</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Inspect Manager Pod:</label>
          <select
            className="hrms-stage-select"
            value={selectedManagerId}
            onChange={(e) => setSelectedManagerId(e.target.value)}
            style={{ minWidth: 220 }}
          >
            {staff.filter(e => e.status !== 'Relieved').map(e => (
              <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.department || 'Staff'})</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Team summary ── */}
      <div className="hrms-mod-grid">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Team Members</span>
          <span className="hrms-kpi-val">{team.length}</span>
          <span className="hrms-kpi-sub">{manager.department || 'Pod'} Roster</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Team Attendance Today</span>
          <span className="hrms-kpi-val">{presentCount}/{team.length}</span>
          <span className="hrms-kpi-sub">Present incl. late punches</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Pending Approvals</span>
          <span className="hrms-kpi-val">{requests.length + pendingLeave.length}</span>
          <span className="hrms-kpi-sub">Requests + team leave</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Goals On Track</span>
          <span className="hrms-kpi-val">{goals.filter((g) => g.status === 'On Track').length}/{goals.length}</span>
          <span className="hrms-kpi-sub">{goals.filter((g) => g.status === 'At Risk').length} at risk</span>
        </div>
      </div>

      {/* ── Manager action hub ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="shieldCheck" size={16} /> Manager Actions</h3>
        <div className="hrms-mgr-actions">
          {MANAGER_ACTIONS.map((a) => (
            <button key={a.label} type="button" className="hrms-mgr-action-btn" onClick={() => scrollTo(a.ref)}>
              <HrmsIcon name={a.icon} size={16} />
              <span className="hrms-mgr-action-label">{a.label}</span>
              <span className="hrms-mgr-action-hint">{a.hint}</span>
            </button>
          ))}
        </div>
        {flash && (
          <div className="hrms-mgr-flash"><HrmsIcon name="shieldCheck" size={13} /> {flash}</div>
        )}
      </div>

      {/* ── Team members ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="users" size={16} /> My Team</h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr><th>Member</th><th>Role</th><th>Status</th><th>Today</th><th>Leave (YTD)</th></tr>
            </thead>
            <tbody>
              {team.map((m) => {
                const today = teamAttendanceToday.find((a) => a.employeeId === m.employeeId);
                const leaves = teamLeave.filter((l) => l.employeeId === m.employeeId && l.status === 'Approved');
                return (
                  <tr key={m.employeeId}>
                    <td><strong>{m.name}</strong> <code>{m.employeeId}</code></td>
                    <td>{m.designation}</td>
                    <td><span className={`hrms-badge ${m.status === 'Active' ? 'badge-paid' : 'badge-draft'}`}>{m.status}</span></td>
                    <td>{today ? `${today.state}${today.checkIn ? ` · ${today.checkIn}` : ''}` : 'no record'}</td>
                    <td>{leaves.reduce((s, l) => s + l.days, 0)} days</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Team leave (manager can approve / reject) ── */}
      <div className="hrms-card" ref={leaveRef}>
        <h3 className="hrms-card-title">
          <HrmsIcon name="calendar" size={16} /> Team Leave
          {pendingLeave.length > 0 && (
            <span className="hrms-count-chip">{pendingLeave.length} pending</span>
          )}
        </h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr><th>Member</th><th>Type</th><th>Dates</th><th>Days</th><th>Reason</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {teamLeave.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.name}</strong></td>
                  <td>
                    <span className="hrms-leave-type" style={{ color: LEAVE_COLORS[l.type] || '#475569' }}>
                      {LEAVE_NAMES[l.type] || l.type}
                    </span>
                  </td>
                  <td>{fmtDate(l.fromDate)} → {fmtDate(l.toDate)}</td>
                  <td>{l.days}</td>
                  <td className="hrms-cell-muted">{l.reason}</td>
                  <td>
                    <span className={`hrms-badge ${l.status === 'Approved' ? 'badge-paid' : l.status === 'Rejected' ? 'badge-danger' : 'badge-draft'}`}>
                      {l.status}
                    </span>
                  </td>
                  <td>
                    {l.status === 'Pending' ? (
                      <div className="hrms-btn-group">
                        <button type="button" className="hrms-btn-sm btn-pay" disabled title="Read-only test mode: modifications disabled" style={{ opacity: 0.6, cursor: 'not-allowed' }}>Approve</button>
                        <button type="button" className="hrms-btn-sm btn-undo" disabled title="Read-only test mode: modifications disabled" style={{ opacity: 0.6, cursor: 'not-allowed' }}>Reject</button>
                      </div>
                    ) : (
                      <span className="hrms-cell-muted">{l.approver || '—'}</span>
                    )}
                  </td>
                </tr>
              ))}
              {teamLeave.length === 0 && (
                <tr><td colSpan={7} className="hrms-cell-muted">No leave applications from the team</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Review attendance ── */}
      <div className="hrms-card" ref={attRef}>
        <h3 className="hrms-card-title">
          <HrmsIcon name="fingerPrint" size={16} /> Team Attendance Review
          {needsReview.length > 0 && (
            <span className="hrms-count-chip">{needsReview.length} to review</span>
          )}
        </h3>
        <p className="hrms-card-desc">
          Late arrivals, missing punches and pending corrections from the
          biometric register. Mark each record reviewed after checking.
        </p>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr><th>Member</th><th>Date</th><th>In / Out</th><th>Status</th><th>Source</th><th>Flag</th><th>Review</th></tr>
            </thead>
            <tbody>
              {attendanceReview.map((r) => {
                const flag =
                  r.correctionStatus === 'Pending Review'
                    ? 'Correction pending'
                    : r.status === 'Late'
                      ? 'Late arrival'
                      : !r.inTime
                        ? 'Missing punch'
                        : !r.outTime
                          ? 'Missing punch-out'
                          : '—';
                return (
                  <tr key={r.id} className={r.reviewed ? '' : 'hrms-att-needs-review'}>
                    <td><strong>{r.name}</strong></td>
                    <td>{fmtDate(r.date)}</td>
                    <td>{r.inTime || '—'} / {r.outTime || '—'}</td>
                    <td>
                      <span className={`hrms-badge ${r.status === 'Present' ? 'badge-paid' : r.status === 'Late' ? 'badge-draft' : 'badge-danger'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>{r.punchSource}</td>
                    <td>{flag === '—' ? <span className="hrms-cell-muted">—</span> : <span className="hrms-att-flag">{flag}</span>}</td>
                    <td>
                      {r.reviewed ? (
                        <span className="hrms-badge badge-paid"><HrmsIcon name="shieldCheck" size={11} /> Reviewed</span>
                      ) : (
                        <button type="button" className="hrms-btn-sm btn-pay" disabled title="Read-only test mode: modifications disabled" style={{ opacity: 0.6, cursor: 'not-allowed' }}>
                          Mark Reviewed
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Approve general requests ── */}
      <div className="hrms-card" ref={reqRef}>
        <h3 className="hrms-card-title">
          <HrmsIcon name="clipboard" size={16} /> Approve Requests
          {requests.length > 0 && <span className="hrms-count-chip">{requests.length} in queue</span>}
        </h3>
        <div className="hrms-leave-queue">
          {requests.map((a) => (
            <div key={a.id} className="hrms-leave-row">
              <div className="hrms-leave-main">
                <strong>{a.employee}</strong>
                <span className="hrms-leave-type">{a.type}</span>
                <small>{a.detail} · {fmtDate(a.submittedAt)}</small>
              </div>
              <div className="hrms-swap-actions">
                <button type="button" className="hrms-btn-sm btn-pay" disabled title="Read-only test mode: modifications disabled" style={{ opacity: 0.6, cursor: 'not-allowed' }}>Approve</button>
                <button type="button" className="hrms-btn-sm btn-undo" disabled title="Read-only test mode: modifications disabled" style={{ opacity: 0.6, cursor: 'not-allowed' }}>Reject</button>
              </div>
            </div>
          ))}
          {requests.length === 0 && (
            <div className="hrms-kanban-empty">Queue clear — nothing awaiting approval</div>
          )}
        </div>
      </div>

      {/* ── Performance information ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="trendUp" size={16} /> Performance Information</h3>
        <div className="hrms-perf-grid">
          {performance.map((p) => (
            <div key={p.employeeId} className="hrms-perf-card">
              <div className="hrms-perf-head">
                <strong>{p.name}</strong>
                <span className={`hrms-badge ${p.todayState === 'present' || p.todayState === 'late' ? 'badge-paid' : 'badge-draft'}`}>
                  {p.todayState}
                </span>
              </div>
              <div className="hrms-perf-role">{p.designation}</div>
              <div className="hrms-perf-stat">
                <span>Rating</span>
                <span className="hrms-perf-stars">
                  {p.avgRating != null
                    ? `${safeStars(p.avgRating)} ${p.avgRating.toFixed(1)}`
                    : 'no feedback yet'}
                </span>
              </div>
              <div className="hrms-perf-stat">
                <span>Goals owned</span>
                <span>{p.ownedGoals.length}{p.avgProgress != null ? ` · avg ${p.avgProgress}%` : ''}</span>
              </div>
              {p.avgProgress != null && (
                <div className="hrms-progress-bar hrms-progress-thin">
                  <div className="hrms-progress-fill" style={{ width: `${p.avgProgress}%` }} />
                </div>
              )}
              <div className="hrms-perf-stat">
                <span>Approved leave (cycle)</span>
                <span>{p.approvedLeaveDays} days</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Goals (Set Goals action target) ── */}
      <div className="hrms-card" ref={goalRef}>
        <h3 className="hrms-card-title"><HrmsIcon name="trendUp" size={16} /> Team Goals</h3>
        <div className="hrms-goal-list">
          {goals.map((g) => (
            <div key={g.id} className="hrms-goal-row">
              <div className="hrms-goal-head">
                <span className="hrms-goal-title">{g.title}</span>
                <span className={`hrms-badge ${g.status === 'On Track' ? 'badge-paid' : 'badge-danger'}`}>{g.status}</span>
              </div>
              <div className="hrms-progress-bar hrms-progress-thin">
                <div className="hrms-progress-fill" style={{ width: `${g.progress}%` }} />
              </div>
              <small>Owner {g.owner} · due {fmtDate(g.dueDate)} · {g.progress}%</small>
            </div>
          ))}
        </div>
        <form className="hrms-apply-form hrms-mt" onSubmit={addGoal}>
          <input type="text" name="title" className="hrms-cell-input" placeholder="New goal title" disabled />
          <input type="date" name="dueDate" className="hrms-cell-input" disabled />
          <button type="submit" className="hrms-btn-sm btn-pay hrms-submit-btn" disabled title="Read-only test mode: modifications disabled" style={{ opacity: 0.6, cursor: 'not-allowed' }}>Set Goal</button>
        </form>
      </div>

      {/* ── Feedback ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="messageCircle" size={16} /> Performance Feedback</h3>
        <div className="hrms-announce-list">
          {feedback.map((f) => (
            <div key={f.id} className="hrms-announce-row">
              <div className="hrms-announce-title">
                {f.employeeName} · {safeStars(f.rating)}
              </div>
              <p>{f.note}</p>
              <small>{f.from} · {fmtDate(f.date)}</small>
            </div>
          ))}
        </div>
        <form className="hrms-apply-form hrms-mt" onSubmit={addFeedback}>
          <select className="hrms-stage-select" value={fbForm.employeeId}
            onChange={(e) => setFbForm({ ...fbForm, employeeId: e.target.value })} disabled>
            <option value="">Select team member…</option>
            {team.map((m) => <option key={m.employeeId} value={m.employeeId}>{m.name}</option>)}
          </select>
          <select className="hrms-stage-select" value={fbForm.rating}
            onChange={(e) => setFbForm({ ...fbForm, rating: e.target.value })} disabled>
            {[5, 4.5, 4, 3.5, 3, 2.5, 2].map((r) => <option key={r} value={r}>{r} ★</option>)}
          </select>
          <input type="text" className="hrms-cell-input" placeholder="Feedback note" value={fbForm.note}
            onChange={(e) => setFbForm({ ...fbForm, note: e.target.value })} disabled />
          <button type="submit" className="hrms-btn-sm btn-pay hrms-submit-btn" disabled title="Read-only test mode: modifications disabled" style={{ opacity: 0.6, cursor: 'not-allowed' }}>Give Feedback</button>
        </form>
      </div>
    </div>
  );
}
