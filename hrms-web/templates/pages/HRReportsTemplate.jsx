import * as React from 'react';
import { Banknote, Briefcase, Calendar, Clock, Grid3x3, TrendingUp, Users } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';

/**
 * HRReportsTemplate — content mirror of the REAL 'HR Reports' screen
 * (HRReports.jsx): 7 pill tabs (Analytics Dashboard / Attendance Report /
 * Leave Analytics / Payroll Summary / Headcount & Attrition / Department
 * Analytics / Recruitment Pipeline) → dashboard KPIs (Total Headcount,
 * Active Today + Avg Att %, Attrition Rate < 10%, Payroll Cost) + Headcount
 * Trend + Department Distribution bars → attendance matrix with range
 * pills (TODAY / THIS WEEK / THIS MONTH / SALARY CYCLE), Export CSV, and the
 * exact columns (Employee, Present, Absent, Leaves, Late, Avg Hrs, Att %,
 * View) → Leave Distribution (TOTAL CL/SL/EL/COMP (Days) tiles + table) →
 * Payroll Summary (Total Gross/Deductions/Net + per-employee table) →
 * Headcount & Attrition (Employee Status Breakdown + Recent Movements) →
 * Department Analytics cards (Head/Budget/Monthly Payroll) → Recruitment
 * Pipeline (Open Positions + Recent Candidates). Values follow the seed
 * roster (5 active, 0 exits). UI only.
 */

const TABS = [
  { id: 'dashboard', label: 'Analytics Dashboard', icon: Grid3x3 },
  { id: 'attendance', label: 'Attendance Report', icon: Clock },
  { id: 'leave', label: 'Leave Analytics', icon: Calendar },
  { id: 'payroll', label: 'Payroll Summary', icon: Banknote },
  { id: 'headcount', label: 'Headcount & Attrition', icon: Users },
  { id: 'department', label: 'Department Analytics', icon: Network },
  { id: 'recruitment', label: 'Recruitment Pipeline', icon: Briefcase },
];

function Network({ className }) { return <Grid3x3 className={className} />; }

const STAFF = [
  { name: 'Habiba', employeeId: 'AMB-001', department: 'Counseling' },
  { name: 'AL Hannan', employeeId: 'AMB-002', department: 'Counseling' },
  { name: 'Safa Mahveen', employeeId: 'AMB-003', department: 'Trainer' },
  { name: 'SYID', employeeId: 'AMB-004', department: 'Overseas' },
  { name: 'Sabita', employeeId: 'AMB-005', department: 'Housekeeping' },
];

const DEPTS = [
  { name: 'Counseling', headcount: 2, head: 'Habiba', budget: '₹12,00,000', net: 44350 },
  { name: 'Trainer', headcount: 1, head: 'Safa Mahveen', budget: '₹12,00,000', net: 31288 },
  { name: 'Overseas', headcount: 1, head: 'SYID', budget: '₹12,00,000', net: 41200 },
  { name: 'Housekeeping', headcount: 1, head: 'Sabita', budget: '₹12,00,000', net: 12462 },
];

// Attendance stats mirror the seed register (today: AL Hannan present, others left).
const ATT_STATS = [
  { emp: STAFF[0], present: 19, absent: 0, leaves: 0, late: 0, avgHours: '7.9', ratePct: 100 },
  { emp: STAFF[1], present: 19, absent: 0, leaves: 0, late: 0, avgHours: '8.1', ratePct: 100 },
  { emp: STAFF[2], present: 18, absent: 1, leaves: 0, late: 1, avgHours: '7.6', ratePct: 95 },
  { emp: STAFF[3], present: 19, absent: 0, leaves: 0, late: 0, avgHours: '8.0', ratePct: 100 },
  { emp: STAFF[4], present: 18, absent: 1, leaves: 0, late: 0, avgHours: '7.2', ratePct: 95 },
];

