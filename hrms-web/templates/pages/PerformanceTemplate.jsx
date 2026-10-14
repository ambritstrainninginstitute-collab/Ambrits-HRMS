import * as React from 'react';
import { BookOpen, Building, Plus, Search, Star, Target, Users, X } from 'lucide-react';
import { AvatarTemplate } from '../components/PageHeaderTemplate';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';

/**
 * PerformanceTemplate — content mirror of the REAL 'Performance / OKRs' screen
 * (PerformanceModule.jsx): tab bar (Goals & OKRs / Departmental KPIs /
 * Appraisal Cycles) + action buttons → goals table (Goal & Target Metric,
 * Assignee, Progress w/ weightage bar, Status, Target Date, Update %) →
 * Departmental KPIs cards (Academic Faculty punctuality, Admissions &
 * Counseling enrollments from AIMS, Campus Operations asset health) →
 * appraisal table (Employee & Role, Review Cycle, Performance Score,
 * Recommendation, Reviewer Feedback) → the three real modals (Establish New
 * Performance Goal, Update Goal Progress, Conduct Performance Appraisal
 * Review) with exact option lists. UI only.
 */

const GOALS = [
  { id: 'G-1', title: 'Deliver 90% student pass rate in IELTS Speaking', targetMetric: '90% Pass Rate', category: 'Academic Excellence', employeeName: 'Safa Mahveen', employeeId: 'AMB-003', progress: 72, weightage: 40, status: 'On Track', dueDate: '2026-12-15' },
  { id: 'G-2', title: 'Complete 100% counseling follow-ups within 24h', targetMetric: '24h Follow-up SLA', category: 'Student Success', employeeName: 'Habiba', employeeId: 'AMB-001', progress: 88, weightage: 30, status: 'Ahead', dueDate: '2026-11-30' },
  { id: 'G-3', title: 'Zero late check-ins for the quarter', targetMetric: '0 Late Arrivals', category: 'Punctuality & Presence', employeeName: 'AL Hannan', employeeId: 'AMB-002', progress: 95, weightage: 20, status: 'Ahead', dueDate: '2026-10-31' },
  { id: 'G-4', title: 'Close 2 overseas admissions per month', targetMetric: '2 Enrollments / month', category: 'Admissions', employeeName: 'SYID', employeeId: 'AMB-004', progress: 35, weightage: 35, status: 'Behind', dueDate: '2026-12-31' },
  { id: 'G-5', title: 'Weekly facility audit checklists submitted', targetMetric: '4 Audits / week', category: 'Operations', employeeName: 'Sabita', employeeId: 'AMB-005', progress: 100, weightage: 15, status: 'Completed', dueDate: '2026-09-30' },
];

const APPRAISALS = [
  { id: 'A-1', employeeName: 'Habiba', designation: 'Counselor', employeeId: 'AMB-001', cycle: 'Annual Appraisal 2026', finalScore: 92, selfRating: null, managerRating: 5, recommendation: 'Increment', feedback: 'Consistently exceeds counseling targets; strong student feedback and clean documentation.' },
  { id: 'A-2', employeeName: 'AL Hannan', designation: 'Counselor', employeeId: 'AMB-002', cycle: 'Mid-Year Review Q2 2026', finalScore: 84, selfRating: null, managerRating: 4, recommendation: 'Confirmation', feedback: 'Reliable pipeline management; recommend probation confirmation this cycle.' },
  { id: 'A-3', employeeName: 'Safa Mahveen', designation: 'Trainer', employeeId: 'AMB-003', cycle: 'Annual Appraisal 2026', finalScore: 78, selfRating: null, managerRating: 4, recommendation: 'Training Required', feedback: 'Good classroom delivery; needs assessment-design workshops next cycle.' },
];

const STATUS_CLS = { Completed: 'bg-emerald-100 text-emerald-700', Ahead: 'bg-blue-100 text-blue-700', 'On Track': 'bg-amber-100 text-amber-700', Behind: 'bg-red-100 text-red-700' };
const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const barColor = (v) => (v >= 100 ? 'bg-emerald-500' : v >= 70 ? 'bg-blue-500' : v >= 40 ? 'bg-amber-500' : 'bg-red-500');
const scoreColor = (s) => (s >= 90 ? 'text-emerald-600' : s >= 75 ? 'text-blue-600' : 'text-amber-600');

