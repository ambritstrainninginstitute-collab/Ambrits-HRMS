import * as React from 'react';
import { CheckCircle2, MessageCircle, Plus, X } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { helpdeskTickets } from '../data/hrmsFixtures';

/**
 * HRHelpdeskTemplate — content mirror of the REAL 'HR Helpdesk' screen
 * (HRHelpdesk.jsx): 4 KPI cards (Open Tickets / In Progress / Resolved
 * Today / SLA Breaches) → filter toolbar (All Categories w/ the real
 * HELPDESK_CATEGORIES, All Priorities Low–Critical, All Statuses
 * Open/In Progress/Resolved, All Employees, "Search subject or ID...",
 * Kanban/List view toggle + Raise Request) → Kanban board (3 FLOW columns
 * with count badges, priority-coloured cards: subject, priority badge,
 * employee, category pill, SLA text like "26h elapsed (Warning)") or table
 * (Subject, Employee, Category, Status/Priority, SLA Timer, Assigned To,
 * Actions) → New Helpdesk Ticket modal (Requester, Category, Priority,
 * Subject, Description, Create Ticket) → Ticket detail modal (Requester,
 * Category & Priority, Description, Resolution Notes, Start Processing /
 * Resolve Ticket / Set <priority>) → Resolve Ticket modal (Resolution
 * Notes, Confirm Resolution). UI only.
 */