const LEAVES = [
  { name: 'Habiba', type: 'CL', days: 1, status: 'Approved', fromDate: '12 Jun 2026', toDate: '12 Jun 2026' },
  { name: 'Safa Mahveen', type: 'SL', days: 2, status: 'Approved', fromDate: '03 Aug 2026', toDate: '04 Aug 2026' },
  { name: 'Sabita', type: 'EL', days: 1, status: 'Pending', fromDate: '18 Sept 2026', toDate: '18 Sept 2026' },
];

const PAYROLL_ROWS = [
  { name: 'AL Hannan', department: 'Counseling', gross: 43900, ded: 6550, net: 37350 },
  { name: 'Habiba', department: 'Counseling', gross: 34440, ded: 5310, net: 29130 },
  { name: 'Safa Mahveen', department: 'Trainer', gross: 42000, ded: 9112, net: 32888 },
  { name: 'SYID', department: 'Overseas', gross: 50000, ded: 8800, net: 41200 },
  { name: 'Sabita', department: 'Housekeeping', gross: 15200, ded: 1238, net: 13962 },
];
const totGross = PAYROLL_ROWS.reduce((s, r) => s + r.gross, 0);
const totDed = PAYROLL_ROWS.reduce((s, r) => s + r.ded, 0);
const totNet = PAYROLL_ROWS.reduce((s, r) => s + r.net, 0);

