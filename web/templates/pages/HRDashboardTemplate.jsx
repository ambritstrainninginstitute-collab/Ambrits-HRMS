import * as React from 'react';
import {
  AlertTriangle, Banknote, Briefcase, Building2, Calendar, ClipboardList,
  Fingerprint, LayoutGrid, Layers, LogOut, Network, ShieldCheck, TrendingUp,
  User, Users, X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import {
  ROSTER, attendanceSnapshot, positionsSnapshot, payrollSnapshot,
  announcementsSnapshot, pendingApprovalsSnapshot, netThisCycle,
} from '../data/hrDashboardFixtures';

/**
 * HRDashboardTemplate — content mirror of the REAL 'HR Dashboard — Workforce
 * Overview' screen (web/src/modules/hrms/components/dashboard/HRDashboard.jsx
 * rendered from seed data). Every section, label, value and order matches:
 * Quick HR Actions → 9 KPI cards (with live drill-down lists) → Workforce
 * Composition & Department Breakdown → Pending Approvals / Attendance Today →
 * New Joiners / Birthdays & Anniversaries → Open Positions / Payroll Status →
 * Announcements composer. UI only: drill-downs toggle local state.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => {
  if (!iso) return '—';
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1] || ''}`;
};
const yearsSince = (iso) => Math.max(0, new Date().getFullYear() - Number(iso?.split('-')[0] || 0));

const KPI_TONE = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-emerald-50 text-emerald-600',
  slate: 'bg-slate-100 text-slate-600',
  amber: 'bg-amber-100 text-amber-600',
  red: 'bg-red-50 text-red-600',
  orange: 'bg-orange-50 text-orange-600',
  violet: 'bg-violet-50 text-violet-600',
  cyan: 'bg-cyan-50 text-cyan-600',
  emerald: 'bg-emerald-50 text-emerald-700',
};

// ── Computed values straight from the snapshot (same math as the real app) ──
const active = ROSTER.filter((e) => e.status !== 'Relieved' && e.status !== 'Withdrawn');
const present = attendanceSnapshot.filter((r) => r.state === 'present');
const left = attendanceSnapshot.filter((r) => r.state === 'left');
const onLeave = attendanceSnapshot.filter((r) => r.state === 'on-leave');
const absent = attendanceSnapshot.filter((r) => r.state === 'absent');
const late = attendanceSnapshot.filter((r) => r.state === 'late');
const attendanceRate = active.length ? Math.round((present.length / active.length) * 100) : 0;

const deptDistribution = Object.entries(
  active.reduce((acc, e) => {
    acc[e.department] = (acc[e.department] || 0) + 1;
    return acc;
  }, {}),
).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

const lifecycle = { Active: active.length, Confirmed: 0, Probation: 0, 'Notice Period': 0 };

const paid = payrollSnapshot.filter((r) => r.status === 'Paid').length;
const draft = payrollSnapshot.length - paid;
const openPositionsCount = positionsSnapshot.reduce((n, p) => n + p.openings, 0);

const newJoiners = [...active].sort((a, b) => (b.joiningDate || '').localeCompare(a.joiningDate || '')).slice(0, 4);
// No DOB in the seed snapshot → real screen shows "None in the next 90 days".
const birthdays = [];
const anniversaries = active
  .map((e) => ({ ...e, inDays: 95 }))
  .filter((e) => e.inDays <= 120)
  .slice(0, 4);

export function HRDashboardTemplate() {
  const [expandedKpi, setExpandedKpi] = React.useState(null);
  const [annTitle, setAnnTitle] = React.useState('');
  const [annBody, setAnnBody] = React.useState('');
  const [annPinned, setAnnPinned] = React.useState(false);
  const [posted, setPosted] = React.useState(announcementsSnapshot);

  const kpis = [
    { label: 'Total Employees', value: active.length, icon: Users, tone: 'blue', sub: `${ROSTER.length} incl. relieved`, roster: active, rosterType: 'employee' },
    { label: 'Present Today', value: present.length, icon: ShieldCheck, tone: 'green', sub: `of ${active.length} expected`, roster: present, rosterType: 'employee' },
    { label: 'Left for the Day', value: left.length, icon: LogOut, tone: 'slate', sub: 'Checked out already', roster: left, rosterType: 'employee' },
    { label: 'On Leave', value: onLeave.length, icon: Calendar, tone: 'amber', sub: 'Approved time off', roster: onLeave, rosterType: 'employee' },
    { label: 'Absent', value: absent.length, icon: AlertTriangle, tone: 'red', sub: 'No punch & no leave', roster: absent, rosterType: 'employee' },
    { label: 'Late Arrivals', value: late.length, icon: TrendingUp, tone: 'orange', sub: 'Checked in after shift start', roster: late, rosterType: 'employee' },
    { label: 'Pending Approvals', value: pendingApprovalsSnapshot.length, icon: ClipboardList, tone: 'violet', sub: 'Leave • claims • reviews', roster: pendingApprovalsSnapshot, rosterType: 'approval' },
    { label: 'Open Positions', value: openPositionsCount, icon: Briefcase, tone: 'cyan', sub: `${positionsSnapshot.length} requisitions`, roster: positionsSnapshot, rosterType: 'position' },
    { label: 'Payroll Status', value: `${paid}/${payrollSnapshot.length}`, icon: Banknote, tone: 'emerald', sub: `${draft} awaiting action`, roster: payrollSnapshot, rosterType: 'payroll' },
  ];

  const expanded = expandedKpi ? kpis.find((k) => k.label === expandedKpi) : null;

  const postAnnouncement = () => {
    if (!annTitle.trim()) return;
    setPosted((prev) => [{ id: `ANN-LOCAL-${prev.length + 1}`, title: annTitle.trim(), body: annBody.trim(), pinned: annPinned }, ...prev]);
    setAnnTitle('');
    setAnnBody('');
    setAnnPinned(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <HeaderTemplate title="HR Dashboard — Workforce Overview" description="Ambrits Training Institute • Production Isolated Portal" />

      {/* ── Quick HR Actions ── */}
      <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-ink flex items-center gap-1.5 text-xs font-extrabold tracking-wide uppercase">
            <LayoutGrid className="size-4" /> Quick HR Actions
          </span>
          <span className="text-muted text-xs">Instant pipeline shortcuts across HR modules</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <Button variant="accent" size="sm" className="justify-center font-bold"><Users /> Employee Roster</Button>
          <Button variant="outline" size="sm" className="justify-center font-bold"><Fingerprint /> Today Punches</Button>
          <Button variant="outline" size="sm" className="justify-center font-bold"><Calendar /> Leave Approvals</Button>
          <Button variant="outline" size="sm" className="justify-center font-bold"><Banknote /> Run Payroll</Button>
          <Button variant="outline" size="sm" className="justify-center font-bold"><Network /> Team & Pods</Button>
          <Button variant="outline" size="sm" className="justify-center font-bold"><Building2 /> Org Structure</Button>
        </div>
      </div>

      {/* ── KPI grid (9 cards, click = live drill-down) ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          const isOpen = expandedKpi === k.label;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => (k.roster.length ? setExpandedKpi(isOpen ? null : k.label) : undefined)}
              className="bg-card border-line hover:border-primary/40 rounded-xl border p-4 text-left shadow-sm transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className={cn('rounded-lg p-2.5', KPI_TONE[k.tone])}>
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-muted text-[11px] font-bold tracking-wide uppercase">{k.label}</p>
                  <p className="text-ink text-2xl leading-tight font-extrabold">{k.value}</p>
                  <p className="text-muted mt-0.5 text-xs">{k.sub}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Live drill-down for the expanded KPI ── */}
      {expanded && (
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-ink flex items-center gap-2 text-sm font-bold">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {expanded.label} — Live
            </h4>
            <button type="button" onClick={() => setExpandedKpi(null)} className="text-muted hover:text-ink flex items-center gap-1 text-xs">
              <X className="size-3.5" /> Close
            </button>
          </div>
          {expanded.roster.length === 0 ? (
            <p className="text-muted text-sm">Nothing in this list right now.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {expanded.roster.map((item, idx) => (
                <div key={item.employeeId || item.id || idx} className="border-line bg-surface flex flex-col items-start gap-0.5 rounded-lg border px-2.5 py-1.5">
                  <span className="text-ink text-[12.5px] font-bold">{item.name || item.title}</span>
                  <span className="text-muted text-[11px]">
                    {expanded.rosterType === 'employee' && (attendanceSnapshot.find((a) => a.employeeId === item.employeeId)?.label || item.department)}
                    {expanded.rosterType === 'position' && `${item.department} · ${item.openings} opening${item.openings !== 1 ? 's' : ''}`}
                    {expanded.rosterType === 'payroll' && item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Workforce Composition & Department Breakdown ── */}
      <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-ink flex items-center gap-1.5 text-sm font-bold">
            <Layers className="size-4" /> Workforce Composition &amp; Department Breakdown
          </h4>
          <div className="flex items-center gap-3">
            <span className="text-muted text-xs font-semibold">
              Attendance Health: <strong className={attendanceRate >= 80 ? 'text-emerald-600' : 'text-amber-600'}>{attendanceRate}%</strong>
            </span>
            <Button variant="link" size="sm" className="h-auto px-0">Manage staff →</Button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <p className="text-muted text-[11.5px] font-bold tracking-wide uppercase">Headcount by Department</p>
            {deptDistribution.map(([dept, count]) => {
              const pct = Math.round((count / (active.length || 1)) * 100);
              return (
                <div key={dept} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink font-semibold">{dept}</span>
                    <span className="text-muted font-bold">{count} ({pct}%)</span>
                  </div>
                  <div className="bg-surface h-1.5 w-full overflow-hidden rounded-full">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-muted text-[11.5px] font-bold tracking-wide uppercase">Employee Lifecycle Stages</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Active Staff', value: lifecycle.Active, tone: 'text-emerald-600' },
                { label: 'Confirmed', value: lifecycle.Confirmed, tone: 'text-blue-600' },
                { label: 'On Probation', value: lifecycle.Probation, tone: 'text-amber-600' },
                { label: 'Notice Period', value: lifecycle['Notice Period'], tone: 'text-red-600' },
              ].map((s) => (
                <div key={s.label} className="border-line bg-surface rounded-lg border px-3 py-2.5">
                  <p className="text-muted text-[11px] font-semibold">{s.label}</p>
                  <p className={cn('text-lg font-extrabold', s.tone)}>{s.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Pending Approvals / Attendance Today ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-ink flex items-center gap-2 text-sm font-bold">
              <ClipboardList className="text-primary size-4" /> Pending Approvals
            </h4>
            <div className="flex items-center gap-2">
              <span className="bg-red-100 text-red-700 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold">
                {pendingApprovalsSnapshot.length}
              </span>
              <Button variant="link" size="sm" className="text-primary h-auto px-0 text-[11.5px] font-bold">Review in Leave →</Button>
            </div>
          </div>
          <ul className="flex flex-col">
            {pendingApprovalsSnapshot.map((a) => {
              const isExp = (a.type || '').toLowerCase().includes('expense');
              return (
                <li key={a.id} className="border-line flex cursor-pointer items-center gap-2.5 border-b py-2.5 last:border-b-0" title={`Review in ${isExp ? 'Expenses' : 'Leave Management'}`}>
                  <span className={cn('size-2 shrink-0 rounded-full', isExp ? 'bg-emerald-500' : 'bg-amber-600')} />
                  <span className="min-w-0 flex-1">
                    <span className="text-ink block truncate text-[12.5px] font-bold">{a.type} — {a.employee}</span>
                    <span className="text-muted block truncate text-[11px]">{a.detail}</span>
                  </span>
                  <span className="text-muted shrink-0 text-[11px]">{fmtDate(a.submittedAt)}</span>
                </li>
              );
            })}
            {pendingApprovalsSnapshot.length === 0 && <li className="text-muted py-1 text-[11.5px]">Nothing awaiting approval right now.</li>}
          </ul>
        </div>

        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-ink flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="size-4" /> Attendance Today
            </h4>
            <div className="flex items-center gap-2">
              <span className="text-muted text-xs">
                {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
              </span>
              <Button variant="link" size="sm" className="h-auto px-0 font-bold">View register →</Button>
            </div>
          </div>
          <ul className="flex flex-col gap-2.5">
            {attendanceSnapshot.map((row) => (
              <li key={row.employeeId} className="flex items-center gap-3">
                <span className="ds-gradient flex size-8 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white">
                  {row.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-ink truncate text-sm font-semibold">{row.name}</p>
                  <p className="text-muted truncate text-xs">{row.department}</p>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[11px] font-extrabold',
                    row.state === 'present' && 'bg-emerald-100 text-emerald-700',
                    row.state === 'left' && 'bg-slate-100 text-slate-500',
                    row.state === 'late' && 'bg-amber-100 text-amber-700',
                    row.state === 'on-leave' && 'bg-blue-100 text-blue-700',
                    row.state === 'absent' && 'bg-red-100 text-red-600',
                  )}
                >
                  {row.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── New Joiners / Birthdays & Anniversaries ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-ink flex items-center gap-2 text-sm font-bold"><User className="size-4" /> New Joiners</h4>
            <Button variant="link" size="sm" className="h-auto px-0 font-bold underline">View database →</Button>
          </div>
          <ul className="flex flex-col">
            {newJoiners.map((e) => (
              <li key={e.employeeId} className="border-line flex items-center gap-3 border-b py-2.5 last:border-b-0">
                <span className="ds-gradient flex size-8 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white">
                  {e.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-ink truncate text-sm font-semibold">{e.name}</p>
                  <p className="text-muted truncate text-xs">{e.designation}</p>
                </div>
                <span className="text-muted text-xs">{fmtDate(e.joiningDate)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-ink flex items-center gap-2 text-sm font-bold"><Calendar className="size-4" /> Birthdays &amp; Anniversaries</h4>
            <Button variant="link" size="sm" className="h-auto px-0 font-bold">Directory →</Button>
          </div>
          <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Upcoming Birthdays</p>
          <p className="text-muted mt-1.5 mb-3 text-sm">None in the next 90 days</p>
          <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Work Anniversaries</p>
          <ul className="mt-1.5 flex flex-col">
            {anniversaries.map((e) => (
              <li key={e.employeeId} className="border-line flex items-center gap-3 border-b py-2.5 last:border-b-0">
                <span className="ds-gradient flex size-8 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white">
                  {e.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-ink truncate text-sm font-semibold">{e.name}</p>
                  <p className="text-muted truncate text-xs">{yearsSince(e.joiningDate)} years — {fmtDate(e.joiningDate)}</p>
                </div>
                <span className="bg-surface border-line text-muted rounded-full border px-2 py-0.5 text-[11px] font-bold">{e.inDays}d</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Open Positions / Payroll Status ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-ink flex items-center gap-2 text-sm font-bold"><Briefcase className="size-4" /> Open Positions</h4>
            <Button variant="link" size="sm" className="h-auto px-0 font-bold">View pipeline →</Button>
          </div>
          <ul className="flex flex-col">
            {positionsSnapshot.map((p) => (
              <li key={p.id} className="border-line flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0">
                <div className="min-w-0">
                  <p className="text-ink truncate text-sm font-bold">{p.title}</p>
                  <p className="text-muted truncate text-xs">{p.department}</p>
                </div>
                <span className="bg-surface border-line text-muted shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold">
                  {p.openings} open • applied
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-ink flex items-center gap-2 text-sm font-bold"><Banknote className="size-4" /> Payroll Status</h4>
            <Button variant="link" size="sm" className="h-auto px-0 font-bold">Open payroll →</Button>
          </div>
          <div className="mb-3 grid grid-cols-3 gap-2">
            <div className="border-line bg-surface rounded-lg border px-3 py-2.5">
              <p className="text-ink text-lg font-extrabold">{paid}</p>
              <p className="text-muted text-[11px] font-semibold">Paid</p>
            </div>
            <div className="border-amber-200 rounded-lg border bg-amber-50 px-3 py-2.5">
              <p className="text-ink text-lg font-extrabold">{draft}</p>
              <p className="text-muted text-[11px] font-semibold">Draft / Approved</p>
            </div>
            <div className="border-line bg-surface rounded-lg border px-3 py-2.5">
              <p className="text-ink text-lg font-extrabold">₹{netThisCycle.toLocaleString('en-IN')}</p>
              <p className="text-muted text-[11px] font-semibold">Net this cycle</p>
            </div>
          </div>
          <ul className="flex flex-col">
            {payrollSnapshot.map((r) => (
              <li key={r.employeeId} className="border-line flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0">
                <div className="min-w-0">
                  <p className="text-ink truncate text-sm font-semibold">{r.name}</p>
                  <p className="text-muted truncate text-xs">{r.department}</p>
                </div>
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-700">PENDING</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Announcements ── */}
      <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
        <h4 className="text-ink mb-3 flex items-center gap-2 text-sm font-bold"><ClipboardList className="size-4" /> Announcements</h4>
        <div className="mb-3 flex flex-col gap-2">
          <input
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Title"
            className="border-line bg-surface text-ink placeholder:text-muted/60 rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
          <textarea
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Body (optional)"
            rows={2}
            className="border-line bg-surface text-ink placeholder:text-muted/60 resize-y rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
          <div className="flex items-center gap-4">
            <label className="text-ink flex items-center gap-2 text-sm">
              <input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} className="accent-primary size-4" />
              Pin to top
            </label>
            <Button variant="accent" size="sm" onClick={postAnnouncement} disabled={!annTitle.trim()} className="font-bold">
              Post
            </Button>
          </div>
        </div>
        <ul className="flex flex-col gap-2">
          {posted.map((a) => (
            <li key={a.id} className="bg-surface rounded-md px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-ink flex items-center gap-2 text-sm font-bold">
                  {a.pinned && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700 uppercase">Pinned</span>}
                  {a.title}
                </p>
                <button
                  type="button"
                  onClick={() => setPosted((prev) => prev.filter((x) => x.id !== a.id))}
                  className="border-line bg-card text-muted hover:text-ink size-7 rounded-md border text-sm"
                  aria-label={`Archive ${a.title}`}
                >
                  ×
                </button>
              </div>
              {a.body && <p className="text-ink mt-1 text-sm">{a.body}</p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
