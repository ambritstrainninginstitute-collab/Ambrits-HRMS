import * as React from 'react';
import { Calendar, Clock, Lightbulb, ShieldCheck, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { employees, shifts } from '../data/hrmsFixtures';

/**
 * ShiftScheduleTemplate — content mirror of the REAL 'Shift & Work Schedule'
 * module (web/src/modules/hrms/components/schedule/ShiftManagement.jsx):
 * Shift Catalogue card grid → Real-Time Faculty Schedules & Custom Work Rules
 * table → Shift Swaps queue → Grace Period Policy list. UI only.
 */

const TYPE_TONE = {
  General: 'bg-slate-100 text-slate-600',
  Custom: 'bg-teal-50 text-teal-700',
};

// Per-staff schedule rows exactly like the real table (seed shift data)
const STAFF_SCHEDULE = [
  { name: 'AL Hannan', id: 'AMB-002', role: 'Counselor · Counseling', custom: true, window: '10:00 AM – 10:00 PM', grace: 15, min: 8, off: 'Sun', wfh: false },
  { name: 'Habiba', id: 'AMB-001', role: 'Counselor · Counseling', custom: true, window: '08:00 AM – 05:00 PM', grace: 10, min: 8, off: 'Sun', wfh: false },
  { name: 'Safa Mahveen', id: 'AMB-003', role: 'Trainer · Trainer', custom: true, window: '08:30 AM – 06:30 PM', grace: 15, min: 8, off: 'Sun', wfh: false },
  { name: 'SYID', id: 'AMB-004', role: 'Overseas Specialist · Overseas', custom: true, window: '07:00 AM – 05:30 PM', grace: 15, min: 8, off: 'Sat, Sun', wfh: true },
  { name: 'Sabita', id: 'AMB-005', role: 'Maid · Housekeeping', custom: true, window: '11:00 AM – 06:00 PM', grace: 15, min: 6, off: 'Sun', wfh: false },
];

const fmt12 = (t) => {
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
};

export function ShiftScheduleTemplate() {
  const assignedCount = (shiftName) => STAFF_SCHEDULE.filter((s) => shifts.find((sh) => sh.name === shiftName)?.assignedStaff === s.name).length;
  // Real ScheduleEditor modal state (opened from a row's View/Edit Rules button)
  const [scheduleEmp, setScheduleEmp] = React.useState(null);
  const [useCustomSchedule, setUseCustomSchedule] = React.useState(true);
  const [allowWFH, setAllowWFH] = React.useState(false);
  const [lateGraceMinutes, setLateGraceMinutes] = React.useState(15);
  const [minWorkHours, setMinWorkHours] = React.useState(8);
  const [salaryDay, setSalaryDay] = React.useState(19);
  const [weekly, setWeekly] = React.useState(() => Object.fromEntries(
    ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => [d, { isOff: d === 'sunday', startTime: { hour12: '09', minute: '00', period: 'AM' }, endTime: { hour12: '06', minute: '00', period: 'PM' } }]),
  ));

  return (
    <div className="flex flex-col gap-6">
      <HeaderTemplate title="Shift & Work Schedule" description="Ambrits Training Institute • Production Isolated Portal" />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* ── Shift Catalogue — spans 2 in real layout ── */}
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm xl:col-span-2">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Clock className="size-4" /> Shift Catalogue — All Types</h3>
          <p className="text-muted mt-1 text-xs">General, morning, night, rotational and flexible shift windows with grace periods and weekly offs.</p>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {shifts.map((s) => (
              <div key={s.id} className={cn('rounded-xl border p-4', s.isDefault ? 'border-slate-200 bg-slate-50' : 'border-teal-200 bg-teal-50/40')}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink text-[13px] font-bold">{s.name}</span>
                  <Badge className={cn('text-[10px]', TYPE_TONE[s.type] || 'bg-slate-100 text-slate-600')}>{s.type}</Badge>
                </div>
                <p className="text-ink mt-2 text-lg font-extrabold">{fmt12(s.startTime)} – {fmt12(s.endTime)}</p>
                <div className="text-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                  <span className="flex items-center gap-1"><Clock className="size-3" /> {s.workingHours}h/day</span>
                  <span className="flex items-center gap-1"><ShieldCheck className="size-3" /> {s.gracePeriodMinutes}m grace</span>
                  <span className="flex items-center gap-1"><Calendar className="size-3" /> Off: {s.weeklyOff}</span>
                </div>
                {s.saturdayShift && <p className="mt-1.5 text-[11px] font-semibold text-teal-700">Sat: {s.saturdayShift}</p>}
                <p className="bg-line text-muted mt-3 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-bold">{assignedCount(s.name)} assigned</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Real-Time Faculty Schedules & Custom Work Rules ── */}
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Users className="size-4" /> Real-Time Faculty Schedules &amp; Custom Work Rules</h3>
              <p className="text-muted mt-1 text-xs">Live work schedules from Firestore. Inspect or customize individual timings, grace periods, minimum hours, and off days.</p>
            </div>
            <Badge variant="accent">{employees.length} Faculty Profiles Loaded</Badge>
          </div>
          <div className="border-line overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                {['Faculty Member', 'Schedule Mode', 'Working Window', 'Grace & Min Hours', 'Weekly Off', 'WFH Access', 'Action'].map((h) => <th key={h} className="px-3.5 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {STAFF_SCHEDULE.map((s) => (
                  <tr key={s.id} className="border-line border-t">
                    <td className="px-3.5 py-3"><p className="font-semibold">{s.name} <code className="text-muted text-[11px]">{s.id}</code></p><p className="text-muted text-[11px]">{s.role}</p></td>
                    <td className="px-3.5 py-3"><Badge variant="secondary" className="bg-teal-50 text-teal-700">Custom Schedule</Badge></td>
                    <td className="text-ink px-3.5 py-3 text-[13px] font-bold">{s.window}</td>
                    <td className="px-3.5 py-3 text-xs">{s.grace}m grace<br /><span className="text-muted">Min {s.min}h/day</span></td>
                    <td className="px-3.5 py-3"><Badge variant="secondary">{s.off}</Badge></td>
                    <td className="px-3.5 py-3"><Badge variant={s.wfh ? 'accent' : 'destructive'}>{s.wfh ? 'Granted' : 'Revoked'}</Badge></td>
                    <td className="px-3.5 py-3"><Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => { setScheduleEmp(STAFF_SCHEDULE.find((s) => true) && s); setAllowWFH(s.wfh); setLateGraceMinutes(s.grace); setMinWorkHours(s.min); }}><Clock /> View/Edit Rules</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Shift Swaps ── */}
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold">⇄ Shift Swaps</h3>
          <div className="mt-3 flex flex-col gap-2.5">
            <div className="bg-surface border-line rounded-xl border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-ink text-sm font-bold">Sabita <span className="text-muted">⇄ Safa Mahveen</span></p>
                  <p className="text-muted text-[11px]">2026-10-04 — Sunday campus coverage swap</p>
                </div>
                <div className="flex gap-1.5">
                  <Button variant="default" size="sm" className="h-7 text-[11px]">Approve</Button>
                  <Button variant="outline" size="sm" className="h-7 text-[11px]">Reject</Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Grace Period Policy ── */}
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Lightbulb className="size-4" /> Grace Period Policy</h3>
          <p className="text-muted mt-1 text-xs">Punches within the shift grace window are marked on-time. Beyond grace, the punch is flagged <strong className="text-ink">Late</strong> and flows into the attendance exceptions queue for regularization.</p>
          <div className="mt-3 flex flex-col gap-1.5">
            {shifts.filter((s) => s.startTime).map((s) => (
              <div key={s.id} className="bg-surface border-line flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                <span className="text-ink/85">{s.name}</span>
                <span className="text-muted">until <strong className="text-ink">{fmt12(s.startTime)}</strong> +{s.gracePeriodMinutes}m</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Custom Schedule Editor modal (real ScheduleEditor.jsx, opened by View/Edit Rules) ── */}
      {scheduleEmp && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setScheduleEmp(null)}>
        <div className="max-h-[92vh] w-155 max-w-full overflow-y-auto rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="border-line flex items-center justify-between border-b px-5 py-4">
            <h3 className="text-ink text-base font-bold">Work Schedule — {scheduleEmp.name}</h3>
            <button type="button" aria-label="Close" onClick={() => setScheduleEmp(null)} className="text-muted hover:text-ink text-xl leading-none">✕</button>
          </div>
          <div className="flex max-h-[78vh] flex-col gap-4 overflow-y-auto p-5">
            <div className={cn('flex items-center justify-between rounded-xl border p-4', useCustomSchedule ? 'border-blue-200 bg-blue-50' : 'border-line bg-slate-50')}>
              <div>
                <p className="text-ink text-[15px] font-bold">Enable Custom Schedule</p>
                <p className="text-muted text-xs">{useCustomSchedule ? 'Individual daily timings active' : 'Uses global office default hours'}</p>
              </div>
              <button type="button" role="switch" aria-checked={useCustomSchedule} onClick={() => setUseCustomSchedule((v) => !v)} className={cn('relative h-6 w-11 rounded-full transition-colors', useCustomSchedule ? 'bg-primary' : 'bg-slate-300')}>
                <span className={cn('absolute top-0.5 size-5 rounded-full bg-white transition-all', useCustomSchedule ? 'left-5.5' : 'left-0.5')} />
              </button>
            </div>

            {useCustomSchedule && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-bold tracking-wide text-slate-700 uppercase">12-Hour Shift Timings</span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setWeekly((w) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, { ...v, startTime: { hour12: '09', minute: '00', period: 'AM' }, endTime: { hour12: '06', minute: '00', period: 'PM' } }])))}>Default 9 AM–6 PM</Button>
                    <Button variant="outline" size="sm" onClick={() => setWeekly((w) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, { ...v, startTime: w.monday.startTime, endTime: w.monday.endTime }])))}>Copy Mon to Tue–Fri</Button>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {Object.entries(weekly).map(([day, d]) => (
                    <div key={day} className={cn('flex flex-wrap items-center gap-3 rounded-[10px] border px-3.5 py-2.5', d.isOff ? 'border-red-300 bg-red-50' : 'border-line bg-white')}>
                      <span className={cn('w-21 text-sm font-bold capitalize', d.isOff ? 'text-red-800' : 'text-ink')}>{day}</span>
                      {d.isOff ? (
                        <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold tracking-wide text-red-800">🌴 OFF DAY / HOLIDAY</span>
                      ) : (
                        <span className="flex flex-1 items-center gap-2">
                          <select aria-label="Start hour" value={d.startTime.hour12} onChange={(e) => setWeekly((w) => ({ ...w, [day]: { ...d, startTime: { ...d.startTime, hour12: e.target.value } } }))} className="border-line rounded-lg border px-1.5 py-1.5 text-[13px] font-semibold">{Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((h) => <option key={h}>{h}</option>)}</select>
                          <select aria-label="Start minute" value={d.startTime.minute} onChange={(e) => setWeekly((w) => ({ ...w, [day]: { ...d, startTime: { ...d.startTime, minute: e.target.value } } }))} className="border-line rounded-lg border px-1.5 py-1.5 text-[13px] font-semibold">{['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map((mm) => <option key={mm}>{mm}</option>)}</select>
                          <select aria-label="Start period" value={d.startTime.period} onChange={(e) => setWeekly((w) => ({ ...w, [day]: { ...d, startTime: { ...d.startTime, period: e.target.value } } }))} className="border-slate-400 bg-slate-100 text-primary rounded-lg border px-1.5 py-1.5 text-[13px] font-bold">{['AM', 'PM'].map((p) => <option key={p}>{p}</option>)}</select>
                          <span className="font-extrabold text-slate-400">–</span>
                          <select aria-label="End hour" value={d.endTime.hour12} onChange={(e) => setWeekly((w) => ({ ...w, [day]: { ...d, endTime: { ...d.endTime, hour12: e.target.value } } }))} className="border-line rounded-lg border px-1.5 py-1.5 text-[13px] font-semibold">{Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((h) => <option key={h}>{h}</option>)}</select>
                          <select aria-label="End minute" value={d.endTime.minute} onChange={(e) => setWeekly((w) => ({ ...w, [day]: { ...d, endTime: { ...d.endTime, minute: e.target.value } } }))} className="border-line rounded-lg border px-1.5 py-1.5 text-[13px] font-semibold">{['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map((mm) => <option key={mm}>{mm}</option>)}</select>
                          <select aria-label="End period" value={d.endTime.period} onChange={(e) => setWeekly((w) => ({ ...w, [day]: { ...d, endTime: { ...d.endTime, period: e.target.value } } }))} className="border-slate-400 bg-slate-100 text-primary rounded-lg border px-1.5 py-1.5 text-[13px] font-bold">{['AM', 'PM'].map((p) => <option key={p}>{p}</option>)}</select>
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <span className={cn('text-xs font-semibold', d.isOff ? 'text-red-800' : 'text-muted')}>{d.isOff ? 'Off Day' : 'Workday'}</span>
                        <button type="button" role="switch" aria-checked={d.isOff} aria-label={`${day} off toggle`} onClick={() => setWeekly((w) => ({ ...w, [day]: { ...d, isOff: !d.isOff } }))} className={cn('relative h-5 w-9 rounded-full transition-colors', d.isOff ? 'bg-red-500' : 'bg-slate-300')}>
                          <span className={cn('absolute top-0.5 size-4 rounded-full bg-white transition-all', d.isOff ? 'left-4.5' : 'left-0.5')} />
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="bg-slate-50 border-line grid grid-cols-2 gap-3 rounded-xl border p-3.5 sm:grid-cols-4">
              <div>
                <label className="text-muted mb-1.5 block text-xs font-bold">Salary Cycle Day</label>
                <select value={salaryDay} onChange={(e) => setSalaryDay(Number(e.target.value))} className="border-line h-9.5 w-full rounded-lg border px-2 text-[13px] font-semibold">
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>Day {d} of month</option>)}
                </select>
              </div>
              <div>
                <label className="text-muted mb-1.5 block text-xs font-bold">Late Grace (Mins)</label>
                <input type="number" value={lateGraceMinutes} onChange={(e) => setLateGraceMinutes(e.target.value)} className="border-line h-9.5 w-full rounded-lg border px-2 text-[13px] font-semibold" />
              </div>
              <div>
                <label className="text-muted mb-1.5 block text-xs font-bold">Min Work Hours</label>
                <input type="number" step="0.5" value={minWorkHours} onChange={(e) => setMinWorkHours(e.target.value)} className="border-line h-9.5 w-full rounded-lg border px-2 text-[13px] font-semibold" />
              </div>
              <div className="flex flex-col justify-center">
                <label className="text-muted mb-1.5 block text-xs font-bold">Allow WFH</label>
                <button type="button" role="switch" aria-checked={allowWFH} onClick={() => setAllowWFH((v) => !v)} className={cn('relative h-6 w-11 rounded-full transition-colors', allowWFH ? 'bg-primary' : 'bg-slate-300')}>
                  <span className={cn('absolute top-0.5 size-5 rounded-full bg-white transition-all', allowWFH ? 'left-5.5' : 'left-0.5')} />
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2.5">
              <Button variant="outline" size="sm" onClick={() => setScheduleEmp(null)}>Cancel</Button>
              <Button variant="default" size="sm" className="font-bold">Save Schedule</Button>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
