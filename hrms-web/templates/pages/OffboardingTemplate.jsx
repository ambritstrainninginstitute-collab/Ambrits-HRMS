import * as React from 'react';
import { LogOut, Plus, TrendingUp, X } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { exitCases } from '../data/hrmsFixtures';

/**
 * OffboardingTemplate — content mirror of the REAL 'Exit / Offboarding'
 * screen (OffboardingPipeline.jsx): "Resignation → Notice → Handover →
 * Clearance → Asset Return → F&F → Relieving Letter" tagline + Start Exit →
 * per-case cards with the 7-stage pipeline dots, clearance list (Exit
 * Interview, HR Clearance, Finance Clearance, Relieving Letter, Asset
 * Return, F&F Settlement with real pending reasons), Asset Return table
 * (Item/Serial/Status/Returned Date + Mark Returned), Notes and "Advance to
 * …" — plus the Start Exit modal fields (Employee*, Resignation date*,
 * Notice days, Handover to, Reason, Last working day). UI only.
 */

const OFFBOARDING_STAGES = ['Resignation', 'Notice Period', 'Handover', 'Clearance', 'Asset Return', 'F&F Settlement', 'Relieving Letter'];

// Fixture mirrors the shape startExit() creates (assets from the register).
const CASES = exitCases.map((c) => ({
  ...c,
  exitInterviewDone: false,
  financeClearance: false,
  hrClearance: false,
  relievingLetterIssued: false,
  fnfStatus: 'Pending',
  fnfAmount: null,
  assets: (c.assetsToReturn || []).map((a) => {
    const m = a.match(/^(AST-[\w-]+)\s+(.*)$/);
    return { item: m ? m[2] : a, serial: m ? m[1] : a, status: 'Pending', returnedDate: null };
  }),
  notes: 'Relocation confirmed — clearances in progress with Housekeeping handover to Habiba.',
}));

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

