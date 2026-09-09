import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import {
  initialLeaveTypes,
  initialLeaveRequests,
  initialEmployees,
} from '../../mockData';
import {
  getDynamicHolidays,
  addDynamicHoliday,
  deleteDynamicHoliday,
  clearAllHolidays,
  loadGazetteTemplates,
} from '../../services/HrmsHolidayService';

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
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({ employeeId: staff[0]?.employeeId || 'AMB-001', type: 'CL', fromDate: '', toDate: '', reason: '' });

  // Dynamic Holidays State
  const [holidays, setHolidays] = useState(() => getDynamicHolidays());
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [holidayMsg, setHolidayMsg] = useState(null);

  React.useEffect(() => {
    const handleUpdate = (e) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setHolidays(e.detail);
      } else {
        setHolidays(getDynamicHolidays());
      }
    };
    window.addEventListener('ambrits_holidays_updated', handleUpdate);
    return () => window.removeEventListener('ambrits_holidays_updated', handleUpdate);
  }, []);

  // Live real-time leaves from Firestore leaveRequests (strict read-only)
  React.useEffect(() => {
    let active = true;
    db.getLiveLeaves().then((liveLeaves) => {
      if (active && Array.isArray(liveLeaves) && liveLeaves.length > 0) {
        setRequests(liveLeaves);
      }
    }).catch((e) => console.warn('[LeaveManagement] Live leaves fetch:', e));
    return () => { active = false; };
  }, []);

  const handleAddHoliday = (e) => {
    if (e) e.preventDefault();
    if (!newHolidayDate || !newHolidayName.trim()) {
      setHolidayMsg({ type: 'error', text: 'Please choose a date and enter the holiday occasion.' });
      setTimeout(() => setHolidayMsg(null), 3000);
      return;
    }
    const created = addDynamicHoliday({ date: newHolidayDate, name: newHolidayName });
    if (created) {
      setHolidays(getDynamicHolidays());
      setHolidayMsg({ type: 'success', text: `Holiday "${created.name}" marked on ${fmtDate(created.date)}!` });
      setNewHolidayDate('');
      setNewHolidayName('');
      setTimeout(() => setHolidayMsg(null), 4000);
    }
  };

  const handleDeleteHoliday = (id, name) => {
    deleteDynamicHoliday(id);
    setHolidays(getDynamicHolidays());
    setHolidayMsg({ type: 'info', text: `Holiday "${name}" removed.` });
    setTimeout(() => setHolidayMsg(null), 3000);
  };

  const handleClearAll = () => {
    if (window.confirm('Clear all declared holidays?')) {
      clearAllHolidays();
      setHolidays([]);
      setHolidayMsg({ type: 'info', text: 'All holidays cleared.' });
      setTimeout(() => setHolidayMsg(null), 3000);
    }
  };

  const handleLoadTemplate = () => {
    const loaded = loadGazetteTemplates();
    setHolidays(loaded);
    setHolidayMsg({ type: 'success', text: 'Gazette holidays template loaded.' });
    setTimeout(() => setHolidayMsg(null), 3000);
  };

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

  const decide = async (id, status) => {
    try {
      await db.updateLeaveRequestStatus(id, status);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status, approver: status === 'Approved' ? 'Ambrits Academic Director' : r.approver }
            : r,
        ),
      );
    } catch (err) {
      console.warn('Failed to update leave status:', err);
    }
  };

  const submitApplication = async (e) => {
    e.preventDefault();
    if (!form.fromDate || !form.toDate) return;
    const days =
      Math.round((new Date(form.toDate) - new Date(form.fromDate)) / 86400000) + 1;
    if (days <= 0) return;
    const emp = staff.find((x) => x.employeeId === form.employeeId);
    
    const newLeave = {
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
    };

    try {
      const created = await db.addLeaveRequest(newLeave);
      setRequests((prev) => [created, ...prev]);
      setForm({ employeeId: form.employeeId, type: form.type, fromDate: '', toDate: '', reason: '' });
    } catch (err) {
      console.warn('Failed to submit leave:', err);
    }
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
                  {policy && (policy.totalPerYear ?? policy.quota) != null ? `${policy.totalPerYear ?? policy.quota} days / year` : 'As earned'}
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
                <button type="button" className="hrms-btn-sm btn-pay" onClick={() => decide(r.id, 'Approved')}>Approve</button>
                <button type="button" className="hrms-btn-sm btn-undo" onClick={() => decide(r.id, 'Rejected')}>Reject</button>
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
          <button type="submit" className="hrms-btn-sm btn-pay hrms-submit-btn">Submit Application</button>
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
              {requests.length === 0 && (
                <tr>
                  <td colSpan="7" className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '20px' }}>
                    No leave requests found.
                  </td>
                </tr>
              )}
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
      <div className="hrms-card" id="hrms-holiday-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 className="hrms-card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <HrmsIcon name="calendar" size={18} /> Institute Holiday Calendar
            </h3>
            <p className="hrms-card-desc" style={{ marginTop: 4, marginBottom: 0 }}>
              No fixed holidays. Dynamically declare institute holidays below. Marked dates reflect across the calendar, ESS portal, and attendance registers.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {holidays.length > 0 ? (
              <button
                type="button"
                onClick={handleClearAll}
                className="hrms-btn"
                style={{ fontSize: 12, padding: '4px 10px', color: '#DC2626', borderColor: '#FCA5A5' }}
                title="Clear all declared holidays"
              >
                Clear All
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLoadTemplate}
                className="hrms-btn"
                style={{ fontSize: 12, padding: '4px 10px', color: '#475569' }}
                title="Pre-populate with standard gazetted holidays"
              >
                Load Gazette Template
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Holiday Declaration Bar */}
        <form
          onSubmit={handleAddHoliday}
          style={{
            margin: '16px 0',
            padding: '14px 16px',
            background: '#F8FAFC',
            borderRadius: 8,
            border: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Select Date</label>
            <input
              type="date"
              className="hrms-input"
              style={{ padding: '6px 10px', fontSize: 13, minWidth: 160 }}
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 260px' }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Holiday Occasion / Reason</label>
            <input
              type="text"
              className="hrms-input"
              style={{ padding: '6px 12px', fontSize: 13 }}
              placeholder="e.g. Eid Festival, Founder's Day, Annual Sports Day"
              value={newHolidayName}
              onChange={(e) => setNewHolidayName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', alignSelf: 'flex-end' }}>
            <button
              type="submit"
              className="hrms-btn hrms-btn-primary"
              style={{ padding: '8px 16px', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <HrmsIcon name="plus" size={14} /> Mark as Holiday
            </button>
          </div>
        </form>

        {holidayMsg && (
          <div
            style={{
              padding: '8px 12px',
              marginBottom: 12,
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              background: holidayMsg.type === 'success' ? '#DCFCE7' : '#F1F5F9',
              color: holidayMsg.type === 'success' ? '#166534' : '#334155',
              border: `1px solid ${holidayMsg.type === 'success' ? '#86EFAC' : '#CBD5E1'}`,
            }}
          >
            {holidayMsg.text}
          </div>
        )}

        {/* Holiday list display */}
        <div className="hrms-holiday-list" style={{ marginTop: 8 }}>
          {holidays.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 12px', color: '#64748B', fontSize: 13, background: '#F8FAFC', borderRadius: 6, border: '1px dashed #CBD5E1' }}>
              🌴 No institute holidays declared. Pick a date and enter an occasion above to mark it as a holiday.
            </div>
          ) : (
            holidays.map((h) => {
              const dayName = h.date ? new Date(h.date).toLocaleDateString('en-IN', { weekday: 'short' }) : '';
              return (
                <div
                  key={h.id || h.date}
                  className="hrms-holiday-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span className="hrms-holiday-date" style={{ fontWeight: 700, minWidth: 130 }}>
                      {fmtDate(h.date)} {dayName && <span style={{ color: '#64748B', fontWeight: 500 }}>({dayName})</span>}
                    </span>
                    <span style={{ fontWeight: 600, color: '#1E293B' }}>{h.name}</span>
                    <span className="hrms-badge badge-draft" style={{ fontSize: 10, padding: '2px 6px', background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D' }}>
                      Declared Holiday
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHoliday(h.id || h.date, h.name)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#EF4444',
                      cursor: 'pointer',
                      fontSize: 13,
                      padding: '4px 8px',
                      borderRadius: 4,
                      fontWeight: 600,
                    }}
                    title="Remove this holiday"
                  >
                    ✕ Remove
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
