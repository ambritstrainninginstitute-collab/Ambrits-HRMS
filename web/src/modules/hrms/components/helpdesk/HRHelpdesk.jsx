import React, { useMemo, useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { firestore } from '../../../../config/firebase';
import { toast } from '../../../../components/Toast';
import { HELPDESK_CATEGORIES } from '../../mockData';
import { helpdeskTicketSchema } from '../../schemas/hrmsSchemas';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

const FLOW = ['Open', 'In Progress', 'Resolved'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function HRHelpdesk({ employees = [] }) {
  const [tickets, setTickets] = useState([]);
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'table'
  const [filters, setFilters] = useState({ category: 'All', priority: 'All', status: 'All', employeeId: 'All', search: '' });
  
  // Keep the id, read the ticket live from the list — holding the object made
  // every snapshot re-subscribe the listener (a read loop while a ticket is open).
  const [selectedId, setSelectedId] = useState(null);
  const [resolutionFor, setResolutionFor] = useState(null);
  const [resolutionText, setResolutionText] = useState('');
  
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ticketErrors, setTicketErrors] = useState({});
  const [newTicket, setNewTicket] = useState({
    subject: '',
    category: HELPDESK_CATEGORIES[0] || 'General HR',
    priority: 'Medium',
    detail: '',
    employeeId: employees[0]?.employeeId || '',
    employeeName: employees[0]?.name || '',
  });

  useEffect(() => {
    const q = query(collection(firestore, 'hrms_helpdesk'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q,
      snap => setTickets(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err => console.warn('[HRHelpdesk] onSnapshot error:', err.message)
    );
    return unsub;
  }, []);
  const selectedTicket = tickets.find(t => t.id === selectedId) || null;
  const setSelectedTicket = (t) => setSelectedId(t ? t.id : null);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      const matchCat = filters.category === 'All' || t.category === filters.category;
      const matchPri = filters.priority === 'All' || t.priority === filters.priority;
      const matchStatus = filters.status === 'All' || t.status === filters.status;
      const matchEmp = filters.employeeId === 'All' || t.employeeId === filters.employeeId;
      const matchSearch = filters.search === '' || (t.subject || '').toLowerCase().includes(filters.search.toLowerCase()) || (t.id || '').toLowerCase().includes(filters.search.toLowerCase());
      return matchCat && matchPri && matchStatus && matchEmp && matchSearch;
    });
  }, [tickets, filters]);

  const setField = async (id, patch) => {
    const prevTickets = [...tickets];
    setTickets(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
    try {
      await db.updateHelpdeskTicket(id, patch);
      toast.success('Ticket Updated', `Ticket updated successfully.`);
    } catch (e) {
      console.warn('Failed to update ticket:', e);
      setTickets(prevTickets);
      toast.error('Update Failed', e?.message || 'Could not update ticket');
    }
  };

  const advance = (t) => {
    const idx = FLOW.indexOf(t.status);
    if (idx < 0 || idx === FLOW.length - 1) return;
    setField(t.id, { status: FLOW[idx + 1], assignedTo: t.assignedTo || 'HR Desk' });
  };

  const resolve = () => {
    if (resolutionFor == null) return;
    if (!resolutionText.trim()) {
      toast.error('Validation Error', 'Resolution notes are required.');
      return;
    }
    setField(resolutionFor, {
      status: 'Resolved',
      resolvedAt: new Date().toISOString(),
      resolution: resolutionText,
      assignedTo: 'HR Desk',
    });
    setResolutionFor(null);
    setResolutionText('');
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    const matchedEmp = employees.find(emp => emp.employeeId === newTicket.employeeId) || employees[0];
    const ticketPayload = {
      ...newTicket,
      employeeName: matchedEmp?.name || newTicket.employeeName || 'Unknown',
      employeeId: matchedEmp?.employeeId || newTicket.employeeId || 'UNK-000',
    };

    const validation = helpdeskTicketSchema.safeParse(ticketPayload);
    if (!validation.success) {
      const errMap = {};
      validation.error.issues.forEach(issue => { errMap[issue.path[0]] = issue.message; });
      setTicketErrors(errMap);
      toast.error('Validation Error', 'Please check ticket details.');
      return;
    }
    setTicketErrors({});
    setIsSubmitting(true);
    
    try {
      const payload = {
        ...ticketPayload,
        status: 'Open',
        openedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        assignedTo: 'HR Desk',
      };
      await db.createHelpdeskTicket(payload);
      setNewTicketOpen(false);
      setNewTicket({
        subject: '',
        category: HELPDESK_CATEGORIES[0] || 'General HR',
        priority: 'Medium',
        detail: '',
        employeeId: employees[0]?.employeeId || '',
        employeeName: employees[0]?.name || '',
      });
      toast.success('Ticket Opened', `Ticket for "${payload.subject}" submitted`);
    } catch (err) {
      console.warn('Failed to create ticket:', err);
      toast.error('Submission Failed', err?.message || 'Could not submit helpdesk ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  // KPIs
  const openCount = tickets.filter(t => t.status === 'Open').length;
  const inProgCount = tickets.filter(t => t.status === 'In Progress').length;
  const resolvedToday = tickets.filter(t => t.status === 'Resolved' && new Date(t.resolvedAt).toDateString() === new Date().toDateString()).length;
  const slaBreaches = tickets.filter(t => t.status !== 'Resolved' && ((new Date() - new Date(t.openedAt || t.createdAt)) / (1000 * 60 * 60)) > 48).length;

  const getSLAInfo = (t) => {
    if (t.status === 'Resolved') return { text: 'Resolved', color: 'gray' };
    const hours = (new Date() - new Date(t.openedAt || t.createdAt)) / (1000 * 60 * 60);
    if (hours > 48) return { text: `${Math.floor(hours)}h elapsed (Breached)`, color: '#dc2626' };
    if (hours > 24) return { text: `${Math.floor(hours)}h elapsed (Warning)`, color: '#d97706' };
    return { text: `${Math.floor(hours)}h elapsed`, color: '#16a34a' };
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'Critical': return 'badge-danger hrms-pulse';
      case 'High': return 'badge-danger';
      case 'Medium': return 'badge-draft';
      case 'Low': return 'badge-type-night';
      default: return 'badge-draft';
    }
  };

  const getPriorityColor = (p) => {
    if(p==='Critical') return '#dc2626';
    if(p==='High') return '#ea580c';
    if(p==='Medium') return '#0a4ca3';
    return '#6b7280';
  };

  const renderKanbanCol = (status) => {
    const colTickets = filtered.filter(t => t.status === status);
    return (
      <div className="hrms-kanban-col" style={{ flex: 1, minWidth: '300px', background: '#f9fafb', padding: '16px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
        <h4 style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '14px', color: '#1f2937' }}>
          {status}
          <span className="hrms-badge badge-draft">{colTickets.length}</span>
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {colTickets.map(t => {
            const sla = getSLAInfo(t);
            return (
              <div key={t.id} className="hrms-card" style={{ padding: '12px', borderLeft: `4px solid ${getPriorityColor(t.priority)}`, cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => setSelectedTicket(t)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '13px', lineHeight: 1.3 }}>{t.subject}</strong>
                  <span className={`hrms-badge ${getPriorityBadgeClass(t.priority)}`} style={{ zoom: 0.8 }}>{t.priority}</span>
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>
                  {t.employeeName} <br />
                  <span className="hrms-dept-pill" style={{ zoom: 0.8, marginTop: '4px', display: 'inline-block' }}>{t.category}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                  <span style={{ color: sla.color, fontWeight: 500 }}>{sla.text}</span>
                  <span>{new Date(t.openedAt || t.createdAt).toLocaleDateString('en-IN', {month:'short', day:'numeric'})}</span>
                </div>
              </div>
            );
          })}
          {colTickets.length === 0 && <div className="hrms-kanban-empty">No {status.toLowerCase()} tickets</div>}
        </div>
      </div>
    );
  };

  return (
    <div className="hrms-mod-stack">
      {/* KPI Dashboard */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Open Tickets</span>
          <span className="hrms-kpi-val">{openCount}</span>
          <span className="hrms-kpi-sub" style={{ color: openCount > 10 ? '#d97706' : '#6b7280' }}>Needs assignment</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">In Progress</span>
          <span className="hrms-kpi-val">{inProgCount}</span>
          <span className="hrms-kpi-sub">Currently processing</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Resolved Today</span>
          <span className="hrms-kpi-val">{resolvedToday}</span>
          <span className="hrms-kpi-sub">Closed in last 24h</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">SLA Breaches</span>
          <span className="hrms-kpi-val" style={{ color: slaBreaches > 0 ? '#dc2626' : 'inherit' }}>{slaBreaches}</span>
          <span className="hrms-kpi-sub">&gt;48h unresolved</span>
        </div>
      </div>

      {/* Toolbar & Filters */}
      <div className="hrms-doc-toolbar" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <select className="hrms-stage-select" value={filters.category} onChange={e => setFilters(p => ({...p, category: e.target.value}))}>
          <option value="All">All Categories</option>
          {HELPDESK_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="hrms-stage-select" value={filters.priority} onChange={e => setFilters(p => ({...p, priority: e.target.value}))}>
          <option value="All">All Priorities</option>
          {PRIORITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="hrms-stage-select" value={filters.status} onChange={e => setFilters(p => ({...p, status: e.target.value}))}>
          <option value="All">All Statuses</option>
          {FLOW.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="hrms-stage-select" value={filters.employeeId} onChange={e => setFilters(p => ({...p, employeeId: e.target.value}))}>
          <option value="All">All Employees</option>
          {employees.map(e => <option key={e.employeeId} value={e.employeeId}>{e.name}</option>)}
        </select>
        <div style={{ flex: 1, position: 'relative', minWidth: '200px' }}>
          <div style={{ position: 'absolute', left: '10px', top: '8px', color: '#9ca3af' }}><HrmsIcon name="search" size={14}/></div>
          <input type="text" className="hrms-cell-input" placeholder="Search subject or ID..." style={{ paddingLeft: '32px', margin: 0 }} value={filters.search} onChange={e => setFilters(p => ({...p, search: e.target.value}))}/>
        </div>
        
        <div className="hrms-btn-group" style={{ marginLeft: 'auto' }}>
          <div style={{ display: 'flex', background: '#f3f4f6', padding: '4px', borderRadius: '6px', marginRight: '8px' }}>
            <button type="button" className={`hrms-btn-sm ${viewMode==='kanban' ? 'btn-pay' : 'btn-undo'}`} style={{ margin:0 }} onClick={() => setViewMode('kanban')} title="Kanban View"><HrmsIcon name="layout" size={14} /></button>
            <button type="button" className={`hrms-btn-sm ${viewMode==='table' ? 'btn-pay' : 'btn-undo'}`} style={{ margin:0 }} onClick={() => setViewMode('table')} title="List View"><HrmsIcon name="list" size={14} /></button>
          </div>
          <button type="button" className="hrms-btn-sm btn-primary" onClick={() => setNewTicketOpen(true)}>
            <HrmsIcon name="plus" size={14} /> Raise Request
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'kanban' ? (
        <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '12px' }}>
          {FLOW.map(s => renderKanbanCol(s))}
        </div>
      ) : (
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Employee</th>
                <th>Category</th>
                <th>Status/Priority</th>
                <th>SLA Timer</th>
                <th>Assigned To</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => {
                const sla = getSLAInfo(t);
                return (
                  <tr key={t.id} onClick={() => setSelectedTicket(t)} style={{ cursor: 'pointer' }}>
                    <td><strong>{t.subject}</strong><div style={{ fontSize: '11px', color: '#6b7280' }}>{t.id?.slice(0, 8)} • {fmtDate(t.openedAt || t.createdAt)}</div></td>
                    <td>{t.employeeName}<div style={{ fontSize: '11px', color: '#6b7280' }}>{t.employeeId}</div></td>
                    <td><span className="hrms-dept-pill">{t.category}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <span className={`hrms-badge ${t.status === 'Resolved' ? 'badge-paid' : t.status === 'In Progress' ? 'badge-draft' : 'badge-type-night'}`}>{t.status}</span>
                        <span className={`hrms-badge ${getPriorityBadgeClass(t.priority)}`}>{t.priority}</span>
                      </div>
                    </td>
                    <td><span style={{ color: sla.color, fontSize: '12px', fontWeight: 500 }}>{sla.text}</span></td>
                    <td>{t.assignedTo || 'Unassigned'}</td>
                    <td onClick={e => e.stopPropagation()}>
                      {t.status !== 'Resolved' && (
                        <div className="hrms-btn-group">
                          <button type="button" className="hrms-btn-sm btn-pay" onClick={() => advance(t)} title="Advance Stage">
                            <HrmsIcon name="chevronRight" size={14} />
                          </button>
                          {t.status === 'In Progress' && (
                            <button type="button" className="hrms-btn-sm btn-print" onClick={() => setResolutionFor(t.id)} title="Resolve">
                              <HrmsIcon name="check" size={14} />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="hrms-kanban-empty">No tickets match the criteria.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* New Ticket Modal */}
      {newTicketOpen && (
        <div className="hrms-modal-overlay" onClick={() => setNewTicketOpen(false)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', padding: 24 }}>
            <h3 className="hrms-card-title"><HrmsIcon name="messageCircle" size={16} /> New Helpdesk Ticket</h3>
            <form onSubmit={handleCreateTicket} className="hrms-form-stack hrms-theme-editor" style={{ marginTop: '16px' }}>
              <label className="hrms-theme-field-label">Requester
                <select className="hrms-cell-input" value={newTicket.employeeId} onChange={e => setNewTicket(p => ({ ...p, employeeId: e.target.value }))}>
                  <option value="" disabled>Select Employee</option>
                  {employees.map(e => <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId})</option>)}
                </select>
                {ticketErrors.employeeId && <span style={{ color: '#dc2626', fontSize: '11px', fontWeight: 500 }}>{ticketErrors.employeeId}</span>}
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <label className="hrms-theme-field-label">Category
                  <select className="hrms-cell-input" style={ticketErrors.category ? { borderColor: '#dc2626' } : {}} value={newTicket.category} onChange={e => { setNewTicket(p => ({ ...p, category: e.target.value })); setTicketErrors(p => ({...p, category: null})); }}>
                    {HELPDESK_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {ticketErrors.category && <span style={{ color: '#dc2626', fontSize: '11px', fontWeight: 500 }}>{ticketErrors.category}</span>}
                </label>

                <label className="hrms-theme-field-label">Priority
                  <select className="hrms-cell-input" style={ticketErrors.priority ? { borderColor: '#dc2626' } : {}} value={newTicket.priority} onChange={e => { setNewTicket(p => ({ ...p, priority: e.target.value })); setTicketErrors(p => ({...p, priority: null})); }}>
                    {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  {ticketErrors.priority && <span style={{ color: '#dc2626', fontSize: '11px', fontWeight: 500 }}>{ticketErrors.priority}</span>}
                </label>
              </div>

              <label className="hrms-theme-field-label">Subject
                <input type="text" required className="hrms-cell-input" style={ticketErrors.subject ? { borderColor: '#dc2626' } : {}} value={newTicket.subject} onChange={e => { setNewTicket(p => ({ ...p, subject: e.target.value })); setTicketErrors(p => ({...p, subject: null})); }} placeholder="Brief summary of the issue..." />
                {ticketErrors.subject && <span style={{ color: '#dc2626', fontSize: '11px', fontWeight: 500 }}>{ticketErrors.subject}</span>}
              </label>

              <label className="hrms-theme-field-label">Description
                <textarea className="hrms-cell-input" rows={4} style={ticketErrors.detail ? { borderColor: '#dc2626' } : {}} value={newTicket.detail} onChange={e => { setNewTicket(p => ({ ...p, detail: e.target.value })); setTicketErrors(p => ({...p, detail: null})); }} placeholder="Full details, rationale, or context..." />
                {ticketErrors.detail && <span style={{ color: '#dc2626', fontSize: '11px', fontWeight: 500 }}>{ticketErrors.detail}</span>}
              </label>

              <div className="hrms-btn-group hrms-mt" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setNewTicketOpen(false)}>Cancel</button>
                <button type="submit" disabled={isSubmitting} className="hrms-btn-sm btn-primary">
                  {isSubmitting ? 'Creating...' : 'Create Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ticket Detail Modal */}
      {selectedTicket && (
        <div className="hrms-modal-overlay" onClick={() => setSelectedTicket(null)}>
          <div className="hrms-modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e5e7eb', paddingBottom: '12px', marginBottom: '16px' }}>
              <div>
                <h3 className="hrms-card-title" style={{ margin: 0, fontSize: '18px' }}>{selectedTicket.subject}</h3>
                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>Ticket ID: {selectedTicket.id} • Opened {fmtDate(selectedTicket.openedAt || selectedTicket.createdAt)}</div>
              </div>
              <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setSelectedTicket(null)}><HrmsIcon name="x" size={14}/></button>
            </div>

            <div className="hrms-grid-2" style={{ marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Requester</div>
                <div style={{ fontWeight: 500 }}>{selectedTicket.employeeName}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>{selectedTicket.employeeId}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Category & Priority</div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="hrms-dept-pill">{selectedTicket.category}</span>
                  <span className={`hrms-badge ${getPriorityBadgeClass(selectedTicket.priority)}`}>{selectedTicket.priority}</span>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Description</div>
              <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '6px', fontSize: '13px', whiteSpace: 'pre-wrap', border: '1px solid #e5e7eb' }}>
                {selectedTicket.detail || 'No description provided.'}
              </div>
            </div>

            {selectedTicket.resolution && (
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Resolution Notes</div>
                <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '6px', fontSize: '13px', border: '1px solid #bbf7d0', color: '#166534' }}>
                  <HrmsIcon name="shieldCheck" size={14} /> <span style={{ marginLeft: '4px' }}>{selectedTicket.resolution}</span>
                  <div style={{ fontSize: '11px', marginTop: '4px', color: '#166534', opacity: 0.8 }}>Resolved at: {fmtDate(selectedTicket.resolvedAt)}</div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: '#6b7280' }}>Status:</span>
                <span className={`hrms-badge ${selectedTicket.status === 'Resolved' ? 'badge-paid' : 'badge-draft'}`}>{selectedTicket.status}</span>
              </div>
              
              <div className="hrms-btn-group">
                {selectedTicket.status === 'Open' && (
                  <button type="button" className="hrms-btn-sm btn-pay" onClick={() => advance(selectedTicket)}>Start Processing</button>
                )}
                {selectedTicket.status === 'In Progress' && (
                  <button type="button" className="hrms-btn-sm btn-print" onClick={() => { setResolutionFor(selectedTicket.id); setResolutionText(''); }}>Resolve Ticket</button>
                )}
                {selectedTicket.status !== 'Resolved' && (
                  <select className="hrms-stage-select" style={{ margin: 0, height: '32px' }} value={selectedTicket.priority} onChange={(e) => setField(selectedTicket.id, { priority: e.target.value })}>
                    {PRIORITIES.map(p => <option key={p} value={p}>Set {p}</option>)}
                  </select>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resolution Modal */}
      {resolutionFor != null && (
        <div className="hrms-modal-overlay" onClick={() => setResolutionFor(null)}>
          <div className="hrms-modal-content hrms-modal-slim hrms-theme-editor" onClick={e => e.stopPropagation()} style={{ padding: 24 }}>
            <h3 className="hrms-card-title"><HrmsIcon name="check" size={16} /> Resolve Ticket</h3>
            <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '12px' }}>Please provide final notes or actions taken to resolve this request.</p>
            <label className="hrms-theme-field-label">Resolution Notes
              <textarea
                className="hrms-cell-input"
                rows={3}
                value={resolutionText}
                onChange={e => setResolutionText(e.target.value)}
                placeholder="e.g. Generated salary certificate and emailed to employee."
              />
            </label>
            <div className="hrms-btn-group hrms-mt" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setResolutionFor(null)}>Cancel</button>
              <button type="button" className="hrms-btn-sm btn-pay" onClick={resolve}>Confirm Resolution</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
