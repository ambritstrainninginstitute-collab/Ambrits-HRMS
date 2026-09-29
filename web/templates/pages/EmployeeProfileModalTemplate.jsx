import * as React from 'react';
import { Building2, Briefcase, Calendar, CreditCard, FileText, Folder, IdCard, Lightbulb, Mail, MapPin, Pencil, Phone, ShieldCheck, TrendingUp, User, Users, Wallet, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { employees } from '../data/hrmsFixtures';

/**
 * EmployeeProfileModalTemplate — content mirror of the REAL employee profile
 * modal (web/src/modules/hrms/components/employee/EmployeeProfile.jsx +
 * LifecycleTracker.jsx) that opens from "Manage / Edit ✏️" in the Executive
 * Overview staff directory:
 *   dark gradient header (avatar, Name, Designation • AMB-00x, "Status:" green
 *   lifecycle select, "Edit Details" button, ✕) → "Employee Lifecycle" stepper
 *   (6 stages: Probation → Confirmed → Active → Notice Period → Resigned →
 *   Relieved with Done/Current badges + descriptions, click-to-update) →
 *   "Personal & Contact" card → "Job & Organization" card → "Salary & Bank"
 *   card (Monthly Base Salary box + grid) → "Documents" card ("No documents
 *   on file."). UI only — Edit Details toggles read-only fields to inputs.
 */

export const LIFECYCLE_STAGES = ['Probation', 'Confirmed', 'Active', 'Notice Period', 'Resigned', 'Relieved'];

// The real profile modal reads the designation straight from the live seed doc
// (Counselor / Trainer / …), which can differ from the directory's longer
// role titles — mirror exactly what the real header shows per employee.
const SEED_DESIGNATION = { 'AMB-001': 'Counselor', 'AMB-002': 'Counselor', 'AMB-003': 'Trainer', 'AMB-004': 'Overseas Specialist', 'AMB-005': 'Maid' };

const STAGE_META = {
  Probation: 'Initial probation period for new hires',
  Confirmed: 'Probation completed; confirmed as permanent',
  Active: 'Active employee in good standing',
  'Notice Period': 'Resignation submitted; notice period active',
  Resigned: 'Officially resigned from the organization',
  Relieved: 'All formalities completed; officially relieved',
};

const STATUS_TONE = {
  Active: 'bg-green-100 text-green-800',
  Probation: 'bg-amber-100 text-amber-800',
  Confirmed: 'bg-blue-100 text-blue-800',
  'Notice Period': 'bg-orange-100 text-orange-800',
  Resigned: 'bg-red-100 text-red-800',
  Relieved: 'bg-slate-100 text-slate-700',
};

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const inr = (v) => (v == null || v === '' ? '—' : `₹${Number(v).toLocaleString('en-IN')}`);

export function EmployeeProfileModal({ employee, onClose }) {
  const d = employee;
  const rec = employees.find((e) => e.employeeId === (d.employeeId || d.id)) || {};
  const [status, setStatus] = React.useState(d.status || 'Active');
  const [isEditing, setIsEditing] = React.useState(false);

  const initials = (d.employeeName || d.name || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const empId = d.employeeId || d.id;
  const designation = SEED_DESIGNATION[empId] || rec.designation || d.designation || d.role || 'Staff';

  const currentIndex = LIFECYCLE_STAGES.indexOf(status);
  const personalFields = [
    { icon: Calendar, label: 'Date of Birth', value: fmtDate(rec.dateOfBirth) || '—' },
    { icon: IdCard, label: 'PAN Number', value: rec.panNumber || '—' },
    { icon: Phone, label: 'Phone', value: rec.phone || '—' },
    { icon: Mail, label: 'Email', value: rec.email || d.email || '—' },
    { icon: Mail, label: 'Personal Email', value: rec.personalEmail || '— not set —' },
    { icon: MapPin, label: 'Address', value: rec.address || '—', full: true },
    { icon: Phone, label: 'Emergency Contact', value: rec.emergencyContact ? `${rec.emergencyContact.name} (${rec.emergencyContact.relation || '—'}) — ${rec.emergencyContact.phone || '—'}` : '—', full: true },
  ];

  const jobFields = [
    { icon: IdCard, label: 'Employee ID', value: empId },
    { icon: Building2, label: 'Department', value: rec.department || d.department || '—' },
    { icon: Briefcase, label: 'Designation', value: rec.designation || d.designation || designation },
    { icon: User, label: 'Manager', value: rec.manager || d.manager || '—' },
    { icon: Calendar, label: 'Joining Date', value: fmtDate(rec.joiningDate || d.joiningDate) },
    { icon: FileText, label: 'Employment Type', value: rec.employmentType || 'Full-Time' },
    { icon: MapPin, label: 'Work Location', value: rec.workLocation || d.workLocation || 'Main Campus — Hyderabad' },
    { icon: ShieldCheck, label: 'WFH Permission', value: rec.allowWFH ? 'Granted' : 'Revoked' },
  ];

  const bankFields = [
    { icon: FileText, label: 'Pay Structure', value: rec.salaryStructure || 'Monthly Fixed Base' },
    { icon: TrendingUp, label: 'Last Increment', value: rec.lastIncrement || '—' },
    { icon: Calendar, label: 'Salary Credit Day', value: rec.payDay || '10th of Month' },
    { icon: Calendar, label: 'Salary Cycle (30 Days)', value: (() => { const day = Number(rec.cycleCutoffDay || 10); const endDay = day - 1 === 0 ? 30 : day - 1; return `Day ${day} Anchor (${day}th to ${endDay}th • 30-Day Window)`; })() },
    { icon: Building2, label: 'Bank Name', value: rec.bankName || '—' },
    { icon: User, label: 'Account Holder', value: rec.accountHolder || d.employeeName || d.name || '—' },
    { icon: CreditCard, label: 'Account Number', value: rec.accountNumber || '—' },
    { icon: FileText, label: 'IFSC / Branch Code', value: rec.ifsc || '—' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={onClose}>
      <div className="flex max-h-[92vh] w-212.5 max-w-full flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* ── Dark gradient profile header (real hrms-profile-header) ── */}
        <div className="flex flex-wrap items-center gap-3 bg-gradient-to-br from-slate-900 to-slate-800 px-5 py-4 text-white">
          <span className="bg-primary flex size-13 shrink-0 items-center justify-center rounded-full text-base font-extrabold">{initials}</span>
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold">{d.employeeName || d.name}</h3>
            <p className="mt-0.5 text-[13px] text-slate-300">
              {designation} <span className="text-blue-300">• {empId}</span>
            </p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-semibold text-slate-400">Status:</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              title="Change lifecycle status"
              className={cn('cursor-pointer rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-extrabold', STATUS_TONE[status] || 'bg-slate-100 text-slate-700')}
            >
              {LIFECYCLE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className="border-line bg-card text-ink flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold hover:bg-surface"
            >
              <Pencil className="size-3" /> {isEditing ? 'Editing…' : 'Edit Details'}
            </button>
            <button type="button" aria-label="Close profile" onClick={onClose} className="text-xl leading-none text-slate-300 hover:text-white">✕</button>
          </div>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          {/* ── Employee Lifecycle stepper (real LifecycleTracker) ── */}
          <div className="border-line rounded-xl border p-4">
            <h4 className="text-ink mb-4 text-[13px] font-extrabold tracking-wide uppercase">Employee Lifecycle</h4>
            <div className="flex flex-col">
              {LIFECYCLE_STAGES.map((stage, index) => {
                const isDone = index < currentIndex;
                const isCurrent = index === currentIndex;
                const isLast = index === LIFECYCLE_STAGES.length - 1;
                return (
                  <button
                    key={stage}
                    type="button"
                    title={`Click to update stage to ${stage}`}
                    onClick={() => setStatus(stage)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className="flex gap-3 text-left"
                  >
                    <span className="flex flex-col items-center" aria-hidden="true">
                      <span className={cn(
                        'flex size-8.5 shrink-0 items-center justify-center rounded-full border-2 text-[13px] font-extrabold',
                        isDone && 'border-green-600 bg-green-600 text-white',
                        isCurrent && 'border-amber-500 bg-amber-500 text-white shadow-[0_0_0_4px_rgba(245,158,11,0.15)]',
                        !isDone && !isCurrent && 'border-slate-300 bg-white text-slate-500',
                      )}>
                        {isDone || isCurrent ? '✓' : index + 1}
                      </span>
                      {!isLast && <span className={cn('w-0.5 flex-1', isDone ? 'bg-green-600' : 'bg-slate-200')} style={{ minHeight: 18 }} />}
                    </span>
                    <span className={cn('flex flex-col gap-0.5', !isLast && 'pb-5')}>
                      <span className="flex min-h-8.5 items-center gap-2">
                        <span className={cn('text-[12.5px] font-bold', isDone && 'text-green-600', isCurrent && 'text-amber-600', !isDone && !isCurrent && 'text-slate-700')}>{stage}</span>
                        {isDone && <span className="bg-green-100 text-green-700 rounded-full px-[7px] py-px text-[9px] font-extrabold tracking-wide uppercase">Done</span>}
                        {isCurrent && <span className="bg-amber-100 text-amber-700 rounded-full px-[7px] py-px text-[9px] font-extrabold tracking-wide uppercase">Current</span>}
                      </span>
                      <span className="text-[11px] text-slate-500">{STAGE_META[stage]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-muted mt-2 flex items-center gap-1.5 text-[11px]">
              <Lightbulb className="size-3.5" /> Click a stage to update the employee's lifecycle status
            </p>
          </div>

          {/* ── Personal & Contact ── */}
          <ProfileSection icon={User} title="Personal & Contact" fields={personalFields} editing={isEditing} />
          {/* ── Job & Organization ── */}
          <ProfileSection icon={Building2} title="Job & Organization" fields={jobFields} editing={isEditing} />

          {/* ── Salary & Bank ── */}
          <section className="border-line rounded-xl border p-4">
            <h4 className="text-ink mb-3 flex items-center gap-1.5 text-sm font-bold"><Wallet className="text-primary size-4" /> Salary &amp; Bank</h4>
            <div className="bg-primary/5 border-primary/20 mb-3 flex items-center justify-between rounded-lg border p-3.5">
              <span className="text-muted text-xs font-bold tracking-wide uppercase">Monthly Base Salary</span>
              {isEditing ? (
                <input defaultValue={rec.baseSalary ?? '—'} className="border-line w-32 rounded-md border px-2.5 py-1.5 text-right text-sm font-extrabold" />
              ) : (
                <strong className="text-ink text-lg font-extrabold">{inr(rec.baseSalary)}</strong>
              )}
            </div>
            <FieldGrid fields={bankFields} editing={isEditing} />
          </section>

          {/* ── Documents ── */}
          <section className="border-line rounded-xl border p-4">
            <h4 className="text-ink mb-3 flex items-center gap-1.5 text-sm font-bold"><Folder className="text-primary size-4" /> Documents</h4>
            <p className="text-muted text-[13px]">No documents on file.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function ProfileSection({ icon: Icon, title, fields, editing }) {
  return (
    <section className="border-line rounded-xl border p-4">
      <h4 className="text-ink mb-3 flex items-center gap-1.5 text-sm font-bold"><Icon className="text-primary size-4" /> {title}</h4>
      <FieldGrid fields={fields} editing={editing} />
    </section>
  );
}

function FieldGrid({ fields, editing }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map((f) => {
        const Icon = f.icon;
        return (
          <div key={f.label} className={cn(f.full && 'sm:col-span-2 lg:col-span-3')}>
            <span className="text-muted flex items-center gap-1 text-[11px] font-bold tracking-wide uppercase">
              <Icon className="size-3" /> {f.label}
            </span>
            {editing ? (
              <input defaultValue={f.value === '—' ? '' : f.value} className="border-line mt-1 w-full rounded-md border px-2.5 py-1.5 text-[13px]" />
            ) : (
              <span className="text-ink mt-0.5 block text-[13px] font-medium">{f.value || '—'}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
