import * as React from 'react';
import { Banknote, Calendar, ChevronDown, ChevronRight, Grid3x3, Mail, MapPin, Phone, TrendingUp, User, Users } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { newHires } from '../data/hrmsFixtures';

/**
 * OnboardingTemplate — content mirror of the REAL 'Onboarding' screen
 * (OnboardingTracker.jsx): Dashboard | New Hires view switcher → 4 KPI cards
 * (Total New Hires / Documents Uploaded / IT Accounts Ready / Checklist
 * Steps) → Onboarding Progress list → Upcoming Joining Dates → expandable
 * hire cards (contact strip, Checklist with the real 14 ONBOARDING_STEPS,
 * Documents tab with exact labels + Missing/Uploaded/Verified badges, IT
 * Setup with Email/Laptop/Software/System Access toggles, Training rows with
 * Completed/Scheduled/Pending, Notes). Uses the real mock hire data
 * (Mohammed Adil + Zainab Mirza). UI only.
 */

const ONBOARDING_STEPS = [
  { id: 'OB-1', label: 'Offer / Appointment Letter', category: 'Documents', key: 'offerLetter' },
  { id: 'OB-2', label: 'CV / Resume', category: 'Documents', key: 'cv' },
  { id: 'OB-3', label: 'Aadhaar / ID Verification', category: 'Documents', key: 'aadhaar' },
  { id: 'OB-4', label: 'Educational Certificates', category: 'Documents', key: 'degrees' },
  { id: 'OB-5', label: 'Passport Size Photos', category: 'Documents', key: 'photos' },
  { id: 'OB-6', label: 'Experience Letter', category: 'Documents', key: 'experienceLetter' },
  { id: 'OB-7', label: 'Bank Account Details', category: 'Financial', key: 'bankDetails' },
  { id: 'OB-8', label: 'PAN Card Information', category: 'Financial', key: 'taxInfo' },
  { id: 'OB-9', label: 'Institute Email Created', category: 'IT Setup', key: 'email' },
  { id: 'OB-10', label: 'Laptop / Equipment Allocated', category: 'IT Setup', key: 'laptop' },
  { id: 'OB-11', label: 'Manager Assigned', category: 'HR', key: 'manager' },
  { id: 'OB-12', label: 'Orientation Completed', category: 'HR', key: 'orientation' },
  { id: 'OB-13', label: 'Teaching Demo & Training Assigned', category: 'Training', key: 'training' },
  { id: 'OB-14', label: 'Ready to Start Batches', category: 'Final', key: 'ready' },
];

const CAT_CLS = { documents: 'bg-blue-100 text-blue-700', financial: 'bg-amber-100 text-amber-700', 'it setup': 'bg-violet-100 text-violet-700', hr: 'bg-emerald-100 text-emerald-700', training: 'bg-orange-100 text-orange-700', final: 'bg-teal-100 text-teal-700' };

const initials = (name) => (name || '').split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'EM';
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const daysAway = (d) => { if (!d) return 999; const t = new Date(d); t.setHours(0,0,0,0); const now = new Date(); now.setHours(0,0,0,0); return Math.round((t - now) / 86400000); };

// Derived exactly like the real kpis useMemo.
const kpis = (() => {
  const docItems = newHires.flatMap((h) => [h.documents.cv, h.documents.aadhaar, h.documents.degrees, h.documents.photos, h.documents.experienceLetter, h.documents.bankDetails, h.documents.taxInfo, h.documents.offerLetter, h.documents.appointmentLetter].filter(Boolean));
  const uploaded = docItems.filter((d) => d.uploaded || d.sent).length;
  const verified = docItems.filter((d) => d.verified || d.signed).length;
  return {
    total: newHires.length,
    inProgress: newHires.filter((h) => h.status === 'In Progress').length,
    docUploaded: uploaded,
    docTotal: docItems.length,
    docVerified: verified,
    emailsReady: newHires.filter((h) => h.itSetup.email.created).length,
    laptops: newHires.filter((h) => h.itSetup.laptop.allocated).length,
  };
})();

const TRAINING = {
  'NH-01': [
    { id: 'TR-01', title: 'Ambrits IELTS Speaking Rubric Calibration', trainer: 'Habiba', status: 'Scheduled', date: newHires[0].joiningDate, duration: '2 hours' },
    { id: 'TR-02', title: 'LMS Portal & Student Assessment Tool', trainer: 'Safa Mahveen', status: 'Scheduled', date: newHires[1].joiningDate, duration: '1.5 hours' },
  ],
  'NH-02': [
    { id: 'TR-03', title: 'Admissions Funnel & Walk-in Handling', trainer: 'AL Hannan', status: 'Pending', date: null, duration: '2 hours' },
  ],
};

