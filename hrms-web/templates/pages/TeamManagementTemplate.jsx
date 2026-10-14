import * as React from 'react';
import { Calendar, ClipboardList, Fingerprint, MessageCircle, Pencil, ShieldCheck, TrendingUp, Users, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

/**
 * TeamManagementTemplate — content mirror of the REAL 'HR Manager / Team
 * Management' screen (web/src/modules/hrms/components/team/TeamManagement.jsx):
 * Manager Switcher header → team KPI cards → Manager Actions hub → My Team →
 * Team Leave → Team Attendance Review → Approve Requests → Performance
 * Information → Team Goals (+ Set Goal form) → Performance Feedback. UI only.
 */

const fmt = (iso) => {
  if (!iso) return '—';
  const [, m, d] = iso.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]}`;
};

const TEAM = [
  { employeeId: 'AMB-002', name: 'AL Hannan', role: 'Counselor', status: 'Active', today: 'IN 10:00 AM', leaveYtd: 2, rating: 4.3, goalsOwned: 1, avgProgress: 58 },
  { employeeId: 'AMB-003', name: 'Safa Mahveen', role: 'Trainer', status: 'Active', today: 'Left (in 09:22 AM)', leaveYtd: 1, rating: 4.1, goalsOwned: 1, avgProgress: 72 },
  { employeeId: 'AMB-005', name: 'Sabita', role: 'Maid', status: 'Active', today: 'Left (in 08:28 AM)', leaveYtd: 0, rating: null, goalsOwned: 0, avgProgress: null },
];

export function TeamManagementTemplate() {
  const [goals, setGoals] = React.useState([
    { id: 'G1', title: '30 admissions in September cycle', owner: 'AL Hannan', status: 'At Risk', progress: 58, dueDate: '2026-09-30' },
    { id: 'G2', title: 'Raise batch avg speaking score to 7.0', owner: 'Safa Mahveen', status: 'On Track', progress: 72, dueDate: '2026-10-31' },
  ]);
  const [requests, setRequests] = React.useState([]);
  const [goalTitle, setGoalTitle] = React.useState('');
  const [goalDue, setGoalDue] = React.useState('');
  // Assign Lead / Department modal (real: opens from the header button or a row's Reassign)
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignForm, setAssignForm] = React.useState({ employeeId: '', department: 'Academic Faculty & Counseling', manager: 'Rashad Ahmed', designation: '' });
  const STAFF_OPTIONS = [
    'AL Hannan (AMB-002 • Counseling)',
    'Habiba (AMB-001 • Counseling)',
    'Safa Mahveen (AMB-003 • Trainer)',
    'SYID (AMB-004 • Overseas)',
    'Sabita (AMB-005 • Housekeeping)',
  ];
  // Performance Feedback live list (real: manager submits via the form below)
  const [feedback, setFeedback] = React.useState([
    { name: 'Habiba', rating: 5, note: 'Outstanding batch coordination during the September fast-track.', from: 'Rashad Ahmed', date: '2026-09-24' },
    { name: 'Safa Mahveen', rating: 4, note: 'Strong demo session; keep tightening rubric pacing.', from: 'Habiba', date: '2026-09-19' },
  ]);
  const [fbForm, setFbForm] = React.useState({ employeeId: '', rating: '4', note: '' });

  const onTrack = goals.filter((g) => g.status === 'On Track').length;
  const atRisk = goals.filter((g) => g.status === 'At Risk').length;

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="HR Manager / Team Management" description="Ambrits Training Institute • Production Isolated Portal" />

      {/* Manager switcher header */}
      <div className="bg-card border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 shadow-sm md:px-5">
        <div className="flex items-center gap-3">
          <span className="ds-gradient flex size-10 items-center justify-center rounded-full text-sm font-bold text-white">RA</span>
          <div>
            <h4 className="text-ink text-[15px] font-bold">Rashad Ahmed — Manager / Lead</h4>
            <p className="text-muted text-xs"><code>AMB-000</code> • Director • Administration</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <label className="text-muted text-xs font-semibold">Inspect Manager Pod:</label>
          <select className="border-line bg-card rounded-lg border px-2.5 py-2 text-xs">
            {['AL Hannan (Counseling)', 'Habiba (Counseling)', 'Safa Mahveen (Trainer)', 'SYID (Overseas)', 'Sabita (Housekeeping)'].map((n) => <option key={n}>{n}</option>)}
          </select>
        </div>
      </div>

      {/* Team summary KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Team Members', val: String(TEAM.length), sub: 'Administration Roster' },
          { label: 'Team Attendance Today', val: `3/${TEAM.length}`, sub: 'Present incl. late punches' },
          { label: 'Pending Approvals', val: '0', sub: 'Requests + team leave' },
          { label: 'Goals On Track', val: `${onTrack}/${goals.length}`, sub: `${atRisk} at risk` },
        ].map((k) => (
          <div key={k.label} className="bg-card border-line rounded-xl border p-4 shadow-sm">
            <p className="text-muted text-[11.5px] font-bold tracking-wide uppercase">{k.label}</p>
            <p className="text-ink mt-1 text-[26px] leading-none font-extrabold">{k.val}</p>
            <p className="text-muted/80 mt-1.5 text-[11.5px]">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Manager actions */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <h3 className="text-ink flex items-center gap-2 text-base font-bold"><ShieldCheck className="size-4" /> Manager Actions</h3>
        <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {[
            { label: 'Approve Leave', icon: Calendar, hint: '0 pending' },
            { label: 'Review Attendance', icon: Fingerprint, hint: '1 to review' },
            { label: 'Approve Requests', icon: ClipboardList, hint: `${requests.length} in queue` },
            { label: 'Set Goals', icon: TrendingUp, hint: `${goals.length} active` },
          ].map((a) => {
            const Icon = a.icon;
            return (
              <button key={a.label} type="button" className="border-line hover:border-primary/40 flex flex-col items-center gap-1.5 rounded-xl border px-3 py-4 text-center transition-colors">
                <Icon className="text-primary size-5" />
                <span className="text-ink text-xs font-bold">{a.label}</span>
                <span className="text-muted text-[10.5px]">{a.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* My Team */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Users className="size-4" /> My Team</h3>
          <Button variant="default" size="sm" className="font-bold" onClick={() => { setAssignForm({ employeeId: 'AMB-002', department: 'Academic Faculty & Counseling', manager: 'Rashad Ahmed', designation: '' }); setAssignOpen(true); }}><Pencil /> Assign Lead / Department</Button>
        </div>
        <div className="border-line overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
              {['Member', 'Role', 'Status', 'Today', 'Leave (YTD)', 'Action'].map((h) => <th key={h} className="px-3.5 py-3">{h}</th>)}
            </tr></thead>
            <tbody>
              {TEAM.map((m) => (
                <tr key={m.employeeId} className="border-line border-t">
                  <td className="px-3.5 py-3"><strong>{m.name}</strong> <code className="text-muted text-[11px]">{m.employeeId}</code></td>
                  <td className="px-3.5 py-3 text-xs">{m.role}</td>
                  <td className="px-3.5 py-3"><Badge variant="accent">{m.status}</Badge></td>
                  <td className="px-3.5 py-3 text-xs">{m.today}</td>
                  <td className="px-3.5 py-3 text-xs">{m.leaveYtd} days</td>
                  <td className="px-3.5 py-3"><Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => { setAssignForm({ employeeId: m.employeeId, department: 'Academic Faculty & Counseling', manager: 'Rashad Ahmed', designation: m.role }); setAssignOpen(true); }}><Pencil /> Reassign</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Leave */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Calendar className="size-4" /> Team Leave</h3>
        <div className="border-line mt-3 overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
              {['Member', 'Type', 'Dates', 'Days', 'Reason', 'Status', 'Action'].map((h) => <th key={h} className="px-3.5 py-3">{h}</th>)}
            </tr></thead>
            <tbody>
              <tr className="border-line border-t">
                <td className="px-3.5 py-3"><strong>AL Hannan</strong></td>
                <td className="px-3.5 py-3"><span className="text-blue-600 text-xs font-bold">Casual Leave</span></td>
                <td className="px-3.5 py-3 text-xs">{fmt('2026-10-01')} → {fmt('2026-10-02')}</td>
                <td className="px-3.5 py-3 text-xs">2</td>
                <td className="text-muted max-w-60 truncate px-3.5 py-3 text-xs">Family wedding out of town.</td>
                <td className="px-3.5 py-3"><Badge variant="secondary">Pending</Badge></td>
                <td className="px-3.5 py-3"><div className="flex gap-1.5"><Button variant="default" size="sm" className="h-7 text-[11px]">Approve</Button><Button variant="outline" size="sm" className="h-7 text-[11px]">Reject</Button></div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Attendance Review */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Fingerprint className="size-4" /> Team Attendance Review <span className="bg-line text-muted rounded-full px-2 py-0.5 text-[11px] font-bold">1 to review</span></h3>
        <p className="text-muted mt-1 text-xs">Late arrivals, missing punches and pending corrections from the biometric register. Mark each record reviewed after checking.</p>
        <div className="border-line mt-3 overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
              {['Member', 'Date', 'In / Out', 'Status', 'Source', 'Flag', 'Review'].map((h) => <th key={h} className="px-3.5 py-3">{h}</th>)}
            </tr></thead>
            <tbody>
              <tr className="border-line bg-amber-50/40 border-t">
                <td className="px-3.5 py-3"><strong>Safa Mahveen</strong></td>
                <td className="px-3.5 py-3 text-xs">{fmt('2026-09-28')}</td>
                <td className="px-3.5 py-3 text-xs">09:22 AM / 06:00 PM</td>
                <td className="px-3.5 py-3"><Badge variant="secondary">Late</Badge></td>
                <td className="px-3.5 py-3 text-xs">Hikvision Terminal</td>
                <td className="px-3.5 py-3"><span className="bg-amber-100 text-amber-700 rounded px-1.5 py-0.5 text-[11px] font-bold">Late arrival</span></td>
                <td className="px-3.5 py-3"><Button variant="default" size="sm" className="h-7 text-[11px]">Mark Reviewed</Button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Approve Requests */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <h3 className="text-ink flex items-center gap-2 text-base font-bold"><ClipboardList className="size-4" /> Approve Requests</h3>
        <div className="mt-3 flex flex-col gap-2.5">
          {requests.map((a) => (
            <div key={a.id} className="bg-surface border-line flex items-center justify-between rounded-xl border p-3.5">
              <div><p className="text-sm font-bold">{a.employee} · <span className="text-blue-600">{a.type}</span></p><p className="text-muted text-xs">{a.detail} · {fmt(a.submittedAt)}</p></div>
              <div className="flex gap-1.5"><Button variant="default" size="sm" className="h-7 text-[11px]">Approve</Button><Button variant="outline" size="sm" className="h-7 text-[11px]">Reject</Button></div>
            </div>
          ))}
          {requests.length === 0 && <div className="border-line text-muted bg-surface rounded-xl border border-dashed py-8 text-center text-sm">Queue clear — nothing awaiting approval</div>}
        </div>
      </div>

      {/* Performance Information */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <h3 className="text-ink flex items-center gap-2 text-base font-bold"><TrendingUp className="size-4" /> Performance Information</h3>
        <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {TEAM.map((m) => (
            <div key={m.employeeId} className="border-line bg-surface rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <strong className="text-ink text-sm">{m.name}</strong>
                <Badge variant="accent">present</Badge>
              </div>
              <p className="text-muted mt-0.5 text-xs">{m.role}</p>
              <div className="border-line mt-2.5 flex items-center justify-between border-t pt-2 text-xs">
                <span className="text-muted">Rating</span>
                <span className="text-ink font-bold">{m.rating ? `${'★'.repeat(Math.round(m.rating))} ${m.rating.toFixed(1)}` : 'no feedback yet'}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="text-muted">Goals owned</span>
                <span className="text-ink font-semibold">{m.goalsOwned}{m.avgProgress != null ? ` · avg ${m.avgProgress}%` : ''}</span>
              </div>
              {m.avgProgress != null && (
                <div className="bg-line mt-2 h-1.5 overflow-hidden rounded-full">
                  <div className="bg-primary h-full rounded-full" style={{ width: `${m.avgProgress}%` }} />
                </div>
              )}
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="text-muted">Approved leave (cycle)</span>
                <span className="text-ink font-semibold">{m.leaveYtd} days</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Team Goals */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <h3 className="text-ink flex items-center gap-2 text-base font-bold"><TrendingUp className="size-4" /> Team Goals</h3>
        <div className="mt-3 flex flex-col gap-2.5">
          {goals.map((g) => (
            <div key={g.id} className="bg-surface border-line rounded-xl border p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink text-sm font-bold">{g.title}</span>
                <Badge variant={g.status === 'On Track' ? 'accent' : 'destructive'}>{g.status}</Badge>
              </div>
              <div className="bg-line mt-2 h-1.5 overflow-hidden rounded-full">
                <div className="bg-primary h-full rounded-full" style={{ width: `${g.progress}%` }} />
              </div>
              <p className="text-muted mt-1.5 text-[11px]">Owner {g.owner} · due {fmt(g.dueDate)} · {g.progress}%</p>
            </div>
          ))}
        </div>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!goalTitle.trim()) return;
            setGoals((p) => [...p, { id: `G-${Date.now()}`, title: goalTitle.trim(), owner: 'Unassigned', status: 'On Track', progress: 0, dueDate: goalDue || '2026-12-31' }]);
            setGoalTitle('');
            setGoalDue('');
          }}
        >
          <input value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder="New goal title" className="border-line bg-surface min-w-55 flex-1 rounded-md border px-3 py-2 text-sm" />
          <input type="date" value={goalDue} onChange={(e) => setGoalDue(e.target.value)} className="border-line bg-surface rounded-md border px-3 py-2 text-sm" />
          <Button type="submit" variant="default" size="sm" className="font-bold">Set Goal</Button>
        </form>
      </div>

      {/* Performance Feedback — real: list + manager submit form (member / rating / note) */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <h3 className="text-ink flex items-center gap-2 text-base font-bold"><MessageCircle className="size-4" /> Performance Feedback</h3>
        <div className="mt-3 flex flex-col gap-2.5">
          {feedback.map((f, i) => (
            <div key={`${f.name}-${i}`} className="bg-surface border-line rounded-xl border p-3.5">
              <p className="text-ink text-sm font-bold">{f.name} · {'★'.repeat(f.rating)}</p>
              <p className="text-ink/85 mt-1 text-xs">{f.note}</p>
              <p className="text-muted mt-1 text-[11px]">{f.from} · {fmt(f.date)}</p>
            </div>
          ))}
          {feedback.length === 0 && <div className="border-line text-muted bg-surface rounded-xl border border-dashed py-8 text-center text-sm">No feedback recorded yet this cycle.</div>}
        </div>
        <form
          className="border-line mt-3 flex flex-wrap gap-2 border-t pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!fbForm.employeeId || !fbForm.note.trim()) return;
            setFeedback((p) => [{ name: fbForm.employeeId, rating: Number(fbForm.rating), note: fbForm.note.trim(), from: 'Rashad Ahmed', date: new Date().toISOString().slice(0, 10) }, ...p]);
            setFbForm({ employeeId: '', rating: '4', note: '' });
          }}
        >
          <select value={fbForm.employeeId} onChange={(e) => setFbForm((p) => ({ ...p, employeeId: e.target.value }))} className="border-line bg-surface rounded-md border px-3 py-2 text-sm">
            <option value="">Select team member…</option>
            {TEAM.map((m) => <option key={m.employeeId} value={m.name}>{m.name}</option>)}
          </select>
          <select value={fbForm.rating} onChange={(e) => setFbForm((p) => ({ ...p, rating: e.target.value }))} className="border-line bg-surface rounded-md border px-3 py-2 text-sm">
            {[5, 4.5, 4, 3.5, 3, 2.5, 2].map((r) => <option key={r} value={String(r)}>{r} ★</option>)}</select>
          <input value={fbForm.note} onChange={(e) => setFbForm((p) => ({ ...p, note: e.target.value }))} placeholder="Feedback note" className="border-line bg-surface min-w-55 flex-1 rounded-md border px-3 py-2 text-sm" />
          <Button type="submit" variant="default" size="sm" className="font-bold">Give Feedback</Button>
        </form>
      </div>

      {/* Assign Department & Reporting Line modal (real form, opens from "Assign Lead / Department" or a row's Reassign) */}
      {assignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setAssignOpen(false)}>
          <div className="bg-card border-line flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Users className="size-4.5" /></span>
              <div className="flex-1">
                <h3 className="text-base font-bold">Assign Department &amp; Reporting Line</h3>
                <p className="text-xs text-white/75">Update organizational reporting structure and pod assignment.</p>
              </div>
              <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setAssignOpen(false)}><X className="size-4.5" /></button>
            </div>
            <form className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-6" onSubmit={(e) => { e.preventDefault(); setAssignOpen(false); }}>
              <label className="block">
                <span className="text-ink mb-1.5 block text-xs font-semibold">Team Member</span>
                <select required value={assignForm.employeeId} onChange={(e) => setAssignForm((p) => ({ ...p, employeeId: e.target.value }))} className="border-line w-full rounded-lg border px-3 py-2 text-[13px]">
                  <option value="">Select an employee…</option>
                  {STAFF_OPTIONS.map((o) => <option key={o} value={o.slice(0, 7)}>{o}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-ink mb-1.5 block text-xs font-semibold">Assigned Department</span>
                <select value={assignForm.department} onChange={(e) => setAssignForm((p) => ({ ...p, department: e.target.value }))} className="border-line w-full rounded-lg border px-3 py-2 text-[13px]">
                  {['Academic Faculty & Counseling', 'Student Counseling & Admissions', 'Academic Faculty', 'Overseas & PTE Faculty', 'Campus Operations', 'Executive Leadership'].map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-ink mb-1.5 block text-xs font-semibold">Reporting Lead / Manager</span>
                <select value={assignForm.manager} onChange={(e) => setAssignForm((p) => ({ ...p, manager: e.target.value }))} className="border-line w-full rounded-lg border px-3 py-2 text-[13px]">
                  <option value="Rashad Ahmed">Rashad Ahmed (Institute Director / Owner)</option>
                  {['AL Hannan', 'Habiba', 'Safa Mahveen', 'SYID', 'Sabita'].filter((n) => !assignForm.employeeId.startsWith(n.slice(0, 3))).map((n) => {
                    const role = { 'AL Hannan': 'Counselor', 'Habiba': 'Counselor', 'Safa Mahveen': 'Trainer', 'SYID': 'Overseas Specialist', 'Sabita': 'Maid' }[n];
                    return <option key={n} value={n}>{n} ({role})</option>;
                  })}
                </select>
              </label>
              <label className="block">
                <span className="text-ink mb-1.5 block text-xs font-semibold">Designation / Job Title</span>
                <input value={assignForm.designation} onChange={(e) => setAssignForm((p) => ({ ...p, designation: e.target.value }))} placeholder="e.g. Senior Counselor & Faculty Lead" className="border-line w-full rounded-lg border px-3 py-2 text-[13px]" />
              </label>
              <div className="mt-2.5 flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setAssignOpen(false)}>Cancel</Button>
                <Button type="submit" variant="default" size="sm" className="font-bold">Save Reporting Line</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
