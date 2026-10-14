import * as React from 'react';
import { FileText, ScrollText, X } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * EmployeeAttendanceModalTemplate — content mirror of the REAL attendance
 * history modal (web/src/modules/hrms/components/attendance/
 * EmployeeAttendanceModal.jsx + AttendanceCalendar.jsx) that opens from the
 * "📅 Attendance" button in the Central Employee Database:
 *   light header (sky avatar, Name + AMB-00x code + "Hikvision #n" amber chip +
 *   "⏰ Shift: …" green chip, role · department · email subtitle, Export CSV,
 *   ✕) → range tabs (Last 30 Days / Salary Cycle (11th-10th) / This Month /
 *   Last 60 Days) + view toggles (📅 Calendar Grid / 📋 Detailed Log) →
 *   "LAST 30 DAYS SUMMARY (14 AUG – 14 SEP)" with 6 top-border summary cards
 *   (Present Days, Absent Days, Total Leaves, Late Arrivals, Avg Late Time,
 *   Attendance %) → calendar (◄ Prev / Month / Next ►, legend Sunday-Holiday/
 *   Present/Absent/Leave, SUN..SAT grid with HOLIDAY/PRESENT day cells) or
 *   Detailed Log table. UI only — tabs and views toggle local state.
 */

// Real per-employee header facts (seed + live screen): Hikvision device ids,
// shift windows and the AL Hannan 30-day numbers from the screenshot.
const EMP_FACTS = {
  'AMB-001': { hik: 2, shift: '08:00 AM – 05:00 PM', role: 'Counselor', dept: 'Counseling', email: 'habiba@ambrits.test', present: 13, absent: 14, pct: 48 },
  'AMB-002': { hik: 3, shift: '10:00 AM – 10:00 PM', role: 'manager', dept: 'Counseling', email: 'alhannan@ambrits.test', present: 14, absent: 13, pct: 52 },
  'AMB-003': { hik: 4, shift: '08:30 AM – 06:30 PM', role: 'Trainer', dept: 'Trainer', email: 'safa@ambrits.test', present: 15, absent: 12, pct: 56 },
  'AMB-004': { hik: 5, shift: '07:00 AM – 05:30 PM', role: 'employee', dept: 'Overseas', email: 'syid@ambrits.test', present: 22, absent: 5, pct: 81 },
  'AMB-005': { hik: 6, shift: '11:00 AM – 06:00 PM', role: 'Maid', dept: 'Housekeeping', email: 'sabita@ambrits.test', present: 16, absent: 11, pct: 59 },
};