/** KpiBar — mirrors the real progress-vs-target bar with "of N target". */
function KpiBar({ label, value, target, unit = '%', color = 'primary', note }) {
  const hasValue = value !== null && value !== undefined;
  const pct = hasValue ? Math.max(0, Math.min(100, unit === '%' ? value : (value / target) * 100)) : 0;
  const BAR_CLS = { primary: 'bg-primary', emerald: 'bg-emerald-500', amber: 'bg-amber-500' };
  return (
    <div>
      <div className="mb-0.5 flex justify-between">
        <span className="text-ink text-xs">{label}</span>
        <strong className="text-ink text-xs">{hasValue ? (unit === '%' ? `${value}%` : `${value}${unit}`) + (target ? ` of ${target}${unit === '%' ? '%' : unit} target` : '') : '—'}</strong>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded bg-slate-200">
        <div className={cn('h-full', hasValue ? BAR_CLS[color] : 'bg-slate-300')} style={{ width: `${pct}%` }} />
      </div>
      {!hasValue && note && <p className="text-muted/70 mt-0.5 text-[10px]">{note}</p>}
    </div>
  );
}

export function PerformanceTemplate() {
  const [tab, setTab] = React.useState('goals');
  // Modal triggers — mirror the real module's state names. In the real HRMS
  // these forms are hidden overlays opened ONLY from their buttons, never
  // static page sections.
  const [showGoalModal, setShowGoalModal] = React.useState(false);
  const [progressTarget, setProgressTarget] = React.useState(null);
  const [showAppraisalModal, setShowAppraisalModal] = React.useState(false);

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Performance Management — Goals, KPIs & Appraisals" description="Goal tracking, departmental KPIs and appraisal cycles for Ambrits staff" />

      {/* Tab switcher & action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[['goals', `Goals & OKRs (${GOALS.length})`], ['kpis', 'Departmental KPIs'], ['appraisals', `Appraisal Cycles (${APPRAISALS.length})`]].map(([key, label]) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={cn('rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors', tab === key ? 'border-primary bg-primary/5 text-primary' : 'border-line text-muted hover:border-primary/30')}>{label}</button>
          ))}
        </div>
        {tab === 'goals' && <Button variant="default" size="sm" className="font-bold" onClick={() => setShowGoalModal(true)}><Plus /> Establish New Goal</Button>}
        {tab === 'appraisals' && <Button variant="default" size="sm" className="font-bold" onClick={() => setShowAppraisalModal(true)}><Star /> Conduct Appraisal Review</Button>}
      </div>

      {/* Goals tab */}
      {tab === 'goals' && (
        <div className="bg-card border-line overflow-hidden rounded-xl border shadow-sm">
          {/* Real DataTable toolbar: search left + "<n> records" count chip right (no card title) */}
          <div className="border-line flex flex-wrap items-center justify-between gap-2 border-b bg-surface/60 px-4 py-3">
            <div className="relative min-w-60 flex-1">
              <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
              <input placeholder="Search performance goals or staff..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{GOALS.length} records</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-190 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  {['Goal & Target Metric', 'Assignee', 'Progress', 'Status', 'Target Date', 'Actions'].map((h, i) => (
                    <th key={h} className={i === 5 ? 'px-4 py-2.5 text-right' : 'px-4 py-2.5'}>
                      {/* sortable header — real DataTable shows the ⇅ glyph on every column */}
                      <span className="inline-flex items-center gap-1">
                        {h}
                        <span aria-hidden className="text-[11px] text-slate-400">⇅</span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GOALS.map((g) => (
                  <tr key={g.id} className="border-line border-t hover:bg-surface/50">
                    <td className="px-4 py-3">
                      <p className="text-ink text-[13px] font-bold">{g.title}</p>
                      <p className="text-muted text-[11px]">Target: <strong>{g.targetMetric}</strong> • Category: {g.category}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2.5">
                        <AvatarTemplate name={g.employeeName} size="sm" />
                        <span>
                          <span className="block text-[12px] font-semibold">{g.employeeName}</span>
                          <span className="text-muted block text-[10px]">{g.employeeId}</span>
                        </span>
                      </span>
                    </td>
                    <td className="min-w-30 px-4 py-3">
                      <div className="mb-0.5 flex justify-between text-[11px] font-bold">
                        <span>{g.progress}%</span>
                        <span className="text-muted font-medium">Weight: {g.weightage}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded bg-slate-200"><div className={cn('h-full', barColor(g.progress))} style={{ width: `${Math.min(100, g.progress)}%` }} /></div>
                    </td>
                    <td className="px-4 py-3"><span className={cn('rounded px-2 py-0.5 text-[11px] font-bold', STATUS_CLS[g.status])}>{g.status}</span></td>
                    <td className="text-muted px-4 py-3">{fmtDate(g.dueDate)}</td>
                    <td className="px-4 py-3 text-right"><Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setProgressTarget(g)}>Update %</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Departmental KPIs tab */}
      {tab === 'kpis' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-md bg-blue-100 text-blue-600"><BookOpen className="size-4" /></span>
              <div>
                <h4 className="text-ink text-sm font-bold">Academic Faculty</h4>
                <span className="text-muted text-[11px]">Punctuality this month</span>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2.5">
              {/* Real value: 96% punctuality from the seeded month (≥95 target → green) */}
              <KpiBar label="On-time check-in rate" value={96} target={95} color="emerald" />
            </div>
          </div>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-md bg-emerald-100 text-emerald-600"><Users className="size-4" /></span>
              <div>
                <h4 className="text-ink text-sm font-bold">Admissions &amp; Counseling</h4>
                <span className="text-muted text-[11px]">Enrollments this month (live from AIMS)</span>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2.5">
              {/* Real value: AIMS enrollment count unavailable in emulator → "—" + note */}
              <KpiBar label="Students enrolled" value={null} target={40} unit=" students" color="emerald" note="AIMS unavailable" />
            </div>
          </div>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-md bg-violet-100 text-violet-600"><Building className="size-4" /></span>
              <div>
                <h4 className="text-ink text-sm font-bold">Campus Operations</h4>
                <span className="text-muted text-[11px]">4 of 5 assets in working order</span>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2.5">
              {/* Real value: 4/5 seeded assets in 'Good' condition = 80% (<95 target → amber) */}
              <KpiBar label="Assets in working condition" value={80} target={95} color="amber" />
            </div>
          </div>
        </div>
      )}

      {/* Appraisals tab */}
      {tab === 'appraisals' && (
        <div className="bg-card border-line overflow-hidden rounded-xl border shadow-sm">
          {/* Real DataTable toolbar: search left + "<n> records" count chip right (no card title) */}
          <div className="border-line flex flex-wrap items-center justify-between gap-2 border-b bg-surface/60 px-4 py-3">
            <div className="relative min-w-60 flex-1">
              <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
              <input placeholder="Search appraisal records, employees, recommendations..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{APPRAISALS.length} records</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-190 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  {['Employee & Role', 'Review Cycle', 'Performance Score', 'Recommendation', 'Reviewer Feedback'].map((h) => (
                    <th key={h} className="px-4 py-2.5">
                      {/* sortable header — real DataTable shows the ⇅ glyph on every column */}
                      <span className="inline-flex items-center gap-1">
                        {h}
                        <span aria-hidden className="text-[11px] text-slate-400">⇅</span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {APPRAISALS.map((a) => (
                  <tr key={a.id} className="border-line border-t hover:bg-surface/50">
                    <td className="px-4 py-3">
                      <p className="text-ink text-[13px] font-bold">{a.employeeName}</p>
                      <p className="text-muted text-[11px]">{a.designation} • {a.employeeId}</p>
                    </td>
                    <td className="text-ink px-4 py-3 font-semibold">{a.cycle}</td>
                    <td className="px-4 py-3">
                      <div className={cn('text-sm font-extrabold', scoreColor(a.finalScore))}>{a.finalScore} / 100</div>
                      <div className="text-muted text-[10px]">Self: — • Mgr: {a.managerRating}★</div>
                    </td>
                    <td className="px-4 py-3"><span className="rounded bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700">{a.recommendation}</span></td>
                    <td className="max-w-64 px-4 py-3"><span className="line-clamp-2">{a.feedback}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Establish New Performance Goal — overlay modal, opens from "Establish New Goal" */}
      {showGoalModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowGoalModal(false)}>
      <div className="bg-card border-line flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-sm" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Target className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Establish New Performance Goal</h3>
            <p className="text-xs text-white/75">Set a measurable goal with a target metric and weightage.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowGoalModal(false)}><X className="size-4.5" /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Assignee</span>
            <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">
              {['Habiba (AMB-001) — Counseling', 'AL Hannan (AMB-002) — Counseling', 'Safa Mahveen (AMB-003) — Trainer', 'SYID (AMB-004) — Overseas', 'Sabita (AMB-005) — Housekeeping'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Goal Title *</span>
            <input placeholder="e.g. Deliver 90% student pass rate in IELTS Speaking" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Category</span>
              <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">
                {['Academic Excellence', 'Student Success', 'Punctuality & Presence', 'Operations', 'Admissions'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Target Metric *</span>
              <input placeholder="e.g. 90% Pass Rate" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
            </label>
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Weightage (%)</span>
              <input type="number" min="1" max="100" defaultValue={30} className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
            </label>
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Target Due Date</span>
              <input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
            </label>
          </div>
          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setShowGoalModal(false)}>Cancel</Button>
            <Button variant="default" size="sm">Establish Goal</Button>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Update Goal Progress — overlay modal, opens from a row's "Update %" */}
      {progressTarget && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setProgressTarget(null)}>
      <div className="bg-card border-line flex max-h-[90vh] w-full max-w-sm flex-col overflow-hidden rounded-xl border shadow-sm" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Target className="size-4.5" /></span>
          <div className="flex-1 min-w-0">
            <h4 className="text-base font-bold">Update Goal Progress</h4>
            <p className="truncate text-xs text-white/75">{progressTarget.title} ({progressTarget.employeeName})</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setProgressTarget(null)}><X className="size-4.5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="mb-1.5 flex justify-between text-sm font-bold">
            <span className="text-ink">Progress:</span>
            <span className="text-primary">{progressTarget.progress}%</span>
          </div>
          <input type="range" min="0" max="100" defaultValue={progressTarget.progress} className="w-full" />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setProgressTarget(null)}>Cancel</Button>
            <Button variant="default" size="sm">Save Progress</Button>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Conduct Performance Appraisal Review — overlay modal, opens from "Conduct Appraisal Review" */}
      {showAppraisalModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowAppraisalModal(false)}>
      <div className="bg-card border-line flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-sm" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Star className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Conduct Performance Appraisal Review</h3>
            <p className="text-xs text-white/75">Cycle review — rating, outcome recommendation and manager notes.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowAppraisalModal(false)}><X className="size-4.5" /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Employee under Review</span>
            <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">
              {['Habiba (AMB-001) — Counselor', 'AL Hannan (AMB-002) — Counselor', 'Safa Mahveen (AMB-003) — Trainer', 'SYID (AMB-004) — Overseas Specialist', 'Sabita (AMB-005) — Maid'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Appraisal Cycle</span>
              <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">
                {['Annual Appraisal 2026', 'Mid-Year Review Q2 2026', 'Probation Confirmation Review'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Manager Rating (1-5★)</span>
              <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">
                {['5★ — Outstanding / Exceeds Expectations', '4★ — Consistently Meets & Exceeds', '3★ — Meets Job Expectations', '2★ — Needs Improvement', '1★ — Unsatisfactory'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Outcome Recommendation</span>
            <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">
              {['Salary Increment & Merit Bonus', 'Designation Promotion & Increment', 'Probation Confirmation', 'Retain Current Compensation', 'Performance Improvement Plan (PIP)'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Review Feedback &amp; Strengths *</span>
            <textarea rows={3} placeholder="Detailed appraisal notes on contributions, teaching excellence, and goals for next cycle..." className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setShowAppraisalModal(false)}>Cancel</Button>
            <Button variant="default" size="sm">Finalize Appraisal</Button>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Empty-state reference lines from the real DataTabs */}
      <p className="text-muted hidden text-xs"><Target /> No active performance goals found. · No appraisal reviews conducted yet.</p>
    </div>
  );
}
