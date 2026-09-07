import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import {
  initialLeaveTypes,
  initialLeaveRequests,
  initialHolidays,
  initialEmployees,
} from '../../mockData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const TYPE_META = {
  CL:   { name: 'Casual Leave',    color: '#2563eb' },
  SL:   { name: 'Sick Leave',      color: '#dc2626' },
  EL:   { name: 'Earned Leave',    color: '#16a34a' },
  AL:   { name: 'Annual Leave',    color: '#0d9488' },
  ML:   { name: 'Maternity Leave', color: '#c026d3' },
  PL:   { name: 'Paternity Leave', color: '#7c3aed' },
  LOP:  { name: 'Loss of Pay',     color: '#64748b' },
  COMP: { name: 'Compensatory Off', color: '#ea580c' },
};

const ANNUAL_QUOTA = { CL: 12, SL: 8, EL: 15, AL: 15, ML: 84, PL: 7, COMP: 6 };

/**
 * MODULE 6 — Leave Management
 * Leave types & policies, allocation/balance, application workflow
 * (Employee → Apply → Manager → Approve/Reject → Balance Updated)
 * and the institute holiday calendar.
 */
export default function LeaveManagement({ employees = initialEmployees }) {
  const staff = useMemo(() => (employees && employees.length > 0 ? employees : initialEmployees), [employees]);
  const [requests, setRequests] = useState(initialLeaveRequests);
  const [form, setForm] = useState({ employeeId: staff[0]?.employeeId || 'AMB-101', type: 'CL', fromDate: '', toDate: '', reason: '' });

  // STRICT READ-ONLY TAP: Live Staff Leave Requests from Firestore
  React.useEffect(() => {
    let active = true;
    db.getLiveLeaves().then((liveLeaves) => {
      if (active && liveLeaves && liveLeaves.length > 0) {
        setRequests(prev => {
          const existingIds = new Set(liveLeaves.map(l => l.id));
          return [...liveLeaves, ...prev.filter(p => !existingIds.has(p.id))];
        });
      }
    }).catch(e => console.warn('[LeaveManagement] Live leaves read:', e));
    return () => { active = false; };
  }, []);

  // Approved days per employee per type this cycle → leave balances.
  const balances = useMemo(() => {
    const map = {};
    staff.forEach((e) => {
      map[e.employeeId] = {};
      Object.keys(ANNUAL_QUOTA).forEach((t) => {
        map[e.employeeId][t] = { quota: ANNUAL_QUOTA[t], used: 0 };
      });
    });
    requests.forEach((r) => {
      if (r.status !== 'Approved') return;
      const b = map[r.employeeId] && map[r.employeeId][r.type];
      if (b) b.used += (Number(r.days) || 1);
    });
    return map;
  }, [requests, staff]);

  const pending = requests.filter((r) => r.status === 'Pending');

  const decide = (id, status) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status, approver: status === 'Approved' ? 'Dr. Farooq Ahmed' : r.approver }
          : r,
      ),
    );
  };

  const submitApplication = (e) => {
    e.preventDefault();
    if (!form.fromDate || !form.toDate) return;
    const days =
      Math.round((new Date(form.toDate) - new Date(form.fromDate)) / 86400000) + 1;
    if (days <= 0) return;
    const emp = staff.find((x) => x.employeeId === form.employeeId);
    setRequests((prev) => [
      {
        id: `LVE-${prev.length + 1}`,
        employeeId: form.employeeId,
        name: emp ? emp.name : form.employeeId,
        type: form.type,
        fromDate: form.fromDate,
        toDate: form.toDate,
        days,
        reason: form.reason || '—',
        status: 'Pending',
        appliedAt: new Date().toISOString().slice(0, 10),
        approver: null,
      },
      ...prev,
    ]);
    setForm({ employeeId: form.employeeId, type: form.type, fromDate: '', toDate: '', reason: '' });
  };

  const myBalance = balances[form.employeeId];

  return (
    <div className="hrms-mod-grid">
      {/* ── Leave policy / types ── */}
      <div className="hrms-card hrms-span-2">
        <h3 className="hrms-card-title">
          <HrmsIcon name="layers" size={16} /> Leave Policy — Types &amp; Quota
        </h3>
        <p className="hrms-card-desc">
          Eight statutory leave types. Casual, Sick, Earned, Annual, Maternity
          and Paternity are paid; Loss of Pay is unpaid; Compensatory Off is
          earned for extra duty.
        </p>
        <div className="hrms-leavetype-grid">
          {Object.entries(TYPE_META).map(([id, meta]) => {
            const policy = initialLeaveTypes.find((t) => t.id === id);
            return (
              <div key={id} className="hrms-leavetype-card" style={{ borderLeftColor: meta.color }}>
                <div className="hrms-leavetype-name">{meta.name}</div>
                <div className="hrms-leavetype-quota">
                  {policy && policy.quota != null ? `${policy.quota} days / year` : 'As earned'}
                </div>
                <div className="hrms-leavetype-tags">
                  <span className={`hrms-badge ${policy && policy.paid ? 'badge-paid' : 'badge-danger'}`}>
                    {policy && policy.paid ? 'Paid' : 'Unpaid'}
                  </span>
                  {policy && policy.carryForward ? (
                    <span className="hrms-badge badge-draft">Carry Forward</span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Approval queue ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="clipboard" size={16} /> Approval Queue
          {pending.length > 0 && <span className="hrms-count-chip">{pending.length} pending</span>}
        </h3>
        <div className="hrms-leave-queue">
          {pending.map((r) => (
            <div key={r.id} className="hrms-leave-row">
              <div className="hrms-leave-main">
                <strong>{r.name}</strong>
                <span className="hrms-leave-type" style={{ color: (TYPE_META[r.type] || {}).color }}>
                  {TYPE_META[r.type] ? TYPE_META[r.type].name : r.type} · {r.days} day{r.days !== 1 ? 's' : ''}
                </span>
                <small>{fmtDate(r.fromDate)} → {fmtDate(r.toDate)} · {r.reason}</small>
              </div>
              <div className="hrms-swap-actions">
                <button type="button" className="hrms-btn-sm btn-pay" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} title="Leave approvals locked in read-only testing mode">Approve (Locked)</button>
                <button type="button" className="hrms-btn-sm btn-undo" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} title="Leave rejections locked in read-only testing mode">Reject (Locked)</button>
              </div>
            </div>
          ))}
          {pending.length === 0 && <div className="hrms-kanban-empty">Queue clear — no pending leave</div>}
        </div>
      </div>

      {/* ── Apply form ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="fileText" size={16} /> Apply for Leave
        </h3>
        <form className="hrms-apply-form" onSubmit={submitApplication}>
          <label>
            Employee
            <select
              className="hrms-stage-select"
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
            >
              {staff.filter((x) => x.status !== 'Relieved').map((x) => (
                <option key={x.employeeId} value={x.employeeId}>{x.name} ({x.employeeId})</option>
              ))}
            </select>
          </label>
          <label>
            Leave Type
            <select
              className="hrms-stage-select"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              {Object.entries(TYPE_META).map(([id, meta]) => (
                <option key={id} value={id}>{meta.name}</option>
              ))}
            </select>
          </label>
          <div className="hrms-form-2col">
            <label>
              From
              <input
                type="date"
                className="hrms-cell-input"
                value={form.fromDate}
                onChange={(e) => setForm({ ...form, fromDate: e.target.value })}
              />
            </label>
            <label>
              To
              <input
                type="date"
                className="hrms-cell-input"
                value={form.toDate}
                onChange={(e) => setForm({ ...form, toDate: e.target.value })}
              />
            </label>
          </div>
          <label>
            Reason
            <input
              type="text"
              className="hrms-cell-input"
              placeholder="Short reason"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </label>
          {myBalance && (
            <div className="hrms-balance-strip">
              Balance — CL {myBalance.CL.quota - myBalance.CL.used} · SL {myBalance.SL.quota - myBalance.SL.used} · EL {myBalance.EL.quota - myBalance.EL.used}
            </div>
          )}
          <button type="submit" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} title="Leave submissions locked in read-only testing mode" className="hrms-btn-sm btn-pay hrms-submit-btn">Submit Application (Locked)</button>
        </form>
      </div>

      {/* ── Balances ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="wallet" size={16} /> Leave Balances (Active Staff)
        </h3>
        <div className="hrms-balance-grid">
          {staff.filter((x) => x.status !== 'Relieved').map((x) => {
            const b = balances[x.employeeId];
            if (!b) return null;
            return (
              <div key={x.employeeId} className="hrms-balance-card">
                <div className="hrms-balance-name">{x.name}</div>
                {['CL', 'SL', 'EL'].map((t) => (
                  <div key={t} className="hrms-balance-bar-row">
                    <span className="hrms-balance-label">{t}</span>
                    <div className="hrms-progress-bar hrms-progress-thin">
                      <div
                        className="hrms-progress-fill"
                        style={{
                          width: `${Math.min(100, Math.round((b[t].used / Math.max(1, b[t].quota)) * 100))}%`,
                          background: (TYPE_META[t] || {}).color,
                        }}
                      />
                    </div>
                    <span className="hrms-balance-val">{b[t].quota - b[t].used} left</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── History ── */}
      <div className="hrms-card hrms-span-2">
        <h3 className="hrms-card-title">
          <HrmsIcon name="clock" size={16} /> Leave History — All Applications
        </h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Type</th>
                <th>Duration</th>
                <th>Days</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Approver</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.name}</strong></td>
                  <td>
                    <span className="hrms-leave-type" style={{ color: (TYPE_META[r.type] || {}).color }}>
                      {TYPE_META[r.type] ? TYPE_META[r.type].name : r.type}
                    </span>
                  </td>
                  <td>{fmtDate(r.fromDate)} → {fmtDate(r.toDate)}</td>
                  <td>{r.days}</td>
                  <td className="hrms-cell-muted">{r.reason}</td>
                  <td>
                    <span className={`hrms-badge ${r.status === 'Approved' ? 'badge-paid' : r.status === 'Rejected' ? 'badge-danger' : 'badge-draft'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>{r.approver || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Holiday calendar ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="calendar" size={16} /> Holiday Calendar 2026
        </h3>
        <p className="hrms-card-desc">Weekly off: Sunday. Gazette holidays observed by the institute.</p>
        <div className="hrms-holiday-list">
          {initialHolidays.map((h) => (
            <div key={h.id} className="hrms-holiday-row">
              <span className="hrms-holiday-date">{fmtDate(h.date)}</span>
              <span>{h.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