const RANGE_TABS = [
  { id: 'last_30', label: 'Last 30 Days', title: 'Last 30 Days Summary (14 Aug – 14 Sep)' },
  { id: 'salary_cycle', label: 'Salary Cycle (11th-10th)', title: 'Salary Cycle Summary (11 Aug – 10 Sep)' },
  { id: 'this_month', label: 'This Month', title: 'September 2026 Attendance Summary' },
  { id: 'all', label: 'Last 60 Days', title: 'Last 60 Days Summary' },
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// September 2026 starts on a Tuesday; Sundays (6, 13, 20, 27) are weekly offs.
// All past working days in the visible window are PRESENT (live screen state).
function buildSeptember2026() {
  // [dayNumber, status] — status: holiday | present | absent | leave | other-month
  const cells = [{ d: 30, s: 'holiday-prev' }, { d: 31, s: 'present-prev' }];
  for (let day = 1; day <= 30; day++) {
    const dow = (day + 1) % 7; // Sep 1 2026 is a Tuesday (dow 2)
    cells.push({ d: day, s: dow === 0 ? 'holiday' : 'present' });
  }
  for (let day = 1; day <= 10; day++) cells.push({ d: day, s: 'other' });
  return cells;
}

export function EmployeeAttendanceModalTemplate({ employee, onClose }) {
  const emp = employee || {};
  const facts = EMP_FACTS[emp.employeeId] || { hik: null, shift: '09:00 AM – 06:00 PM', role: 'Faculty Member', dept: emp.department || 'Academic', email: emp.email || 'No email registered', present: 14, absent: 13, pct: 52 };
  const [range, setRange] = React.useState('last_30');
  const [view, setView] = React.useState('calendar');
  const [monthOffset, setMonthOffset] = React.useState(0);
  const monthLabel = monthOffset === 0 ? 'September 2026' : monthOffset === -1 ? 'August 2026' : 'October 2026';
  const days = React.useMemo(() => buildSeptember2026(), []);
  const activeTitle = (RANGE_TABS.find((t) => t.id === range) || RANGE_TABS[0]).title;
  const lateCount = range === 'last_30' ? 0 : 1;

  const summary = [
    { value: facts.present, label: 'Present Days', color: '#7ED957', text: 'text-emerald-600' },
    { value: facts.absent, label: 'Absent Days', color: '#DC2626', text: 'text-red-600' },
    { value: 0, label: 'Total Leaves', color: '#004AAD', text: 'text-blue-700' },
    { value: `${lateCount} times`, label: 'Late Arrivals', color: '#D97706', text: 'text-amber-600' },
    { value: '—', label: 'Avg Late Time', color: '#0284C7', text: 'text-sky-600' },
    { value: `${facts.pct}%`, label: 'Attendance %', color: facts.pct >= 80 ? '#7ED957' : '#D97706', text: facts.pct >= 80 ? 'text-emerald-600' : 'text-amber-600' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={onClose}>
      <div className="flex max-h-[92vh] w-230 max-w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* ── Light header (real EmployeeAttendanceModal header) ── */}
        <div className="border-line flex flex-wrap items-center gap-3.5 border-b px-6 pb-4 pt-5">
          <span className="flex size-11.5 shrink-0 items-center justify-center rounded-full border-2 border-sky-200 bg-sky-50 text-lg font-extrabold text-sky-600">
            {(emp.employeeName || emp.name || '?').slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-ink text-lg font-extrabold">{emp.employeeName || emp.name}</h2>
              <code className="bg-surface text-primary rounded px-1.5 py-0.5 text-xs font-bold">{emp.employeeId}</code>
              {facts.hik && <span className="bg-amber-100 text-amber-800 rounded px-1.5 py-0.5 text-[10px] font-extrabold">Hikvision #{facts.hik}</span>}
              <span className="border border-green-200 rounded bg-green-50 px-2 py-0.5 text-[10px] font-bold text-green-800">⏰ Shift: {facts.shift}</span>
            </div>
            <p className="text-muted mt-0.5 text-xs">{facts.role} · {facts.dept} · {facts.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="border-line text-ink flex items-center gap-1.5 rounded-md border bg-white px-3 py-1.5 text-xs font-semibold hover:bg-surface">
              <FileText className="size-3.5" /> Export CSV
            </button>
            <button type="button" onClick={onClose} aria-label="Close" className="bg-surface text-muted hover:text-ink flex size-8 items-center justify-center rounded-full text-base font-bold">✕</button>
          </div>
        </div>

        {/* ── Range selector + mode switcher ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-4">
          <div className="bg-surface flex gap-1.5 rounded-lg p-1">
            {RANGE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRange(t.id)}
                className={cn('rounded-md px-3 py-1.5 text-xs font-bold transition-colors', range === t.id ? 'bg-primary text-white' : 'text-muted')}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setView('calendar')}
              className={cn('border-line flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold', view === 'calendar' ? 'border-blue-200 bg-blue-50 text-primary' : 'text-muted')}
            >
              📅 Calendar Grid
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={cn('border-line flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold', view === 'table' ? 'border-blue-200 bg-blue-50 text-primary' : 'text-muted')}
            >
              📋 Detailed Log
            </button>
          </div>
        </div>

        {/* ── Summary cards (reactive to range, as on the real modal) ── */}
        <div className="px-6 pt-4">
          <p className="text-muted mb-2 text-[13px] font-bold tracking-wide uppercase">{activeTitle}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {summary.map((s) => (
              <div key={s.label} className="border-line bg-card rounded-[10px] border border-t-[3px] px-1.5 pb-2.5 pt-3 text-center shadow-sm">
                <p className={cn('text-xl leading-tight font-extrabold', s.text)}>{s.value}</p>
                <p className="text-muted mt-1 text-[10px] font-bold tracking-wide uppercase">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Scrollable body: calendar grid or detailed log ── */}
        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
          {view === 'calendar' ? (
            <div className="border-line rounded-2xl border p-5">
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
                <button type="button" onClick={() => setMonthOffset((m) => Math.max(-1, m - 1))} className="border-line bg-surface text-ink rounded-lg border px-3.5 py-1.5 text-sm font-bold hover:text-primary">◄ Prev</button>
                <h2 className="text-ink text-lg font-extrabold">{monthLabel}</h2>
                <button type="button" onClick={() => setMonthOffset((m) => Math.min(1, m + 1))} className="border-line bg-surface text-ink rounded-lg border px-3.5 py-1.5 text-sm font-bold hover:text-primary">Next ►</button>
              </div>
              <div className="bg-surface mb-4 flex flex-wrap gap-3 rounded-[10px] p-2.5 px-3.5">
                {[
                  { c: 'bg-yellow-500', label: 'Sunday / Holiday' },
                  { c: 'bg-green-500', label: 'Present' },
                  { c: 'bg-red-500', label: 'Absent' },
                  { c: 'bg-blue-500', label: 'Leave' },
                ].map((l) => (
                  <span key={l.label} className="text-slate-600 flex items-center gap-1.5 text-xs font-bold">
                    <span className={cn('size-3.5 rounded', l.c)} /> {l.label}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd, i) => (
                  <div key={wd} className={cn('pb-2 text-center text-xs font-extrabold uppercase', i === 0 ? 'text-amber-600' : 'text-muted')}>{wd}</div>
                ))}
                {days.map((cell, i) => {
                  if (cell.s === 'other') {
                    return <div key={`o${i}`} className="min-h-16 rounded-[10px] border border-transparent bg-slate-50 p-1.5 opacity-35" />;
                  }
                  const isHol = cell.s === 'holiday' || cell.s === 'holiday-prev';
                  const dim = cell.s.endsWith('-prev');
                  return (
                    <div
                      key={`${cell.d}-${i}`}
                      className={cn(
                        'flex min-h-16 cursor-pointer flex-col justify-between rounded-[10px] border p-1.5 transition-transform hover:-translate-y-0.5 hover:shadow-md',
                        isHol ? 'border-yellow-300 bg-yellow-50 text-yellow-900' : 'border-green-200 bg-green-50 text-green-900',
                        dim && 'opacity-55',
                      )}
                    >
                      <span className={cn('text-[13px] font-extrabold', dim && 'text-slate-400')}>{cell.d}</span>
                      <span className="mt-1 text-[10px] font-bold tracking-wide uppercase">{isHol ? 'HOLIDAY' : 'PRESENT'}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="border-line overflow-x-auto rounded-xl border">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                    {['Date', 'Day', 'Check In', 'Check Out', 'Hours Worked', 'Late Arrival', 'Source', 'Status'].map((h) => <th key={h} className="px-3.5 py-2.5">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 12 }, (_, i) => 14 - i).map((day) => {
                    const dt = new Date(2026, 8, day);
                    const dow = dt.getDay();
                    const isSunday = dow === 0;
                    const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dow];
                    return (
                      <tr key={day} className="border-line border-t">
                        <td className="px-3.5 py-2.5 font-bold">{String(day).padStart(2, '0')} Sep 2026</td>
                        <td className="px-3.5 py-2.5">{dayName}</td>
                        <td className="px-3.5 py-2.5"><span className="text-muted">—</span></td>
                        <td className="px-3.5 py-2.5"><span className="text-muted">—</span></td>
                        <td className="px-3.5 py-2.5">—</td>
                        <td className="px-3.5 py-2.5"><span className="text-slate-300">—</span></td>
                        <td className="text-muted px-3.5 py-2.5">—</td>
                        <td className="px-3.5 py-2.5">
                          {isSunday ? (
                            <span className="bg-surface text-muted rounded px-2 py-0.5 text-[10.5px] font-bold">Off Day</span>
                          ) : (
                            <span className="bg-red-100 text-red-700 rounded px-2 py-0.5 text-[10.5px] font-bold">Absent</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