const HELPDESK_CATEGORIES = ['Salary Certificate', 'Student Incentive Verification', 'Attendance Regularization', 'Profile Update', 'Resource Request'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const FLOW = ['Open', 'In Progress', 'Resolved'];

// Fixture rows extended with the fields the real screen renders.
const TICKETS = helpdeskTickets.map((t, i) => ({
  ...t,
  id: `HD-${String(i + 1).padStart(2, '0')}-x7f${i}`,
  assignedTo: t.status === 'Resolved' ? 'HR Desk' : t.status === 'In Progress' ? 'HR Desk' : null,
  resolution: t.status === 'Resolved' ? 'Profile updated and confirmed with the employee.' : null,
  resolvedAt: t.status === 'Resolved' ? new Date().toISOString() : null,
  priority: t.priority === 'Urgent' ? 'Critical' : t.priority === 'High' ? 'High' : t.priority === 'Medium' ? 'Medium' : 'Low',
}));

const slaHours = (t) => Math.floor((Date.now() - new Date(t.createdAt)) / 3600000);
const slaInfo = (t) => {
  if (t.status === 'Resolved') return { text: 'Resolved', cls: 'text-slate-500' };
  const h = slaHours(t);
  if (h > 48) return { text: `${h}h elapsed (Breached)`, cls: 'text-red-600 font-bold' };
  if (h > 24) return { text: `${h}h elapsed (Warning)`, cls: 'text-amber-600 font-bold' };
  return { text: `${h}h elapsed`, cls: 'text-emerald-600 font-semibold' };
};
const PRI_CLS = { Low: 'bg-slate-100 text-slate-600', Medium: 'bg-blue-100 text-blue-700', High: 'bg-amber-100 text-amber-700', Critical: 'bg-red-100 text-red-700' };
const PRI_BAR = { Low: 'border-l-slate-400', Medium: 'border-l-blue-500', High: 'border-l-amber-500', Critical: 'border-l-red-500' };

const openCount = TICKETS.filter((t) => t.status === 'Open').length;
const inProgCount = TICKETS.filter((t) => t.status === 'In Progress').length;
const resolvedToday = TICKETS.filter((t) => t.status === 'Resolved').length;
const slaBreaches = TICKETS.filter((t) => t.status !== 'Resolved' && slaHours(t) > 48).length;

export function HRHelpdeskTemplate() {
  const [viewMode, setViewMode] = React.useState('kanban');
  const [selected, setSelected] = React.useState(null);
  const [resolutionFor, setResolutionFor] = React.useState(null);
  // Real module keeps every modal hidden until its trigger: Raise Request,
  // a ticket card/row click, or the row's Resolve action.
  const [newTicketOpen, setNewTicketOpen] = React.useState(false);

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="HR Helpdesk" description="Employee service desk — raise, route and resolve HR requests with SLA tracking" />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Open Tickets</p><p className="text-ink text-2xl font-extrabold">{openCount}</p><p className={cn('text-[11px]', openCount > 10 ? 'text-amber-600' : 'text-muted')}>Needs assignment</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">In Progress</p><p className="text-ink text-2xl font-extrabold">{inProgCount}</p><p className="text-muted text-[11px]">Currently processing</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Resolved Today</p><p className="text-ink text-2xl font-extrabold">{resolvedToday}</p><p className="text-muted text-[11px]">Closed in last 24h</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">SLA Breaches</p><p className={cn('text-2xl font-extrabold', slaBreaches > 0 ? 'text-red-600' : 'text-ink')}>{slaBreaches}</p><p className="text-muted text-[11px]">&gt;48h unresolved</p></div>
      </div>

      {/* Toolbar & filters */}
      <div className="bg-card border-line flex flex-wrap items-center gap-2.5 rounded-xl border p-3.5 shadow-sm">
        <select className="border-line rounded-lg border px-3 py-1.5 text-xs"><option>All Categories</option>{HELPDESK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="border-line rounded-lg border px-3 py-1.5 text-xs"><option>All Priorities</option>{PRIORITIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="border-line rounded-lg border px-3 py-1.5 text-xs"><option>All Statuses</option>{FLOW.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="border-line rounded-lg border px-3 py-1.5 text-xs"><option>All Employees</option>{['Habiba', 'AL Hannan', 'Safa Mahveen', 'SYID', 'Sabita'].map((c) => <option key={c}>{c}</option>)}</select>
        <input placeholder="Search subject or ID..." className="border-line min-w-52 flex-1 rounded-lg border px-3 py-1.5 text-xs" />
        <div className="bg-muted/50 ml-auto flex gap-1 rounded-lg p-1">
          <button type="button" onClick={() => setViewMode('kanban')} className={cn('rounded px-2.5 py-1 text-xs font-bold', viewMode === 'kanban' ? 'bg-card text-ink shadow-sm' : 'text-muted')} title="Kanban View">▦</button>
          <button type="button" onClick={() => setViewMode('table')} className={cn('rounded px-2.5 py-1 text-xs font-bold', viewMode === 'table' ? 'bg-card text-ink shadow-sm' : 'text-muted')} title="List View">☰</button>
        </div>
        <Button variant="default" size="sm" className="font-bold" onClick={() => setNewTicketOpen(true)}><Plus /> Raise Request</Button>
      </div>

      {viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {FLOW.map((status) => {
            const col = TICKETS.filter((t) => t.status === status);
            return (
              <div key={status} className="w-72 shrink-0">
                <h4 className="text-ink mb-2.5 flex items-center gap-2 text-sm font-bold">{status} <Badge className="bg-slate-100 text-slate-600">{col.length}</Badge></h4>
                <div className="flex flex-col gap-3">
                  {col.map((t) => {
                    const sla = slaInfo(t);
                    return (
                      <button key={t.id} type="button" onClick={() => setSelected(t)} className={cn('bg-card border-line hover:border-primary/40 rounded-xl border border-l-4 p-3 text-left shadow-sm transition-colors', PRI_BAR[t.priority])}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-ink text-[13px] leading-snug font-bold">{t.subject}</p>
                          <Badge className={cn('shrink-0 text-[10px]', PRI_CLS[t.priority])}>{t.priority}</Badge>
                        </div>
                        <div className="text-muted mt-2 text-xs">{t.employeeName}<br /><span className="bg-primary/10 text-primary mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold">{t.category}</span></div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px]">
                          <span className={sla.cls}>{sla.text}</span>
                          <span className="text-muted">{new Date(t.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                        </div>
                      </button>
                    );
                  })}
                  {col.length === 0 && <div className="text-muted border-line rounded-xl border border-dashed py-6 text-center text-xs">No {status.toLowerCase()} tickets</div>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-card border-line overflow-hidden rounded-xl border shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  <th className="px-4 py-2.5">Subject</th><th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Category</th><th className="px-4 py-2.5">Status/Priority</th><th className="px-4 py-2.5">SLA Timer</th><th className="px-4 py-2.5">Assigned To</th><th className="px-4 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {TICKETS.map((t) => {
                  const sla = slaInfo(t);
                  return (
                    <tr key={t.id} className="border-line cursor-pointer border-t hover:bg-surface/50" onClick={() => setSelected(t)}>
                      <td className="px-4 py-3"><p className="text-ink font-bold">{t.subject}</p><p className="text-muted text-[11px]">{t.id.slice(0, 8)} • {new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p></td>
                      <td className="px-4 py-3">{t.employeeName}<p className="text-muted text-[11px]">{t.employeeId}</p></td>
                      <td className="px-4 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-[10px] font-bold">{t.category}</span></td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <Badge className={t.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : t.status === 'In Progress' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}>{t.status}</Badge>
                          <Badge className={cn('text-[10px]', PRI_CLS[t.priority])}>{t.priority}</Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className={sla.cls}>{sla.text}</span></td>
                      <td className="px-4 py-3">{t.assignedTo || 'Unassigned'}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        {t.status !== 'Resolved' && (
                          <div className="flex gap-1.5">
                            <Button variant="default" size="sm" className="h-7 px-2" title="Advance Stage">›</Button>
                            {t.status === 'In Progress' && <Button variant="outline" size="sm" className="h-7 px-2" title="Resolve">✓</Button>}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {TICKETS.length === 0 && <tr><td colSpan={7} className="text-muted px-4 py-8 text-center text-xs">No tickets match the criteria.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Helpdesk Ticket — overlay modal, opens from Raise Request (real: Requester → Category/Priority → Subject → Description) */}
      {newTicketOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setNewTicketOpen(false)}>
      <div className="bg-card border-line flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><MessageCircle className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">New Helpdesk Ticket</h3>
            <p className="text-xs text-white/75">Raise an HR request — routed to the right owner with SLA tracking.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setNewTicketOpen(false)}><X className="size-4.5" /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
          <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Requester</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs"><option disabled>Select Employee</option>{['Habiba (AMB-001)', 'AL Hannan (AMB-002)', 'Safa Mahveen (AMB-003)', 'SYID (AMB-004)', 'Sabita (AMB-005)'].map((o) => <option key={o}>{o}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Category</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{HELPDESK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Priority</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{PRIORITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          </div>
          <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Subject</span><input placeholder="Brief summary of the issue..." className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
          <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Description</span><textarea rows={4} placeholder="Full details, rationale, or context..." className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setNewTicketOpen(false)}>Cancel</Button>
            <Button variant="default" size="sm">Create Ticket</Button>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Ticket detail — overlay modal, opens from a ticket card/row click */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setSelected(null)}>
        <div className="bg-card border-line flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="ds-gradient flex shrink-0 items-start justify-between gap-3 rounded-t-xl p-5 text-white">
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold">{selected.subject}</h3>
              <p className="mt-1 text-xs text-white/75">Ticket ID: {selected.id} • Opened {new Date(selected.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
            <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setSelected(null)}><X className="size-4.5" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-2 gap-4">
            <div><p className="text-muted mb-1 text-xs">Requester</p><p className="text-ink text-sm font-medium">{selected.employeeName}</p><p className="text-muted text-xs">{selected.employeeId}</p></div>
            <div><p className="text-muted mb-1 text-xs">Category &amp; Priority</p><div className="flex items-center gap-2"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-[10px] font-bold">{selected.category}</span><Badge className={cn('text-[10px]', PRI_CLS[selected.priority])}>{selected.priority}</Badge></div></div>
          </div>
          <div className="mt-4"><p className="text-muted mb-1 text-xs">Description</p><div className="bg-surface border-line rounded-lg border p-3 text-[13px] whitespace-pre-wrap">{selected.detail}</div></div>
          {selected.resolution && (
            <div className="mt-4"><p className="text-muted mb-1 text-xs">Resolution Notes</p><div className="border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg border p-3 text-[13px]">✓ {selected.resolution}<p className="mt-1 text-[11px] opacity-80">Resolved at: {new Date(selected.resolvedAt).toLocaleString('en-IN')}</p></div></div>
          )}
          <div className="border-line mt-5 flex items-center justify-between gap-3 border-t pt-4">
            <div className="flex items-center gap-2"><span className="text-muted text-xs">Status:</span><Badge className={selected.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>{selected.status}</Badge></div>
            <div className="flex items-center gap-2">
              {selected.status === 'Open' && <Button variant="default" size="sm">Start Processing</Button>}
              {selected.status === 'In Progress' && <Button variant="outline" size="sm" onClick={() => setResolutionFor(selected)}>Resolve Ticket</Button>}
              {selected.status !== 'Resolved' && <select className="border-line rounded-lg border px-2 py-1.5 text-xs">{PRIORITIES.map((p) => <option key={p}>Set {p}</option>)}</select>}
            </div>
          </div>
          </div>
        </div>
        </div>
      )}

      {/* Resolve Ticket — overlay modal, opens from a ticket's Resolve action */}
      {resolutionFor && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setResolutionFor(null)}>
      <div className="bg-card border-line flex w-full max-w-md flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><CheckCircle2 className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Resolve Ticket</h3>
            <p className="text-xs text-white/75">Provide final notes or actions taken to resolve this request.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setResolutionFor(null)}><X className="size-4.5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Resolution Notes</span><textarea rows={3} placeholder="e.g. Generated salary certificate and emailed to employee." className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
        <div className="mt-4 flex justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={() => setResolutionFor(null)}>Cancel</Button>
          <Button variant="default" size="sm" onClick={() => setResolutionFor(null)}>Confirm Resolution</Button>
        </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