const OPEN_POSITIONS = [
  { title: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', status: 'published' },
  { title: 'Academic Counselor', department: 'Student Counseling & Admissions', status: 'draft' },
];

const CANDIDATES = [
  { name: 'Asha Rao (demo)', role: 'IELTS Speaking Evaluator', status: 'Applied' },
  { name: 'Imran Khan (demo)', role: 'IELTS Speaking Evaluator', status: 'Applied' },
];

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const activeEmployees = STAFF.length;

export function HRReportsTemplate() {
  const [tab, setTab] = React.useState('dashboard');
  const [rangeType, setRangeType] = React.useState('this_month');

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="HR Reports" description="Cross-module analytics: workforce, attendance, leave, payroll and hiring reports" />

      {/* Report category pills */}
      <div className="border-line flex gap-2 overflow-x-auto border-b pb-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={cn('flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors', tab === t.id ? 'bg-primary text-white' : 'border-line text-muted border bg-card') }>
            <t.icon className="size-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {/* Analytics Dashboard */}
      {tab === 'dashboard' && (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Headcount</p><p className="text-ink text-2xl font-extrabold">{activeEmployees}</p><p className="text-muted text-[11px]">0 exits this year</p></div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Active Today</p><p className="text-2xl font-extrabold text-emerald-600">5</p><p className="text-muted text-[11px]">Avg Att %: 98</p></div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Attrition Rate</p><p className="text-2xl font-extrabold text-red-600">0.0%</p><p className="text-muted text-[11px]">Target: &lt; 10%</p></div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Payroll Cost (This Month)</p><p className="text-ink text-2xl font-extrabold">{inr(totNet)}</p><p className="text-muted text-[11px]">Gross: {inr(totGross)}</p></div>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
              <h3 className="text-ink flex items-center gap-2 text-base font-bold"><TrendingUp className="text-primary size-4" /> Headcount Trend</h3>
              {/* Real chart: bar area is a fixed-height track so the % bar height resolves; value/label sit inside it */}
              <div className="mt-4">
                {[{ month: 'Sept 2026', headcount: activeEmployees }].map((h) => (
                  <div key={h.month} className="flex h-48 items-end justify-around gap-3">
                    <div className="flex h-full w-16 flex-col items-center justify-end">
                      <span className="text-ink mb-1 text-xs font-bold">{h.headcount}</span>
                      <div className="bg-primary w-full rounded-t" style={{ height: '80%' }} />
                      <span className="text-muted mt-1.5 text-[11px]">{h.month.split(' ')[0]}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
              <h3 className="text-ink flex items-center gap-2 text-base font-bold">Department Distribution</h3>
              <div className="mt-4 flex flex-col gap-3">
                {DEPTS.map((d) => (
                  <div key={d.name}>
                    <div className="text-ink mb-1 flex justify-between text-xs font-semibold"><span>{d.name}</span><span>{d.headcount} EMP</span></div>
                    <div className="bg-surface h-2 overflow-hidden rounded"><div className="bg-primary/70 h-full" style={{ width: `${(d.headcount / activeEmployees) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Attendance Report */}
      {tab === 'attendance' && (
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="bg-muted/40 flex gap-1 rounded-lg p-1">
              {['today', 'this_week', 'this_month', 'salary_cycle'].map((type) => (
                <button key={type} type="button" onClick={() => setRangeType(type)} className={cn('rounded-md px-3 py-1.5 text-xs font-semibold', rangeType === type ? 'bg-primary text-white' : 'text-muted')}>{type.replace('_', ' ').toUpperCase()}</button>
              ))}
            </div>
            <Button variant="outline" size="sm">⬇ Export CSV</Button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-160 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  <th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Present</th><th className="px-4 py-2.5">Absent</th><th className="px-4 py-2.5">Leaves</th><th className="px-4 py-2.5">Late</th><th className="px-4 py-2.5">Avg Hrs</th><th className="px-4 py-2.5">Att %</th><th className="px-4 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {ATT_STATS.map((st) => (
                  <tr key={st.emp.employeeId} className="border-line border-t hover:bg-surface/50">
                    <td className="px-4 py-3"><p className="text-ink font-bold">{st.emp.name}</p><span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px] font-bold">{st.emp.department}</span></td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">{st.present}</td>
                    <td className={cn('px-4 py-3', st.absent > 0 ? 'text-red-600' : 'text-slate-400')}>{st.absent}</td>
                    <td className={cn('px-4 py-3', st.leaves > 0 ? 'text-blue-600' : 'text-slate-400')}>{st.leaves}</td>
                    <td className={cn('px-4 py-3', st.late > 0 ? 'text-amber-600' : 'text-slate-400')}>{st.late}</td>
                    <td className="px-4 py-3">{st.avgHours}h</td>
                    <td className="px-4 py-3"><Badge className={st.ratePct >= 80 ? 'bg-emerald-100 text-emerald-700' : st.ratePct >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}>{st.ratePct}%</Badge></td>
                    <td className="px-4 py-3"><Button variant="outline" size="sm" className="h-7 text-[11px]">View</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Leave Analytics */}
      {tab === 'leave' && (
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Calendar className="text-primary size-4" /> Leave Distribution</h3>
            <Button variant="outline" size="sm">Export CSV</Button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            {['CL', 'SL', 'EL', 'COMP'].map((type) => {
              const count = LEAVES.filter((l) => l.type === type).reduce((s, l) => s + Number(l.days), 0);
              return (
                <div key={type} className="bg-surface border-line rounded-xl border p-4 text-center">
                  <p className="text-xl font-bold text-blue-700">{count}</p>
                  <p className="text-muted text-xs font-bold">TOTAL {type} (Days)</p>
                </div>
              );
            })}
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-140 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  <th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Leave Type</th><th className="px-4 py-2.5">Days</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5">Dates</th>
                </tr>
              </thead>
              <tbody>
                {LEAVES.map((l, i) => (
                  <tr key={i} className="border-line border-t hover:bg-surface/50">
                    <td className="text-ink px-4 py-3 font-bold">{l.name}</td>
                    <td className="px-4 py-3"><Badge className="bg-amber-100 text-amber-700">{l.type}</Badge></td>
                    <td className="px-4 py-3">{l.days}</td>
                    <td className="px-4 py-3"><Badge className={l.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>{l.status}</Badge></td>
                    <td className="px-4 py-3">{l.fromDate} to {l.toDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payroll Summary */}
      {tab === 'payroll' && (
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Banknote className="text-primary size-4" /> Payroll Summary</h3>
            <Button variant="outline" size="sm">⬇ Export CSV</Button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Gross Pay</p><p className="text-ink text-2xl font-extrabold">{inr(totGross)}</p></div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Deductions</p><p className="text-2xl font-extrabold text-red-600">{inr(totDed)}</p></div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Net Pay</p><p className="text-2xl font-extrabold text-emerald-600">{inr(totNet)}</p></div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-140 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  <th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Department</th><th className="px-4 py-2.5">Gross Pay</th><th className="px-4 py-2.5">Deductions</th><th className="px-4 py-2.5">Net Pay</th>
                </tr>
              </thead>
              <tbody>
                {PAYROLL_ROWS.map((r) => (
                  <tr key={r.name} className="border-line border-t hover:bg-surface/50">
                    <td className="text-ink px-4 py-3 font-bold">{r.name}</td>
                    <td className="px-4 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-[10px] font-bold">{r.department}</span></td>
                    <td className="px-4 py-3">{inr(r.gross)}</td>
                    <td className="px-4 py-3 text-red-600">{inr(r.ded)}</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">{inr(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Headcount & Attrition */}
      {tab === 'headcount' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Users className="text-primary size-4" /> Employee Status Breakdown</h3>
            <table className="mt-3 w-full text-xs">
              <tbody>
                {[['Active', 5], ['Probation', 0], ['Notice Period', 0], ['Relieved', 0]].map(([status, count]) => (
                  <tr key={status} className="border-line border-t">
                    <td className="text-ink px-2 py-2.5 font-bold">{status}</td>
                    <td className="px-2 py-2.5 text-right">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
            <h3 className="text-ink flex items-center gap-2 text-base font-bold">Recent Movements</h3>
            <table className="mt-3 w-full text-xs">
              <tbody>
                {STAFF.slice(0, 3).map((e) => (
                  <tr key={e.employeeId} className="border-line border-t">
                    <td className="px-2 py-2.5"><p className="text-ink font-bold">{e.name}</p><p className="text-muted text-[11px]">1 Jan 2026</p></td>
                    <td className="px-2 py-2.5 text-right"><Badge className="bg-emerald-100 text-emerald-700">Joiner</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Department Analytics */}
      {tab === 'department' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {DEPTS.map((d) => (
            <div key={d.name} className="bg-card border-line flex flex-col gap-3 rounded-xl border p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="text-ink text-sm font-bold">{d.name}</h4>
                <Badge className="bg-amber-100 text-amber-700">{d.headcount} EMP</Badge>
              </div>
              <p className="text-ink/80 text-[13px]"><strong>Head:</strong> {d.head}</p>
              <p className="text-ink/80 text-[13px]"><strong>Budget:</strong> {d.budget}</p>
              <div className="border-line mt-auto flex justify-between border-t pt-3 text-xs">
                <span className="text-muted">Monthly Payroll:</span>
                <strong className="text-ink">{inr(d.net)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recruitment Pipeline */}
      {tab === 'recruitment' && (
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Briefcase className="text-primary size-4" /> Open Positions &amp; Candidates</h3>
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h4 className="text-ink mb-3 text-sm font-bold">Open Positions</h4>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase"><th className="px-3 py-2">Title</th><th className="px-3 py-2">Department</th><th className="px-3 py-2">Status</th></tr>
                </thead>
                <tbody>
                  {OPEN_POSITIONS.map((p) => (
                    <tr key={p.title} className="border-line border-t">
                      <td className="text-ink px-3 py-2.5 font-bold">{p.title}</td>
                      <td className="px-3 py-2.5">{p.department}</td>
                      <td className="px-3 py-2.5"><Badge className="bg-amber-100 text-amber-700">{p.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h4 className="text-ink mb-3 text-sm font-bold">Recent Candidates</h4>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase"><th className="px-3 py-2">Name</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th></tr>
                </thead>
                <tbody>
                  {CANDIDATES.map((c) => (
                    <tr key={c.name} className="border-line border-t">
                      <td className="text-ink px-3 py-2.5 font-bold">{c.name}</td>
                      <td className="px-3 py-2.5">{c.role}</td>
                      <td className="px-3 py-2.5"><Badge className="bg-emerald-100 text-emerald-700">{c.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
