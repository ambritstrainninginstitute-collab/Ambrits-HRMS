import * as React from 'react';
import { BadgeCheck, CalendarDays, Clock, Download, Eye, FileText, LogOut, Mail, Plus, Trash2, Wallet, X } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { letters } from '../data/hrmsFixtures';

/**
 * HRLettersTemplate — content mirror of the REAL 'HR Letters' screen
 * (HRLetters.jsx): 4 KPI cards (Total Generated / This Month / Pending
 * Signatures / Most Common) → Template Gallery | Generated History tabs →
 * the 6 real LETTER_TEMPLATES cards each with a Generate button → history
 * table (Letter Type, Employee, Date Generated, Status, View/PDF/Email/
 * mark-Sent/Delete actions) → Generate modal (Select Employee / Candidate,
 * conditional fields: Letter Date, Employee Name, Designation, Annual CTC
 * (₹), Joining Date, Probation Period (Months), Location, Last Working Day,
 * Increment %, New Annual Salary (₹), Effective Date, editable letter body
 * + Reset wording) with Live preview (A4 letterhead, Date/To/Emp ID/Subject
 * lines, For Ambrits… Authorized Signatory + Company Seal) → View modal with
 * Download PDF / Send to Email. UI only.
 */

const COMPANY = 'Ambrits IELTS & PTE Training Institute';
const LH_NAVY = '#1e3a5c'; // real letterhead navy (HRLetters.jsx)

const TEMPLATES = [
  { id: 'LT-OFF', name: 'Offer Letter', icon: FileText, description: 'Offer of employment with role, annual CTC and joining date.' },
  { id: 'LT-APT', name: 'Appointment Letter', icon: BadgeCheck, description: 'Formal appointment with terms: probation, location, reporting.' },
  { id: 'LT-INC', name: 'Increment Letter', icon: Wallet, description: 'Salary revision letter with hike % and revised compensation.' },
  { id: 'LT-EXP', name: 'Experience Letter', icon: FileText, description: 'Experience certificate for the full tenure at the institute.' },
  { id: 'LT-REL', name: 'Relieving Letter', icon: LogOut, description: 'Relieving letter confirming exit and cleared dues.' },
  { id: 'LT-SAL', name: 'Salary Certificate', icon: Wallet, description: 'Bonafide salary certificate on the Ambrits letterhead.' },
];

const LETTERS = letters.map((l) => ({ ...l }));

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '—');

