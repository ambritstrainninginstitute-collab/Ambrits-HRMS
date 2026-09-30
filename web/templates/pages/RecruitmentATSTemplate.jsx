import * as React from 'react';
import { Banknote, Briefcase, Building2, Calendar, ClipboardList, Clock, Eye, FileText, Layers, MapPin, Pencil, Plus, ShieldCheck, Users, X } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';

/**
 * RecruitmentATSTemplate — content mirror of the REAL 'Recruitment / ATS'
 * screen (RecruitmentModule.jsx + AtsPipeline.jsx + TalentPool.jsx):
 * Application Forms cards (job meta, priority/status badges, JD expand with
 * Responsibilities / Requirements / Benefits + applicant chips, form actions)
 * → New Application Form modal (Basics / Description / Look & feel /
 * Questions) → Interview Scheduling & Feedback table + schedule form →
 * Pipeline | Talent Pool toggle with the real 7-stage board
 * (Applied → Screening → Shortlisted → Interview → Selected → Offer → Joined,
 * ← ✕ → card actions, Rejected list) → Talent Pool card. Uses the two seeded
 * postings (IELTS Speaking Evaluator published + Academic Counselor draft)
 * and the two demo applications. UI only.
 */

const JOBS = [
  {
    id: 'JOB-DEMO-01', title: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time', openings: 1, experience: '3-5 Years', salaryBand: '₹45,000 – ₹55,000 / month', hiringManager: 'Habiba',
    priority: 'High Priority', status: 'published', questions: 'Trainer screening set', postedDate: '28 Sep 2026',
    description: 'Lead one-on-one speaking evaluations and prepare candidates for IELTS Academic.',
    responsibilities: ['Conduct daily speaking mock tests', 'Give Band 7–9 diagnostic feedback'],
    requirements: ['MA English or equivalent', 'IELTS Band 8.0+'],
    benefits: ['Provident Fund', 'Paid leave'],
    applicants: 2, filled: 0,
    applicantChips: [{ name: 'Asha Rao (demo)', stage: 'Applied' }, { name: 'Imran Khan (demo)', stage: 'Applied' }],
  },
  {
    id: 'JOB-DEMO-02', title: 'Academic Counselor', department: 'Student Counseling & Admissions', location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time', openings: 1, experience: '2+ Years', salaryBand: '—', hiringManager: 'AL Hannan',
    priority: 'Active', status: 'draft', questions: 'Admin & Counselor screening set', postedDate: '28 Sep 2026',
    description: 'Guide walk-in students through course selection and admissions.',
    responsibilities: ['Counsel walk-in enquiries'],
    requirements: ['Graduate, 2 years counseling experience'],
    benefits: [],
    applicants: 0, filled: 0,
    applicantChips: [],
  },
];

const INTERVIEWS = [
  { id: 'IV-1', candidateName: 'Asha Rao (demo)', position: 'IELTS Speaking Evaluator', round: 'Round 1 — Teaching Demo', date: '30 Sep 2026', time: '11:00', mode: 'On-site', interviewer: 'Rashad Ahmed (Owner & Director)', score: null, status: 'Scheduled' },
  { id: 'IV-2', candidateName: 'Imran Khan (demo)', position: 'IELTS Speaking Evaluator', round: 'Round 1 — Screening Call', date: '26 Sep 2026', time: '16:30', mode: 'Video Call', interviewer: 'Habiba', score: 2, feedback: 'Failed round', status: 'Completed' },
];

const STAGES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];
const CANDIDATES = [
  { id: 'APP-DEMO-01', name: 'Asha Rao (demo)', position: 'IELTS Speaking Evaluator', source: 'Careers Site', stage: 'Applied' },
  { id: 'APP-DEMO-02', name: 'Imran Khan (demo)', position: 'IELTS Speaking Evaluator', source: 'Careers Site', stage: 'Applied' },
];

const fmtDate = (d) => d;

