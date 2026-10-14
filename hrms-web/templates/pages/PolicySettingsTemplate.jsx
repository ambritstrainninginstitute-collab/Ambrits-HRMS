import * as React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';

/**
 * PolicySettingsTemplate — content mirror of the REAL 'Policy Rules &
 * Settings' screen (HrmsSettings.jsx): intro line + unsaved-changes pill →
 * 6 expandable SectionCards (Attendance & Time Policy, Leave Policy, Payroll
 * & Compensation, Employee Lifecycle, Asset & Compliance, Notification
 * Preferences) each with the exact Field labels + hints and Toggles →
 * Danger Zone (Reset to Defaults / Export Settings Data) → Floating Save
 * Bar (Discard Changes / Save All Policies) → Reset confirmation modal. UI
 * only.
 */

/** Field — number/select/text input with label + hint, like the real Field. */
function Field({ label, hint, type = 'number', options, value }) {
  return (
    <label className="block">
      <span className="text-ink mb-1.5 block text-[13px] font-semibold">{label}</span>
      {type === 'select' ? (
        <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{options.map((o) => <option key={o}>{o}</option>)}</select>
      ) : (
        <input type={type} defaultValue={value} className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
      )}
      {hint && <span className="text-muted mt-1 block text-[11px]">{hint}</span>}
    </label>
  );
}

/** Toggle — label + hint + switch, like the real Toggle. */
function Toggle({ label, hint, value }) {
  return (
    <div className="border-line flex items-center justify-between gap-4 rounded-lg border px-3.5 py-3">
      <div>
        <p className="text-ink text-[13px] font-semibold">{label}</p>
        {hint && <p className="text-muted text-[11px]">{hint}</p>}
      </div>
      <span className={cn('relative h-5.5 w-10 shrink-0 rounded-full transition-colors', value ? 'bg-primary' : 'bg-slate-300')}>
        <span className={cn('absolute top-0.5 size-4.5 rounded-full bg-white shadow transition-all', value ? 'left-5' : 'left-0.5')} />
      </span>
    </div>
  );
}

/** SectionCard — collapsible policy card with Save button when dirty. */
function SectionCard({ id, title, description, expanded, onToggle, children }) {
  return (
    <div className="bg-card border-line rounded-xl border shadow-sm">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
        <div className="flex items-center gap-3">
          <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg text-sm font-bold">⚙</span>
          <div>
            <h3 className="text-ink text-[15px] font-bold">{title}</h3>
            <p className="text-muted text-xs">{description}</p>
          </div>
        </div>
        <span className="text-muted text-base" aria-hidden="true">{expanded ? '▴' : '▾'}</span>
      </button>
      {expanded && <div className="border-line border-t px-5 py-5">{children}</div>}
    </div>
  );
}