export function HRLettersTemplate() {
  const [tab, setTab] = React.useState('gallery');
  const [selectedTemplate, setSelectedTemplate] = React.useState(TEMPLATES[0]);
  const [empSelected, setEmpSelected] = React.useState(true);
  const [showGenerator, setShowGenerator] = React.useState(false);

  const total = LETTERS.length;
  const thisMonth = LETTERS.length; // all fixture letters fall in this month window
  const pending = LETTERS.filter((l) => l.status === 'Draft').length;
  const byType = LETTERS.reduce((acc, l) => { acc[l.templateId] = (acc[l.templateId] || 0) + 1; return acc; }, {});
  const mostCommon = Object.entries(byType).sort((a, b) => b[1] - a[1])[0]?.[0]?.toUpperCase() || 'None';

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="HR Letters & Document Generation" description="Generate offer, appointment, increment, experience, relieving letters and salary certificates on the Ambrits letterhead" />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Generated</p><p className="text-ink text-2xl font-extrabold">{total}</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">This Month</p><p className="text-ink text-2xl font-extrabold">{thisMonth}</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Pending Signatures</p><p className="text-2xl font-extrabold text-amber-600">{pending}</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-[11px] font-bold tracking-wide uppercase">Most Common</p><p className="text-ink text-2xl font-extrabold">{mostCommon}</p></div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5">
        {[['gallery', 'Template Gallery'], ['history', 'Generated History']].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={cn('rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors', tab === key ? 'border-primary bg-primary/5 text-primary' : 'border-line text-muted hover:border-primary/30')}>{label}</button>
        ))}
      </div>

      {tab === 'gallery' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {TEMPLATES.map((template) => (
            <div key={template.id} className="bg-card border-line rounded-xl border p-5 shadow-sm">
              <h3 className="text-ink flex items-center gap-2 text-sm font-bold"><template.icon className="text-primary size-4" /> {template.name}</h3>
              <p className="text-muted mt-1.5 text-xs">{template.description}</p>
              {/* Real HRLetters card button: green btn-pay + plus icon (hrms-btn-sm
                  5×10px 11.5px/600) — mirrored with the established DS-template
                  green action pattern (same as ESS Apply for Leave / Upload). */}
              <Button size="sm" className="mt-4 h-7 gap-1.5 rounded-md bg-[#16a34a] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#15803d]" onClick={() => { setSelectedTemplate(template); setEmpSelected(false); setShowGenerator(true); }}><Plus className="size-3" /> Generate</Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-card border-line overflow-hidden rounded-xl border shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  <th className="px-4 py-2.5">Letter Type</th><th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Date Generated</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {LETTERS.map((letter) => (
                  <tr key={letter.id} className="border-line border-t hover:bg-surface/50">
                    <td className="text-ink px-4 py-3 font-bold">{letter.templateName}</td>
                    <td className="px-4 py-3">{letter.employeeName}</td>
                    <td className="px-4 py-3">{fmtDate(letter.issuedOn)}</td>
                    <td className="px-4 py-3"><Badge className={letter.status === 'Draft' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}>{letter.status}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Button variant="outline" size="sm" className="text-primary h-7 text-[11px]"><Eye className="size-3.5" /> View</Button>
                        <Button variant="outline" size="sm" className="h-7 text-[11px]"><Download className="size-3.5" /> PDF</Button>
                        <Button variant="outline" size="sm" className="h-7 text-[11px]"><Mail className="size-3.5" /> Email</Button>
                        {letter.status === 'Draft' && <Button variant="outline" size="sm" className="h-7 text-[11px]">✓</Button>}
                        <Button variant="outline" size="sm" className="h-7 bg-red-50 text-[11px] text-red-600" aria-label="Delete"><Trash2 className="size-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {LETTERS.length === 0 && <tr><td colSpan={5} className="text-muted px-4 py-8 text-center text-xs">No letters generated yet. Go to Template Gallery to create one.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Generate OVERLAY modal — the real HRLetters opens hrms-modal-overlay +
          hrms-job-form-modal (dark header w/ icon + sub + ✕, form left, live A4
          preview right, footer Cancel / green Save & Generate) — DS styling. */}
      {showGenerator && (
      <div className="bg-slate-900/60 fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4" onClick={() => setShowGenerator(false)}>
      <div className="bg-card flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl shadow-xl" onClick={(e) => e.stopPropagation()}>
        {/* DS modal header: primary→primary-dark gradient + lucide X close */}
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><FileText className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Generate {selectedTemplate.name}</h3>
            <p className="text-xs text-white/75">Fill in the employee details — the letter preview updates live on the right.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowGenerator(false)}><X className="size-4.5" /></button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-3">
          <div className="flex flex-col gap-3">
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Select Employee / Candidate</span>
              <select className="border-line w-full rounded-lg border px-3 py-2 text-xs" onChange={(e) => setEmpSelected(!!e.target.value)}>
                <option value="">-- Search &amp; Select --</option>
                {['Habiba (AMB-001)', 'AL Hannan (AMB-002)', 'Safa Mahveen (AMB-003)', 'SYID (AMB-004)', 'Sabita (AMB-005)'].map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
            {empSelected && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Letter Date</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
                  <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Employee Name</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
                  <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Designation</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
                  {['LT-OFF', 'LT-APT', 'LT-SAL'].includes(selectedTemplate.id) && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Annual CTC (₹)</span><input type="number" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                  {['LT-OFF', 'LT-APT', 'LT-SAL', 'LT-EXP'].includes(selectedTemplate.id) && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Joining Date</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                  {selectedTemplate.id === 'LT-APT' && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Probation Period (Months)</span><input type="number" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                  {selectedTemplate.id === 'LT-APT' && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Location</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                  {['LT-EXP', 'LT-REL'].includes(selectedTemplate.id) && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Last Working Day</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                  {selectedTemplate.id === 'LT-INC' && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Increment %</span><input type="number" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                  {selectedTemplate.id === 'LT-INC' && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">New Annual Salary (₹)</span><input type="number" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                  {selectedTemplate.id === 'LT-INC' && <label className="block"><span className="text-ink mb-1 block text-xs font-semibold">Effective Date</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink text-xs font-semibold">Letter content — edit freely, blank line between paragraphs</span>
                </div>
                <div className="flex justify-end">
                  <Button variant="outline" size="sm" className="h-7 text-[11px]">↺ Reset wording</Button>
                </div>
                <textarea rows={9} className="border-line w-full rounded-lg border px-3 py-2 text-xs leading-relaxed" defaultValue={`Dear Habiba,\n\nWe are pleased to offer you the position of Counselor in the Counseling department at ${COMPANY}. We believe your skills and experience will be a valuable asset to our team.`} />
              </>
            )}
          </div>
          <div className="lg:col-span-2">
            <p className="text-ink mb-2 flex items-center gap-1.5 text-xs font-bold"><FileText className="size-3.5" /> Live preview</p>
            {/* Real preview: grey canvas + A4 sheet with the 300dpi letterhead
                image as background and Georgia serif content overlay — exactly
                like renderLetterContent() in the real module. */}
            <div className="rounded-lg bg-slate-100 p-3">
              {empSelected ? (
              <div className="relative mx-auto w-full max-w-100 overflow-hidden bg-white shadow-md" style={{ aspectRatio: '2480 / 3508' }}>
                <img src="/ambrits_letterhead.png" alt="" className="pointer-events-none absolute inset-0 z-0 size-full" style={{ objectFit: 'fill' }} />
                <div className="relative z-1 text-[9px] leading-relaxed" style={{ padding: '24% 7% 16% 8%', fontFamily: 'Georgia, "Times New Roman", Times, serif', color: '#1a1a1a' }}>
                  <p><strong style={{ color: LH_NAVY }}>Date:</strong> {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  <p><strong style={{ color: LH_NAVY }}>To:</strong> Habiba</p>
                  {selectedTemplate.id !== 'LT-OFF' && <p><strong style={{ color: LH_NAVY }}>Emp ID:</strong> AMB-001</p>}
                  <p><strong style={{ color: LH_NAVY }}>Subject: {selectedTemplate.id === 'LT-OFF' ? 'Offer of Employment' : selectedTemplate.id === 'LT-APT' ? 'Appointment Letter' : selectedTemplate.id === 'LT-INC' ? 'Salary Revision' : selectedTemplate.id === 'LT-REL' ? 'Relieving Letter' : 'TO WHOMSOEVER IT MAY CONCERN'}</strong></p>
                  <div className="mt-2 space-y-1.5">
                    <p>We are pleased to offer you the position of Counselor in the Counseling department at {COMPANY}. We believe your skills and experience will be a valuable asset to our team.</p>
                    <p>Your expected joining date will be {new Date(Date.now() + 7 * 86400000).toLocaleDateString('en-IN')}.</p>
                  </div>
                  <div className="mt-14 flex items-end justify-between">
                    <div>
                      <p>For {COMPANY},</p>
                      <div className="h-13" />
                      <p className="font-bold" style={{ color: LH_NAVY }}>Authorized Signatory</p>
                      <p className="text-[8px] text-slate-500">Human Resources</p>
                    </div>
                    <div className="flex size-16 items-center justify-center rounded-full border-[1.5px] border-dashed border-slate-300 text-center text-[7px] text-slate-400">Company<br />Seal</div>
                  </div>
                </div>
              </div>
              ) : (
                <p className="text-muted py-10 text-center text-xs">Select an employee to view preview</p>
              )}
            </div>
          </div>
        </div>
        {/* Footer bar: bordered, padded, shrink-0 — buttons aligned right at
            matching h-8 (the old unpadded mt-5 row overflowed the card edge). */}
        <div className="border-line flex shrink-0 items-center justify-end gap-2.5 border-t bg-card px-6 py-4">
          <Button variant="outline" size="sm" onClick={() => setShowGenerator(false)}>Cancel</Button>
          {/* Real modal footer button: green btn-pay, no icon */}
          <Button size="sm" className="rounded-md bg-[#16a34a] font-semibold text-white hover:bg-[#15803d]">Save &amp; Generate</Button>
        </div>
      </div>
      </div>
      )}

      {/* View modal actions row (content, inline as template) */}
      <div className="bg-card border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 shadow-sm">
        <p className="text-ink text-sm font-bold">{LETTERS[0]?.templateName} — {LETTERS[0]?.employeeName}</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="font-bold"><Download className="size-3.5" /> Download PDF</Button>
          <Button variant="outline" size="sm" className="font-bold"><Mail className="size-3.5" /> Send to Email</Button>
        </div>
      </div>

      <p className="text-muted hidden"><CalendarDays /> Letter history reference — emails attach the generated PDF per type.</p>
    </div>
  );
}