const ACCESS = { 'NH-01': { aims: true, lms: true, portal: true, biometric: false }, 'NH-02': { aims: true, lms: false, portal: true, biometric: false } };

export function OnboardingTemplate() {
  const [view, setView] = React.useState('dashboard');
  const [expandedId, setExpandedId] = React.useState('NH-01');
  const [tab, setTab] = React.useState('checklist');

  const stepDone = (h, key) => h.completedSteps.includes(ONBOARDING_STEPS.find((s) => s.key === key)?.id);
  const progressOf = (h) => { const done = ONBOARDING_STEPS.filter((s) => stepDone(h, s.key)).length; return { done, pct: Math.round((done / ONBOARDING_STEPS.length) * 100) }; };

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Onboarding" description="New-hire onboarding tracker: checklists, documents, IT setup and training" />

      {/* View switcher */}
      <div className="bg-muted/40 inline-flex w-fit gap-1 rounded-xl p-1">
        <button type="button" onClick={() => setView('dashboard')} className={cn('flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold', view === 'dashboard' ? 'bg-card text-ink shadow-sm' : 'text-muted')}><Grid3x3 className="size-3.5" /> Dashboard</button>
        <button type="button" onClick={() => setView('hires')} className={cn('flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold', view === 'hires' ? 'bg-card text-ink shadow-sm' : 'text-muted')}><Users className="size-3.5" /> New Hires</button>
      </div>

      {view === 'dashboard' ? (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm">
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total New Hires</p>
              <p className="text-2xl font-extrabold text-violet-600">{kpis.total}</p>
              <p className="text-muted text-[11px]">{kpis.inProgress} in progress</p>
            </div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm">
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Documents Uploaded</p>
              <p className="text-2xl font-extrabold text-blue-600">{kpis.docUploaded}/{kpis.docTotal}</p>
              <p className="text-muted text-[11px]">{kpis.docVerified} verified</p>
            </div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm">
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">IT Accounts Ready</p>
              <p className="text-2xl font-extrabold text-emerald-600">{kpis.emailsReady}/{kpis.total}</p>
              <p className="text-muted text-[11px]">{kpis.laptops} laptops allocated</p>
            </div>
            <div className="bg-card border-line rounded-xl border p-4 shadow-sm">
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Checklist Steps</p>
              <p className="text-2xl font-extrabold text-amber-600">{ONBOARDING_STEPS.length}</p>
              <p className="text-muted text-[11px]">per new hire</p>
            </div>
          </div>

          {/* Onboarding Progress */}
          <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><TrendingUp className="text-primary size-4" /> Onboarding Progress</h3>
            <div className="mt-4 flex flex-col gap-3.5">
              {newHires.map((h) => {
                const { done, pct } = progressOf(h);
                const d = daysAway(h.joiningDate);
                return (
                  <div key={h.id} className="flex items-center gap-3.5">
                    <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold">{initials(h.name)}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between">
                        <span className="text-ink text-sm font-bold">{h.name}</span>
                        <span className="text-ink text-xs font-bold">{pct}% complete</span>
                      </div>
                      <div className="bg-surface mt-1 h-1.5 overflow-hidden rounded"><div className="h-full bg-violet-500" style={{ width: `${pct}%` }} /></div>
                      <p className="text-muted mt-1 text-[11px]">{done}/{ONBOARDING_STEPS.length} steps · {d === 1 ? `Joining tomorrow (${fmtDate(h.joiningDate)})` : `Joining ${fmtDate(h.joiningDate)}`}</p>
                    </div>
                    <Button variant="outline" size="sm" className="h-7 text-[11px]">Open</Button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Joining Dates */}
          <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Calendar className="text-primary size-4" /> Upcoming Joining Dates</h3>
            <div className="mt-4 flex flex-col gap-3">
              {[...newHires].sort((a, b) => new Date(a.joiningDate) - new Date(b.joiningDate)).map((h) => {
                const d = daysAway(h.joiningDate);
                return (
                  <div key={h.id} className="border-line flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold">{initials(h.name)}</span>
                      <div>
                        <p className="text-ink text-sm font-bold">{h.name}</p>
                        <p className="text-muted text-[11px]">{h.designation} · {h.department}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-ink text-xs font-bold">{fmtDate(h.joiningDate)}</p>
                      <span className={cn('text-[10px] font-bold', d <= 3 ? 'text-red-600' : 'text-amber-600')}>{d <= 0 ? 'Joining today!' : d === 1 ? 'Joining tomorrow!' : `${d} days away`}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* New Hires view */
        <div className="flex flex-col gap-4">
          {newHires.map((h) => {
            const { done, pct } = progressOf(h);
            const expanded = expandedId === h.id;
            return (
              <div key={h.id} className="bg-card border-line rounded-xl border shadow-sm">
                <button type="button" onClick={() => setExpandedId(expanded ? null : h.id)} className="flex w-full items-center gap-4 px-5 py-4 text-left">
                  <span className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold">{initials(h.name)}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-ink text-base font-bold">{h.name}</h3>
                    <p className="text-muted text-xs">{h.designation} · {h.department}</p>
                    <div className="text-muted mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px]">
                      <span className="flex items-center gap-1"><Calendar className="size-3" /> Joining: {fmtDate(h.joiningDate)}</span>
                      <span className="flex items-center gap-1"><MapPin className="size-3" /> {h.location}</span>
                      <span className="flex items-center gap-1"><Banknote className="size-3" /> {h.salary}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="bg-surface h-1.5 w-28 overflow-hidden rounded"><div className="h-full bg-violet-500" style={{ width: `${pct}%` }} /></div>
                    <span className="text-muted text-[10px]">{done}/{ONBOARDING_STEPS.length} steps</span>
                    <Badge className={h.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>{h.status}</Badge>
                  </div>
                  {expanded ? <ChevronDown className="text-muted size-5 shrink-0" /> : <ChevronRight className="text-muted size-5 shrink-0" />}
                </button>

                {expanded && (
                  <div className="border-line border-t px-5 py-4">
                    {/* Contact strip */}
                    <div className="bg-surface border-line text-muted flex flex-wrap gap-x-5 gap-y-1.5 rounded-lg border px-3.5 py-2.5 text-[11px]">
                      <span className="flex items-center gap-1.5"><Mail className="size-3" /> {h.email || 'email not created'}</span>
                      <span className="flex items-center gap-1.5"><Phone className="size-3" /> {h.phone}</span>
                      <span className="flex items-center gap-1.5"><User className="size-3" /> Manager: {h.manager}</span>
                      <span className="flex items-center gap-1.5"><Banknote className="size-3" /> Full-Time</span>
                    </div>

                    {/* Sub-tabs */}
                    <div className="border-line mt-4 flex gap-1 border-b pb-2">
                      {[['checklist', 'Checklist'], ['documents', 'Documents'], ['it', 'IT Setup'], ['training', 'Training']].map(([key, label]) => (
                        <button key={key} type="button" onClick={() => setTab(key)} className={cn('rounded-lg px-3 py-1.5 text-xs font-bold', tab === key ? 'bg-primary/10 text-primary' : 'text-muted')}>{label}</button>
                      ))}
                    </div>

                    {tab === 'checklist' && (
                      <div className="mt-4 flex flex-col gap-1.5">
                        {ONBOARDING_STEPS.map((s) => {
                          const isDone = stepDone(h, s.key);
                          return (
                            <div key={s.id} className={cn('border-line flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5', isDone && 'bg-emerald-50/60')}>
                              <label className="flex min-w-0 items-center gap-2.5">
                                <input type="checkbox" checked={isDone} readOnly className="accent-emerald-600" />
                                <span className={cn('rounded px-2 py-0.5 text-[10px] font-bold', CAT_CLS[s.category.toLowerCase()] || 'bg-slate-100 text-slate-600')}>{s.category}</span>
                                <span className="text-ink truncate text-xs">{s.label}</span>
                              </label>
                              <span className={cn('text-[11px] font-bold whitespace-nowrap', isDone ? 'text-emerald-600' : 'text-muted')}>{isDone ? '✓ Done' : 'Pending'}</span>
                            </div>
                          );
                        })}
                        <div className="text-muted mt-2 flex justify-between text-[11px] font-bold">
                          <span>Progress</span><span>{done} / {ONBOARDING_STEPS.length}</span>
                        </div>
                        <div className="bg-surface h-1.5 overflow-hidden rounded"><div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
                      </div>
                    )}

                    {tab === 'documents' && (
                      <div className="mt-4 flex flex-col gap-1.5">
                        {[
                          ['offerLetter', 'Offer Letter'], ['appointmentLetter', 'Appointment Letter'],
                          ['cv', 'CV / Resume'], ['aadhaar', 'Aadhaar / Govt ID'], ['degrees', 'Degrees'],
                          ['photos', 'Photos'], ['experienceLetter', 'Experience Letter'],
                        ].map(([key, label]) => {
                          const d = h.documents[key] || {};
                          const uploaded = d.uploaded || d.sent;
                          return (
                            <div key={key} className="border-line flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs">
                              <span className="text-muted">📄</span>
                              <span className="text-ink w-44 font-semibold">{label}</span>
                              <span className="text-muted flex-1 truncate">{d.name || '— not uploaded —'}</span>
                              <Badge className={uploaded ? (d.verified || d.signed ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700') : 'bg-slate-100 text-slate-600'}>{uploaded ? (d.verified || d.signed ? 'Verified' : 'Uploaded') : 'Missing'}</Badge>
                            </div>
                          );
                        })}
                        <div className="border-line flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs">
                          <span className="text-muted">👛</span>
                          <span className="text-ink w-44 font-semibold">Bank Details</span>
                          <span className="text-muted flex-1 truncate">— not submitted —</span>
                          <Badge className="bg-slate-100 text-slate-600">Missing</Badge>
                        </div>
                        <div className="border-line flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs">
                          <span className="text-muted">💳</span>
                          <span className="text-ink w-44 font-semibold">Tax Info (NTN)</span>
                          <span className="text-muted flex-1 truncate">{h.documents.taxInfo.NTN || '— not submitted —'}</span>
                          <Badge className={h.documents.taxInfo.verified ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>{h.documents.taxInfo.verified ? 'Verified' : 'Missing'}</Badge>
                        </div>
                      </div>
                    )}

                    {tab === 'it' && (
                      <div className="mt-4 flex flex-col gap-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="border-line rounded-xl border p-4">
                            <h5 className="text-ink flex items-center gap-1.5 text-xs font-bold"><Mail className="size-3.5" /> Email Account</h5>
                            <p className="text-ink mt-1.5 text-xs">{h.itSetup.email.account}</p>
                            <Badge className="mt-2 bg-emerald-100 text-emerald-700">Created</Badge>
                          </div>
                          <div className="border-line rounded-xl border p-4">
                            <h5 className="text-ink flex items-center gap-1.5 text-xs font-bold">💻 Laptop</h5>
                            <p className="text-ink mt-1.5 text-xs">{h.itSetup.laptop.model}</p>
                            <Badge className="mt-2 bg-emerald-100 text-emerald-700">Allocated</Badge>
                          </div>
                        </div>
                        <div className="border-line rounded-xl border p-4">
                          <h5 className="text-ink flex items-center gap-1.5 text-xs font-bold">🧩 Software Assigned</h5>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {['Gmail', 'AIMS Portal', 'Google Meet'].map((s) => <span key={s} className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-[10px] font-bold">{s}</span>)}
                          </div>
                        </div>
                        <div className="border-line rounded-xl border p-4">
                          <h5 className="text-ink flex items-center gap-1.5 text-xs font-bold">🔒 System Access</h5>
                          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {Object.entries(ACCESS[h.id] || {}).map(([k, v]) => (
                              <button key={k} type="button" className={cn('rounded-lg border px-2.5 py-1.5 text-[11px] font-bold', v ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-line text-muted bg-slate-50')}>{v ? '✓' : '✗'} {k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}</button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {tab === 'training' && (
                      <div className="mt-4 flex flex-col gap-2">
                        {(TRAINING[h.id] || []).map((t) => (
                          <div key={t.id} className="border-line flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5">
                            <div>
                              <p className="text-ink text-xs font-bold">{t.title}</p>
                              <p className="text-muted text-[11px]">{t.date ? `${fmtDate(t.date)} · ` : 'Unscheduled · '}{t.duration} · Trainer: {t.trainer}</p>
                            </div>
                            <div className="flex gap-1.5">
                              {['Completed', 'Scheduled', 'Pending'].map((s) => (
                                <button key={s} type="button" className={cn('rounded-lg border px-2.5 py-1 text-[11px] font-bold', t.status === s ? (s === 'Completed' ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-primary/40 bg-primary/5 text-primary') : 'border-line text-muted')}>{s}</button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Notes */}
                    <div className="border-line mt-4 rounded-lg border p-3.5">
                      <p className="text-muted text-[10px] font-bold tracking-wide uppercase">Notes</p>
                      <p className="text-ink mt-1 text-xs">{h.notes}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <p className="text-muted hidden"><Users /> No New Hires in Onboarding — Candidates marked "Hired" in ATS will automatically flow here to initiate onboarding workflows.</p>
        </div>
      )}
    </div>
  );
}