export function PolicyRulesSettingsTemplate() {
  const [expandedSection, setExpandedSection] = React.useState('attendance');

  return (
    <div className="flex flex-col gap-4">
      <HeaderTemplate title="Policy Rules & Settings" description="Configure institute-wide attendance, leave, payroll, and compliance policies." />

      {/* Unsaved changes pill */}
      <div className="flex justify-end">
        <div className="border-amber-400 bg-amber-50 text-amber-700 flex items-center gap-2 rounded-lg border px-4 py-2 text-[13px] font-semibold">
          <span className="bg-amber-500 size-2 rounded-full" /> You have unsaved changes
        </div>
      </div>

      {/* Attendance & Time Policy */}
      <SectionCard id="attendance" title="Attendance & Time Policy" description="Working hours, grace periods, geofencing and web punch" expanded={expandedSection === 'attendance'} onToggle={() => setExpandedSection(expandedSection === 'attendance' ? '' : 'attendance')}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Working Days / Month" hint="Standard: 26 days" value={26} />
          <Field label="Grace Period (Mins)" hint="Forgiven arrival delay" value={15} />
          <Field label="Half-day Threshold (Hrs)" hint="Min hours for half day" value={4} />
          <Field label="Late Mark Threshold (Mins)" hint="Mins before marked late" value={30} />
          <Field label="Auto-checkout Time" type="time" hint="Automatic clock out" value="22:00" />
          <Field label="Geofence Radius (Meters)" hint="Allowed punch distance" value={50} />
        </div>
        <div className="mt-4"><Toggle label="Enable Web Punch" hint="Allow clock-in via web portal (Emergency Fallback)" value={false} /></div>
      </SectionCard>

      {/* Leave Policy */}
      <SectionCard id="leave" title="Leave Policy" description="Quotas, carry forward rules, LOP and approvals" expanded={expandedSection === 'leave'} onToggle={() => setExpandedSection(expandedSection === 'leave' ? '' : 'leave')}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Annual CL Quota" hint="Casual Leaves" value={12} />
          <Field label="Annual SL Quota" hint="Sick Leaves" value={6} />
          <Field label="Annual EL Quota" hint="Earned Leaves" value={15} />
          <Field label="Max Consecutive Leaves" hint="Alert if exceeded" value={5} />
          <Field label="Carry Forward Rules" type="select" options={['None', 'EL only', 'CL & EL', 'All']} />
          <Field label="Encashment Policy" type="select" options={['None', 'Year End', 'On Exit']} />
          <Field label="Leave Approval Chain" type="select" options={['Manager Only', 'HR Only', 'Manager -> HR']} />
          <Field label="LOP Divisor" hint="Monthly days for LOP calculation" value={26} />
        </div>
        <div className="mt-4 flex flex-col gap-2.5">
          <Toggle label="Zero-Leave Monthly Bonus" hint="Staff earn 1 extra day salary if 0 leaves taken in month" value={true} />
          <Toggle label="Sandwich Rule" hint="Weekends/holidays between leaves count as leave days" value={true} />
        </div>
      </SectionCard>

      {/* Payroll & Compensation */}
      <SectionCard id="payroll" title="Payroll & Compensation" description="Salary cycles, deductions, minimum wage and taxes" expanded={expandedSection === 'payroll'} onToggle={() => setExpandedSection(expandedSection === 'payroll' ? '' : 'payroll')}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Salary Cycle Day" hint="Day of month salary processes" value={1} />
          <Field label="Minimum Salary Floor (₹)" hint="Post-deduction take home floor" value={32000} />
          <Field label="PF Contribution %" hint="Employee share" value={12} />
          <Field label="ESI Threshold (₹)" hint="Max gross for ESI eligibility" value={21000} />
          <Field label="Professional Tax Slab" type="select" options={['None', 'Standard', 'State Specific']} />
          <Field label="TDS Rules" type="select" options={['Old Regime', 'New Regime']} />
          <Field label="Bonus Policy" type="select" options={['None', 'Performance Based', 'Fixed Annual']} />
          <Field label="Overtime Multiplier" hint="Multiplier of hourly rate" value={1.5} />
        </div>
      </SectionCard>

      {/* Employee Lifecycle */}
      <SectionCard id="lifecycle" title="Employee Lifecycle" description="Onboarding, probation, confirmation and exit processes" expanded={expandedSection === 'lifecycle'} onToggle={() => setExpandedSection(expandedSection === 'lifecycle' ? '' : 'lifecycle')}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Probation Period (Days)" value={90} />
          <Field label="Notice Period (Days)" value={60} />
          <Field label="Document Checklist" type="text" hint="Comma separated requirements" value="ID, Address, Pan, Bank" />
        </div>
        <div className="mt-4 flex flex-col gap-2.5">
          <Toggle label="Require Background Verification" hint="Mandatory BGV before confirmation" value={true} />
          <Toggle label="Auto-trigger Confirmation" hint="Alert HR when probation ends" value={true} />
        </div>
      </SectionCard>

      {/* Asset & Compliance */}
      <SectionCard id="asset" title="Asset & Compliance" description="Asset management, depreciation and insurance policies" expanded={expandedSection === 'asset'} onToggle={() => setExpandedSection(expandedSection === 'asset' ? '' : 'asset')}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Asset Penalty Cap (%)" hint="Max % of net salary deductible" value={50} />
          <Field label="Asset Depreciation Rate (%)" hint="Annual depreciation percentage" value={10} />
        </div>
        <div className="mt-4 flex flex-col gap-2.5">
          <Toggle label="Annual Audit Reminders" hint="Notify for yearly asset auditing" value={true} />
          <Toggle label="Corporate Insurance Coverage" hint="Active policy enrollment for staff" value={true} />
        </div>
      </SectionCard>

      {/* Notification Preferences */}
      <SectionCard id="notifications" title="Notification Preferences" description="System alerts and email notifications" expanded={expandedSection === 'notifications'} onToggle={() => setExpandedSection(expandedSection === 'notifications' ? '' : 'notifications')}>
        <div className="flex flex-col gap-2.5">
          <Toggle label="Late Arrivals Alert" value={true} />
          <Toggle label="Absent Employees Report" value={true} />
          <Toggle label="Leave Approval Notifications" value={true} />
          <Toggle label="Payroll Processing Alerts" value={true} />
          <Toggle label="Document Expiry Warning" value={true} />
        </div>
      </SectionCard>

      {/* Danger Zone */}
      <div className="border-red-200 bg-red-50 mt-3 rounded-xl border p-5">
        <h3 className="flex items-center gap-2 text-base font-semibold text-red-600"><AlertTriangle className="size-5" /> Danger Zone</h3>
        <p className="mt-2 text-[13px] text-red-800/80">Irreversible actions related to core HRMS policies and data.</p>
        <div className="mt-4 flex flex-wrap gap-4">
          <Button variant="outline" size="sm" className="border-red-500 font-semibold text-red-600">Reset to Defaults</Button>
          <Button variant="outline" size="sm" className="font-semibold">Export Settings Data</Button>
        </div>
      </div>

      {/* Floating Save Bar (inline as template) */}
      <div className="bg-card border-line flex items-center justify-center gap-4 rounded-xl border p-4 shadow-sm">
        <Button variant="outline" size="sm" className="px-6 font-semibold">Discard Changes</Button>
        <Button variant="default" size="sm" className="px-8 font-bold">Save All Policies</Button>
      </div>

      {/* Reset confirmation modal (content, inline as template) */}
      <div className="bg-card border-line max-w-sm rounded-xl border p-6 shadow-sm">
        <h3 className="text-ink text-lg font-bold">Reset to Defaults?</h3>
        <p className="text-muted mt-3 text-sm leading-relaxed">This will overwrite all your configured policies with standard factory defaults. You must click "Save" afterwards to apply these changes. Are you sure?</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" size="sm" className="font-semibold">Cancel</Button>
          <Button variant="default" size="sm" className="bg-red-600 font-semibold hover:bg-red-700">Yes, Reset All</Button>
        </div>
      </div>

      <p className="text-muted hidden"><Clock /> Section save buttons appear only when that section has unsaved changes.</p>
    </div>
  );
}
