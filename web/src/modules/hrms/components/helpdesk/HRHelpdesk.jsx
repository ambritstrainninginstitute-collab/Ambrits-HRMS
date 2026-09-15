import React, { useMemo, useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { firestore } from '../../../../config/firebase';
import { toast } from '../../../../components/Toast';
import { HELPDESK_CATEGORIES } from '../../mockData';
import { helpdeskTicketSchema } from '../../schemas/hrmsSchemas';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const FLOW = ['Open', 'In Progress', 'Resolved'];

/**
 * MODULE 14 — Employee Requests / HR Helpdesk
 * Employee → Request → HR → Process → Completed.
 * Tickets by category with priority, assignment and resolution.
 */
export default function HRHelpdesk({ employees = [] }) {
  const [tickets, setTickets] = useState([]);
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [resolutionFor, setResolutionFor] = useState(null); // ticket id
  const [resolutionText, setResolutionText] = useState('');
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ticketErrors, setTicketErrors] = useState({});
  const [newTicket, setNewTicket] = useState({
    subject: '',
    category: HELPDESK_CATEGORIES[0] || 'General HR',
    priority: 'Medium',
    detail: '',
    employeeId: employees[0]?.employeeId || 'AMB-001',
    employeeName: employees[0]?.name || 'Faculty Member',
  });

  useEffect(() => {
    const q = query(collection(firestore, 'hrms_helpdesk'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q,
      snap => setTickets(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err => console.warn('[HRHelpdesk] onSnapshot error:', err.message),
    );
    return unsub;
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

  const setField = async (id, patch) => {
    const prevTickets = [...tickets];
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    try {
      await db.updateHelpdeskTicket(id, patch);
      toast.success('Ticket Updated', `Ticket marked as ${patch.status || 'updated'}`);
    } catch (e) {
      console.warn('Failed to update ticket:', e);
      setTickets(prevTickets);
      toast.error('Update Failed', e?.message || 'Could not update ticket in database');
    }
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

  const handleCreateTicket = async (e) => {
    e.preventDefault();

    // ── Real Zod Validation ──
    const validation = helpdeskTicketSchema.safeParse({
      ...newTicket,
      employeeName: newTicket.employeeName || employees[0]?.name || 'Faculty Member',
    });

    if (!validation.success) {
      const errMap = {};
      validation.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (!errMap[key]) errMap[key] = issue.message;
      });
      setTicketErrors(errMap);
      toast.error('Validation Error', validation.error.issues[0]?.message || 'Please check ticket details.');
      return;
    }
    setTicketErrors({});

    const matchedEmp = employees.find(e => e.name === newTicket.employeeName || e.employeeId === newTicket.employeeId) || employees[0];
    const ticketPayload = {
      ...newTicket,
      employeeId: matchedEmp?.employeeId || matchedEmp?.id || 'AMB-001',
      employeeName: matchedEmp?.name || newTicket.employeeName || 'Faculty Member',
      status: 'Open',
      openedAt: new Date().toISOString().slice(0, 10),
      assignedTo: 'HR Desk',
    };
    setIsSubmitting(true);
    try {
      const created = await db.createHelpdeskTicket(ticketPayload);
      setTickets((prev) => [created, ...prev]);
      setNewTicketOpen(false);
      setTicketErrors({});
      setNewTicket({
        subject: '',
        category: HELPDESK_CATEGORIES[0] || 'General HR',
        priority: 'Medium',
        detail: '',
        employeeId: employees[0]?.employeeId || 'AMB-001',
        employeeName: employees[0]?.name || 'Faculty Member',
      });
      toast.success('Ticket Opened', `Ticket for "${ticketPayload.subject}" submitted`);
    } catch (err) {
      console.warn('Failed to create ticket:', err);
      toast.error('Submission Failed', err?.message || 'Could not submit helpdesk ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCount = tickets.filter((t) => t.status !== 'Resolved').length;

  return (
    <div className="hrms-mod-stack">
      {/* ── Summary ── */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Open Tickets</span>
          <span className="hrms-kpi-val">{openCount}</span>
          <span className="hrms-kpi-sub">Awaiting action</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">In Progress</span>
          <span className="hrms-kpi-val">{tickets.filter((t) => t.status === 'In Progress').length}</span>
          <span className="hrms-kpi-sub">Under HR review</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">High Priority</span>
          <span className="hrms-kpi-val">{tickets.filter((t) => t.priority === 'High' && t.status !== 'Resolved').length}</span>
          <span className="hrms-kpi-sub">Needs fast turnaround</span>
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
        <button
          type="button"
          className="hrms-btn-sm btn-pay"
          onClick={() => setNewTicketOpen(true)}
          style={{ marginLeft: 'auto' }}
        >
          + Raise Request
        </button>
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

      {/* ── New Ticket modal ── */}
      {newTicketOpen && (
        <div className="hrms-modal-overlay" onClick={() => setNewTicketOpen(false)}>
          <div className="hrms-modal-content hrms-modal-slim" onClick={(e) => e.stopPropagation()}>
            <h3 className="hrms-card-title"><HrmsIcon name="messageCircle" size={16} /> Raise HR Request</h3>
            <form onSubmit={handleCreateTicket} className="hrms-form-stack" style={{ marginTop: '12px' }}>
              <label>Requester
                <select
                  className="hrms-cell-input"
                  value={newTicket.employeeName}
                  onChange={(e) => setNewTicket(prev => ({ ...prev, employeeName: e.target.value }))}
                >
                  {employees.map(e => <option key={e.id || e.employeeId} value={e.name}>{e.name} ({e.employeeId})</option>)}
                </select>
              </label>
              <label>Category
                <select
                  className="hrms-cell-input"
                  style={ticketErrors.category ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
                  value={newTicket.category}
                  onChange={(e) => {
                    setNewTicket(prev => ({ ...prev, category: e.target.value }));
                    if (ticketErrors.category) setTicketErrors(p => ({ ...p, category: null }));
                  }}
                >
                  {HELPDESK_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {ticketErrors.category && (
                  <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                    {ticketErrors.category}
                  </span>
                )}
              </label>
              <label>Priority
                <select
                  className="hrms-cell-input"
                  style={ticketErrors.priority ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
                  value={newTicket.priority}
                  onChange={(e) => {
                    setNewTicket(prev => ({ ...prev, priority: e.target.value }));
                    if (ticketErrors.priority) setTicketErrors(p => ({ ...p, priority: null }));
                  }}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
                {ticketErrors.priority && (
                  <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                    {ticketErrors.priority}
                  </span>
                )}
              </label>
              <label>Subject
                <input
                  type="text"
                  required
                  className="hrms-cell-input"
                  style={ticketErrors.subject ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
                  value={newTicket.subject}
                  onChange={(e) => {
                    setNewTicket(prev => ({ ...prev, subject: e.target.value }));
                    if (ticketErrors.subject) setTicketErrors(p => ({ ...p, subject: null }));
                  }}
                  placeholder="e.g. Salary certificate needed for visa"
                />
                {ticketErrors.subject && (
                  <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                    {ticketErrors.subject}
                  </span>
                )}
              </label>
              <label>Description
                <textarea
                  className="hrms-cell-input"
                  style={ticketErrors.detail ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
                  rows={3}
                  value={newTicket.detail}
                  onChange={(e) => {
                    setNewTicket(prev => ({ ...prev, detail: e.target.value }));
                    if (ticketErrors.detail) setTicketErrors(p => ({ ...p, detail: null }));
                  }}
                  placeholder="Additional details regarding your request..."
                />
                {ticketErrors.detail && (
                  <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                    {ticketErrors.detail}
                  </span>
                )}
              </label>
              <div className="hrms-btn-group hrms-mt">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="hrms-btn-sm btn-pay"
                  style={{ opacity: isSubmitting ? 0.7 : 1, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
                <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setNewTicketOpen(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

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
