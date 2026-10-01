import * as React from 'react';
import {
  Bell, Calendar, CheckSquare, Clock, Download, FileText, Fingerprint,
  LayoutGrid, MapPin, Settings, ShieldAlert, Upload, Users, Wifi,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

/**
 * AttendanceTimeTemplate — content mirror of the REAL 'Attendance & Time'
 * module (web/src/modules/hrms/components/attendance/AttendanceManagement.jsx).
 * The real screen has SIX internal section tabs and every one is reproduced
 * with its exact labels, cards and tables:
 *   1. Today's Attendance — live-sync banner, hero beacon (X/5 checked in +
 *      segmented bar + legend), attendance-rate ring, 7-day pulse, filter
 *      chips, card/table punch feed
 *   2. Staff Directory & Calendar — search/dept/status filters + per-staff
 *      shift cards (Biometric #, grace, min hours, today IN/OUT)
 *   3. Reports & Register Export — range chips, .xlsx/.csv/AMS exports,
 *      showing-range badge, single-day punch register table
 *   4. Requests & Regularizations — missed-punch queue + leave requests with
 *      Approve/Reject
 *   5. Shifts & Biometric Hardware — institute timings, terminal health,
 *      configured shifts, missed-punch requests
 *   6. Broadcast Announcements — live feed + protected composer
 * UI only — data is a static snapshot of the seeded emulator state.
 */

// ── Static snapshot of today's real roster (seed_emulator.cjs) ──────────
const STAFF = [
  { employeeId: 'AMB-001', name: 'Habiba', department: 'Counseling', hik: '2', shift: '08:00 AM – 05:00 PM', grace: 10, minHours: 8, in: '08:07 AM', out: '05:05 PM', hours: '8.2h', status: 'left', label: 'LEFT' },
  { employeeId: 'AMB-002', name: 'AL Hannan', department: 'Counseling', hik: '3', shift: '10:00 AM – 10:00 PM', grace: 15, minHours: 8, in: '10:00 AM', out: null, hours: null, status: 'present', label: 'WORKING' },
  { employeeId: 'AMB-003', name: 'Safa Mahveen', department: 'Trainer', hik: '4', shift: '08:30 AM – 06:30 PM', grace: 15, minHours: 8, in: '09:22 AM', out: '06:00 PM', hours: '7.6h', status: 'left', label: 'LEFT' },
  { employeeId: 'AMB-004', name: 'SYID', department: 'Overseas', hik: '5', shift: '07:00 AM – 05:30 PM', grace: 15, minHours: 8, in: '09:02 AM', out: '05:30 PM', hours: '8.0h', status: 'left', label: 'LEFT' },
  { employeeId: 'AMB-005', name: 'Sabita', department: 'Housekeeping', hik: '6', shift: '11:00 AM – 06:00 PM', grace: 15, minHours: 6, in: '08:28 AM', out: '04:15 PM', hours: '6.5h', status: 'left', label: 'LEFT' },
];

const SECTION_TABS = [
  { id: 'today', label: "Today's Attendance", icon: Clock },
  { id: 'employees', label: 'Staff Directory & Calendar', icon: Users },
  { id: 'reports', label: 'Reports & Register Export', icon: FileText },
  { id: 'requests', label: 'Requests & Regularizations', icon: CheckSquare },
  { id: 'settings', label: 'Shifts & Biometric Hardware', icon: Settings },
  { id: 'messages', label: 'Broadcast Announcements', icon: Bell },
];

const FILTER_OPTIONS = ['All', 'Working', 'WFH', 'On Break', 'Client Visit', 'On Leave', 'Left', 'Off / Weekend'];

const CORRECTIONS = [
  { id: 'CORR-01', name: 'Safa Mahveen', empId: 'AMB-M4QR', department: 'Academic Faculty', date: '27-09-2026', type: 'Missed Punch (Out)', requested: '09:00 AM → 06:05 PM', reason: 'Biometric device timeout during evening departure.', status: 'Pending' },
  { id: 'CORR-02', name: 'SYID', empId: 'AMB-004', department: 'Overseas & PTE Faculty', date: '26-09-2026', type: 'On Duty / Client Visit', requested: '09:00 AM → 06:00 PM', reason: 'On-duty visit to British Council Test Center.', status: 'Approved', decidedBy: 'Ambrits Academic Director' },
];

const LEAVE_REQUESTS = [
  { id: 'LV-01', name: 'AL Hannan', empId: 'AMB-002', type: 'Casual Leave', dates: '2026-10-01 → 2026-10-02', days: 2, reason: 'Family wedding out of town. Student counseling sessions rescheduled.', status: 'Pending' },
  { id: 'LV-02', name: 'Sabita', empId: 'AMB-005', type: 'Sick Leave', dates: '2026-09-21 → 2026-09-22', days: 2, reason: 'Medical rest per physician prescription.', status: 'Approved', decidedBy: 'Habiba' },
];

const DEVICES = [
  { id: 'DEV-1', name: 'Main Entrance Terminal (Banjara Hills)', model: 'Hikvision DS-K1T341AMF Face & Fingerprint', location: 'Main Entrance (Banjara Hills)', punches: 5 },
  { id: 'DEV-2', name: 'Tech Center Terminal (Mehdipatnam)', model: 'Hikvision DS-K1T341AMF Face & Fingerprint', location: 'Ambrits Tech Center — Mehdipatnam', punches: 2 },
];

const SHIFTS = [
  { name: 'General Faculty Shift', start: '09:00 AM', end: '06:00 PM', grace: '15 minutes', hours: '9 hours', staff: '0 staff', off: 'Weekly Off: Sunday' },
  { name: 'Senior Faculty & Ops (Habiba)', start: '08:00 AM', end: '05:00 PM', grace: '10 minutes', hours: '9 hours', staff: 'Habiba', off: 'Weekly Off: Sunday', sat: 'Sat: 10:00 – 18:00' },
  { name: 'Counseling & Admissions (AL Hannan)', start: '10:00 AM', end: '10:00 PM', grace: '15 minutes', hours: '12 hours', staff: 'AL Hannan', off: 'Weekly Off: Sunday' },
  { name: 'Academic Faculty (Safa Mahveen)', start: '08:30 AM', end: '06:30 PM', grace: '15 minutes', hours: '10 hours', staff: 'Safa Mahveen', off: 'Weekly Off: Sunday', sat: 'Sat: 10:00 – 16:00' },
  { name: 'Overseas & PTE Faculty (SYID)', start: '07:00 AM', end: '05:30 PM', grace: '15 minutes', hours: '10.5 hours', staff: 'SYID', off: 'Weekly Off: Saturday, Sunday' },
  { name: 'Campus Operations (Sabita)', start: '11:00 AM', end: '06:00 PM', grace: '15 minutes', hours: '7 hours', staff: 'Sabita', off: 'Weekly Off: Sunday' },
];

const BROADCASTS = [
  { id: 'msg-1', sender: 'Institute Administrator', role: 'Admin', when: '28 Sept, 07:30 AM', text: 'Faculty biometric punches are live. Please ensure attendance is marked before 09:15 AM to avoid late penalty.' },
  { id: 'msg-2', sender: 'Academic Director', role: 'Management', when: '27 Sept, 05:40 PM', text: 'Monthly salary calculation runs on verified biometric punch hours. Check your attendance records in ESS.' },
];

const present = STAFF.filter((s) => s.status === 'present').length;
const leftCount = STAFF.filter((s) => s.status === 'left').length;
const checkedIn = present + leftCount;
const rate = Math.round((checkedIn / STAFF.length) * 100);
const RING_R = 36;
const RING_C = 2 * Math.PI * RING_R;
const ringFill = RING_C * (rate / 100);
const PULSE_7DAY = [5, 5, 4, 5, 5, 4, checkedIn];

const STATUS_PILL = {
  present: 'bg-emerald-100 text-emerald-700',
  left: 'bg-red-100 text-red-600',
  late: 'bg-amber-100 text-amber-700',
  absent: 'bg-slate-100 text-slate-500',
};

export function AttendanceTimeTemplate() {
  const [section, setSection] = React.useState('today');
  const [viewMode, setViewMode] = React.useState('cards');
  const [activeFilter, setActiveFilter] = React.useState('All');
  const [requestSubTab, setRequestSubTab] = React.useState('regularizations');
  const [requestFilter, setRequestFilter] = React.useState('all');

  const filtered = STAFF.filter((s) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Working') return s.status === 'present';
    if (activeFilter === 'Left') return s.status === 'left';
    if (activeFilter === 'WFH' || activeFilter === 'On Break' || activeFilter === 'Client Visit' || activeFilter === 'On Leave' || activeFilter === 'Off / Weekend') return false;
    return true;
  });

  const corrFiltered = CORRECTIONS.filter((c) => requestFilter === 'all' || c.status.toLowerCase() === requestFilter);
  const leaveFiltered = LEAVE_REQUESTS.filter((l) => requestFilter === 'all' || l.status.toLowerCase() === requestFilter);

  return (
    <div className="flex flex-col gap-6">
      <HeaderTemplate
        title="Attendance & Time — Punches, Shifts & Corrections"
        description="Hikvision DS-K1T341AMF terminals + mobile GPS check-in"
        badges={[{ label: '1 device online', variant: 'accent' }]}
      />

      {/* Section tab bar + read-only safeguard badge (exact real structure) */}
      <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div role="tablist" aria-label="Attendance sections" className="flex flex-wrap gap-1.5">
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const activeTab = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab}
                onClick={() => setSection(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
                  activeTab ? 'bg-primary text-white' : 'text-muted hover:bg-surface hover:text-ink',
                )}
              >
                <Icon className="size-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>
        <span className="border-amber-200 bg-amber-50 text-amber-800 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold">
          🔒 Read-Only Testing Safeguard Active
        </span>
      </div>

      {/* ── 1. TODAY'S ATTENDANCE ── */}
      {section === 'today' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-sm md:px-5">
            <div className="flex items-center gap-2.5">
              <span className="size-2.5 rounded-full bg-emerald-500" />
              <div>
                <p className="text-ink text-xs font-extrabold">Hikvision DS-K1T341AMF Biometric Live Sync Active</p>
                <p className="text-muted text-[11px]">Punches stream live from hardware terminal</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="bg-surface flex rounded-lg p-0.5">
                {['cards', 'table'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setViewMode(m)}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-xs font-bold',
                      viewMode === m ? 'bg-primary text-white' : 'text-muted',
                    )}
                  >
                    {m === 'cards' ? 'Card Feed' : 'Table Register'}
                  </button>
                ))}
              </div>
              <span className="border-line bg-card text-ink rounded-lg border px-3 py-1.5 text-xs font-bold">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long' })} · {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')}
              </span>
            </div>
          </div>

          {/* Hero beacon */}
          <div className="ds-gradient rounded-xl p-5 text-white">
            <p className="text-[11px] font-extrabold tracking-widest text-white/80 uppercase">Hikvision Biometric Hardware</p>
            <div className="mt-1 flex items-end gap-1">
              <span className="text-4xl font-extrabold">{checkedIn}</span>
              <span className="text-2xl font-bold text-white/70">/{STAFF.length}</span>
            </div>
            <p className="mt-1 text-sm text-white/85">
              checked in · <span className="font-bold">{rate}% of scheduled team active</span>
            </p>
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full">
              <div className="bg-emerald-400" style={{ flex: present }} />
              <div className="bg-orange-400" style={{ flex: 0 }} />
              <div className="bg-red-400" style={{ flex: leftCount }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-emerald-400" />Active {present}</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-orange-400" />Late 0</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-red-400" />Left {leftCount}</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-slate-300" />Leave 0</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-white/40" />Absent 0</span>
            </div>
          </div>

          {/* Ring + 7-day pulse */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="bg-card border-line flex items-center gap-5 rounded-xl border p-5 shadow-sm">
              <div className="relative size-21 shrink-0">
                <svg width="84" height="84" viewBox="0 0 84 84">
                  <circle cx="42" cy="42" r={RING_R} stroke="#E2E8F0" strokeWidth="8" fill="none" />
                  <circle cx="42" cy="42" r={RING_R} stroke="#2BA974" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={`${ringFill} ${RING_C}`} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-ink text-lg font-extrabold">{rate}%</span>
                  <span className="text-muted text-[9px] font-bold">ACTIVE</span>
                </div>
              </div>
              <div>
                <p className="text-muted text-[10px] font-extrabold tracking-widest uppercase">Today's Status</p>
                <p className="text-ink mt-0.5 text-xl font-extrabold">{checkedIn}<span className="text-muted text-sm font-bold">/{STAFF.length} Scheduled</span></p>
                <p className="text-muted mt-1 text-xs">{present} active right now · 0 late · 0 on leave</p>
              </div>
            </div>
            <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-ink text-sm font-bold">7-Day Pulse</span>
                <span className="text-muted text-[11px]">Weekly faculty biometric attendance checkins</span>
              </div>
              <div className="flex h-24 items-end gap-2">
                {PULSE_7DAY.map((v, i) => {
                  const isToday = i === PULSE_7DAY.length - 1;
                  const day = new Date(Date.now() - (PULSE_7DAY.length - 1 - i) * 86400000).toLocaleDateString('en-IN', { weekday: 'short' });
                  return (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1">
                      <div className="bg-surface flex h-16 w-full items-end justify-center rounded">
                        <div className="w-3/5 rounded-t bg-emerald-500" style={{ height: `${(v / 5) * 100}%` }} />
                      </div>
                      <span className={cn('text-[10px] font-bold', isToday ? 'text-primary' : 'text-muted')}>{day}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filter chips */}
          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setActiveFilter(f)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
                  activeFilter === f ? 'bg-primary text-white' : 'bg-surface text-muted hover:text-ink',
                )}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Punch feed */}
          {viewMode === 'cards' ? (
            <div className="flex flex-col gap-3">
              {filtered.map((s) => (
                <div key={s.employeeId} className="bg-card border-line flex gap-0 overflow-hidden rounded-xl border shadow-sm">
                  <span className={cn('w-1 shrink-0', s.status === 'present' ? 'bg-emerald-500' : 'bg-red-400')} />
                  <div className="flex-1 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={cn('size-2 rounded-full', s.status === 'present' ? 'bg-emerald-500' : 'bg-red-400')} />
                        <span className="text-ink text-sm font-bold">{s.name}</span>
                        <span className="text-muted text-[11px]">ID: {s.employeeId} • {s.department}</span>
                      </div>
                      <span className={cn('rounded-full px-2.5 py-1 text-[10.5px] font-extrabold', STATUS_PILL[s.status])}>{s.label}</span>
                    </div>
                    <div className="border-line mt-3 flex flex-wrap items-center gap-4 border-t pt-3">
                      <div><p className="text-muted text-[10px] font-bold">IN</p><p className="text-sm font-bold text-emerald-600">{s.in}</p></div>
                      <span className="bg-line h-8 w-px" />
                      <div><p className="text-muted text-[10px] font-bold">OUT</p><p className="text-ink text-sm font-bold">{s.out || 'Still in'}</p></div>
                      <span className="bg-line h-8 w-px" />
                      <div><p className="text-muted text-[10px] font-bold">DURATION</p><p className="text-primary text-sm font-bold">{s.hours || 'Working'}</p></div>
                      <span className="bg-line hidden h-8 w-px sm:block" />
                      <Button variant="outline" size="sm" className="text-primary border-primary/30 h-7 text-[11px]"><Calendar /> 90-Day Cal</Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
              <table className="w-full text-sm">
                <thead><tr className="border-line bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                  {['Faculty Member', 'Status', 'Punch In', 'Punch Out', 'Duration', 'Source', 'Action'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
                </tr></thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.employeeId} className="border-line border-t">
                      <td className="px-4 py-3"><p className="font-semibold">{s.name}</p><p className="text-muted text-xs">{s.employeeId} • {s.department}</p></td>
                      <td className="px-4 py-3"><span className={cn('rounded-full px-2 py-0.5 text-[10.5px] font-extrabold', STATUS_PILL[s.status])}>{s.label}</span></td>
                      <td className="px-4 py-3 font-semibold">{s.in}</td>
                      <td className="px-4 py-3 font-semibold">{s.out || 'Still in'}</td>
                      <td className="px-4 py-3">{s.hours || 'Working'}</td>
                      <td className="text-muted px-4 py-3 text-xs">Hikvision DS-K1T341AMF</td>
                      <td className="px-4 py-3"><Button variant="default" size="sm" className="h-7 text-[11px]"><Calendar /> View History & Calendar</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── 2. STAFF DIRECTORY & CALENDAR ── */}
      {section === 'employees' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-ink flex items-center gap-2 text-sm font-bold"><Users className="size-4" /> Faculty &amp; Staff Attendance Directory</h3>
                <p className="text-muted mt-0.5 text-xs">Live faculty &amp; staff roster from attendance database ({STAFF.length} total staff). Click any member to inspect 90-day calendar &amp; timecard.</p>
              </div>
              <Button variant="outline" size="sm">Reset Directory Filters</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input placeholder="Search staff by name, AMB ID, email, or dept..." className="border-line bg-surface text-ink placeholder:text-muted min-w-60 flex-1 rounded-lg border px-3 py-2 text-xs" />
              <select className="border-line bg-card rounded-lg border px-3 py-2 text-xs"><option>All Departments</option><option>Counseling</option><option>Trainer</option><option>Overseas</option><option>Housekeeping</option></select>
              <div className="flex gap-1.5">
                {['All', 'Working', 'Late', 'On Leave', 'Not Checked In'].map((f, i) => (
                  <button key={f} className={cn('rounded-full px-3 py-1.5 text-[11.5px] font-semibold', i === 0 ? 'bg-primary text-white' : 'bg-surface text-muted')}>{f}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {STAFF.map((s) => (
              <div key={s.employeeId} className="bg-card border-line flex flex-col gap-3 rounded-xl border p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-ink text-sm font-bold">{s.name}</h4>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[11px] font-bold">{s.employeeId}</span>
                      <span className="border-violet-200 bg-violet-50 text-violet-600 rounded border px-1.5 py-0.5 text-[10px] font-bold">Biometric #{s.hik}</span>
                      <span className="text-muted text-[11px]">{s.department}</span>
                    </div>
                  </div>
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-extrabold', STATUS_PILL[s.status])}>{s.label}</span>
                </div>
                <div className="bg-surface flex flex-col gap-1.5 rounded-lg p-3 text-xs">
                  <div className="flex items-center justify-between"><span className="text-muted">Shift: <strong className="text-ink">{s.shift}</strong></span><Badge variant="secondary" className="text-[10px]">Custom Schedule</Badge></div>
                  <div className="text-muted flex items-center justify-between text-[11px]"><span>Grace: <strong>{s.grace}m</strong> · Min: <strong>{s.minHours}h</strong></span><span>Schedule: <strong className="text-primary">Custom</strong></span></div>
                  <div className="border-line flex items-center justify-between border-t pt-1.5 text-[11px]"><span className="text-muted">Today: <strong className="text-ink">{s.out ? `IN: ${s.in} · OUT: ${s.out}` : `IN: ${s.in}`}</strong></span><span className="text-muted">Device: <code>#{s.hik}</code></span></div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="default" size="sm" className="h-8 justify-center text-[11.5px] font-bold"><Calendar /> History &amp; Cal</Button>
                  <Button variant="outline" size="sm" className="text-primary h-8 justify-center text-[11.5px] font-bold"><Clock /> Shift Rules</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. REPORTS & REGISTER EXPORT ── */}
      {section === 'reports' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['Today', 'This Week', 'This Month', 'Salary Cycle', 'Custom'].map((r, i) => (
                  <button key={r} className={cn('rounded-full px-3.5 py-1.5 text-xs font-bold', i === 0 ? 'bg-primary text-white' : 'bg-surface text-muted')}>{r}</button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="text-primary border-primary/30"><Download /> Export .xlsx</Button>
                <Button variant="outline" size="sm"><FileText /> Export CSV</Button>
                <Button variant="outline" size="sm" className="border-emerald-200 bg-emerald-50 text-emerald-700"><Upload /> Sync to AMS</Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-muted text-xs font-semibold">From:</span>
              <input type="date" className="border-line bg-card rounded-md border px-2.5 py-1.5 text-xs font-semibold" />
              <span className="text-muted font-extrabold">→</span>
              <span className="text-muted text-xs font-semibold">To:</span>
              <input type="date" className="border-line bg-card rounded-md border px-2.5 py-1.5 text-xs font-semibold" />
              <span className="bg-sky-50 text-sky-700 rounded-md px-3 py-1.5 text-xs font-bold">📅 Showing: 28-09-2026 to 28-09-2026</span>
            </div>
          </div>
          <div className="bg-card border-line flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 shadow-sm">
            <div className="border-line bg-surface flex min-w-55 flex-1 items-center gap-2 rounded-lg border px-3 py-2">
              <span className="text-muted text-xs">Search employees by name, ID, or department...</span>
            </div>
            <select className="border-line bg-card rounded-lg border px-3 py-2 text-xs font-semibold"><option>All Departments</option></select>
            <div className="flex gap-1.5">
              {['All', 'Present', 'Late', 'Absent', 'On Leave'].map((f, i) => (
                <button key={f} className={cn('rounded-full px-3 py-1 text-xs font-bold', i === 0 ? 'bg-primary text-white' : 'bg-surface text-muted')}>{f}</button>
              ))}
            </div>
            <span className="text-muted ml-auto text-xs font-bold">5 Employees in view</span>
          </div>
          <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
            <table className="w-full text-sm">
              <thead><tr className="border-line bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                {['Employee', 'Shift', 'In Time', 'Out Time', 'Break', 'Worked', 'Overtime', 'Source', 'Status', 'Exceptions'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {STAFF.map((s) => (
                  <tr key={s.employeeId} className="border-line border-t">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="ds-gradient flex size-8 items-center justify-center rounded-full text-[10px] font-bold text-white">{s.name.slice(0, 2).toUpperCase()}</span>
                        <div><p className="text-primary text-[13px] font-bold">{s.name}</p><p className="text-muted text-[11px]"><code>{s.employeeId}</code> · Biometric #{s.hik} · {s.department}</p></div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold">{s.shift}</td>
                    <td className="px-3 py-3 text-xs font-semibold">{s.in}</td>
                    <td className="px-3 py-3 text-xs font-semibold">{s.out || '—'}</td>
                    <td className="px-3 py-3 text-xs">45m</td>
                    <td className="px-3 py-3 text-xs font-bold">{s.hours || '—'}</td>
                    <td className="px-3 py-3 text-xs">0h 0m</td>
                    <td className="text-muted px-3 py-3 text-xs">Hikvision Terminal</td>
                    <td className="px-3 py-3"><span className={cn('rounded-full px-2 py-0.5 text-[10.5px] font-extrabold', STATUS_PILL[s.status])}>{s.status === 'present' ? 'Present' : 'Left'}</span></td>
                    <td className="text-muted px-3 py-3 text-xs">—</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 4. REQUESTS & REGULARIZATIONS ── */}
      {section === 'requests' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-ink flex items-center gap-2 text-sm font-bold"><CheckSquare className="size-4" /> Requests &amp; Regularizations Queue</h3>
                <p className="text-muted mt-0.5 text-xs">Review and approve faculty biometric missed punches, attendance regularizations, and leave applications.</p>
              </div>
              <Badge variant="accent">Real-time Approval Gateway</Badge>
            </div>
            <div className="border-line flex flex-wrap items-center gap-3 border-t pt-3">
              <div className="bg-surface flex gap-1 rounded-lg p-1">
                <button onClick={() => setRequestSubTab('regularizations')} className={cn('rounded-md px-4 py-1.5 text-[12.5px] font-bold', requestSubTab === 'regularizations' ? 'bg-primary text-white' : 'text-muted')}>
                  Missed Punch &amp; Regularizations
                  {CORRECTIONS.filter((c) => c.status === 'Pending').length > 0 && (
                    <span className={cn('ml-1.5 rounded-full px-1.5 text-[10px] font-extrabold', requestSubTab === 'regularizations' ? 'bg-white text-primary' : 'bg-amber-500 text-white')}>
                      {CORRECTIONS.filter((c) => c.status === 'Pending').length}
                    </span>
                  )}
                </button>
                <button onClick={() => setRequestSubTab('leaves')} className={cn('rounded-md px-4 py-1.5 text-[12.5px] font-bold', requestSubTab === 'leaves' ? 'bg-primary text-white' : 'text-muted')}>
                  Faculty Leave Requests
                  {LEAVE_REQUESTS.filter((l) => l.status === 'Pending').length > 0 && (
                    <span className={cn('ml-1.5 rounded-full px-1.5 text-[10px] font-extrabold', requestSubTab === 'leaves' ? 'bg-white text-primary' : 'bg-amber-500 text-white')}>
                      {LEAVE_REQUESTS.filter((l) => l.status === 'Pending').length}
                    </span>
                  )}
                </button>
              </div>
              <div className="ml-auto flex gap-1.5">
                {['all', 'pending', 'approved', 'rejected'].map((f) => (
                  <button key={f} onClick={() => setRequestFilter(f)} className={cn('rounded-full px-3 py-1 text-[11.5px] font-bold capitalize', requestFilter === f ? 'bg-primary text-white' : 'bg-surface text-muted')}>{f}</button>
                ))}
              </div>
            </div>
          </div>

          {requestSubTab === 'regularizations' && (
            <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
              <div className="border-line flex items-center justify-between border-b px-4 py-3.5">
                <h4 className="text-ink text-[13.5px] font-bold">Biometric Punch Regularizations ({corrFiltered.length} total)</h4>
                <Badge variant="secondary">Hikvision Terminal Sync Queue</Badge>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="border-line bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                  {['Faculty Member', 'Date', 'Type', 'Requested Timings', 'Reason & Explanation', 'Status', 'Action'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}
                </tr></thead>
                <tbody>
                  {corrFiltered.map((c) => (
                    <tr key={c.id} className="border-line border-t">
                      <td className="px-3 py-3"><p className="font-semibold">{c.name}</p><p className="text-muted text-[11px]"><code>{c.empId}</code> · {c.department}</p></td>
                      <td className="px-3 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-xs font-bold">{c.date}</span></td>
                      <td className="text-primary px-3 py-3 text-xs font-semibold">{c.type}</td>
                      <td className="px-3 py-3 text-xs font-bold">{c.requested}</td>
                      <td className="text-muted max-w-70 px-3 py-3 text-xs">{c.reason}</td>
                      <td className="px-3 py-3">
                        <Badge variant={c.status === 'Approved' ? 'accent' : 'secondary'}>{c.status}</Badge>
                        {c.decidedBy && <p className="text-muted mt-1 text-[10px]">by {c.decidedBy}</p>}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1.5">
                          <Button variant="default" size="sm" className="h-7 text-[11px]" disabled={c.status !== 'Pending'}>Approve</Button>
                          <Button variant="outline" size="sm" className="h-7 text-[11px]" disabled={c.status !== 'Pending'}>Reject</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {requestSubTab === 'leaves' && (
            <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
              <div className="border-line flex items-center justify-between border-b px-4 py-3.5">
                <h4 className="text-ink text-[13.5px] font-bold">Faculty Leave Requests ({leaveFiltered.length} total)</h4>
                <Badge variant="accent">Academic Schedule Protection</Badge>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="border-line bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                  {['Faculty Member', 'Leave Type', 'Dates & Duration', 'Total Days', 'Reason', 'Status', 'Action'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}
                </tr></thead>
                <tbody>
                  {leaveFiltered.map((l) => (
                    <tr key={l.id} className="border-line border-t">
                      <td className="px-3 py-3"><p className="font-semibold">{l.name}</p><p className="text-muted text-[11px]"><code>{l.empId}</code></p></td>
                      <td className="px-3 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-xs font-bold">{l.type}</span></td>
                      <td className="px-3 py-3 text-xs font-bold">{l.dates}</td>
                      <td className="px-3 py-3 text-xs font-extrabold">{l.days} day{l.days > 1 ? 's' : ''}</td>
                      <td className="text-muted max-w-70 px-3 py-3 text-xs">{l.reason}</td>
                      <td className="px-3 py-3">
                        <Badge variant={l.status === 'Approved' ? 'accent' : 'secondary'}>{l.status}</Badge>
                        {l.decidedBy && <p className="text-muted mt-1 text-[10px]">by {l.decidedBy}</p>}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1.5">
                          <Button variant="default" size="sm" className="h-7 text-[11px]" disabled={l.status !== 'Pending'}>Approve</Button>
                          <Button variant="outline" size="sm" className="h-7 text-[11px]" disabled={l.status !== 'Pending'}>Reject</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── 5. SHIFTS & BIOMETRIC HARDWARE ── */}
      {section === 'settings' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 shadow-sm md:p-5">
            <div>
              <h3 className="text-ink flex items-center gap-2 text-sm font-bold"><Settings className="size-4" /> Attendance &amp; Shift Settings</h3>
              <p className="text-muted mt-0.5 text-xs">Configured office working hours, late arrival grace threshold, and biometric terminals.</p>
            </div>
            <span className="bg-amber-50 text-amber-800 rounded-full px-3 py-1 text-[11.5px] font-semibold">🔒 Read-Only Configuration</span>
          </div>

          <div className="bg-card border-line rounded-xl border p-4 shadow-sm md:p-5">
            <h4 className="text-ink mb-3 text-sm font-bold">Standard Institute Timings</h4>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: 'SHIFT HOURS', value: '09:00 AM – 06:00 PM', sub: '9 hours window (1h lunch/break)', tone: 'text-ink' },
                { label: 'LATE GRACE THRESHOLD', value: '15 Minutes', sub: 'Arrival after 09:15 AM = Late Arrival', tone: 'text-amber-600' },
                { label: 'FULL-DAY MINIMUM', value: '8 Hours Required', sub: 'Under 8 hours = Short Hours', tone: 'text-emerald-600' },
                { label: 'HALF-DAY THRESHOLD', value: '4 Hours Required', sub: 'Under 4 hours = Absent', tone: 'text-blue-600' },
              ].map((b) => (
                <div key={b.label} className="bg-surface border-line rounded-lg border p-3">
                  <p className="text-muted text-[11px] font-semibold">{b.label}</p>
                  <p className={cn('mt-1 text-sm font-bold', b.tone)}>{b.value}</p>
                  <p className="text-muted mt-0.5 text-[11px]">{b.sub}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-ink mb-2.5 text-sm font-bold">Biometric Terminals &amp; Hardware</h4>
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {DEVICES.map((d) => (
                <div key={d.id} className="bg-card border-line rounded-xl border p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="bg-primary/10 text-primary rounded-lg p-2"><Fingerprint className="size-4" /></span>
                      <div><p className="text-ink text-sm font-bold">{d.name}</p><p className="text-muted text-xs">{d.model}</p></div>
                    </div>
                    <Badge variant="accent">Online</Badge>
                  </div>
                  <p className="text-muted mt-2.5 flex items-center gap-1.5 text-xs"><MapPin className="size-3" /> {d.location}</p>
                  <div className="border-line text-muted mt-2.5 flex flex-wrap justify-between gap-2 border-t pt-2.5 text-[11px]">
                    <span>Last sync: <strong className="text-ink">28 Sept, 10:00 AM</strong></span>
                    <span>Punches today: <strong className="text-ink">{d.punches}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
            <h4 className="text-ink px-4 pt-3.5 text-sm font-bold">Configured Shifts</h4>
            <table className="mt-2 w-full text-sm">
              <thead><tr className="border-line bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                {['Shift', 'Start', 'End', 'Grace Period', 'Working Hours', 'Assigned Staff'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {SHIFTS.map((s) => (
                  <tr key={s.name} className="border-line border-t">
                    <td className="px-4 py-3"><p className="font-semibold">{s.name}</p>{s.sat && <p className="text-muted text-[11px]">{s.sat}</p>}<p className="text-muted/70 text-[10px]">{s.off}</p></td>
                    <td className="px-4 py-3 text-xs">{s.start}</td>
                    <td className="px-4 py-3 text-xs">{s.end}</td>
                    <td className="px-4 py-3 text-xs">{s.grace}</td>
                    <td className="px-4 py-3 text-xs">{s.hours}</td>
                    <td className="px-4 py-3"><span className="bg-surface border-line text-muted rounded-full border px-2.5 py-0.5 text-[11px] font-bold">{s.staff}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
            <div className="border-line flex items-center justify-between border-b px-4 py-3.5">
              <h4 className="text-ink text-sm font-bold">Missed Punch &amp; Correction Requests</h4>
              <Badge variant="secondary">1 pending</Badge>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="border-line bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                {['Employee', 'Date', 'Type', 'Details', 'Status', 'Action'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {CORRECTIONS.map((c) => (
                  <tr key={c.id} className="border-line border-t">
                    <td className="px-4 py-3"><p className="font-semibold">{c.name}</p></td>
                    <td className="px-4 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-xs font-bold">{c.date}</span></td>
                    <td className="px-4 py-3 text-xs">{c.type}</td>
                    <td className="text-muted max-w-70 px-4 py-3 text-xs">{c.reason}</td>
                    <td className="px-4 py-3"><Badge variant={c.status === 'Approved' ? 'accent' : 'secondary'}>{c.status}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <Button variant="default" size="sm" className="h-7 text-[11px]" disabled={c.status !== 'Pending'}>Edit &amp; Approve</Button>
                        <Button variant="outline" size="sm" className="h-7 text-[11px]" disabled={c.status !== 'Pending'}>Reject</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 6. BROADCAST ANNOUNCEMENTS ── */}
      {section === 'messages' && <BroadcastSection />}
    </div>
  );
}

function BroadcastSection() {
  const [text, setText] = React.useState('');
  const [messages, setMessages] = React.useState(BROADCASTS);
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-card border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 shadow-sm md:p-5">
        <div>
          <h3 className="text-ink flex items-center gap-2 text-sm font-bold"><Bell className="size-4" /> Announcements &amp; Broadcast Feed</h3>
          <p className="text-muted mt-0.5 text-xs">Real-time communication feed synced from Firebase Realtime Database (/chats/broadcast).</p>
        </div>
        <Badge variant="accent">Live Channel Active</Badge>
      </div>
      <div className="flex flex-col gap-3">
        {messages.map((m) => (
          <div key={m.id} className="bg-card border-line rounded-xl border p-4 shadow-sm md:px-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-ink text-[13px] font-bold">{m.sender}</span>
                <Badge variant="accent" className="text-[10px]">{m.role}</Badge>
              </div>
              <span className="text-muted/70 text-[11px]">{m.when}</span>
            </div>
            <p className="text-ink text-[13px] leading-relaxed">{m.text}</p>
          </div>
        ))}
      </div>
      <div className="border-line bg-surface flex flex-col gap-2.5 rounded-xl border border-dashed p-4 md:px-5">
        <div className="flex items-center justify-between">
          <span className="text-ink text-[13px] font-semibold">📢 Post New Broadcast Announcement</span>
          <span className="bg-emerald-100 text-emerald-700 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">🔒 Protected Broadcast Channel</span>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type institute broadcast announcement to publish to active campus channels..."
          className="border-line bg-card rounded-lg border px-3 py-2.5 text-xs"
          rows={3}
        />
        <Button
          variant="default"
          size="sm"
          className="self-start"
          disabled={!text.trim()}
          onClick={() => { setMessages((p) => [{ id: `m-${Date.now()}`, sender: 'Ambrits Academic Director', role: 'Management', when: 'Just now', text: text.trim() }, ...p]); setText(''); }}
        >
          Post Broadcast
        </Button>
      </div>
    </div>
  );
}