export function OffboardingTemplate() {
  const pctOf = (c) => Math.round(((OFFBOARDING_STAGES.indexOf(c.stage) + 1) / OFFBOARDING_STAGES.length) * 100);
  // Real module keeps Start Exit hidden until the button opens it.
  const [showExitForm, setShowExitForm] = React.useState(false);

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Employee Exit / Offboarding" description="Resignation → Notice → Handover → Clearance → Asset Return → F&F → Relieving Letter" />

      {/* Card head row: tagline + Start Exit */}
      <div className="bg-card border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 shadow-sm">
        <p className="text-muted text-xs">Resignation → Notice → Handover → Clearance → Asset Return → F&amp;F → Relieving Letter</p>
        <Button variant="default" size="sm" className="font-bold" onClick={() => setShowExitForm(true)}><Plus /> Start Exit</Button>
      </div>

      {/* Start Exit — overlay modal (real: Employee* / Resignation date* /
          Notice days (60 default) / Handover to / Reason + live last-working-day) */}
      {showExitForm && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowExitForm(false)}>
      <div className="bg-card border-line flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><LogOut className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Start Exit</h3>
            <p className="text-xs text-white/75">Initiate resignation — notice period, handover and clearance tracking.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowExitForm(false)}><X className="size-4.5" /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Employee*</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs"><option>— Select —</option>{['Habiba', 'AL Hannan', 'Safa Mahveen', 'SYID', 'Sabita'].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Resignation date*</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Notice days</span><input type="number" min="0" defaultValue={60} className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Handover to</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs"><option>— Select —</option>{['Habiba', 'AL Hannan', 'Safa Mahveen', 'SYID'].map((n) => <option key={n}>{n}</option>)}</select></label>
          </div>
          <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Reason</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
          <p className="text-muted text-xs">Last working day: {fmtDate(new Date(Date.now() + 60 * 86400000))}</p>
          <div className="flex gap-2.5">
            <Button variant="default" size="sm">Start Exit</Button>
            <Button variant="outline" size="sm" onClick={() => setShowExitForm(false)}>Cancel</Button>
          </div>
        </div>
      </div>
      </div>
      )}

      {CASES.map((c) => {
        const idx = OFFBOARDING_STAGES.indexOf(c.stage);
        const pct = pctOf(c);
        const pendingAssets = c.assets.filter((a) => a.status === 'Pending').length;
        const allCleared = c.assets.every((a) => a.status === 'Returned' || a.status.startsWith('Lost'));
        const clearance = [
          { label: 'Exit Interview', done: c.exitInterviewDone, pending: 'To be scheduled' },
          { label: 'HR Clearance', done: c.hrClearance, pending: 'Leave balance settlement' },
          { label: 'Finance Clearance', done: c.financeClearance, pending: 'Final settlement calculation' },
          { label: 'Relieving Letter', done: c.relievingLetterIssued, pending: 'After clearances' },
          { label: 'Asset Return', done: allCleared, pending: `${pendingAssets} of ${c.assets.length} items not returned`, doneText: `Completed · ${c.assets.length} items cleared` },
          { label: 'F&F Settlement', done: c.fnfStatus === 'Settled', pending: c.fnfAmount == null ? 'Pending · amount not set' : `Pending · ${inr(c.fnfAmount)} payable` },
        ];
        return (
          <div key={c.id} className="bg-card border-line rounded-xl border p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-ink flex flex-wrap items-center gap-2 text-base font-bold">
                  {c.employeeName}
                  <Badge className="bg-slate-100 text-slate-600">{c.department}</Badge>
                  {c.fnfStatus === 'Settled' && <Badge className="bg-emerald-100 text-emerald-700">FnF Settled</Badge>}
                </h3>
                <p className="text-muted mt-1 text-xs">
                  Resigned {fmtDate(c.resignationDate)} · {c.noticeDays}-day notice · LWD <strong className="text-ink">{fmtDate(c.lastWorkingDate)}</strong> · Reason: {c.reason} · Handover to {c.handoverTo}
                </p>
              </div>
              <span className={cn('rounded-full px-3 py-1 text-[11px] font-bold', c.relievingLetterIssued ? 'bg-emerald-100 text-emerald-700' : 'bg-violet-100 text-violet-700')}>{c.relievingLetterIssued ? 'Offboarded' : `${pct}% through exit flow`}</span>
            </div>

            {/* Stage pipeline */}
            <div className="mt-5 grid grid-cols-7 gap-1.5">
              {OFFBOARDING_STAGES.map((stage, i) => (
                <div key={stage} className={cn('rounded-lg px-1.5 py-2 text-center', i < idx ? 'bg-emerald-50' : i === idx ? 'bg-primary/5 ring-1 ring-primary/30' : 'bg-surface')}>
                  <span className={cn('mx-auto flex size-5 items-center justify-center rounded-full text-[10px] font-bold', i < idx ? 'bg-emerald-500 text-white' : i === idx ? 'bg-primary text-white' : 'bg-slate-300 text-white')}>{i < idx ? '✓' : i + 1}</span>
                  <span className={cn('mt-1 block text-[9.5px] leading-tight font-bold', i === idx ? 'text-primary' : 'text-muted')}>{stage}</span>
                </div>
              ))}
            </div>

            {/* Clearance items */}
            <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
              {clearance.map((item) => (
                <div key={item.label} className={cn('border-line flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5', item.done && 'bg-emerald-50/60')}>
                  <span className={cn('mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold', item.done ? 'bg-emerald-500 text-white' : 'border-line border')}>{item.done ? '✓' : ''}</span>
                  <div className="min-w-0">
                    <p className="text-ink text-xs font-bold">{item.label}</p>
                    <p className={cn('text-[11px]', item.done ? 'text-emerald-600' : 'text-amber-600')}>{item.done ? (item.doneText || 'Completed') : `Pending: ${item.pending}`}</p>
                    {!item.done && item.label === 'F&F Settlement' && <Button variant="outline" size="sm" className="mt-1.5 h-6 text-[10px]">Set amount</Button>}
                  </div>
                </div>
              ))}
            </div>

            {/* Asset Return register */}
            <div className="mt-4">
              <h4 className="text-ink flex items-center gap-2 text-xs font-bold">
                Asset Return
                {pendingAssets > 0 && <Badge className="bg-slate-100 text-slate-600">{pendingAssets} pending</Badge>}
                {allCleared && <Badge className="bg-emerald-100 text-emerald-700">All cleared</Badge>}
              </h4>
              <div className="border-line mt-2 overflow-x-auto rounded-lg border">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                      <th className="px-3.5 py-2">Item</th><th className="px-3.5 py-2">Serial</th><th className="px-3.5 py-2">Status</th><th className="px-3.5 py-2">Returned Date</th><th className="px-3.5 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.assets.map((a) => (
                      <tr key={a.serial} className="border-line border-t">
                        <td className="text-ink px-3.5 py-2 font-semibold">{a.item}</td>
                        <td className="text-muted px-3.5 py-2"><code className="text-[11px]">{a.serial}</code></td>
                        <td className="px-3.5 py-2"><Badge className={a.status === 'Returned' ? 'bg-emerald-100 text-emerald-700' : a.status.startsWith('Lost') ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}>{a.status}</Badge></td>
                        <td className="text-muted px-3.5 py-2">{a.returnedDate ? fmtDate(a.returnedDate) : '—'}</td>
                        <td className="px-3.5 py-2">{a.status === 'Pending' ? <Button variant="default" size="sm" className="h-6 text-[10px]">Mark Returned</Button> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Notes */}
            {c.notes && (
              <div className="bg-surface border-line mt-4 rounded-lg border px-3.5 py-2.5">
                <span className="text-muted text-[10px] font-bold tracking-wide uppercase">Notes</span>
                <p className="text-ink mt-0.5 text-xs">{c.notes}</p>
              </div>
            )}

            {c.stage !== 'Relieving Letter' && (
              <Button variant="default" size="sm" className="mt-4"><TrendingUp /> Advance to “{OFFBOARDING_STAGES[Math.min(idx + 1, OFFBOARDING_STAGES.length - 1)]}”</Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
