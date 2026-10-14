import * as React from 'react';
import {
  ArrowRight,
  Banknote,
  Briefcase,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Fingerprint,
  Inbox,
  Info,
  LogOut,
  Pencil,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { AvatarTemplate } from '../components/PageHeaderTemplate';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { PayslipOverlay } from './PayrollTemplate';
import { EmployeeProfileModal } from './EmployeeProfileModalTemplate';
import { cn } from '../lib/utils';
import { employees, attendanceToday, candidates, payrollRecords, hardwareJoiners } from '../data/hrmsFixtures';
import { formatINR, OFFICE_SETTINGS, PAYROLL_CYCLE } from '../data/hrmsTypes';
import { getRelativeDate } from '../data/hrmsTypesHelpers';

// ── Payroll engine (mirrors HrmsAdminPortal MODULE 7 formulas) ──────────
// Revised base = base + appraisal %; Gross = revised base + HRA + allowances
// + bonus + incentive + overtime; Net = max(0, Gross − Deductions).
const revisedBaseOf = (r) => {
  const base = Number(r.baseSalary) || 0;
  const pct = Number(r.appraisalPercentage) || 0;
  const increment = pct > 0 && base > 0 ? Math.round((base * pct) / 100) : Number(r.appraisalIncrement) || 0;
  return base + increment;
};
const grossEarningsOf = (r) =>
  revisedBaseOf(r) +
  (Number(r.customHra) || 0) +
  (Number(r.customAllowances) || 0) +
  (Number(r.customBonus) || 0) +
  (Number(r.customIncentive) || 0) +
  (Number(r.overtimeHours) || 0) * (Number(r.overtimeRate) || 0);
const totalDeductionsOf = (r) =>
  (Number(r.lopDeduction) || 0) +
  (Number(r.otherDeduction) || 0) +
  (Number(r.customLoanEmi) || 0) +
  (Number(r.customAdvance) || 0) +
  (Number(r.customPf) || 0) +
  (Number(r.customTax) || 0) +
  (Number(r.customPt) || 0) +
  (Number(r.customEsi) || 0);
const netPayOf = (r) => Math.max(0, grossEarningsOf(r) - totalDeductionsOf(r));

const codeChip = 'bg-surface text-ink rounded px-1.5 py-0.5 font-mono text-[11px]';

// ── Expandable KPI drawer — Active Staff Directory ──────────────────────
function StaffDrawer({ onClose, onOpenProfile }) {
  const active = employees.filter((e) => e.status !== 'Relieved');
  const deptCount = (match) =>
    active.filter((e) => (e.department || '').toLowerCase().includes(match)).length;
  const pills = [
    { label: 'Total Active Staff', value: active.length, tone: 'text-primary' },
    { label: 'Academic & PTE Faculty', value: deptCount('academic') + deptCount('pte'), tone: '' },
    { label: 'Counseling & Admissions', value: deptCount('counseling') + deptCount('admission'), tone: '' },
    { label: 'Campus Operations', value: deptCount('operations'), tone: '' },
  ];
  return (
    <Card className="border-primary/25 gap-0">
      <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-line">
        <div className="flex items-start gap-2.5">
          <Users className="text-primary mt-0.5 size-[18px]" />
          <div>
            <CardTitle className="text-[15px]">Active Institute Staff Directory ({active.length} Staff Members)</CardTitle>
            <CardDescription className="mt-1">
              Excluding relieved staff • Live roster across faculty, counseling, and operations
            </CardDescription>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}><X /> Close</Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {pills.map((p) => (
            <div key={p.label} className="border-line bg-surface/60 rounded-lg border p-3">
              <p className="text-muted text-[11px] font-semibold">{p.label}</p>
              <p className={cn('mt-0.5 text-lg font-bold', p.tone)}>{p.value}</p>
            </div>
          ))}
        </div>
        <div className="border-line overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-surface/60 hover:bg-surface/60">
                <TableHead>Staff Member</TableHead>
                <TableHead>Emp ID</TableHead>
                <TableHead>Designation & Role</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Work Location</TableHead>
                <TableHead>Salary Anchor Day</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {active.map((emp) => (
                <TableRow key={emp.employeeId}>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <AvatarTemplate name={emp.employeeName} size="sm" />
                      <strong className="text-sm">{emp.employeeName}</strong>
                    </span>
                  </TableCell>
                  <TableCell><code className={codeChip}>{emp.employeeId}</code></TableCell>
                  <TableCell className="text-sm">{emp.designation}</TableCell>
                  <TableCell className="text-sm">{emp.department}</TableCell>
                  <TableCell className="text-sm">{emp.workLocation}</TableCell>
                  <TableCell className="text-sm">{emp.cycleCutoffDay ? `${emp.cycleCutoffDay}th of month` : '10th of month'}</TableCell>
                  <TableCell>
                    <Badge variant={emp.status === 'Active' ? 'accent' : 'secondary'}>{emp.status || 'Active'}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" className="h-7 px-2.5 text-[11px] font-semibold" onClick={() => onOpenProfile(emp)}><Pencil className="size-3" /> Manage / Edit</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Expandable KPI drawer — Monthly Net Payroll Breakdown ───────────────
function PayrollDrawer({ onClose, onOpenPayslip }) {
  const netTotal = payrollRecords.reduce((s, r) => s + netPayOf(r), 0);
  const baseTotal = payrollRecords.reduce((s, r) => s + (Number(r.baseSalary) || 0), 0);
  const incTotal = payrollRecords.reduce((s, r) => s + (Number(r.customIncentive) || 0), 0);
  const dedTotal = payrollRecords.reduce((s, r) => s + totalDeductionsOf(r), 0);
  const withIncentives = payrollRecords.filter((r) => (Number(r.customIncentive) || 0) > 0);
  const pills = [
    { label: 'Total Net Payout', value: formatINR(netTotal), tone: 'text-emerald-600' },
    { label: 'Total Performance (Incentive)', value: formatINR(incTotal), tone: 'text-emerald-600' },
    { label: 'Total Base Salary', value: formatINR(baseTotal), tone: 'text-muted' },
    { label: 'Total Deductions (LOP)', value: formatINR(dedTotal), tone: 'text-red-600' },
  ];
  return (
    <Card className="border-primary/25 gap-0">
      <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-line">
        <div className="flex items-start gap-2.5">
          <Banknote className="text-primary mt-0.5 size-[18px]" />
          <div>
            <CardTitle className="text-[15px]">Monthly Net Payroll Breakdown & Calculation ({formatINR(netTotal)})</CardTitle>
            <CardDescription className="mt-1">
              {PAYROLL_CYCLE} • Formula: Net Payable = Total Base Salary + Total (Incentive) − Total Deductions
            </CardDescription>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}><X /> Close</Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-5">
        <div className="border-primary/20 bg-primary/5 rounded-lg border p-4">
          <p className="text-primary text-xs font-bold">Formula: Net Payable = Total Base Salary + Total (Incentive) − Total Deductions</p>
          <p className="text-muted mt-1.5 text-xs leading-relaxed">
            <strong>Calculation Breakdown:</strong> Net payroll for this cycle is <strong>{formatINR(netTotal)}</strong>, calculated as{' '}
            {withIncentives.length > 0
              ? withIncentives.map((r, i) => (
                  <span key={r.employeeId}>
                    {i > 0 && ' and '}
                    <strong className="text-emerald-600">
                      {formatINR(r.customIncentive)} from {r.name} (Incentive)
                    </strong>
                  </span>
                ))
              : <span>₹0 (Incentive)</span>}
            {' '}with <strong>{formatINR(baseTotal)}</strong> Base Salary and <strong>{formatINR(dedTotal)}</strong> LOP Deductions.
          </p>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-emerald-700">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            <span><em>Note: Base salaries show ₹0 because in AIMS database no fixed base salary is configured for staff. Monthly net payout is 100% driven by verified student admissions & performance (Incentive) credits.</em></span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {pills.map((p) => (
            <div key={p.label} className="border-line bg-surface/60 rounded-lg border p-3">
              <p className="text-muted text-[11px] font-semibold">{p.label}</p>
              <p className={cn('mt-0.5 text-lg font-bold', p.tone)}>{p.value}</p>
            </div>
          ))}
        </div>

        <div className="border-line overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-surface/60 hover:bg-surface/60">
                <TableHead>Staff Member</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Base Salary</TableHead>
                <TableHead>Performance (Incentive)</TableHead>
                <TableHead>Working Days</TableHead>
                <TableHead>Deductions</TableHead>
                <TableHead>Net Payable</TableHead>
                <TableHead>Calculation Breakdown</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payrollRecords.map((r) => {
                const base = Number(r.baseSalary) || 0;
                const inc = Number(r.customIncentive) || 0;
                const ded = totalDeductionsOf(r);
                const net = netPayOf(r);
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <strong className="text-sm">{r.name}</strong>
                      <br />
                      <code className={codeChip}>{r.employeeId}</code>
                    </TableCell>
                    <TableCell className="text-sm">{r.department}</TableCell>
                    <TableCell className="text-sm">
                      {base > 0 ? formatINR(base) : (
                        <Badge variant="secondary" title="Set this employee's base salary in Payroll">₹0 (Salary not set)</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-semibold text-emerald-600">{formatINR(inc)} (Incentive)</span>
                      {r.cycleIncentiveCount ? (
                        <span className="block text-[10px] text-emerald-700">{r.cycleIncentiveCount} student admissions</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">{r.daysPresent ?? '—'} / {r.workingDays ?? '—'} Days</TableCell>
                    <TableCell className="text-sm">
                      {ded > 0 ? <span className="font-semibold text-red-600">−{formatINR(ded)}</span> : '₹0'}
                    </TableCell>
                    <TableCell><strong className="text-sm">{formatINR(net)}</strong></TableCell>
                    <TableCell>
                      <span className="font-mono text-xs">
                        ₹{base} Base + {formatINR(inc)} (Incentive) − ₹{ded} = {formatINR(net)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => onOpenPayslip(r)}>Payslip 📄</Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
            <TableFooter>
              <TableRow className="border-t-2 border-line bg-surface/60 font-bold hover:bg-surface/60">
                <TableCell colSpan={2}>Cycle Grand Total</TableCell>
                <TableCell>{formatINR(baseTotal)}</TableCell>
                <TableCell><span className="font-semibold text-emerald-600">{formatINR(incTotal)} (Incentive)</span></TableCell>
                <TableCell>—</TableCell>
                <TableCell>{formatINR(dedTotal)}</TableCell>
                <TableCell className="text-emerald-600 text-[15px]">{formatINR(netTotal)}</TableCell>
                <TableCell colSpan={2} className="text-emerald-600 text-xs">
                  ₹{baseTotal} Base + {formatINR(incTotal)} (Incentive) − ₹{dedTotal} = {formatINR(netTotal)} Net Payout
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>

        <div className="flex justify-end">
          <Button size="sm">Open Full Payroll Register (Payroll Tab) →</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Expandable KPI drawer — Google Form Applicant Pipeline ──────────────
function ApplicantsDrawer({ onClose }) {
  return (
    <Card className="border-primary/25 gap-0">
      <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-line">
        <div className="flex items-start gap-2.5">
          <Briefcase className="text-primary mt-0.5 size-[18px]" />
          <div>
            <CardTitle className="text-[15px]">Google Form Applicant Pipeline ({candidates.length} Active Applicants)</CardTitle>
            <CardDescription className="mt-1">Recruitment candidates submitted via Careers Google Form & referrals</CardDescription>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}><X /> Close</Button>
      </CardHeader>
      <CardContent className="pt-5">
        {candidates.length === 0 ? (
          <div className="border-line bg-surface/60 flex flex-col items-center rounded-lg border border-dashed p-8 text-center">
            <Inbox className="text-muted size-7" />
            <p className="mt-2 text-sm font-bold">0 Active Applicants in Pipeline</p>
            <p className="text-muted mt-1 max-w-md text-xs">
              No candidate applications are currently pending evaluation. When prospective teaching faculty and counselors
              submit the Ambrits Careers Google Form, their resumes, qualifications, and applied positions will
              automatically sync here.
            </p>
            <Button size="sm" className="mt-4">Open Recruitment ATS Board →</Button>
          </div>
        ) : (
          <div className="border-line overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface/60 hover:bg-surface/60">
                  <TableHead>Candidate Name</TableHead>
                  <TableHead>Position Applied</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Expected Salary</TableHead>
                  <TableHead>Pipeline Stage</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {candidates.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <strong className="text-sm">{c.name}</strong>
                      <span className="text-muted block text-xs">{c.email}</span>
                    </TableCell>
                    <TableCell className="text-sm">{c.position}</TableCell>
                    <TableCell className="text-sm">{c.source}</TableCell>
                    <TableCell className="text-sm">{c.experienceYears} Years</TableCell>
                    <TableCell className="text-sm">{formatINR(c.expectedSalary || 0)}</TableCell>
                    <TableCell><Badge variant="secondary">{c.status}</Badge></TableCell>
                    <TableCell>
                      <Button variant="link" size="sm" className="text-primary px-0 text-xs font-semibold">Evaluate →</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Expandable KPI drawer — Staff on 60-Day Notice ──────────────────────
function NoticeDrawer({ onClose, activeCount }) {
  const onNotice = employees.filter((e) => e.status === 'Notice Period');
  return (
    <Card className="border-primary/25 gap-0">
      <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-line">
        <div className="flex items-start gap-2.5">
          <Calendar className="text-primary mt-0.5 size-[18px]" />
          <div>
            <CardTitle className="text-[15px]">Staff on 60-Day Notice Period ({onNotice.length} on Notice)</CardTitle>
            <CardDescription className="mt-1">Institute exit management & 60-day academic batch handover tracking</CardDescription>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}><X /> Close</Button>
      </CardHeader>
      <CardContent className="pt-5">
        {onNotice.length === 0 ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-6 shrink-0 text-emerald-600" />
              <div>
                <p className="text-sm font-bold text-emerald-700">✓ 100% Staff Retention — Zero Staff Currently on Notice</p>
                <p className="mt-1 text-xs text-emerald-800">
                  All {activeCount} active faculty trainers and admissions counselors are in active service. No employee
                  has submitted resignation or is serving a notice period.
                </p>
                <div className="mt-2.5 rounded-md border border-emerald-300 bg-emerald-100 p-2.5 text-xs text-emerald-900">
                  <strong>Ambrits 60-Day Notice Policy:</strong> Academic trainers and student counselors are
                  contractually required to serve a 60-day notice period upon resignation to ensure ongoing IELTS/PTE
                  cohorts complete exams without disruption.
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="border-line overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface/60 hover:bg-surface/60">
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Emp ID</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Resignation Date</TableHead>
                  <TableHead>Expected Last Working Day</TableHead>
                  <TableHead>Notice Days Remaining</TableHead>
                  <TableHead>Handover Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {onNotice.map((emp) => (
                  <TableRow key={emp.employeeId}>
                    <TableCell><strong className="text-sm">{emp.employeeName}</strong></TableCell>
                    <TableCell><code className={codeChip}>{emp.employeeId}</code></TableCell>
                    <TableCell className="text-sm">{emp.department}</TableCell>
                    <TableCell className="text-sm">{emp.resignationDate || '—'}</TableCell>
                    <TableCell className="text-sm">{emp.expectedExitDate || '—'}</TableCell>
                    <TableCell>
                      <Badge className="border-transparent bg-amber-100 font-bold text-amber-700">
                        {emp.noticeDaysRemaining ?? 60} Days Left
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{emp.handoverStatus || 'Handover in Progress'}</TableCell>
                    <TableCell>
                      <Button variant="link" size="sm" className="px-0">Exit Vault <ArrowRight /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Quick Executive Operations Hub tiles ────────────────────────────────
const QUICK_TILES = [
  { icon: <Fingerprint className="size-4" />, chip: 'bg-primary/10 text-primary', link: 'text-primary', title: 'Biometric Attendance & Time', sub: 'Daily punches, shifts, 90-day history calendar & live biometric sync.' },
  { icon: <Users className="size-4" />, chip: 'bg-emerald-100 text-emerald-600', link: 'text-emerald-600', title: 'Central Employee Database', sub: 'Manage staff profiles, complete hardware joiners, edit roles & salary.' },
  { icon: <Banknote className="size-4" />, chip: 'bg-violet-100 text-violet-600', link: 'text-violet-600', title: 'Monthly Payroll Engine', sub: 'Review 30-day salary sheets, student admission incentives & payslips.' },
  { icon: <Calendar className="size-4" />, chip: 'bg-orange-100 text-orange-600', link: 'text-orange-600', title: 'Leave Management', sub: 'Faculty leave approvals, sandwich rule penalties & quota balances.' },
];

const kpiToggleKeys = (fn) => (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fn();
  }
};

/**
 * ExecutiveDashboardTemplate — element-for-element mirror of the real portal's
 * Executive Overview tab (HrmsAdminPortal 'dashboard'): hardware joiner alert,
 * Hikvision terminal widget, biometric fallback control, live attendance pulse,
 * 4 interactive KPI cards with expandable breakdown drawers, and the quick
 * operations hub. Payroll math replicates the real MODULE 7 formulas on fixture
 * data; all interactions are local template state — no reads, no writes.
 */
export function ExecutiveDashboardTemplate() {
  const [expandedKpi, setExpandedKpi] = React.useState(null);
  const [emergencyMode, setEmergencyMode] = React.useState(OFFICE_SETTINGS.allowManualWebPunch);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [payslipTarget, setPayslipTarget] = React.useState(null);
  const [profileEmp, setProfileEmp] = React.useState(null);

  const activeStaff = employees.filter((e) => e.status !== 'Relieved');
  const staffOnNotice = employees.filter((e) => e.status === 'Notice Period');
  const todayPresentCount = attendanceToday.filter((r) => r.status === 'present').length;
  const todayLateCount = attendanceToday.filter((r) => r.status === 'late').length;
  const todayPunchedTotal = todayPresentCount + todayLateCount;
  const todayAbsentCount = Math.max(0, activeStaff.length - todayPunchedTotal);
  const todayPercent = Math.min(100, Math.round((todayPunchedTotal / (activeStaff.length || 1)) * 100));
  const presentPct = Math.round((todayPresentCount / (activeStaff.length || 1)) * 100);
  const latePct = Math.round((todayLateCount / (activeStaff.length || 1)) * 100);
  const scansToday = attendanceToday.filter(
    (r) => (r.source || '').toLowerCase().includes('biometric') || r.hikvisionId,
  ).length;
  const netPayrollTotal = payrollRecords.reduce((s, r) => s + netPayOf(r), 0);
  const noticeSub = staffOnNotice.length > 0
    ? (() => {
        const e = staffOnNotice[0];
        const exit = e.expectedExitDate
          ? new Date(e.expectedExitDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
          : '';
        return `${e.employeeName}${exit ? ` (${exit})` : ''}`;
      })()
    : 'No staff on notice';

  const pulsePills = [
    { label: 'Present (On-Time)', value: todayPresentCount, box: 'border-emerald-200 bg-emerald-50', lbl: 'text-emerald-800', val: 'text-emerald-600' },
    { label: 'Late Arrivals', value: todayLateCount, box: 'border-amber-200 bg-amber-50', lbl: 'text-amber-800', val: 'text-amber-700' },
    { label: 'Not Punched / Pending', value: todayAbsentCount, box: 'border-red-200 bg-red-50', lbl: 'text-red-800', val: 'text-red-600' },
    { label: 'Attendance Rate', value: `${todayPercent}%`, box: 'border-blue-200 bg-blue-50', lbl: 'text-blue-800', val: 'text-blue-700' },
  ];

  const kpiCards = [
    { key: 'staff', label: 'Total Active Staff', value: activeStaff.length, sub: hardwareJoiners.length > 0 ? `⚡ ${hardwareJoiners.length} New Hardware Joiner${hardwareJoiners.length > 1 ? 's' : ''}` : 'Excluding relieved staff', hint: 'Click to view staff details' },
    { key: 'payroll', label: 'Monthly Net Payroll', value: formatINR(netPayrollTotal), sub: `${PAYROLL_CYCLE} cycle`, hint: 'Click for calculation breakdown' },
    { key: 'applicants', label: 'Google Form Applicants', value: candidates.length, sub: 'Active pipeline candidates', hint: 'Click to view recruitment' },
    { key: 'notice', label: 'Staff on 60-Day Notice', value: staffOnNotice.length, sub: noticeSub, hint: 'Click to view notice details' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* ESS + Sign Out come from HeaderTemplate's global actions (real portal). */}
      <HeaderTemplate
        title="Executive Overview & Attendance Controls"
        description="Ambrits Training Institute • Production Isolated Portal"
      />

      {/* 1. Hardware Auto-Provisioning Joiner Alert Banner */}
      {hardwareJoiners.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <span className="rounded-lg bg-amber-100 p-2 text-amber-600"><Zap className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-amber-900">
              {hardwareJoiners.length} New Hardware Joiner{hardwareJoiners.length > 1 ? 's' : ''} Detected via Hikvision Biometric Device
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Biometric punch scan received from client hardware device for unregistered staff. Name auto-captured from
              biometric terminal, sequential canonical Employee ID assigned. Pending HR profile completion.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {hardwareJoiners.map((emp) => (
                <span key={emp.employeeId} className="border-line bg-card flex items-center gap-2 rounded-full border py-1 pr-1 pl-3 text-xs">
                  <span><strong>{emp.employeeName}</strong> (<code className={codeChip}>{emp.employeeId}</code>)</span>
                  <Button size="sm" className="h-6 rounded-full px-2.5 text-[11px]"><Pencil className="size-3" /> Complete Profile</Button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. Hikvision Hardware Operations & Sync Status Widget */}
      <Card className="gap-4">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
          <div className="flex items-start gap-3">
            <span className="bg-primary/10 text-primary rounded-lg p-2.5"><Fingerprint className="size-5" /></span>
            <div>
              <CardTitle className="text-[15px]">Hikvision DS-K1T Series Biometric Hardware Terminal</CardTitle>
              <CardDescription className="mt-1">
                Local LAN Biometric Integration • ISAPI Port 8000 • Continuous Hardware Auto-Provisioning Loop
              </CardDescription>
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <Badge variant="accent" className="gap-1.5 whitespace-nowrap">
              <span className="size-2 rounded-full bg-emerald-500" /> Hardware Machine Synced
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (isSyncing) return;
                setIsSyncing(true);
                window.setTimeout(() => setIsSyncing(false), 1500);
              }}
            >
              <RefreshCw className={cn(isSyncing && 'animate-spin')} /> {isSyncing ? 'Scanning Hardware...' : 'Sync Biometric Punches'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="border-line bg-surface/60 rounded-lg border p-4">
            <p className="text-muted text-[11px] font-semibold tracking-wide uppercase">Device IP & Port</p>
            <p className="mt-1.5 text-base font-bold">192.168.1.201 : 8000</p>
          </div>
          <div className="border-line bg-surface/60 rounded-lg border p-4">
            <p className="text-muted text-[11px] font-semibold tracking-wide uppercase">Today's Hardware Punches</p>
            <p className="mt-1.5 text-base font-bold">{scansToday} Scans</p>
          </div>
          <div className="border-line bg-surface/60 rounded-lg border p-4">
            <p className="text-muted text-[11px] font-semibold tracking-wide uppercase">Hardware Auto-Pilot</p>
            <p className="mt-1.5 flex items-center gap-1.5 text-base font-bold text-emerald-600"><Zap className="size-4" /> Active & Listening</p>
          </div>
          <div className="border-line bg-surface/60 rounded-lg border p-4">
            <p className="text-muted text-[11px] font-semibold tracking-wide uppercase">Pending Hardware Joiners</p>
            <p className={cn('mt-1.5 text-base font-bold', hardwareJoiners.length > 0 ? 'text-amber-600' : 'text-muted')}>
              {hardwareJoiners.length} Pending HR
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 3. Biometric Hardware Fallback Control */}
      <Card className={cn(emergencyMode && 'border-red-200')}>
        <CardContent className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className={cn('shrink-0 rounded-lg p-2.5', emergencyMode ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600')}>
              {emergencyMode ? <ShieldAlert className="size-6" /> : <ShieldCheck className="size-6" />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold">
                Biometric Hardware Fallback Control: {emergencyMode ? 'EMERGENCY WEB CLOCK-IN ACTIVE' : 'NORMAL HARDWARE ATTENDANCE'}
              </p>
              <p className="text-muted mt-0.5 text-xs">
                {emergencyMode
                  ? 'Biometric device offline override is ENABLED. Staff can currently clock in/out via web buttons.'
                  : 'Hardware device online. Manual web buttons are hidden. Attendance strictly requires biometric machine punches.'}
              </p>
            </div>
          </div>
          <Button
            variant={emergencyMode ? 'destructive' : 'default'}
            size="sm"
            className="shrink-0"
            onClick={() => setEmergencyMode((v) => !v)}
            title="Toggle manual web clock-in during biometric device outages"
          >
            {emergencyMode ? 'Switch to Hardware Attendance' : 'Enable Emergency Web Mode'}
          </Button>
        </CardContent>
      </Card>

      {/* 4. Today's Real-Time Attendance Pulse */}
      <Card className="gap-4">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="text-primary size-4" /> Today's Real-Time Attendance Pulse ({getRelativeDate(0)})
          </CardTitle>
          <Button variant="link" size="sm" className="px-0">View Live Punch Register <ArrowRight /></Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {pulsePills.map((p) => (
              <div key={p.label} className={cn('rounded-lg border p-3.5', p.box)}>
                <p className={cn('text-[11px] font-bold tracking-wide uppercase', p.lbl)}>{p.label}</p>
                <p className={cn('mt-1 text-2xl font-extrabold', p.val)}>{p.value}</p>
              </div>
            ))}
          </div>
          <div className="bg-surface flex h-2.5 overflow-hidden rounded-full">
            <div className="bg-emerald-500 transition-all" style={{ width: `${presentPct}%` }} />
            <div className="bg-amber-400 transition-all" style={{ width: `${latePct}%` }} />
          </div>
          <div className="text-muted flex flex-wrap justify-between gap-2 text-xs">
            <span>{todayPunchedTotal} of {activeStaff.length} staff clocked in today</span>
            <span>{todayAbsentCount} staff pending arrival</span>
          </div>
        </CardContent>
      </Card>

      {/* 5. Four Core Interactive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((k) => {
          const expanded = expandedKpi === k.key;
          return (
            <Card
              key={k.key}
              role="button"
              tabIndex={0}
              aria-expanded={expanded}
              onClick={() => setExpandedKpi(expanded ? null : k.key)}
              onKeyDown={kpiToggleKeys(() => setExpandedKpi(expanded ? null : k.key))}
              className={cn(
                'group cursor-pointer gap-1.5 p-5 transition-shadow select-none hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none',
                expanded && 'ring-2 ring-primary',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-muted text-[11px] font-bold tracking-wide uppercase">{k.label}</span>
                {expanded ? <ChevronUp className="text-muted size-5" /> : <ChevronDown className="text-muted size-5" />}
              </div>
              <p className="text-3xl font-extrabold tracking-tight">{k.value}</p>
              <p className="text-muted text-xs">{k.sub}</p>
              <p className="text-primary text-[11px] font-semibold">{expanded ? '▲ Click to collapse' : `▼ ${k.hint}`}</p>
            </Card>
          );
        })}
      </div>

      {/* Expandable KPI breakdown drawers */}
      {expandedKpi === 'staff' && <StaffDrawer onClose={() => setExpandedKpi(null)} onOpenProfile={(emp) => setProfileEmp(emp)} />}
      {expandedKpi === 'payroll' && <PayrollDrawer onClose={() => setExpandedKpi(null)} onOpenPayslip={(row) => setPayslipTarget(row)} />}
      {expandedKpi === 'applicants' && <ApplicantsDrawer onClose={() => setExpandedKpi(null)} />}
      {expandedKpi === 'notice' && <NoticeDrawer onClose={() => setExpandedKpi(null)} activeCount={activeStaff.length} />}

      {/* Payslip overlay — the exact real-screen Form XIX slip (shared with Payroll) */}
      {payslipTarget && <PayslipOverlay row={payslipTarget} onClose={() => setPayslipTarget(null)} />}

      {/* Employee profile modal — the exact real-screen Manage / Edit target */}
      {profileEmp && <EmployeeProfileModal employee={profileEmp} onClose={() => setProfileEmp(null)} />}

      {/* 6. Quick Executive Operations Hub */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK_TILES.map((t) => (
          <Card key={t.title} role="button" tabIndex={0} className="group cursor-pointer gap-2 p-5 transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none">
            <div className="flex items-center justify-between">
              <span className={cn('rounded-lg p-2', t.chip)}>{t.icon}</span>
              <span className={cn('text-[11px] font-bold', t.link)}>Open Tab →</span>
            </div>
            <p className="mt-1 text-sm leading-snug font-semibold">{t.title}</p>
            <p className="text-muted text-xs">{t.sub}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
