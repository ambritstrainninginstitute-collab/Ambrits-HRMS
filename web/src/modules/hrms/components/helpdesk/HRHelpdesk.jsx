import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import {
  initialHelpdeskTickets,
  HELPDESK_CATEGORIES,
} from '../../mockData';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const FLOW = ['Open', 'In Progress', 'Resolved'];

/**
 * MODULE 14 — Employee Requests / HR Helpdesk
 * Employee → Request → HR → Process → Completed.
 * Tickets by category with priority, assignment and resolution.
 */
export default function HRHelpdesk() {
  const [tickets, setTickets] = useState([]);
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [resolutionFor, setResolutionFor] = useState(null); // ticket id
  const [resolutionText, setResolutionText] = useState('');

  React.useEffect(() => {
    let active = true;
    import('../../services/HrmsFirestoreAdapter').then(({ db }) => {
      if (db.getHelpdeskTickets) {
        db.getHelpdeskTickets().then((liveTickets) => {
          if (active && liveTickets && liveTickets.length > 0) {
            setTickets(liveTickets);
          }
        }).catch(e => console.warn('Failed to load tickets:', e));
      }
    });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(
    () =>
      tickets.filter(
        (t) =>
          (catFilter === 'All' || t.category === catFilter) &&
          (statusFilter === 'All' || t.status === statusFilter),
      ),
    [tickets, catFilter, statusFilter],
  );

  const setField = (id, patch) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    import('../../services/HrmsFirestoreAdapter').then(({ db }) => {
      if (db.updateHelpdeskTicket) {
        db.updateHelpdeskTicket(id, patch).catch(e => console.warn('Failed to update ticket:', e));
      }
    });
  };

  const advance = (t) => {
    const idx = FLOW.indexOf(t.status);
    if (idx < 0 || idx === FLOW.length - 1) return;
    setField(t.id, { status: FLOW[idx + 1], assignedTo: t.assignedTo || 'HR Desk' });
  };

  const resolve = () => {
    if (resolutionFor == null) return;
    setField(resolutionFor, {
      status: 'Resolved',
      resolvedAt: new Date().toISOString().slice(0, 10),
      resolution: resolutionText || 'Resolved by HR desk.',
      assignedTo: 'HR Desk',
    });
    setResolutionFor(null);
    setResolutionText('');
  };

  const openCount = tickets.filter((t) => t.status !== 'Resolved').length;

  return (
    <div className="hrms-mod-stack">
      {/* ── Summary ── */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Open Tickets</span>
          <span className="hrms-kpi-val">{openCount}</span>
          <span className="hrms-kpi-sub">{tickets.length} total</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">High Priority</span>
          <span className="hrms-kpi-val">{tickets.filter((t) => t.priority === 'High' && t.status !== 'Resolved').length}</span>
          <span className="hrms-kpi-sub">Needs same-day action</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">In Progress</span>
          <span className="hrms-kpi-val">{tickets.filter((t) => t.status === 'In Progress').length}</span>
          <span className="hrms-kpi-sub">Being processed by HR</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Resolved</span>
          <span className="hrms-kpi-val">{tickets.filter((t) => t.status === 'Resolved').length}</span>
          <span className="hrms-kpi-sub">Closed with resolution note</span>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="hrms-doc-toolbar">
        <div className="hrms-filter-pills">
          {['All', ...HELPDESK_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              className={`hrms-filter-pill ${catFilter === c ? 'active' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <select className="hrms-stage-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          {['All', ...FLOW].map((s) => <option key={s} value={s}>{s === 'All' ? 'All statuses' : s}</option>)}
        </select>
      </div>

      {/* ── Ticket board ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="messageCircle" size={16} /> Request Queue
          <span className="hrms-count-chip">{filtered.length} shown</span>
        </h3>
        <div className="hrms-ticket-list">
          {filtered.map((t) => (
            <div key={t.id} className={`hrms-ticket-row prio-${t.priority.toLowerCase()}`}>
              <div className="hrms-ticket-main">
                <div className="hrms-ticket-title">
                  <strong>{t.subject}</strong>
                  <span className={`hrms-badge ${t.priority === 'High' ? 'badge-danger' : t.priority === 'Medium' ? 'badge-draft' : 'badge-paid'}`}>
                    {t.priority}
                  </span>
                  <span className={`hrms-badge ${t.status === 'Resolved' ? 'badge-paid' : t.status === 'In Progress' ? 'badge-draft' : 'badge-type-night'}`}>
                    {t.status}
                  </span>
                </div>
                <div className="hrms-ticket-meta">
                  <span>{t.employeeName}</span>
                  <span className="hrms-dept-pill">{t.category}</span>
                  <span>Opened {fmtDate(t.openedAt)}</span>
                  {t.assignedTo && <span>· {t.assignedTo}</span>}
                </div>
                <p className="hrms-ticket-detail">{t.detail}</p>
                {t.resolution && (
                  <p className="hrms-ticket-resolution">
                    <HrmsIcon name="shieldCheck" size={12} /> {t.resolution}
                  </p>
                )}
              </div>
              <div className="hrms-ticket-actions">
                {t.status !== 'Resolved' && (
                  <>
                    <button type="button" className="hrms-btn-sm btn-pay" onClick={() => advance(t)}>
                      {t.status === 'Open' ? 'Start Processing' : 'Mark Resolved…'}
                    </button>
                    {t.status === 'In Progress' && (
                      <button type="button" className="hrms-btn-sm btn-print" onClick={() => { setResolutionFor(t.id); setResolutionText(''); }}>
                        Resolve with note
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="hrms-kanban-empty">No tickets match the current filters</div>
          )}
        </div>
      </div>

      {/* ── Resolution modal ── */}
      {resolutionFor != null && (
        <div className="hrms-modal-overlay" onClick={() => setResolutionFor(null)}>
          <div className="hrms-modal-content hrms-modal-slim" onClick={(e) => e.stopPropagation()}>
            <h3 className="hrms-card-title"><HrmsIcon name="shieldCheck" size={16} /> Resolve Ticket</h3>
            <label>Resolution note
              <input
                type="text"
                className="hrms-cell-input"
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                placeholder="e.g. Certificate issued and emailed"
              />
            </label>
            <div className="hrms-btn-group hrms-mt">
              <button type="button" className="hrms-btn-sm btn-pay" onClick={resolve}>Confirm Resolution</button>
              <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setResolutionFor(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
