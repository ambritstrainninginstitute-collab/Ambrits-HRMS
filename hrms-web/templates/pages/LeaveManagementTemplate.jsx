import * as React from 'react';
import { Calendar, CheckCircle2, ClipboardList, Layers, Plus, Wallet, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { leaveRequests, leaveBalances, employees } from '../data/hrmsFixtures';

/**
 * LeaveManagementTemplate — content mirror of the REAL 'Leave Management &
 * Approvals' screen (web/src/modules/hrms/components/leave/LeaveManagement.jsx):
 * header block with Queue/Calendar toggle + Record/Grant button → 4 executive
 * KPI cards (exact tone backgrounds) → Pending Approval Queue + Staff Quota
 * Balances workstation → Leave History & Audit Trail with status tabs →
 * Institute Holiday Calendar declaration bar. UI only.
 */

const TYPE_META = {
  CL: { id: 'CL', name: 'Casual Leave', color: '#2563eb', quota: 12, paid: true, carryForward: false },
  SL: { id: 'SL', name: 'Sick Leave', color: '#dc2626', quota: 8, paid: true, carryForward: false },
  EL: { id: 'EL', name: 'Earned Leave', color: '#16a34a', quota: 10, paid: true, carryForward: true },
  AL: { id: 'AL', name: 'Annual Leave', color: '#0d9488', quota: 15, paid: true, carryForward: true },
  ML: { id: 'ML', name: 'Maternity Leave', color: '#c026d3', quota: 182, paid: true, carryForward: false },
  PL: { id: 'PL', name: 'Paternity Leave', color: '#7c3aed', quota: 15, paid: true, carryForward: false },
  LOP: { id: 'LOP', name: 'Loss of Pay', color: '#d97706', quota: 30, paid: false, carryForward: false },
  COMP: { id: 'COMP', name: 'Compensatory Off', color: '#ea580c', quota: 4, paid: true, carryForward: false },
};
const ANNUAL_QUOTA = { CL: 12, SL: 8, EL: 10, AL: 15, ML: 182, PL: 15, LOP: 30, COMP: 4 };

const typeOf = (name) => (name === 'Casual Leave' ? 'CL' : name === 'Sick Leave' ? 'SL' : 'CL');
const fmt = (iso) => {
  if (!iso) return '—';
  const [, m, d] = iso.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]}`;
};

const pending = leaveRequests.filter((r) => r.status === 'Pending');
const approved = leaveRequests.filter((r) => r.status === 'Approved');
const rejected = leaveRequests.filter((r) => r.status === 'Rejected');

export function LeaveManagementTemplate() {
  const [calView, setCalView] = React.useState(false);
  const [historyFilter, setHistoryFilter] = React.useState('all');
  const [selectedEmp, setSelectedEmp] = React.useState(null);
  const [isRecordModalOpen, setIsRecordModalOpen] = React.useState(false);
  const [recordForm, setRecordForm] = React.useState({
    employeeId: 'AMB-001',
    type: 'CL',
    fromDate: '',
    toDate: '',
    reason: '',
    authorizationMode: 'approved',
    adminNotes: 'Direct Administrative Grant & Signoff',
  });

  const recordSelectedBal = leaveBalances.find((b) => b.employeeId === recordForm.employeeId);
  const recordDays = recordForm.fromDate && recordForm.toDate
    ? Math.max(1, Math.round((new Date(recordForm.toDate) - new Date(recordForm.fromDate)) / 86400000) + 1)
    : null;

  const historyRows = leaveRequests.filter((r) => {
    if (historyFilter === 'all') return true;
    if (historyFilter === 'pending') return r.status === 'Pending';
    if (historyFilter === 'approved') return r.status === 'Approved';
    return r.status === 'Rejected';
  });
  const balances = leaveBalances.filter((b) => !selectedEmp || b.employeeId === selectedEmp);

  // Month grid (current month) with the fixture leave spans marked
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const monthName = new Date(y, m, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const dayMap = {};
  leaveRequests.forEach((r) => {
    const meta = TYPE_META[typeOf(r.leaveType)];
    for (let dt = new Date(r.fromDate); dt <= new Date(r.toDate || r.fromDate); dt.setDate(dt.getDate() + 1)) {
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      (dayMap[key] ||= []).push({ name: r.employeeName, color: meta.color, status: r.status });
    }
  });
  const todayKey = `${y}-${String(m + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return (
    <div className="flex flex-col gap-6">
      <HeaderTemplate title="Leave Management" description="Ambrits Training Institute • Production Isolated Portal" />

      {/* Content header block (exact real structure) */}
      <div className="bg-card border-line flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 shadow-sm md:px-5">
        <div className="flex items-center gap-3">
          <span className="ds-gradient flex size-9 items-center justify-center rounded-lg text-white">
            <ClipboardList className="size-5" />
          </span>
          <div>
            <h2 className="text-ink text-[19px] font-extrabold tracking-tight">Leave Management &amp; Approvals</h2>
            <p className="text-muted text-[12.5px]">Staff Leave Authorizations, Statutory Allocations &amp; Institutional Holiday Calendar</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="bg-surface flex gap-0.5 rounded-lg p-0.5">
            <button type="button" onClick={() => setCalView(false)} className={cn('rounded-md px-3.5 py-1.5 text-xs font-semibold', !calView ? 'bg-card text-ink shadow-sm' : 'text-muted')}>Queue</button>
            <button type="button" onClick={() => setCalView(true)} className={cn('rounded-md px-3.5 py-1.5 text-xs font-semibold', calView ? 'bg-card text-ink shadow-sm' : 'text-muted')}>📅 Calendar</button>
          </div>
          <a href="#hrms-holiday-section" className="border-line bg-card text-muted inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[13px] font-semibold"><Calendar className="size-3.5" /> Holidays ({leaveRequests.length})</a>
          <Button variant="default" size="sm" className="font-bold" onClick={() => setIsRecordModalOpen(true)}><Plus /> Record / Grant Staff Leave</Button>
        </div>
      </div>

      {/* Executive Leave KPIs — exact tone backgrounds */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:px-5">
          <p className="text-muted text-[11.5px] font-bold tracking-wide uppercase">Total Requests</p>
          <p className="text-ink mt-1 text-[26px] leading-none font-extrabold">{leaveRequests.length}</p>
          <p className="text-muted/80 mt-1.5 text-[11.5px]">All historical records</p>
        </div>
        <div className="border-amber-200 bg-amber-50 rounded-xl border p-4 shadow-sm md:px-5">
          <p className="text-amber-800 text-[11.5px] font-bold tracking-wide uppercase">Pending Approvals</p>
          <p className="mt-1 text-[26px] leading-none font-extrabold text-yellow-600">{pending.length}</p>
          <p className="mt-1.5 text-[11.5px] text-yellow-700/70">Awaiting administrative signoff</p>
        </div>
        <div className="border-emerald-200 bg-emerald-50 rounded-xl border p-4 shadow-sm md:px-5">
          <p className="text-emerald-800 text-[11.5px] font-bold tracking-wide uppercase">Approved Leaves</p>
          <p className="mt-1 text-[26px] leading-none font-extrabold text-emerald-600">{approved.length}</p>
          <p className="mt-1.5 text-[11.5px] text-emerald-700/70">Confirmed granted leaves</p>
        </div>
        <div className="border-blue-200 bg-blue-50 rounded-xl border p-4 shadow-sm md:px-5">
          <p className="text-blue-900 text-[11.5px] font-bold tracking-wide uppercase">On Leave Today</p>
          <p className="mt-1 text-[26px] leading-none font-extrabold text-blue-600">0</p>
          <p className="mt-1.5 text-[11.5px] text-blue-500">Active off-duty staff</p>
        </div>
      </div>

      {calView ? (
        /* ── Calendar month view ── */
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <Button variant="outline" size="sm" className="text-base font-bold">‹</Button>
            <h3 className="text-ink text-base font-bold">{monthName}</h3>
            <Button variant="outline" size="sm" className="text-base font-bold">›</Button>
          </div>
          <div className="mb-1 grid grid-cols-7 gap-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-muted/80 py-1 text-center text-[11px] font-bold">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }, (_, i) => <div key={`e-${i}`} />).concat(
              Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const leaves = dayMap[key] || [];
                const isToday = key === todayKey;
                return (
                  <div key={key} className={cn('min-h-16 rounded-lg border p-1', isToday ? 'border-primary bg-primary/5 border-2' : 'border-line bg-surface/60')}>
                    <p className={cn('mb-0.5 text-xs', isToday ? 'text-primary font-extrabold' : 'text-ink/80 font-semibold')}>{day}</p>
                    {leaves.slice(0, 3).map((l, li) => (
                      <div key={li} title={`${l.name} — ${l.status}`} className="mb-0.5 truncate rounded px-1 py-px text-[10px] font-semibold text-white" style={{ background: l.color, opacity: l.status === 'Pending' ? 0.7 : 1 }}>
                        {l.name}
                      </div>
                    ))}
                    {leaves.length > 3 && <p className="text-muted text-[9px]">+{leaves.length - 3} more</p>}
                  </div>
                );
              }),
            )}
          </div>
          <div className="mt-3.5 flex flex-wrap gap-3">
            {Object.values(TYPE_META).slice(0, 4).map((t) => (
              <span key={t.id} className="text-muted flex items-center gap-1.5 text-[11px]">
                <span className="size-2.5 rounded-sm" style={{ background: t.color }} /> {t.id}
              </span>
            ))}
            <span className="text-muted flex items-center gap-1.5 text-[11px]">
              <span className="bg-muted/60 size-2.5 rounded-sm" /> Pending (dimmed)
            </span>
          </div>
        </div>
      ) : (
        /* ── Approval Queue + Staff Quota Balances workstation ── */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="bg-card border-line flex flex-col rounded-xl border p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-ink flex items-center gap-2 text-base font-bold">
                <ClipboardList className="size-4.5" /> Pending Approval Queue
                {pending.length > 0 && <span className="border-amber-300 bg-amber-50 text-amber-800 rounded-full border px-2 py-0.5 text-[11px] font-bold">{pending.length} pending</span>}
              </h3>
              <span className="text-muted text-[11.5px]">Multi-Tier Review Pipeline</span>
            </div>
            <div className="flex flex-col gap-3">
              {pending.map((r) => {
                const meta = TYPE_META[typeOf(r.leaveType)];
                return (
                  <div key={r.id} className="bg-surface border-line flex flex-col gap-2.5 rounded-xl border p-3.5" style={{ borderLeft: `4px solid ${meta.color}` }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input type="checkbox" className="accent-primary size-4" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-ink text-sm">{r.employeeName}</strong>
                            <span className="bg-line text-ink/80 rounded px-1.5 py-px text-[10.5px] font-bold">{r.employeeId}</span>
                            <span className="bg-amber-100 text-amber-700 rounded px-1.5 py-px text-[10.5px] font-bold">Manager Review</span>
                          </div>
                          <p className="text-muted text-[11.5px]">{employees.find((e) => e.employeeId === r.employeeId)?.designation || 'Staff Member'}</p>
                        </div>
                      </div>
                      <span className="border-line bg-card shrink-0 rounded-md border px-2 py-1 text-xs font-bold" style={{ color: meta.color }}>{meta.name} · {r.days} day{r.days !== 1 ? 's' : ''}</span>
                    </div>
                    <p className="text-ink text-xs font-semibold">{fmt(r.fromDate)} → {fmt(r.toDate)} <span className="text-muted/80 font-normal">· Applied on {fmt(r.appliedOn)}</span></p>
                    <p className="border-line bg-card text-ink/85 rounded-md border px-2.5 py-1.5 text-xs italic">"{r.reason}"</p>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button variant="default" size="sm" className="h-8 font-bold">Approve</Button>
                      <Button variant="outline" size="sm" className="text-red-600 border-red-200 h-8 font-bold">Reject...</Button>
                    </div>
                  </div>
                );
              })}
              {pending.length === 0 && (
                <div className="border-line bg-surface rounded-xl border border-dashed p-12 text-center">
                  <CheckCircle2 className="mx-auto mb-2 size-7 text-emerald-500" />
                  <p className="text-ink text-sm font-bold">Approval Queue Clear</p>
                  <p className="text-muted text-xs">All staff leave applications have been reviewed and finalized.</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-card border-line flex flex-col rounded-xl border p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Wallet className="size-4.5" /> Staff Quota Balances</h3>
                <p className="text-muted text-[11.5px]">Click any staff member to filter leave records below</p>
              </div>
              <input placeholder="Search staff..." className="border-line w-40 rounded-md border px-2.5 py-1.5 text-xs" />
            </div>
            <div className="flex flex-col gap-2.5">
              {balances.map((b) => {
                const isSelected = selectedEmp === b.employeeId;
                return (
                  <button
                    key={b.employeeId}
                    type="button"
                    onClick={() => setSelectedEmp(isSelected ? null : b.employeeId)}
                    className={cn('rounded-xl p-3 text-left transition-colors', isSelected ? 'border-primary bg-primary/5 border-2' : 'border-line bg-surface border')}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className={cn('text-[13px]', isSelected ? 'text-blue-700' : 'text-ink')}>{b.employeeName}</strong>
                          <span className="bg-line text-muted rounded px-1 py-px text-[10.5px] font-bold">{b.employeeId}</span>
                          {isSelected && <span className="bg-primary rounded px-1 py-px text-[10px] font-bold text-white">Active Filter</span>}
                        </div>
                        <p className="text-muted text-[11px]">{employees.find((e) => e.employeeId === b.employeeId)?.designation || 'Staff Member'}</p>
                      </div>
                      <span onClick={(e) => { e.stopPropagation(); setRecordForm((f) => ({ ...f, employeeId: b.employeeId })); setIsRecordModalOpen(true); }} className="border-blue-200 bg-card text-primary flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold"><Plus className="size-3" /> Grant Leave</span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2">
                      {['CL', 'SL', 'EL', 'AL'].map((t) => {
                        const used = b.balances[t]?.used ?? 0;
                        const quota = ANNUAL_QUOTA[t];
                        const pct = Math.round((used / quota) * 100);
                        return (
                          <div key={t}>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-muted font-semibold">{t}</span>
                              <span className="text-muted font-bold">{used}/{quota}</span>
                            </div>
                            <div className="bg-line mt-1 h-1.5 overflow-hidden rounded-full">
                              <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Statutory Leave Policies (8 Types) — exact real section ── */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <div className="mb-3.5">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Layers className="size-4.5" /> Statutory Leave Policies &amp; Quotas</h3>
          <p className="text-muted mt-1 text-[12.5px]">Eight institutional leave categories: Casual, Sick, Earned, Annual, Maternity and Paternity are paid; Loss of Pay is unpaid; Compensatory Off is awarded for weekend/extra duties.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Object.entries(TYPE_META).map(([id, meta]) => (
            <div key={id} className="bg-surface border-line flex flex-col gap-1.5 rounded-xl border p-3.5" style={{ borderLeft: `4px solid ${meta.color}` }}>
              <div className="text-ink text-[13.5px] font-extrabold">{meta.name}</div>
              <div className="text-muted text-[12.5px] font-semibold">{meta.quota} days / year</div>
              <div className="mt-0.5 flex gap-1.5">
                <span className={cn('rounded px-1.5 py-px text-[10.5px] font-bold', meta.paid ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800')}>
                  {meta.paid ? 'Paid' : 'Unpaid'}
                </span>
                {meta.carryForward && <span className="bg-amber-100 text-amber-800 rounded px-1.5 py-px text-[10.5px] font-bold">Carry Forward</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Leave History & Audit Trail ── */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Calendar className="size-4.5" /> Leave History &amp; Audit Trail</h3>
            <p className="text-muted text-xs">Showing {historyRows.length} of {leaveRequests.length} leave records</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-surface flex gap-0.5 rounded-lg p-0.5">
              {[
                { id: 'all', n: leaveRequests.length },
                { id: 'pending', n: pending.length },
                { id: 'approved', n: approved.length },
                { id: 'rejected', n: rejected.length },
              ].map((f) => (
                <button key={f.id} onClick={() => setHistoryFilter(f.id)} className={cn('rounded-md px-2.5 py-1.5 text-xs capitalize', historyFilter === f.id ? 'bg-card text-ink font-bold shadow-sm' : 'text-muted')}>
                  {f.id} ({f.n})
                </button>
              ))}
            </div>
            <input placeholder="Search employee, ID, reason..." className="border-line w-55 rounded-md border px-3 py-1.5 text-xs" />
            <Button variant="outline" size="sm">Export CSV</Button>
          </div>
        </div>
        <div className="border-line overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
              {['Employee', 'Type', 'Dates', 'Days', 'Reason', 'Status', 'Decided By'].map((h) => <th key={h} className="px-3.5 py-3">{h}</th>)}
            </tr></thead>
            <tbody>
              {historyRows.map((r) => {
                const meta = TYPE_META[typeOf(r.leaveType)];
                return (
                  <tr key={r.id} className="border-line border-t">
                    <td className="px-3.5 py-3"><p className="font-semibold">{r.employeeName}</p><p className="text-muted text-[11px]"><code>{r.employeeId}</code></p></td>
                    <td className="px-3.5 py-3"><span className="rounded px-2 py-0.5 text-xs font-bold text-white" style={{ background: meta.color }}>{meta.name}</span></td>
                    <td className="px-3.5 py-3 text-xs font-semibold">{fmt(r.fromDate)} → {fmt(r.toDate)}</td>
                    <td className="px-3.5 py-3 text-xs font-extrabold">{r.days}</td>
                    <td className="text-muted max-w-60 truncate px-3.5 py-3 text-xs">{r.reason}</td>
                    <td className="px-3.5 py-3"><Badge variant={r.status === 'Approved' ? 'accent' : r.status === 'Pending' ? 'secondary' : 'destructive'}>{r.status}</Badge></td>
                    <td className="text-muted px-3.5 py-3 text-xs">{r.approvedBy || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Institute Holiday Calendar — exact real section ── */}
      <div id="hrms-holiday-section" className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div>
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Calendar className="size-4.5" /> Institute Holiday Calendar</h3>
            <p className="text-muted mt-1 text-[12.5px]">No fixed holidays. Dynamically declare institute holidays below. Marked dates reflect across the calendar, ESS portal, and attendance registers.</p>
          </div>
          <Button variant="outline" size="sm" className="text-xs font-semibold" title="Pre-populate with standard gazetted holidays">Load Gazette Template</Button>
        </div>
        <div className="bg-surface border-line mt-4 flex flex-wrap items-end gap-3 rounded-lg border p-4">
          <div className="flex flex-col gap-1">
            <label className="text-muted text-[11px] font-bold tracking-wide uppercase">Select Date</label>
            <input type="date" className="border-line bg-card rounded-md border px-2.5 py-1.5 text-[13px] font-semibold" style={{ minWidth: 160 }} />
          </div>
          <div className="flex min-w-65 flex-1 flex-col gap-1">
            <label className="text-muted text-[11px] font-bold tracking-wide uppercase">Holiday Occasion / Reason</label>
            <input placeholder="e.g. Eid Festival, Founder's Day, Annual Sports Day" className="border-line bg-card rounded-md border px-3 py-1.5 text-[13px]" />
          </div>
          <Button variant="default" size="sm" className="h-9 px-4 text-[13px] font-bold"><Plus className="size-3.5" /> Mark as Holiday</Button>
        </div>
        <div className="mt-2 flex flex-col gap-2">
          <div className="border-line bg-surface rounded-lg border border-dashed p-6 text-center text-[13px] text-slate-500">
            🌴 No institute holidays declared. Pick a date and enter an occasion above to mark it as an official holiday.
          </div>
        </div>
      </div>

      {/* ══════ MODAL: Record / Grant Staff Leave (Administrative Action) — exact real modal ══════ */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setIsRecordModalOpen(false)}>
          <div className="max-h-[92vh] w-130 max-w-full overflow-y-auto rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* DS modal header: primary→primary-dark gradient (matches ApplyLeaveModal),
                lucide X close — not the real portal's dark slate chrome. */}
            <div className="ds-gradient flex items-center justify-between px-5 py-4 text-white">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold"><ClipboardList className="size-4.5" /> Record / Grant Staff Leave</h3>
                <p className="text-[11.5px] text-slate-400">Direct Administrative Authorization on Behalf of Employee</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setIsRecordModalOpen(false)} className="text-white/70 transition-colors hover:text-white"><X className="size-4.5" /></button>
            </div>
            <div className="flex flex-col gap-3.5 p-6">
              <div>
                <label className="text-muted mb-1 block text-[11.5px] font-bold tracking-wide uppercase">Select Employee</label>
                <select
                  value={recordForm.employeeId}
                  onChange={(e) => setRecordForm({ ...recordForm, employeeId: e.target.value })}
                  className="border-line w-full rounded-md border bg-white px-3 py-2 text-[13px]"
                >
                  {employees.map((x) => (
                    <option key={x.employeeId} value={x.employeeId}>{x.employeeName} ({x.employeeId}) · {x.designation}</option>
                  ))}
                </select>
                {recordSelectedBal && (
                  <div className="mt-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11.5px] text-blue-800">
                    Available: CL: {Math.max(0, ANNUAL_QUOTA.CL - (recordSelectedBal.balances.CL?.used ?? 0))} left · SL: {Math.max(0, ANNUAL_QUOTA.SL - (recordSelectedBal.balances.SL?.used ?? 0))} left · EL: {Math.max(0, ANNUAL_QUOTA.EL - (recordSelectedBal.balances.EL?.used ?? 0))} left
                  </div>
                )}
              </div>
              <div>
                <label className="text-muted mb-1 block text-[11.5px] font-bold tracking-wide uppercase">Leave Type</label>
                <select
                  value={recordForm.type}
                  onChange={(e) => setRecordForm({ ...recordForm, type: e.target.value })}
                  className="border-line w-full rounded-md border bg-white px-3 py-2 text-[13px]"
                >
                  {Object.entries(TYPE_META).map(([id, meta]) => (
                    <option key={id} value={id}>{meta.name} ({meta.quota} days/yr — {meta.paid ? 'Paid' : 'Unpaid'})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-muted mb-1 block text-[11.5px] font-bold tracking-wide uppercase">From Date</label>
                  <input type="date" value={recordForm.fromDate} onChange={(e) => setRecordForm({ ...recordForm, fromDate: e.target.value })} className="border-line w-full rounded-md border px-2.5 py-2 text-[13px]" />
                </div>
                <div>
                  <label className="text-muted mb-1 block text-[11.5px] font-bold tracking-wide uppercase">To Date</label>
                  <input type="date" value={recordForm.toDate} onChange={(e) => setRecordForm({ ...recordForm, toDate: e.target.value })} className="border-line w-full rounded-md border px-2.5 py-2 text-[13px]" />
                </div>
              </div>
              {recordDays && (
                <p className="text-muted text-xs font-semibold">Duration: {recordDays} calendar day(s)</p>
              )}
              <div>
                <label className="text-muted mb-1 block text-[11.5px] font-bold tracking-wide uppercase">Official Reason / Justification</label>
                <input placeholder="e.g. Approved medical leave, family emergency, academic leave" value={recordForm.reason} onChange={(e) => setRecordForm({ ...recordForm, reason: e.target.value })} className="border-line w-full rounded-md border px-3 py-2 text-[13px]" />
              </div>
              <div>
                <label className="text-muted mb-1 block text-[11.5px] font-bold tracking-wide uppercase">Authorization Action</label>
                <div className="flex gap-3">
                  <label className={cn('flex flex-1 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold', recordForm.authorizationMode === 'approved' ? 'border-2 border-emerald-600 bg-emerald-50' : 'border-line bg-white')}>
                    <input type="radio" name="authMode" checked={recordForm.authorizationMode === 'approved'} onChange={() => setRecordForm({ ...recordForm, authorizationMode: 'approved' })} />
                    Direct Signoff (Approved)
                  </label>
                  <label className={cn('flex flex-1 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold', recordForm.authorizationMode === 'pending' ? 'border-2 border-yellow-600 bg-yellow-50' : 'border-line bg-white')}>
                    <input type="radio" name="authMode" checked={recordForm.authorizationMode === 'pending'} onChange={() => setRecordForm({ ...recordForm, authorizationMode: 'pending' })} />
                    Queue for Review (Pending)
                  </label>
                </div>
              </div>
              <div>
                <label className="text-muted mb-1 block text-[11.5px] font-bold tracking-wide uppercase">Admin Notes / Remarks</label>
                <input placeholder="Optional admin audit remark" value={recordForm.adminNotes} onChange={(e) => setRecordForm({ ...recordForm, adminNotes: e.target.value })} className="border-line w-full rounded-md border px-3 py-2 text-xs" />
              </div>
              <div className="mt-2 flex justify-end gap-2.5">
                <Button variant="outline" size="sm" onClick={() => setIsRecordModalOpen(false)}>Cancel</Button>
                <Button variant="default" size="sm" className="font-bold">Authorize &amp; Save Leave</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