export function RecruitmentATSTemplate() {
  const [pipelineView, setPipelineView] = React.useState('pipeline');
  const [expandedJob, setExpandedJob] = React.useState('IELTS Speaking Evaluator');
  // Real module opens the vacancy editor only from the "New Form" button.
  const [showJobForm, setShowJobForm] = React.useState(false);

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Recruitment / ATS — Full Hiring Pipeline" description="Application forms, interviews and the seven-stage candidate pipeline" />

      {/* Application Forms */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Briefcase className="text-primary size-4" /> Application Forms</h3>
            <p className="text-muted mt-0.5 text-xs">One form per role. Open it, copy its link, paste the link on the Apply button of the job on the website.</p>
          </div>
          <Button variant="default" size="sm" className="font-bold" onClick={() => setShowJobForm(true)}><Plus /> New Form</Button>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {JOBS.map((job) => {
            const expanded = expandedJob === job.title;
            return (
              <div key={job.id} className={cn('border-line rounded-xl border', expanded ? 'border-primary/40' : '')}>
                <button type="button" onClick={() => setExpandedJob(expanded ? null : job.title)} className="w-full px-4 py-3.5 text-left">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-ink text-sm font-bold">{job.title}</span>
                        <span className={cn('rounded px-2 py-0.5 text-[10px] font-bold', job.priority === 'High Priority' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700')}>{job.priority}</span>
                        <span className={cn('rounded px-2 py-0.5 text-[10px] font-bold', job.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600')}>{job.status === 'published' ? 'Open — accepting' : job.status === 'closed' ? 'Closed' : 'Draft'}</span>
                      </div>
                      <div className="text-muted mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        <span className="flex items-center gap-1"><Building2 className="size-3" /> {job.department}</span>
                        <span className="flex items-center gap-1"><MapPin className="size-3" /> {job.location}</span>
                        <span className="flex items-center gap-1"><Clock className="size-3" /> {job.employmentType}</span>
                        <span className="flex items-center gap-1"><ClipboardList className="size-3" /> {job.questions}</span>
                        <span className="flex items-center gap-1"><Banknote className="size-3" /> {job.salaryBand}</span>
                        <span className="flex items-center gap-1"><Calendar className="size-3" /> Posted {job.postedDate}</span>
                      </div>
                      <p className="text-ink/80 mt-1.5 text-xs">{job.description}</p>
                      <div className="text-muted mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        <span className="flex items-center gap-1"><Users className="size-3" /> {job.applicants} applicants</span>
                        <span>Hiring: {job.hiringManager}</span>
                        <span className="flex items-center gap-1"><ShieldCheck className="size-3" /> {job.filled}/{job.openings} filled</span>
                      </div>
                    </div>
                    <span className="text-muted text-base" aria-hidden="true">{expanded ? '▾' : '▸'}</span>
                  </div>
                </button>

                <div className="border-line flex flex-wrap gap-1.5 border-t px-4 py-2.5">
                  <Button variant="outline" size="sm" className="h-7 text-[11px]"><Pencil /> Edit</Button>
                  {job.status !== 'published' && <Button variant="default" size="sm" className="h-7 text-[11px]">Open form</Button>}
                  {job.status === 'published' && <Button variant="outline" size="sm" className="h-7 text-[11px]"><ClipboardList /> Copy form link</Button>}
                  {job.status === 'published' && <Button variant="outline" size="sm" className="h-7 text-[11px]"><ClipboardList /> Copy embed code</Button>}
                  {job.status === 'published' && <Button variant="outline" size="sm" className="h-7 text-[11px]"><X /> Close form</Button>}
                  <Button variant="outline" size="sm" className="h-7 text-[11px]"><Eye /> Preview</Button>
                  <Button variant="outline" size="sm" className="h-7 text-[11px]"><Plus /> Duplicate</Button>
                </div>

                {expanded && (
                  <div className="border-line border-t px-4 py-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <h4 className="text-ink mb-1.5 flex items-center gap-1.5 text-xs font-bold"><ClipboardList className="size-3.5" /> Responsibilities</h4>
                        <ul className="list-disc space-y-1 pl-4 text-xs">{job.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
                      </div>
                      <div>
                        <h4 className="text-ink mb-1.5 flex items-center gap-1.5 text-xs font-bold"><ShieldCheck className="size-3.5" /> Requirements</h4>
                        <ul className="list-disc space-y-1 pl-4 text-xs">{job.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
                      </div>
                      <div>
                        <h4 className="text-ink mb-1.5 flex items-center gap-1.5 text-xs font-bold"><Banknote className="size-3.5" /> Benefits</h4>
                        {job.benefits.length ? <ul className="list-disc space-y-1 pl-4 text-xs">{job.benefits.map((b) => <li key={b}>{b}</li>)}</ul> : <p className="text-muted text-xs">—</p>}
                      </div>
                    </div>
                    <div className="mt-4">
                      <h4 className="text-ink text-xs font-bold">Applicants ({job.applicants})</h4>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {job.applicantChips.map((c) => (
                          <button key={c.name} type="button" className="border-line flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs">
                            <span className="bg-primary/10 text-primary flex size-5 items-center justify-center rounded-full text-[9px] font-bold">{c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                            {c.name}
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">{c.stage}</span>
                          </button>
                        ))}
                        {job.applicantChips.length === 0 && <span className="text-muted text-xs">No applicants yet</span>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* New Application Form — overlay modal (real: dark header w/ icon + sub + ✕, Basics / Description / Look & feel / Questions, Create as draft) */}
      {showJobForm && (
      <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4" onClick={() => setShowJobForm(false)}>
      <div className="bg-card w-full max-w-3xl rounded-xl shadow-xl" onClick={(e) => e.stopPropagation()}>
        {/* DS modal header: primary→primary-dark gradient (matches ApplyLeaveModal),
            lucide X close — not the real portal's dark slate chrome. */}
        <div className="ds-gradient flex items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="bg-primary flex size-9 items-center justify-center rounded-lg"><Briefcase className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">New Application Form</h3>
            <p className="text-xs text-slate-300">One form per role — HR fills the details, applicants see a clean public page.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowJobForm(false)}><X className="size-4.5" /></button>
        </div>
        <div className="flex max-h-[75vh] flex-col gap-5 overflow-y-auto p-6">
          <section>
            <h4 className="text-ink mb-2.5 flex items-center gap-1.5 text-xs font-bold"><ClipboardList className="size-3.5" /> Basics</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Role / form title*</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Department</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Location</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Employment type</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{['Full-Time', 'Part-Time', 'Contract', 'Internship'].map((o) => <option key={o}>{o}</option>)}</select></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Start from</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{['Blank form', 'Trainer / Faculty template', 'Counselor template', 'Admin Executive template', 'Admin / Counselor (combined) template'].map((o) => <option key={o}>{o}</option>)}</select></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Openings</span><input type="number" min="1" defaultValue={1} className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Experience</span><input placeholder="2-4 Years" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Salary band</span><input placeholder="₹45,000 – ₹55,000 / month" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Hiring manager</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            </div>
          </section>
          <section>
            <h4 className="text-ink mb-2.5 flex items-center gap-1.5 text-xs font-bold"><FileText className="size-3.5" /> Description</h4>
            <div className="flex flex-col gap-3">
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Role summary shown at the top of the form</span><textarea rows={2} className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Responsibilities — one per line</span><textarea rows={3} className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Requirements — one per line</span><textarea rows={3} className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Benefits — one per line</span><textarea rows={2} className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            </div>
          </section>
          <section>
            <h4 className="text-ink mb-2.5 flex items-center gap-1.5 text-xs font-bold"><Pencil className="size-3.5" /> Look &amp; feel</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Accent color</span><input type="color" defaultValue="#0A4CA3" className="border-line h-9 w-full rounded-lg border px-1 py-0.5" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Hero heading</span><input placeholder="Join Ambrits" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
              <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Hero subtext</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            </div>
          </section>
          <section>
            <h4 className="text-ink mb-2.5 flex items-center gap-1.5 text-xs font-bold"><Layers className="size-3.5" /> Questions</h4>
            {/* Real FormEditor (Google-Forms model): numbered section cards with a
                title input, question cards w/ live type preview + meta row, and
                Add question / Add section buttons. A blank new form seeds the
                locked Personal Information section (Full Name / Email / Mobile). */}
            <div className="flex flex-col gap-3">
              <fieldset className="border-line rounded-xl border p-4">
                <div className="mb-3 flex items-center gap-2">
                  <span className="bg-primary size-5 shrink-0 rounded text-[11px] leading-5 font-bold text-white text-center">1</span>
                  <input value="Personal Information" aria-label="Section title" className="border-line bg-surface/60 w-60 rounded-md border px-2.5 py-1.5 text-xs font-semibold" />
                  <button type="button" title="Move section up" className="border-line text-muted size-7 rounded-md border text-xs">↑</button>
                  <button type="button" title="Move section down" className="border-line text-muted size-7 rounded-md border text-xs">↓</button>
                </div>
                {[
                  { id: 'fullName', label: 'Full Name' },
                  { id: 'email', label: 'Email Address' },
                  { id: 'mobile', label: 'Mobile Number' },
                ].map((q) => (
                  <div key={q.id} className="border-line mb-2.5 rounded-xl border p-3.5 last:mb-0">
                    <input value={q.label} aria-label="Question text" className="border-line mb-2 w-full rounded-md border px-2.5 py-1.5 text-xs font-semibold" />
                    <input placeholder="Short answer text" disabled className="border-line bg-surface/60 w-full rounded-md border px-2.5 py-1.5 text-xs text-slate-400" />
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <select aria-label="Question type" className="border-line rounded-md border px-2 py-1 text-[11px] font-semibold">
                        {['Short answer', 'Paragraph', 'Single choice', 'Multiple choice', 'Rating 1–5', 'File upload', 'Tick box'].map((t) => <option key={t}>{t}</option>)}
                      </select>
                      <label className="text-muted flex items-center gap-1.5 text-[11px] font-semibold"><input type="checkbox" defaultChecked className="accent-primary" /> Required</label>
                      <span className="bg-surface text-muted ml-auto rounded px-1.5 py-0.5 text-[10px] font-bold">Locked</span>
                    </div>
                  </div>
                ))}
                <button type="button" className="border-line text-primary hover:bg-primary/5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed py-2 text-xs font-bold"><Plus className="size-3.5" /> Add question</button>
              </fieldset>
              <button type="button" className="border-line text-muted hover:bg-surface flex items-center justify-center gap-1.5 rounded-lg border border-dashed py-2.5 text-xs font-bold"><Plus className="size-3.5" /> Add section</button>
            </div>
          </section>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-4">
          <div className="flex gap-2.5">
            <Button variant="default" size="sm" className="font-bold">Create as draft</Button>
            <Button variant="outline" size="sm" onClick={() => setShowJobForm(false)}>Cancel</Button>
          </div>
          <p className="text-muted text-[11px]">A new form is saved as a draft. Its link accepts applications only after you press Open form.</p>
        </div>
      </div>
      </div>
      )}

      {/* Interview Scheduling & Feedback */}
      <div className="bg-card border-line overflow-hidden rounded-xl border shadow-sm">
        <div className="border-line border-b px-4 py-3">
          <h3 className="text-ink flex items-center gap-2 text-sm font-bold"><Calendar className="text-primary size-4" /> Interview Scheduling &amp; Feedback</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-190 text-xs">
            <thead>
              <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                <th className="px-4 py-2.5">Candidate</th><th className="px-4 py-2.5">Round</th><th className="px-4 py-2.5">When</th><th className="px-4 py-2.5">Mode</th><th className="px-4 py-2.5">Interviewer</th><th className="px-4 py-2.5">Score</th><th className="px-4 py-2.5">Feedback / Action</th>
              </tr>
            </thead>
            <tbody>
              {INTERVIEWS.map((i) => (
                <tr key={i.id} className="border-line border-t hover:bg-surface/50">
                  <td className="px-4 py-3"><p className="text-ink font-bold">{i.candidateName}</p><p className="text-muted text-[11px]">{i.position}</p></td>
                  <td className="px-4 py-3">{i.round}</td>
                  <td className="px-4 py-3">{i.date} · {i.time}</td>
                  <td className="px-4 py-3">{i.mode}</td>
                  <td className="px-4 py-3">{i.interviewer}</td>
                  <td className="px-4 py-3">{i.score != null ? `${i.score} ★` : '—'}</td>
                  <td className="px-4 py-3">
                    {i.status === 'Scheduled' ? (
                      <span className="flex gap-1.5">
                        <Button variant="default" size="sm" className="h-7 text-[11px]">✓ Pass</Button>
                        <Button variant="outline" size="sm" className="h-7 text-[11px]">✕ Fail</Button>
                      </span>
                    ) : (
                      <span className="text-muted">{i.feedback}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-line flex flex-wrap items-center gap-2 border-t px-4 py-3">
          <select className="border-line rounded-lg border px-3 py-1.5 text-xs"><option>Candidate…</option>{CANDIDATES.map((c) => <option key={c.id}>{c.name}</option>)}</select>
          <select className="border-line rounded-lg border px-3 py-1.5 text-xs">{['Round 1 — Screening Call', 'Round 1 — Teaching Demo', 'Round 2 — Panel', 'Final — Director'].map((r) => <option key={r}>{r}</option>)}</select>
          <input type="date" className="border-line rounded-lg border px-3 py-1.5 text-xs" />
          <input type="time" className="border-line rounded-lg border px-3 py-1.5 text-xs" />
          <select className="border-line rounded-lg border px-3 py-1.5 text-xs">{['On-site', 'Video Call', 'Phone'].map((m) => <option key={m}>{m}</option>)}</select>
          <Button variant="default" size="sm" className="font-bold">Schedule Interview</Button>
        </div>
      </div>

      {/* Pipeline / Talent Pool toggle */}
      <div className="flex gap-2">
        <Button variant={pipelineView === 'pipeline' ? 'default' : 'outline'} size="sm" onClick={() => setPipelineView('pipeline')}>Pipeline</Button>
        <Button variant={pipelineView === 'talentPool' ? 'default' : 'outline'} size="sm" onClick={() => setPipelineView('talentPool')}>Talent Pool</Button>
      </div>

      {pipelineView === 'pipeline' ? (
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold">Candidate Pipeline — Applied → Joined</h3>
          <p className="text-muted mt-0.5 text-xs">Advance (→) or move back (←) candidates through the seven hiring stages. Offered/Hired legacy states are shown as Offer/Joined.</p>
          <div className="mt-4 grid grid-cols-7 gap-2.5 overflow-x-auto">
            {STAGES.map((stage) => {
              const cards = CANDIDATES.filter((c) => c.stage === stage);
              return (
                <div key={stage} className="bg-surface border-line min-w-36 rounded-xl border p-2">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-muted text-[10px] font-extrabold tracking-wide uppercase">{stage}</span>
                    <span className="text-muted rounded bg-card px-1.5 text-[10px] font-bold">{cards.length}</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {cards.length === 0 && <div className="text-muted py-4 text-center text-xs">—</div>}
                    {cards.map((c) => (
                      <div key={c.id} className="bg-card border-line rounded-lg border p-2.5 shadow-sm">
                        <p className="text-ink text-xs font-bold">{c.name}</p>
                        <p className="text-muted mt-0.5 text-[10px]">{c.position}</p>
                        <p className="text-muted mt-0.5 text-[10px]">{c.source}</p>
                        <div className="mt-2 flex gap-1">
                          <button type="button" className="border-line text-muted flex h-6 flex-1 items-center justify-center rounded border text-[11px]">←</button>
                          <button type="button" className="border-line text-muted flex h-6 flex-1 items-center justify-center rounded border text-[11px]">✕</button>
                          <button type="button" className="text-primary border-primary/40 flex h-6 flex-1 items-center justify-center rounded border text-[11px]">→</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold">Talent Pool — Rejected but worth a callback</h3>
          <p className="text-muted mt-0.5 text-xs">Rated candidates from every past rejection, best first. Rate a candidate from their application card before or after rejecting them.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <select className="border-line rounded-lg border px-3 py-1.5 text-xs">{['All ratings', '3+ stars', '4+ stars', '5 stars only'].map((o) => <option key={o}>{o}</option>)}</select>
            <select className="border-line rounded-lg border px-3 py-1.5 text-xs"><option>All positions</option></select>
          </div>
          <p className="text-muted mt-4 rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-xs">No rejected candidates match this filter.</p>
        </div>
      )}
    </div>
  );
}
