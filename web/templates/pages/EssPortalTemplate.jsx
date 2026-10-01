import * as React from 'react';
import {
  ArrowLeft, Banknote, Bell, BookOpen, Building2, Calendar, CalendarDays, Clock, ClipboardList,
  CreditCard, Download, Fingerprint, FolderOpen, Mail, MapPin, MessageCircle,
  Network, Pencil, Phone, Plus, Search, ShieldCheck, Star, Target, TrendingUp, User, Users, Wallet, X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { DS } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Progress } from '../components/ui/progress';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Textarea } from '../components/ui/textarea';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { employees, leaveRequests, leaveBalances, expenses, performanceGoals, appraisals } from '../data/hrmsFixtures';
import { HOLIDAYS_2026 } from '../data/hrmsTypes';
import { PayslipOverlay } from './PayrollTemplate';

/**
 * EssPortalTemplate — the Faculty Portal that opens behind the header's
 * "Open Employee Portal (ESS)" button, restyled on the UI Design System
 * (Tailwind v4 + shadcn/ui, tokens: primary #0A4CA3, gradient #0A4CA3→#083A7D,
 * accent #7ED957, surface #F5F7FA) exactly like the 20 admin templates.
 *
 * Structure mirrors the real HrmsEmployeePortal.jsx: a design-system sidebar
 * (64px collapsed → 224px on hover, 300ms, active = white bg + blue text +
 * green left border) with MY WORKSPACE and MANAGER & TEAM CONTROLS groups,
 * a 72px HeaderTemplate chrome row, and seven tab screens (UI only, no APIs):
 *
 *   ess                Self-Service Dashboard  (EmployeeSelfService.jsx)
 *   my_expenses        My Expense Claims       (ExpenseModule employee view)
 *   my_performance     My Goals & Appraisals   (PerformanceModule employee view)
 *   directory          Institute Directory     (DirectoryPage.jsx)
 *   team               Team & Attendance       (TeamManagement.jsx manager view)
 *   team_expenses      Expense Approvals       (ExpenseModule manager view)
 *   team_performance   Team Performance & OKRs (PerformanceModule manager view)
 */

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/** Leave types with the real quota/colors (mockData initialLeaveTypes). */
const LEAVE_TYPES = [
  { id: 'CL', name: 'Casual Leave', quota: 12, color: '#3B82F6', paid: true },
  { id: 'SL', name: 'Sick Leave', quota: 8, color: '#EF4444', paid: true },
  { id: 'EL', name: 'Earned Leave', quota: 10, color: '#10B981', paid: true },
  { id: 'AL', name: 'Annual Leave', quota: 15, color: '#0D9488', paid: true },
  { id: 'ML', name: 'Maternity Leave', quota: 182, color: '#EC4899', paid: true },
  { id: 'PL', name: 'Paternity Leave', quota: 15, color: '#7C3AED', paid: true },
  { id: 'LOP', name: 'Loss of Pay (Unpaid)', quota: 30, color: '#F59E0B', paid: false },
  { id: 'COMP', name: 'Compensatory Off', quota: 4, color: '#8B5CF6', paid: true },
];

/** Persona facts pinned to the live seed values (real ESS screen). */
const ESS_FACTS = {
  'AMB-002': {
    casualLeft: 6, sickLeft: 6, lopUsed: 0,
    payslipNet: 32000, cycleWindowLabel: '19 AUG – 18 SEPT',
    location: 'Banjara Hills', phone: '9391993920',
    attendance: [
      { id: 'a1', date: '28 Sep 2026', in: '10:01 AM', out: '10:04 PM', status: 'Present' },
      { id: 'a2', date: '26 Sep 2026', in: '10:24 AM', out: '10:02 PM', status: 'Late' },
      { id: 'a3', date: '25 Sep 2026', in: '10:03 AM', out: '10:01 PM', status: 'Present' },
    ],
  },
};
const DEFAULT_FACTS = {
  casualLeft: 8, sickLeft: 7, lopUsed: 0,
  payslipNet: null, cycleWindowLabel: 'current cycle',
  location: 'Main Campus — Hyderabad', phone: '—',
  attendance: [
    { id: 'a1', date: '28 Sep 2026', in: '09:58 AM', out: '—', status: 'Present' },
    { id: 'a2', date: '26 Sep 2026', in: '—', out: '—', status: 'Absent' },
    { id: 'a3', date: '25 Sep 2026', in: '09:46 AM', out: '06:12 PM', status: 'Present' },
  ],
};

const HELPDESK_CATEGORIES = ['Salary Certificate', 'Student Incentive Verification', 'Attendance Regularization', 'Profile Update', 'Resource Request'];

const ANNOUNCEMENTS = [
  { id: 'ann1', pinned: true, title: 'Welcome to Ambrits HRMS', body: 'All staff policies, leave rules and payroll cycles are now live in the institute portal.', author: 'Rashad Ahmed (Director)', date: '1 Jan 2026' },
  { id: 'ann2', pinned: false, title: 'Reminder: Submit timesheets by Friday', body: 'Faculty timesheets must be filed before the weekly payroll cut-off.', author: 'HR Desk', date: '14 Sep 2026' },
];

const WORKSPACE_NAV = [
  { key: 'ess', icon: User, label: 'Self-Service Dashboard', title: 'Employee Self-Service (ESS)' },
  { key: 'my_expenses', icon: CreditCard, label: 'My Expense Claims', title: 'My Expense Claims' },
  { key: 'my_performance', icon: TrendingUp, label: 'My Goals & Appraisals', title: 'My Goals & Performance' },
  { key: 'directory', icon: Users, label: 'Institute Directory', title: 'Institute Staff Directory' },
];
const MANAGER_NAV = [
  { key: 'team', icon: Network, label: 'Team & Attendance', title: 'Manager Team View & Attendance' },
  { key: 'team_expenses', icon: Banknote, label: 'Expense Approvals', title: 'Team Expense Claims Review' },
  { key: 'team_performance', icon: Target, label: 'Team Performance & OKRs', title: 'Team Performance & Appraisals' },
];

/** Approval-stage badges — the real getApprovalBadgeProps labels. */
const STAGE_BADGES = {
  Pending_Manager: { label: 'Tier 1: Manager Review', cls: 'bg-amber-100 text-amber-700' },
  Pending_HR: { label: 'Tier 2: HR/Admin Review', cls: 'bg-blue-100 text-blue-700' },
  Pending_Admin: { label: 'Tier 2: HR/Admin Review', cls: 'bg-blue-100 text-blue-700' },
  Pending_Finance: { label: 'Tier 2: Finance Review', cls: 'bg-violet-100 text-violet-700' },
  Approved: { label: 'Approved', cls: 'bg-emerald-100 text-emerald-700' },
  Reimbursed: { label: 'Reimbursed / Paid', cls: 'bg-teal-100 text-teal-700' },
  Draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-500' },
};

/** Sandwich rule: leave spanning Friday and Monday pulls Sat+Sun into the count. */
function sandwichDays(startISO, endISO) {
  if (!startISO || !endISO) return 0;
  const start = new Date(startISO), end = new Date(endISO);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  let hasFri = false, hasMon = false;
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 5) hasFri = true;
    if (d.getDay() === 1) hasMon = true;
  }
  return hasFri && hasMon ? 2 : 0;
}

/* ═══════════════════════ shared bits ═══════════════════════ */

const initialsOf = (name) =>
  (name || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

/** Design-system KPI tile (same anatomy as the admin templates). */
function Kpi({ label, value, sub, tone }) {
  return (
    <div className="bg-card rounded-xl border border-line p-5">
      <span className="text-muted text-xs font-bold tracking-wide uppercase">{label}</span>
      <div className={cn('mt-2 text-3xl font-extrabold', tone || 'text-ink')}>{value}</div>
      {sub && <div className="text-muted mt-2 text-[13px]">{sub}</div>}
    </div>
  );
}

function CardShell({ icon: Icon, title, chip, children, className, action }) {
  return (
    <div className={cn('bg-card rounded-xl border border-line p-5', className)}>
      <h3 className="text-ink flex flex-wrap items-center gap-2 text-base font-bold">
        {Icon && <Icon className="text-muted size-4" />} {title}
        {chip}
        {action && <span className="ml-auto">{action}</span>}
      </h3>
      {children}
    </div>
  );
}

/* ═══════════════════════ Tab 1 — Self-Service Dashboard ═══════════════════════ */

function EssDashboardTab({ emp, facts, balanceRows, myLeave }) {
  const [editOpen, setEditOpen] = React.useState(false);
  const [profile, setProfile] = React.useState({ phone: facts.phone, address: 'Banjara Hills, Road No. 12', emergencyContact: '9391993999' });
  const [payslipOpen, setPayslipOpen] = React.useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = React.useState(false);
  const [ticketForm, setTicketForm] = React.useState({ category: HELPDESK_CATEGORIES[0], subject: '', detail: '' });
  const [myTickets, setMyTickets] = React.useState([]);
  const initials = initialsOf(emp.employeeName);
  const openTickets = myTickets.filter((t) => t.status !== 'Resolved').length;

  return (
    <>
      {/* Profile snapshot card */}
      <div className="bg-card flex flex-wrap items-center gap-5 rounded-xl border border-line p-5">
        <div className="bg-primary flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white">{initials}</div>
        <div className="min-w-0 flex-1">
          <h3 className="text-ink text-lg font-bold">{emp.employeeName}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <code className="text-[13px] font-semibold text-slate-700">{emp.employeeId}</code>
            <span className="text-muted">{emp.designation}</span>
            <span className="bg-surface text-muted rounded border border-line px-1.5 py-0.5 text-xs">{emp.department}</span>
            <span className="bg-accent/20 rounded px-1.5 py-0.5 text-xs font-bold text-emerald-700">ACTIVE</span>
          </div>
          <div className="text-muted mt-2 flex flex-wrap items-center gap-4 text-[13px]">
            <span className="inline-flex items-center gap-1.5"><Mail className="size-3.5" /> {emp.email}</span>
            <span className="inline-flex items-center gap-1.5"><Phone className="size-3.5" /> {facts.phone}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" /> {facts.location}</span>
          </div>
        </div>
        <Button className="bg-emerald-600 font-semibold text-white hover:bg-emerald-700" onClick={() => setEditOpen((v) => !v)}>
          {editOpen ? 'Close Editor' : 'Update Permitted Info'}
        </Button>
      </div>

      {/* Permitted profile editor */}
      {editOpen && (
        <div className="bg-card rounded-xl border border-line p-5">
          <h3 className="text-ink flex items-center gap-2 text-sm font-bold"><FolderOpen className="text-muted size-4" /> Update Permitted Information</h3>
          <p className="text-muted mt-1 text-xs">Only phone, address and emergency contact are self-editable. Name, salary and bank changes require HR.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Phone</Label>
              <Input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="h-9 text-sm" />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Emergency Contact</Label>
              <Input value={profile.emergencyContact} onChange={(e) => setProfile({ ...profile, emergencyContact: e.target.value })} className="h-9 text-sm" />
            </div>
          </div>
          <div className="mt-4 grid gap-1.5">
            <Label className="text-xs font-semibold text-slate-700">Address</Label>
            <Input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} className="h-9 text-sm" />
          </div>
          <Button className="mt-4 font-semibold" onClick={() => setEditOpen(false)}>Save Changes</Button>
        </div>
      )}

      {/* Quick stats */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Kpi label="Casual Leave Left" value={facts.casualLeft} sub={`Sick ${facts.sickLeft} · LOP ${facts.lopUsed} used`} />
        <div className="bg-card rounded-xl border border-line p-5">
          <span className="text-muted text-xs font-bold tracking-wide uppercase">My Payslip ({facts.cycleWindowLabel})</span>
          <div className="text-ink mt-2 text-3xl font-extrabold">{facts.payslipNet != null ? inr(facts.payslipNet) : '—'}</div>
          <Button variant="outline" size="sm" className="mt-3 font-semibold" onClick={() => setPayslipOpen(true)}>
            <Download className="size-3.5" /> Download Payslip
          </Button>
        </div>
        <Kpi label="Open HR Requests" value={openTickets} sub={`${myTickets.length} lifetime`} />
      </div>

      {/* My Leave Balance — All Types */}
      <CardShell icon={Wallet} title="My Leave Balance — All Types" chip={<Badge className="bg-primary text-[10px] font-bold text-white">CYCLE 2026</Badge>}>
        <p className="text-muted mt-1 text-[13px]">
          Quota, consumed and remaining for every leave type. Approved applications deduct here automatically;
          Loss of Pay and Compensatory Off have no annual cap.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {balanceRows.map((t) => (
            <div key={t.id} className="bg-card rounded-lg border border-line border-l-4 p-3.5" style={{ borderLeftColor: t.color }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-slate-800">{t.name}</span>
                <span className="text-[12px] font-bold" style={{ color: t.color }}>
                  {t.remaining != null ? `${t.remaining} left` : t.paid ? 'As earned' : 'No cap'}
                </span>
              </div>
              <div className="bg-surface mt-2 h-1.5 w-full overflow-hidden rounded-full">
                <div className="h-full rounded-full" style={{ width: `${Math.max(t.pct, 2)}%`, background: t.color }} />
              </div>
              <div className="text-muted mt-2 flex items-center gap-2 text-[11px]">
                <span>{t.used} used</span>
                {t.pendingDays > 0 && <span className="text-amber-600">{t.pendingDays} pending</span>}
                <span className="ml-auto">{t.quota != null ? `of ${t.quota} / yr` : t.paid ? 'paid' : 'unpaid'}</span>
              </div>
            </div>
          ))}
        </div>
      </CardShell>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* My Recent Attendance */}
        <CardShell icon={Clock} title="My Recent Attendance">
          <div className="mt-3 overflow-hidden rounded-lg border border-line">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface">
                  <TableHead>Date</TableHead><TableHead>In</TableHead><TableHead>Out</TableHead><TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {facts.attendance.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-slate-700">{a.date}</TableCell>
                    <TableCell className="text-slate-700">{a.in || '—'}</TableCell>
                    <TableCell className="text-slate-700">{a.out || '—'}</TableCell>
                    <TableCell>
                      <span className={cn(
                        'rounded px-1.5 py-0.5 text-[11px] font-semibold',
                        a.status === 'Present' ? 'bg-emerald-50 text-emerald-600' : a.status === 'Late' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600',
                      )}>{a.status}</span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardShell>

        {/* My Leave */}
        <CardShell
          icon={Calendar}
          title="My Leave"
          action={
            /* Real: hrms-btn-sm btn-pay (green) + calendar icon — 11.5px/600, 12px icon */
            <Button size="sm" className="h-7 gap-1.5 rounded-md bg-[#16a34a] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#15803d]" onClick={() => setLeaveModalOpen(true)}>
              <CalendarDays className="size-3" /> Apply for Leave
            </Button>
          }
        >
          <div className="mt-3 flex flex-col gap-2">
            {myLeave.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[13px]">
                <span className="font-semibold text-slate-700">{fmtDate(l.fromDate)}</span>
                <span className="text-muted">{l.leaveType} · {l.days}d</span>
                <span className={cn(
                  'rounded px-1.5 py-0.5 text-[11px] font-semibold',
                  l.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : l.status === 'Rejected' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600',
                )}>{l.status}</span>
              </div>
            ))}
            {myLeave.length === 0 && (
              <div className="rounded-lg border border-dashed border-line py-6 text-center text-[13px] text-slate-400">🌴 No leave applications yet</div>
            )}
          </div>
        </CardShell>

        {/* My Documents */}
        <CardShell
          icon={FolderOpen}
          title="My Documents"
          action={
            /* Real: hrms-btn-sm btn-pay (green) + download-in icon — 11.5px/600, 12px icon */
            <Button size="sm" className="h-7 gap-1.5 rounded-md bg-[#16a34a] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#15803d]">
              <Download className="size-3" /> Upload
            </Button>
          }
        >
          <div className="mt-3 rounded-lg border border-dashed border-line py-6 text-center text-[13px] text-slate-400">No documents uploaded yet</div>
        </CardShell>

        {/* Institute Holiday Calendar */}
        <CardShell icon={Calendar} title="Institute Holiday Calendar">
          <div className="mt-3 flex flex-col gap-2">
            {HOLIDAYS_2026.map((h) => {
              const dayName = new Date(h.date).toLocaleDateString('en-IN', { weekday: 'short' });
              return (
                <div key={h.date} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[13px]">
                  <span className="font-semibold text-slate-700">{fmtDate(h.date)} ({dayName})</span>
                  <span className="font-semibold text-slate-800">{h.name}</span>
                  <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Holiday</span>
                </div>
              );
            })}
          </div>
        </CardShell>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Raise HR Request */}
        <CardShell icon={MessageCircle} title="Raise HR Request">
          <form
            className="mt-3 flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setMyTickets((prev) => [{ id: `HRQ-${prev.length + 1}`, ...ticketForm, status: 'Open' }, ...prev]);
              setTicketForm({ category: ticketForm.category, subject: '', detail: '' });
            }}
          >
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Category</Label>
              <Select value={ticketForm.category} onValueChange={(v) => setTicketForm({ ...ticketForm, category: v })}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {HELPDESK_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Subject</Label>
              <Input value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} className="h-9 text-sm" />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Details</Label>
              <Input value={ticketForm.detail} onChange={(e) => setTicketForm({ ...ticketForm, detail: e.target.value })} className="h-9 text-sm" />
            </div>
            <Button type="submit" className="self-start font-semibold">Submit Request</Button>
          </form>
          {myTickets.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              {myTickets.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[13px]">
                  <span className="bg-surface text-muted rounded px-1.5 py-0.5 text-[11px] font-semibold">{t.category}</span>
                  <span className="min-w-0 flex-1 truncate text-slate-700">{t.subject}</span>
                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-600">{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </CardShell>

        {/* Announcements */}
        <CardShell icon={ClipboardList} title="Announcements">
          <div className="mt-3 flex flex-col gap-3">
            {ANNOUNCEMENTS.map((a) => (
              <div key={a.id} className={cn('rounded-lg border p-3', a.pinned ? 'border-amber-200 bg-amber-50/60' : 'border-line bg-card')}>
                <div className="flex flex-wrap items-center gap-2 text-[13.5px] font-bold text-slate-800">
                  {a.pinned && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 uppercase">Pinned</span>}
                  {a.title}
                </div>
                <p className="text-muted mt-1 text-[13px]">{a.body}</p>
                <small className="text-muted mt-1.5 block text-[11px]">{a.author} · {a.date}</small>
              </div>
            ))}
          </div>
        </CardShell>
      </div>

      <ApplyLeaveModal casualBal={facts.casualLeft} sickBal={facts.sickLeft} open={leaveModalOpen} onClose={() => setLeaveModalOpen(false)} />

      {payslipOpen && (
        <PayslipOverlay
          row={{
            name: emp.employeeName,
            employeeId: emp.employeeId,
            role: emp.designation,
            department: emp.department,
            cycleWindowLabel: facts.cycleWindowLabel,
            baseSalary: facts.payslipNet ?? emp.baseSalary,
            payslipWorkingDays: 30,
            payslipDaysPresent: 26,
            absentDays: facts.lopUsed,
            lopDeduction: 0,
            customIncentive: 0,
          }}
          onClose={() => setPayslipOpen(false)}
        />
      )}
    </>
  );
}

/* ═══════════════════════ Tab 2 — My Expense Claims (employee view) ═══════════════════════ */

function MyExpensesTab({ emp }) {
  const mine = expenses.filter((e) => e.employeeId === emp.employeeId);
  const [tab, setTab] = React.useState('all');
  const [submitOpen, setSubmitOpen] = React.useState(false);
  const pending = mine.filter((e) => e.status.startsWith('Pending'));
  const reimbursed = mine.filter((e) => e.status === 'Reimbursed');
  const rows = tab === 'pending' ? pending : tab === 'reimbursed' ? reimbursed : mine;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Total Expense Claims" value={inr(mine.reduce((s, e) => s + e.amount, 0))} sub={`${mine.length} claims submitted`} />
        <Kpi label="Pending Approval (Tier 1 & 2)" value={inr(pending.reduce((s, e) => s + e.amount, 0))} sub={`${pending.length} awaiting signoff`} tone="text-amber-600" />
        <Kpi label="Total Reimbursed" value={inr(reimbursed.reduce((s, e) => s + e.amount, 0))} sub="Settled payouts" tone="text-emerald-600" />
      </div>

      <div className="bg-card rounded-xl border border-line">
        {/* Real DataTable toolbar: search left + "<n> records" count chip right */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-3">
          <div className="relative min-w-60 flex-1">
            <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
            <input placeholder="Search expense title, merchant, claimant..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{rows.length} records</span>
            {[['all', `All Claims (${mine.length})`], ['pending', `Pending (${pending.length})`], ['reimbursed', `Reimbursed (${reimbursed.length})`]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-xs font-semibold',
                  tab === key ? 'border-primary bg-primary text-white' : 'border-line text-muted bg-white hover:bg-surface',
                )}
              >
                {label}
              </button>
            ))}
            <Button size="sm" className="font-bold" onClick={() => setSubmitOpen(true)}>
              <Plus className="size-3.5" /> Submit Expense Claim
            </Button>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-surface">
              <TableHead>Expense & Merchant</TableHead><TableHead>Claimant</TableHead>
              <TableHead className="text-right">Amount</TableHead><TableHead>Date Incurred</TableHead>
              <TableHead>Approval Stage</TableHead><TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const badge = STAGE_BADGES[r.status] || STAGE_BADGES.Draft;
              return (
                <TableRow key={r.id}>
                  <TableCell>
                    <strong className="text-[13px] text-slate-900">{r.title}</strong>
                    <div className="text-muted text-[11px]">{r.merchant} • {r.category}</div>
                  </TableCell>
                  <TableCell>
                    <span className="text-[12px] font-semibold text-slate-800">{r.employeeName}</span>
                    <div className="text-muted text-[10px]">{r.employeeId} • {r.department}</div>
                  </TableCell>
                  <TableCell className="text-right font-bold">{inr(r.amount)}</TableCell>
                  <TableCell className="text-slate-600">{fmtDate(r.incurredDate)}</TableCell>
                  <TableCell><span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', badge.cls)}>{badge.label}</span></TableCell>
                  <TableCell className="text-right text-[11px] text-slate-400 italic">Your Claim (In Review)</TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-muted py-8 text-center text-[13px]">No expense claims found matching this view.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <SubmitClaimModal emp={emp} open={submitOpen} onClose={() => setSubmitOpen(false)} />
    </>
  );
}

/** Real Submit New Expense Claim modal (employee: claimant locked to self). */
function SubmitClaimModal({ emp, open, onClose }) {
  const cats = ['Travel & Fuel', 'Training Supplies', 'Office & Stationery', 'Software & Subscriptions', 'Events & Student Activities', 'Other'];
  const [form, setForm] = React.useState({ title: '', category: cats[0], amount: '', incurredDate: '', merchant: '', description: '' });
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={onClose}>
      <div className="bg-card flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-line shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Banknote className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Submit New Expense Claim</h3>
            <p className="text-xs text-white/75">Attach receipts and submit for two-tier approval.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-white/70 transition-colors hover:text-white"><X className="size-4.5" /></button>
        </div>
        <form className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6" onSubmit={(e) => { e.preventDefault(); onClose(); }}>
          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-slate-700">Employee Claimant</Label>
            <div className="bg-surface text-ink rounded-md border border-line px-2.5 py-2 text-xs font-semibold">
              {emp.employeeName} ({emp.employeeId})
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-slate-700">Expense Title *</Label>
            <Input required placeholder="e.g. Travel reimbursement for student counseling drive" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="h-9 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Category *</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Amount (₹) *</Label>
              <Input required type="number" min="1" placeholder="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="h-9 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Date Incurred *</Label>
              <Input required type="date" value={form.incurredDate} onChange={(e) => setForm({ ...form, incurredDate: e.target.value })} className="h-9 text-sm" />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Merchant / Vendor</Label>
              <Input placeholder="e.g. Uber India" value={form.merchant} onChange={(e) => setForm({ ...form, merchant: e.target.value })} className="h-9 text-sm" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-slate-700">Description / Justification</Label>
            <Textarea rows={2} placeholder="Additional context or purpose for this institute expense..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="text-sm" />
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-slate-700">Receipt / Bill (image or PDF, max 5MB)</Label>
            <Input type="file" accept="image/*,application/pdf" className="text-xs" />
          </div>
          <div className="flex justify-end gap-2.5 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="font-bold">Submit Claim</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ═══════════════════════ Tab 3 — My Goals & Appraisals (employee view) ═══════════════════════ */

function MyPerformanceTab({ emp }) {
  const myGoals = performanceGoals.filter((g) => g.employeeId === emp.employeeId);
  const myAppraisals = appraisals.filter((a) => a.employeeId === emp.employeeId);
  const [tab, setTab] = React.useState('goals');

  /* Real PerformanceModule palettes: status chips + progress-bar thresholds */
  const statusCls = (s) => (s === 'Completed' ? 'bg-emerald-50 text-emerald-600' : s === 'Ahead' ? 'bg-blue-50 text-blue-600' : s === 'On Track' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600');
  const barCls = (v) => (v >= 100 ? 'bg-[#16a34a]' : v >= 70 ? 'bg-primary' : v >= 40 ? 'bg-amber-500' : 'bg-red-500');
  const KpiBar = ({ label, value, target, unit = '%' }) => (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
        <span>{label}</span>
        <span className="font-extrabold text-slate-900">{value}{unit} <span className="text-muted font-medium">/ target {target}{unit}</span></span>
      </div>
      <Progress value={Math.min(100, Math.round((value / target) * 100))} className="mt-1.5 h-1.5" />
    </div>
  );

  return (
    <>
      {/* Tab switcher — employee view: real role gating hides all write buttons */}
      <div className="bg-card flex flex-wrap items-center gap-2 rounded-xl border border-line p-2">
        {[['goals', `Goals & OKRs (${myGoals.length})`], ['kpis', 'Departmental KPIs'], ['appraisals', `Appraisal Cycles (${myAppraisals.length})`]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors',
              tab === key ? 'bg-primary text-white' : 'text-muted hover:bg-surface hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'goals' && (
        <div className="bg-card overflow-hidden rounded-xl border border-line">
          {/* Real DataTable toolbar: search left + "<n> records" count chip right */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-3">
            <div className="relative min-w-60 flex-1">
              <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
              <input placeholder="Search performance goals or staff..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{myGoals.length} records</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-surface">
                <TableHead>Goal & Target Metric</TableHead><TableHead>Assignee</TableHead><TableHead>Progress</TableHead><TableHead>Status</TableHead><TableHead>Target Date</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myGoals.map((g) => (
                <TableRow key={g.id}>
                  <TableCell>
                    <strong className="text-[13px] text-slate-900">{g.title}</strong>
                    <div className="text-muted text-[11px]">Target: <strong className="text-slate-700">{g.targetMetric}</strong> • Category: {g.category}</div>
                  </TableCell>
                  <TableCell>
                    <span className="text-[12px] font-semibold text-slate-800">{g.employeeName}</span>
                    <div className="text-muted text-[10px]">{g.employeeId}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex w-28 items-center justify-between gap-3 text-[11px] font-bold">
                      <span>{g.progress}%</span>
                      <span className="text-muted font-medium">Weight: {g.weight}%</span>
                    </div>
                    <div className="bg-line mt-1 h-1.5 w-28 overflow-hidden rounded-full">
                      <div className={cn('h-full rounded-full', barCls(g.progress))} style={{ width: `${Math.min(100, g.progress)}%` }} />
                    </div>
                  </TableCell>
                  <TableCell><span className={cn('rounded-md px-2 py-0.5 text-[11px] font-bold', statusCls(g.status))}>{g.status}</span></TableCell>
                  <TableCell className="text-slate-600">{fmtDate(g.dueDate)}</TableCell>
                  {/* Employee view: the real module renders no action button here */}
                  <TableCell className="text-right" />
                </TableRow>
              ))}
              {myGoals.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-muted py-8 text-center text-[13px]">No active performance goals found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === 'kpis' && (
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { title: 'Academic Faculty', sub: 'Punctuality this month', iconBg: 'bg-blue-100', iconClr: 'text-primary', icon: BookOpen, label: 'On-time check-in rate', value: 92, target: 95 },
            { title: 'Admissions & Counseling', sub: 'Enrollments this month (live from AIMS)', iconBg: 'bg-emerald-100', iconClr: 'text-emerald-600', icon: Users, label: 'Students enrolled', value: 18, target: 40, unit: ' students' },
            { title: 'Campus Operations', sub: 'Asset condition', iconBg: 'bg-violet-100', iconClr: 'text-violet-600', icon: Building2, label: 'Assets in working order', value: 96, target: 95 },
          ].map((k) => (
            <div key={k.title} className="bg-card rounded-xl border border-line p-5">
              <div className="flex items-center gap-2.5">
                <div className={cn('flex size-8 items-center justify-center rounded-md', k.iconBg, k.iconClr)}>
                  <k.icon className="size-4" />
                </div>
                <div>
                  <h4 className="text-ink text-[14px] font-bold">{k.title}</h4>
                  <span className="text-muted text-[11px]">{k.sub}</span>
                </div>
              </div>
              <div className="mt-4">
                <KpiBar label={k.label} value={k.value} target={k.target} unit={k.unit} />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'appraisals' && (
        <div className="bg-card overflow-hidden rounded-xl border border-line">
          {/* Real DataTable toolbar: search left + "<n> records" count chip right */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-3">
            <div className="relative min-w-60 flex-1">
              <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
              <input placeholder="Search appraisal records, employees, recommendations..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{myAppraisals.length} records</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-surface">
                <TableHead>Employee & Role</TableHead><TableHead>Review Cycle</TableHead><TableHead>Performance Score</TableHead><TableHead>Recommendation</TableHead><TableHead>Reviewer Feedback</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myAppraisals.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <strong className="text-[13px] text-slate-900">{a.employeeName}</strong>
                    <div className="text-muted text-[11px]">{a.designation || 'Faculty'} • {a.employeeId}</div>
                  </TableCell>
                  <TableCell className="text-[12px] font-semibold text-slate-700">{a.cycle}</TableCell>
                  <TableCell>
                    <div className="text-[14px] font-extrabold text-primary">{Math.round(a.rating * 20)} / 100</div>
                    <div className="text-muted text-[10px]">Self: — • Mgr: {a.rating}★</div>
                  </TableCell>
                  <TableCell>
                    <span className="rounded-md bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-600">
                      {a.status === 'Approved' ? 'Salary Increment & Merit Bonus' : 'Retain Current Compensation'}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted max-w-64 truncate text-[11px]">Reviewed by {a.reviewedBy}</TableCell>
                </TableRow>
              ))}
              {myAppraisals.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-muted py-8 text-center text-[13px]">No records found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

/* ═══════════════════════ Tab 4 — Institute Directory ═══════════════════════ */

function DirectoryTab() {
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState('All');
  const departments = ['All', ...new Set(employees.map((e) => e.department).filter(Boolean))];
  const rows = employees.filter((e) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || e.employeeName.toLowerCase().includes(q) || (e.department || '').toLowerCase().includes(q);
    const matchD = filter === 'All' || e.department === filter;
    return matchQ && matchD;
  });

  return (
    <>
      <Input
        placeholder="Search employees by name or department..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-10 max-w-xl text-sm"
      />
      <div className="flex flex-wrap gap-2">
        {departments.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setFilter(d)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-semibold',
              filter === d ? 'border-primary bg-primary text-white' : 'border-line text-muted bg-white hover:bg-surface',
            )}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((e) => (
          <div key={e.employeeId} className="bg-card rounded-xl border border-line p-5">
            <div className="flex items-center gap-3">
              <div className="bg-primary flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">{initialsOf(e.employeeName)}</div>
              <div className="min-w-0">
                <h4 className="text-ink truncate text-sm font-bold">{e.employeeName}</h4>
                <p className="text-muted truncate text-xs">{e.designation}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="bg-surface text-muted rounded border border-line px-1.5 py-0.5 text-[11px]">{e.department}</span>
              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                <span className="size-1.5 rounded-full bg-emerald-500" /> {e.status}
              </span>
            </div>
            <div className="text-muted mt-3 flex flex-col gap-1 text-xs">
              <span className="inline-flex items-center gap-1.5"><Mail className="size-3" /> {e.email}</span>
              <span className="inline-flex items-center gap-1.5"><Phone className="size-3" /> {e.phone}</span>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="bg-card rounded-xl border border-dashed border-line py-10 text-center text-[13px] text-slate-400 sm:col-span-2 lg:col-span-3">
            No employees match "{search || filter}". Try a different search or filter.
          </div>
        )}
      </div>
      <p className="text-muted text-xs">Showing {rows.length} of {employees.length} employees</p>
    </>
  );
}

/* ═══════════════════════ Tab 5 — Team & Attendance (manager view) ═══════════════════════ */

function TeamTab({ emp }) {
  const team = employees.filter((e) => e.employeeId !== emp.employeeId);
  const todayRows = [
    { id: 't1', employeeId: 'AMB-001', name: 'Habiba', status: 'Present', flag: '—' },
    { id: 't2', employeeId: 'AMB-003', name: 'Safa Mahveen', status: 'Late', flag: 'Late arrival' },
    { id: 't3', employeeId: 'AMB-004', name: 'SYID', status: 'Present', flag: 'Missing punch-out' },
    { id: 't4', employeeId: 'AMB-005', name: 'Sabita', status: 'Present', flag: '—' },
  ];
  const presentCount = todayRows.filter((r) => r.status !== 'Absent').length;
  const teamLeave = [
    { id: 'LV-01', name: 'AL Hannan…', },
  ];
  const pendingLeaveCount = 1;
  const [reviewed, setReviewed] = React.useState({});
  const [podId, setPodId] = React.useState(emp.employeeId);
  const [assignModal, setAssignModal] = React.useState(null); // null | { employeeId }
  const DEPARTMENTS = ['Academic Faculty & Counseling', 'Student Counseling & Admissions', 'Academic Faculty', 'Overseas & PTE Faculty', 'Campus Operations', 'Executive Leadership'];
  const actions = [
    { label: 'Approve Leave', icon: Calendar, hint: `${pendingLeaveCount} pending` },
    { label: 'Review Attendance', icon: Fingerprint, hint: '2 to review' },
    { label: 'Approve Requests', icon: ClipboardList, hint: '1 in queue' },
    { label: 'Set Goals', icon: TrendingUp, hint: '4 active' },
  ];

  return (
    <>
      {/* Manager switcher header + real "Inspect Manager Pod:" admin dropdown */}
      <div className="bg-card flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line p-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary flex size-10 items-center justify-center rounded-full text-sm font-bold text-white">{initialsOf(emp.employeeName)}</div>
          <div>
            <h4 className="text-ink text-[15px] font-bold">{emp.employeeName} — Manager / Lead</h4>
            <span className="text-muted text-xs"><code>{emp.employeeId}</code> • {emp.designation} • {emp.department}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="text-[12px] font-semibold text-slate-500">Inspect Manager Pod:</label>
          <Select value={podId} onValueChange={setPodId}>
            <SelectTrigger className="h-9 w-auto min-w-56 text-[13px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {employees.map((e) => (
                <SelectItem key={e.employeeId} value={e.employeeId}>{e.employeeName} ({e.department || 'Staff'})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Team summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Team Members" value={team.length + 1} sub={`${emp.department} Roster`} />
        <Kpi label="Team Attendance Today" value={`${presentCount}/${team.length + 1}`} sub="Present incl. late punches" />
        <Kpi label="Pending Approvals" value={pendingLeaveCount + 1} sub="Requests + team leave" tone="text-amber-600" />
        <Kpi label="Goals On Track" value="3/4" sub="1 at risk" />
      </div>

      {/* Manager action hub */}
      <CardShell icon={ShieldCheck} title="Manager Actions">
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map(({ icon: Icon, label, hint }) => (
            <button key={label} type="button" className="rounded-lg border border-line p-3 text-left transition-colors hover:border-primary/40 hover:bg-surface">
              <Icon className="text-primary size-4" />
              <div className="text-ink mt-1.5 text-[13px] font-bold">{label}</div>
              <div className="text-muted text-[11px]">{hint}</div>
            </button>
          ))}
        </div>
      </CardShell>

      {/* My Team */}
      <CardShell
        icon={Users}
        title="My Team"
        action={(
          <Button size="sm" className="font-bold" onClick={() => setAssignModal({ employeeId: '' })}>
            <Network className="size-3.5" /> Assign Lead / Department
          </Button>
        )}
      >
        <div className="mt-3 overflow-hidden rounded-lg border border-line">
          <Table>
            <TableHeader>
              <TableRow className="bg-surface">
                <TableHead>Member</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Today</TableHead><TableHead>Leave (YTD)</TableHead><TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((m) => {
                const t = todayRows.find((r) => r.employeeId === m.employeeId);
                return (
                  <TableRow key={m.employeeId}>
                    <TableCell><strong className="text-[13px]">{m.employeeName}</strong> <code className="text-[11px] text-slate-500">{m.employeeId}</code></TableCell>
                    <TableCell className="text-slate-600">{m.designation}</TableCell>
                    <TableCell><Badge variant="secondary" className="bg-emerald-50 text-[11px] font-semibold text-emerald-700">{m.status}</Badge></TableCell>
                    <TableCell className="text-slate-600">{t ? t.status : 'no record'}</TableCell>
                    <TableCell className="text-slate-600">0 days</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-[11.5px] font-semibold text-ink hover:bg-surface"
                        title="Reassign team lead, reporting line, or department"
                        onClick={() => setAssignModal({ employeeId: m.employeeId })}
                      >
                        <Pencil className="size-3" /> Reassign
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardShell>

      {/* Assign Team Lead, Department & Reporting Line modal (real TeamManagement form) */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setAssignModal(null)}>
          <div className="bg-card flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-line shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Network className="size-4.5" /></span>
              <div className="flex-1">
                <h3 className="text-base font-bold">Assign Department &amp; Reporting Line</h3>
                <p className="text-xs text-white/75">Update organizational reporting structure and pod assignment.</p>
              </div>
              <button type="button" onClick={() => setAssignModal(null)} aria-label="Close" className="text-white/70 transition-colors hover:text-white"><X className="size-4.5" /></button>
            </div>
            <form className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-6" onSubmit={(e) => { e.preventDefault(); setAssignModal(null); }}>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Team Member</Label>
                <Select defaultValue={assignModal.employeeId || ''} required>
                  <SelectTrigger className="h-9 text-[13px]">
                    <SelectValue placeholder="Select an employee…" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((e) => <SelectItem key={e.employeeId} value={e.employeeId}>{e.employeeName} ({e.employeeId} • {e.department || 'Staff'})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Assigned Department</Label>
                <Select defaultValue="Academic Faculty & Counseling">
                  <SelectTrigger className="h-9 text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>{DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Reporting Lead / Manager</Label>
                <Select defaultValue="Rashad Ahmed">
                  <SelectTrigger className="h-9 text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Rashad Ahmed">Rashad Ahmed (Institute Director / Owner)</SelectItem>
                    {employees.map((e) => <SelectItem key={e.employeeId} value={e.employeeName}>{e.employeeName} ({e.designation || 'Lead'})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Designation / Job Title</Label>
                <Input placeholder="e.g. Senior Counselor & Faculty Lead" className="h-9 text-[13px]" />
              </div>
              <div className="mt-1.5 flex justify-end gap-2.5">
                <Button type="button" variant="outline" onClick={() => setAssignModal(null)}>Cancel</Button>
                <Button type="submit" className="font-bold">Save Reporting Line</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Team Leave */}
      <CardShell icon={Calendar} title="Team Leave" chip={<Badge variant="secondary" className="bg-amber-100 text-[10px] text-amber-700">1 pending</Badge>}>
        <div className="mt-3 overflow-hidden rounded-lg border border-line">
          <Table>
            <TableHeader>
              <TableRow className="bg-surface">
                <TableHead>Member</TableHead><TableHead>Type</TableHead><TableHead>Dates</TableHead><TableHead>Days</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaveRequests.filter((l) => l.employeeId !== emp.employeeId).map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-semibold">{l.employeeName}</TableCell>
                  <TableCell className="text-slate-600">{l.leaveType}</TableCell>
                  <TableCell className="text-slate-600">{fmtDate(l.fromDate)} → {fmtDate(l.toDate)}</TableCell>
                  <TableCell>{l.days}</TableCell>
                  <TableCell className="text-muted max-w-52 truncate text-xs">{l.reason}</TableCell>
                  <TableCell>
                    <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', l.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>{l.status}</span>
                  </TableCell>
                  <TableCell>
                    {l.status === 'Pending' ? (
                      <div className="flex gap-1.5">
                        <Button size="sm" className="h-7 px-2 text-[11px] font-semibold">Approve</Button>
                        <Button size="sm" variant="outline" className="h-7 px-2 text-[11px] font-semibold">Reject</Button>
                      </div>
                    ) : (
                      <span className="text-muted text-xs">Habiba</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardShell>

      {/* Team Attendance Review */}
      <CardShell icon={Fingerprint} title="Team Attendance Review" chip={<Badge variant="secondary" className="bg-amber-100 text-[10px] text-amber-700">2 to review</Badge>}>
        <p className="text-muted mt-1 text-[13px]">
          Late arrivals, missing punches and pending corrections from the biometric register. Mark each record reviewed after checking.
        </p>
        <div className="mt-3 overflow-hidden rounded-lg border border-line">
          <Table>
            <TableHeader>
              <TableRow className="bg-surface">
                <TableHead>Member</TableHead><TableHead>Date</TableHead><TableHead>In / Out</TableHead><TableHead>Status</TableHead><TableHead>Source</TableHead><TableHead>Flag</TableHead><TableHead>Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {todayRows.map((r) => {
                const emp1 = employees.find((e) => e.employeeId === r.employeeId);
                const isReviewed = reviewed[r.id];
                return (
                  <TableRow key={r.id} className={cn(!isReviewed && r.flag !== '—' && 'bg-amber-50/40')}>
                    <TableCell className="font-semibold">{r.name}</TableCell>
                    <TableCell className="text-slate-600">{fmtDate(new Date().toISOString().slice(0, 10))}</TableCell>
                    <TableCell className="text-slate-600">{r.status === 'Present' ? '08:07 AM / —' : '09:22 AM / —'}</TableCell>
                    <TableCell>
                      <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', r.status === 'Present' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>{r.status}</span>
                    </TableCell>
                    <TableCell className="text-slate-600">Hikvision DS-K1T341AMF</TableCell>
                    <TableCell>{r.flag === '—' ? <span className="text-muted">—</span> : <span className="text-[11px] font-semibold text-amber-600">{r.flag}</span>}</TableCell>
                    <TableCell>
                      {isReviewed ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600"><ShieldCheck className="size-3" /> Reviewed</span>
                      ) : (
                        <Button size="sm" className="h-7 px-2 text-[11px] font-semibold" onClick={() => setReviewed((p) => ({ ...p, [r.id]: true }))}>Mark Reviewed</Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardShell>

      {/* Approve Requests */}
      <CardShell icon={ClipboardList} title="Approve Requests" chip={<Badge variant="secondary" className="text-[10px]">1 in queue</Badge>}>
        <div className="mt-3 flex flex-col gap-2">
          {expenses.filter((e) => e.status === 'Pending_Manager').map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <strong className="text-slate-800">{a.employeeName}</strong>
                  <span className="text-[12px] font-semibold text-primary">Expense Claim ({a.category})</span>
                </div>
                <small className="text-muted text-[11.5px]">{inr(a.amount)} — {a.title} · {fmtDate(a.incurredDate)}</small>
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" className="h-7 px-2.5 text-[11px] font-semibold">Approve</Button>
                <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] font-semibold">Reject</Button>
              </div>
            </div>
          ))}
        </div>
      </CardShell>

      {/* Performance Information */}
      <CardShell icon={TrendingUp} title="Performance Information">
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {employees.map((m) => {
            const owned = performanceGoals.filter((g) => g.employeeId === m.employeeId);
            const avgP = owned.length ? Math.round(owned.reduce((s, g) => s + g.progress, 0) / owned.length) : null;
            return (
              <div key={m.employeeId} className="rounded-lg border border-line p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[13px] text-slate-800">{m.employeeName}</strong>
                  <Badge variant="secondary" className="bg-emerald-50 text-[10px] text-emerald-700">present</Badge>
                </div>
                <div className="text-muted mt-0.5 text-[11.5px]">{m.designation}</div>
                <div className="text-muted mt-2 flex justify-between text-xs"><span>Goals owned</span><span className="font-semibold text-slate-700">{owned.length}{avgP != null ? ` · avg ${avgP}%` : ''}</span></div>
                {avgP != null && <Progress value={avgP} className="mt-1.5 h-1.5" />}
                <div className="text-muted mt-2 flex justify-between text-xs"><span>Approved leave (cycle)</span><span className="font-semibold text-slate-700">0 days</span></div>
              </div>
            );
          })}
        </div>
      </CardShell>

      {/* Team Goals */}
      <CardShell icon={Target} title="Team Goals">
        <div className="mt-3 flex flex-col gap-2.5">
          {performanceGoals.map((g) => (
            <div key={g.id} className="rounded-lg border border-line p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-slate-800">{g.title}</span>
                <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', g.status === 'On Track' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600')}>{g.status}</span>
              </div>
              <Progress value={g.progress} className="mt-2 h-1.5" />
              <small className="text-muted mt-1.5 block text-[11px]">Owner {g.employeeName} · due {fmtDate(g.dueDate)} · {g.progress}%</small>
            </div>
          ))}
        </div>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => e.preventDefault()}>
          <div className="grid flex-1 gap-1.5"><Label className="text-xs font-semibold text-slate-700">New goal title</Label><Input className="h-9 text-sm" /></div>
          <div className="grid gap-1.5"><Label className="text-xs font-semibold text-slate-700">Due date</Label><Input type="date" className="h-9 text-sm" /></div>
          <Button type="submit" size="sm" className="h-9 font-bold">Set Goal</Button>
        </form>
      </CardShell>

      {/* Performance Feedback */}
      <CardShell icon={MessageCircle} title="Performance Feedback">
        <div className="mt-3 flex flex-col gap-2.5">
          <div className="rounded-lg border border-line p-3">
            <div className="text-[13px] font-bold text-slate-800">Safa Mahveen · ★★★★☆</div>
            <p className="text-muted mt-1 text-[13px]">Strong demo session; keep tightening rubric pacing.</p>
            <small className="text-muted mt-1 block text-[11px]">Habiba · 21 Sep 2026</small>
          </div>
        </div>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => e.preventDefault()}>
          <div className="grid flex-1 gap-1.5">
            <Label className="text-xs font-semibold text-slate-700">Team member</Label>
            <Select>
              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select team member…" /></SelectTrigger>
              <SelectContent>{employees.map((m) => <SelectItem key={m.employeeId} value={m.employeeId}>{m.employeeName}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs font-semibold text-slate-700">Rating</Label>
            <Select defaultValue="4">
              <SelectTrigger className="h-9 w-24 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>{[5, 4.5, 4, 3.5, 3, 2.5, 2].map((r) => <SelectItem key={r} value={String(r)}>{r} ★</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid flex-1 gap-1.5"><Label className="text-xs font-semibold text-slate-700">Feedback note</Label><Input className="h-9 text-sm" /></div>
          <Button type="submit" size="sm" className="h-9 font-bold">Give Feedback</Button>
        </form>
      </CardShell>
    </>
  );
}

/* ═══════════════════════ Tab 6 — Expense Approvals (manager view) ═══════════════════════ */

function ExpenseApprovalsTab({ emp }) {
  // Manager scope: own claims + subordinates' claims (AL Hannan manages SYID)
  const scope = expenses.filter((e) => e.employeeId === emp.employeeId || e.employeeId === 'AMB-004' || e.employeeId === 'AMB-001');
  const [tab, setTab] = React.useState('all');
  const [reviewOpen, setReviewOpen] = React.useState(null);
  const [reviewAction, setReviewAction] = React.useState('approve');
  const [comments, setComments] = React.useState('');
  const [submitOpen, setSubmitOpen] = React.useState(false);
  const pending = scope.filter((e) => e.status.startsWith('Pending'));
  const reimbursed = scope.filter((e) => e.status === 'Reimbursed');
  const rows = tab === 'pending' ? pending : tab === 'reimbursed' ? reimbursed : scope;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Total Expense Claims" value={inr(scope.reduce((s, e) => s + e.amount, 0))} sub={`${scope.length} claims in scope`} />
        <Kpi label="Pending Approval (Tier 1 & 2)" value={inr(pending.reduce((s, e) => s + e.amount, 0))} sub={`${pending.length} awaiting signoff`} tone="text-amber-600" />
        <Kpi label="Total Reimbursed" value={inr(reimbursed.reduce((s, e) => s + e.amount, 0))} sub="Settled payouts" tone="text-emerald-600" />
      </div>

      <div className="bg-card rounded-xl border border-line">
        {/* Real DataTable toolbar: search left, then count chip + filter tabs + green submit button */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-3">
          <div className="relative min-w-60 flex-1">
            <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
            <input placeholder="Search expense title, merchant, claimant..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{rows.length} records</span>
            {[['all', `All Claims (${scope.length})`], ['pending', `Pending (${pending.length})`], ['reimbursed', `Reimbursed (${reimbursed.length})`]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-xs font-semibold',
                  tab === key ? 'border-primary bg-primary text-white' : 'border-line text-muted bg-white hover:bg-surface',
                )}
              >
                {label}
              </button>
            ))}
            <Button size="sm" className="font-bold" onClick={() => setSubmitOpen(true)}>
              <Plus className="size-3.5" /> Submit Expense Claim
            </Button>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-surface">
              <TableHead>Expense & Merchant</TableHead><TableHead>Claimant</TableHead>
              <TableHead className="text-right">Amount</TableHead><TableHead>Date Incurred</TableHead>
              <TableHead>Approval Stage</TableHead><TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const badge = STAGE_BADGES[r.status] || STAGE_BADGES.Draft;
              const canTier1 = r.status === 'Pending_Manager';
              const canTier2 = r.status === 'Pending_Finance' || r.status === 'Pending_HR' || r.status === 'Pending_Admin';
              const canReimburse = r.status === 'Approved';
              return (
                <TableRow key={r.id}>
                  <TableCell>
                    <strong className="text-[13px] text-slate-900">{r.title}</strong>
                    <div className="text-muted text-[11px]">{r.merchant} • {r.category}</div>
                  </TableCell>
                  <TableCell>
                    <span className="text-[12px] font-semibold text-slate-800">{r.employeeName}</span>
                    <div className="text-muted text-[10px]">{r.employeeId} • {r.department}</div>
                  </TableCell>
                  <TableCell className="text-right font-bold">{inr(r.amount)}</TableCell>
                  <TableCell className="text-slate-600">{fmtDate(r.incurredDate)}</TableCell>
                  <TableCell><span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', badge.cls)}>{badge.label}</span></TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex justify-end gap-1.5">
                      {canTier1 && <Button size="sm" className="h-7 px-2 text-[11px] font-semibold" onClick={() => { setReviewOpen(r); setReviewAction('approve'); }}>Approve</Button>}
                      {canTier2 && <Button size="sm" className="h-7 bg-emerald-600 px-2 text-[11px] font-semibold text-white hover:bg-emerald-700" onClick={() => { setReviewOpen(r); setReviewAction('approve'); }}>Approve (Final)</Button>}
                      {canReimburse && <Button size="sm" className="h-7 bg-teal-700 px-2 text-[11px] font-semibold text-white hover:bg-teal-800" onClick={() => { setReviewOpen(r); setReviewAction('reimburse'); setComments(`TXN-EXP-${String(Date.now()).slice(-6)}`); }}>Reimburse</Button>}
                      {!canTier1 && !canTier2 && !canReimburse && <span className="text-[11px] text-slate-400 italic">{r.employeeId === emp.employeeId ? 'Your Claim (In Review)' : 'Read-only'}</span>}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Submit claim (manager can file their own claims, as in the real module) */}
      <SubmitClaimModal emp={emp} open={submitOpen} onClose={() => setSubmitOpen(false)} />

      {/* Manager review modal */}
      {reviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setReviewOpen(null)}>
          <div className="bg-card flex w-full max-w-md flex-col overflow-hidden rounded-xl border border-line shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Banknote className="size-4.5" /></span>
              <div className="flex-1">
                <h3 className="text-base font-bold">{reviewAction === 'reimburse' ? 'Reimburse Claim' : 'Review Expense Claim'}</h3>
                <p className="text-xs text-white/75">Manager review — approve or reimburse with notes.</p>
              </div>
              <button type="button" onClick={() => setReviewOpen(null)} aria-label="Close" className="text-white/70 transition-colors hover:text-white"><X className="size-4.5" /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-6">
            <div className="bg-surface rounded-lg border border-line p-3 text-[13px]">
              <div className="font-bold text-slate-800">{reviewOpen.title}</div>
              <div className="text-muted mt-0.5 text-xs">{reviewOpen.employeeName} ({reviewOpen.employeeId}) · {reviewOpen.merchant} · {inr(reviewOpen.amount)}</div>
            </div>
            <div className="mt-4 grid gap-1.5">
              <Label className="text-xs font-semibold text-slate-700">Comments</Label>
              <Textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Review notes (visible in the claim history)..." className="text-sm" />
            </div>
            <div className="mt-4 flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setReviewOpen(null)}>Cancel</Button>
              <Button className="font-bold" onClick={() => setReviewOpen(null)}>{reviewAction === 'reimburse' ? 'Confirm Reimbursement' : 'Confirm Approval'}</Button>
            </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ═══════════════════════ Tab 7 — Team Performance & OKRs (manager view) ═══════════════════════ */

function TeamPerformanceTab({ emp }) {
  const [tab, setTab] = React.useState('goals');
  const myGoals = performanceGoals;
  const [showGoalModal, setShowGoalModal] = React.useState(false);
  const [showAppraisalModal, setShowAppraisalModal] = React.useState(false);
  const [appraisalForm, setAppraisalForm] = React.useState({ employeeId: '', cycle: 'Annual Appraisal 2026', rating: 5, recommendation: 'Increment', feedback: '' });
  const [appraisalErrors, setAppraisalErrors] = React.useState({});

  const submitAppraisal = (e) => {
    e.preventDefault();
    if (!appraisalForm.feedback.trim()) {
      setAppraisalErrors({ feedback: 'Review feedback is required before finalizing.' });
      return;
    }
    setAppraisalErrors({});
    setShowAppraisalModal(false);
  };

  return (
    <>
      {/* Tab bar + action, mirroring the real PerformanceModule toolbar */}
      <div className="bg-card flex flex-wrap items-center gap-2 rounded-xl border border-line p-2">
        {[[ 'goals', `Goals & OKRs (${myGoals.length})` ], ['kpis', 'Departmental KPIs'], ['appraisals', `Appraisal Cycles (${appraisals.length})` ]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors',
              tab === key ? 'bg-primary text-white' : 'text-muted hover:bg-surface hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
        {tab === 'goals' && (
          <Button size="sm" className="ml-auto font-bold" onClick={() => setShowGoalModal(true)}>
            <Plus className="size-3.5" /> Establish New Goal
          </Button>
        )}
        {tab === 'appraisals' && (
          <Button size="sm" className="ml-auto font-bold" onClick={() => { setAppraisalForm({ employeeId: '', cycle: 'Annual Appraisal 2026', rating: 5, recommendation: 'Increment', feedback: '' }); setShowAppraisalModal(true); }}>
            <Star className="size-3.5" /> Conduct Appraisal Review
          </Button>
        )}
      </div>

      {tab === 'goals' && (
        <div className="bg-card overflow-hidden rounded-xl border border-line">
          {/* Real DataTable toolbar: search left + "<n> records" count chip right */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-3">
            <div className="relative min-w-60 flex-1">
              <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
              <input placeholder="Search performance goals or staff..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{myGoals.length} records</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-surface">
                <TableHead>Goal & Target Metric</TableHead><TableHead>Assignee</TableHead><TableHead>Progress</TableHead><TableHead>Status</TableHead><TableHead>Target Date</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myGoals.map((g) => (
                <TableRow key={g.id}>
                  <TableCell>
                    <strong className="text-[13px] text-slate-900">{g.title}</strong>
                    <div className="text-muted text-[11px]">{g.category} · {g.targetMetric} · Weight {g.weight}%</div>
                  </TableCell>
                  <TableCell>
                    <span className="text-[12px] font-semibold text-slate-800">{g.employeeName}</span>
                    <div className="text-muted text-[10px]">{g.employeeId}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={g.progress} className="h-1.5 w-20" />
                      <span className="text-xs font-bold">{g.progress}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', g.status === 'On Track' ? 'bg-emerald-50 text-emerald-600' : g.status === 'At Risk' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600')}>{g.status}</span>
                  </TableCell>
                  <TableCell className="text-slate-600">{fmtDate(g.dueDate)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" className="h-7 px-2 text-[11px] font-semibold">Update %</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === 'kpis' && (
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { title: 'Academic Faculty', metric: 'Punctuality rate vs 95% target', value: '92%', tone: 'text-primary' },
            { title: 'Admissions & Counseling', metric: 'Students enrolled vs target 40 (live from AIMS)', value: '18 / 40', tone: 'text-emerald-600' },
            { title: 'Campus Operations', metric: 'Assets in working condition vs 95%', value: '96%', tone: 'text-amber-600' },
          ].map((k) => (
            <CardShell key={k.title} icon={Target} title={k.title}>
              <div className={cn('mt-3 text-3xl font-extrabold', k.tone)}>{k.value}</div>
              <div className="text-muted mt-1.5 text-xs">{k.metric}</div>
              <Progress value={k.title === 'Admissions & Counseling' ? 45 : k.title === 'Campus Operations' ? 96 : 92} className="mt-3 h-2" />
            </CardShell>
          ))}
        </div>
      )}

      {tab === 'appraisals' && (
        <div className="bg-card overflow-hidden rounded-xl border border-line">
          {/* Real DataTable toolbar: search left + "<n> records" count chip right */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-3">
            <div className="relative min-w-60 flex-1">
              <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
              <input placeholder="Search appraisal records, employees, recommendations..." className="border-line w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{appraisals.length} records</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-surface">
                <TableHead>Employee & Role</TableHead><TableHead>Review Cycle</TableHead><TableHead>Performance Score</TableHead><TableHead>Recommendation</TableHead><TableHead>Reviewer Feedback</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appraisals.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <span className="text-[13px] font-semibold text-slate-800">{a.employeeName}</span>
                    <div className="text-muted text-[10px]">{a.employeeId}</div>
                  </TableCell>
                  <TableCell className="text-slate-600">{a.cycle}</TableCell>
                  <TableCell>
                    <span className="font-bold text-slate-800">{a.rating}/100</span>
                    <div className="text-muted text-[10px]">Self: — • Mgr: {a.rating}★</div>
                  </TableCell>
                  <TableCell>
                    <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', a.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>
                      {a.status === 'Approved' ? 'Salary Increment & Merit Bonus' : 'Retain Current Compensation'}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted text-xs">Reviewed by {a.reviewedBy}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Establish New Goal modal (manager form) */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowGoalModal(false)}>
          <div className="bg-card flex w-full max-w-md flex-col overflow-hidden rounded-xl border border-line shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Target className="size-4.5" /></span>
              <div className="flex-1">
                <h3 className="text-base font-bold">Establish New Performance Goal</h3>
                <p className="text-xs text-white/75">Set a measurable goal with a target metric and weightage.</p>
              </div>
              <button type="button" onClick={() => setShowGoalModal(false)} aria-label="Close" className="text-white/70 transition-colors hover:text-white"><X className="size-4.5" /></button>
            </div>
            <form className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6" onSubmit={(e) => { e.preventDefault(); setShowGoalModal(false); }}>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Assignee</Label>
                <Select defaultValue="AMB-003">
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{employees.map((m) => <SelectItem key={m.employeeId} value={m.employeeId}>{m.employeeName} ({m.employeeId})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Goal Title *</Label>
                <Input required placeholder="e.g. Raise batch avg speaking score to 7.0" className="h-9 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Category</Label>
                  <Select defaultValue="Student Outcomes">
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{['Student Outcomes', 'Admissions', 'Academics', 'Operations'].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Target Metric *</Label>
                  <Input required placeholder="e.g. Avg band ≥ 7.0" className="h-9 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Weightage (%)</Label>
                  <Input type="number" min="0" max="100" defaultValue={30} className="h-9 text-sm" />
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Target Due Date</Label>
                  <Input type="date" className="h-9 text-sm" />
                </div>
              </div>
              <div className="mt-1 flex justify-end gap-2.5">
                <Button type="button" variant="outline" onClick={() => setShowGoalModal(false)}>Cancel</Button>
                <Button type="submit" className="font-bold">Create Goal</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Conduct Appraisal modal (real PerformanceModule fields) */}
      {showAppraisalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowAppraisalModal(false)}>
          <div className="bg-card flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-line shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Star className="size-4.5" /></span>
              <div className="flex-1">
                <h3 className="text-base font-bold">Conduct Performance Appraisal Review</h3>
                <p className="text-xs text-white/75">Cycle review — rating, outcome recommendation and manager notes.</p>
              </div>
              <button type="button" onClick={() => setShowAppraisalModal(false)} aria-label="Close" className="text-white/70 transition-colors hover:text-white"><X className="size-4.5" /></button>
            </div>
            <form className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6" onSubmit={submitAppraisal}>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Employee under Review</Label>
                <Select
                  value={appraisalForm.employeeId}
                  onValueChange={(v) => setAppraisalForm((f) => ({ ...f, employeeId: v }))}
                >
                  <SelectTrigger className="h-9 text-[13px]"><SelectValue placeholder="Select an employee…" /></SelectTrigger>
                  <SelectContent>
                    {employees.map((m) => (
                      <SelectItem key={m.employeeId} value={m.employeeId}>{m.employeeName} ({m.employeeId}) — {m.designation || m.department}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid min-w-0 gap-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Appraisal Cycle</Label>
                  <Select value={appraisalForm.cycle} onValueChange={(v) => setAppraisalForm((f) => ({ ...f, cycle: v }))}>
                    <SelectTrigger className="h-9 min-w-0 text-[13px] [&>span]:truncate"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['Annual Appraisal 2026', 'Mid-Year Review Q2 2026', 'Probation Confirmation Review'].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid min-w-0 gap-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Manager Rating (1-5★)</Label>
                  <Select value={String(appraisalForm.rating)} onValueChange={(v) => setAppraisalForm((f) => ({ ...f, rating: Number(v) }))}>
                    <SelectTrigger className="h-9 min-w-0 text-[13px] [&>span]:truncate"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[
                        [5, '5★ — Outstanding / Exceeds Expectations'],
                        [4, '4★ — Consistently Meets & Exceeds'],
                        [3, '3★ — Meets Job Expectations'],
                        [2, '2★ — Needs Improvement'],
                        [1, '1★ — Unsatisfactory'],
                      ].map(([v, label]) => <SelectItem key={v} value={String(v)}>{label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Outcome Recommendation</Label>
                <Select value={appraisalForm.recommendation} onValueChange={(v) => setAppraisalForm((f) => ({ ...f, recommendation: v }))}>
                  <SelectTrigger className="h-9 text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[
                      ['Increment', 'Salary Increment & Merit Bonus'],
                      ['Promotion', 'Designation Promotion & Increment'],
                      ['Confirmation', 'Probation Confirmation'],
                      ['Retain Current', 'Retain Current Compensation'],
                      ['Training Required', 'Performance Improvement Plan (PIP)'],
                    ].map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label className="text-xs font-semibold text-slate-700">Review Feedback & Strengths *</Label>
                <Textarea
                  rows={3}
                  placeholder="Detailed appraisal notes on contributions, teaching excellence, and goals for next cycle..."
                  value={appraisalForm.feedback}
                  onChange={(e) => setAppraisalForm((f) => ({ ...f, feedback: e.target.value }))}
                  className={cn('text-sm', appraisalErrors.feedback && 'border-red-500 border-[1.5px]')}
                />
                {appraisalErrors.feedback && <div className="text-[11px] text-red-600">{appraisalErrors.feedback}</div>}
              </div>
              <div className="mt-1 flex justify-end gap-2.5">
                <Button type="button" variant="outline" onClick={() => setShowAppraisalModal(false)}>Cancel</Button>
                <Button type="submit" className="font-bold">Finalize Appraisal</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/* ═══════════════════════ Apply-for-Leave modal (real LeaveApplyModal) ═══════════════════════ */

function ApplyLeaveModal({ casualBal, sickBal, open, onClose }) {
  const [leaveType, setLeaveType] = React.useState('casual');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');
  const [reason, setReason] = React.useState('');

  // Hooks run unconditionally — the closed early-return comes AFTER them,
  // otherwise opening the modal changes the hook count and crashes React.
  const dayList = React.useMemo(() => {
    if (!startDate) return 0;
    if (!endDate || endDate === startDate) return 1;
    const diff = Math.round((new Date(endDate) - new Date(startDate)) / 86400000) + 1;
    return diff > 0 ? diff : 0;
  }, [startDate, endDate]);

  const sandwich = sandwichDays(startDate, endDate || startDate);
  const totalDeduction = dayList + sandwich;
  const remainingBal = leaveType === 'casual' ? casualBal : sickBal;
  const exceedsBalance = totalDeduction > remainingBal;
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-[3px]" onClick={onClose}>
      <div className="bg-card w-full max-w-md overflow-hidden rounded-xl border border-line shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* DS gradient band (primary → primary-dark), mirroring the sidebar brand */}
        <div className="ds-gradient flex items-center justify-between px-5 py-4 text-white">
          <div>
            <h3 className="m-0 flex items-center gap-2 text-base font-bold"><CalendarDays className="size-4" /> Apply for Faculty Leave</h3>
            <small className="text-white/70">Remaining: {casualBal} Casual | {sickBal} Sick</small>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer border-none bg-transparent text-white/60 transition-colors hover:text-white" aria-label="Close"><X className="size-4" /></button>
        </div>

        <form className="p-5" onSubmit={(e) => { e.preventDefault(); onClose(); }}>
          <Label className="text-xs font-semibold text-slate-700">Leave Category</Label>
          <div className="mt-1.5 mb-4 flex gap-2.5">
            {[{ key: 'casual', label: 'Casual Leave', bal: casualBal }, { key: 'sick', label: 'Sick Leave', bal: sickBal }].map(({ key, label, bal }) => (
              <button
                key={key}
                type="button"
                onClick={() => setLeaveType(key)}
                className={cn(
                  'flex-1 rounded-md px-2 py-2 text-xs font-semibold transition-colors',
                  leaveType === key ? 'border-[1.5px] border-primary bg-primary/5 text-primary' : 'border-line bg-surface border text-muted hover:text-ink',
                )}
              >
                {label} ({bal} left)
              </button>
            ))}
          </div>

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1 block text-xs font-semibold text-slate-700">Start Date</Label>
              <Input type="date" required value={startDate} onChange={(e) => { setStartDate(e.target.value); if (!endDate) setEndDate(e.target.value); }} className="h-9 text-[13px]" />
            </div>
            <div>
              <Label className="mb-1 block text-xs font-semibold text-slate-700">End Date</Label>
              <Input type="date" required min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 text-[13px]" />
            </div>
          </div>

          {sandwich > 0 && (
            <div className="mb-4 rounded-lg border-[1.5px] border-amber-500 bg-amber-50 p-3 text-xs text-amber-800">
              <strong className="mb-1 block">Notice: Weekend Sandwich Rule Applied</strong>
              Because your leave request spans Friday and Monday, Saturday (working day) and Sunday (off day) are counted as leave days under institute policy.
              <div className="mt-1.5 font-bold">Total Deduction: {totalDeduction} Days ({dayList} applied + {sandwich} sandwich days)</div>
            </div>
          )}

          {exceedsBalance && (
            <div className="mb-4 rounded-md border border-red-400 bg-red-50 p-2.5 text-[11.5px] text-red-800">
              Notice: Leaves requested ({totalDeduction} days) exceed your remaining {leaveType} balance ({remainingBal} days).
              Excess days will be deducted as <strong>Loss of Pay (LOP)</strong> in the next payroll run.
            </div>
          )}

          <Label className="text-xs font-semibold text-slate-700">Reason for Leave</Label>
          <Textarea required rows={3} placeholder="e.g., Medical appointment, family event..." value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1.5 mb-5 text-[13px]" />

          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={dayList === 0} className="font-bold">
              Submit Application ({totalDeduction || 1} Days)
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ═══════════════════════ Root — Faculty Portal shell ═══════════════════════ */

export function EssPortalTemplate() {
  const [tab, setTab] = React.useState('ess');
  const [hovered, setHovered] = React.useState(false);
  const expanded = hovered;
  const [selectedEmpId, setSelectedEmpId] = React.useState('AMB-002');
  const emp = employees.find((e) => e.employeeId === selectedEmpId) || employees[1];
  const facts = ESS_FACTS[emp.employeeId] || DEFAULT_FACTS;
  const balRow = (leaveBalances || []).find((b) => b.employeeId === emp.employeeId);
  const usedOf = (id) => balRow?.balances?.[id]?.used ?? 0;
  const initials = initialsOf(emp.employeeName);
  const navigateToAdmin = () => window.dispatchEvent(new CustomEvent('template-navigate', { detail: { key: 'dashboard' } }));

  // 8-type balance ledger (LOP = running unpaid counter, never a remaining balance)
  const balanceRows = LEAVE_TYPES.map((t) => {
    if (t.id === 'LOP') return { ...t, used: facts.lopUsed, remaining: null, pendingDays: 0, pct: 0 };
    const used = usedOf(t.id);
    return { ...t, used, remaining: Math.max(0, t.quota - used), pendingDays: 0, pct: Math.min(100, Math.round((used / t.quota) * 100)) };
  });
  const myLeave = (leaveRequests || []).filter((r) => r.employeeId === emp.employeeId);

  const nav = [...WORKSPACE_NAV, ...MANAGER_NAV];
  const currentMeta = nav.find((n) => n.key === tab);

  return (
    <div className="bg-surface flex min-h-dvh">
      {/* ══ Design-system sidebar: 64px → 240px hover, gradient, green active bar ══ */}
      {/* Hover is React state (like SidebarTemplate) so the bottom user card and
          group labels swap cleanly — never half-expanded or wrapping.
          Like the admin portal, the expanded rail PUSHES the content column
          right instead of floating over it — module content is never covered. */}
      <aside
        data-slot="sidebar"
        aria-expanded={expanded}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="ds-gradient group sticky top-0 z-40 hidden h-dvh shrink-0 flex-col overflow-hidden transition-[width] duration-300 ease-[var(--ease-sidebar)] md:flex"
        style={{ width: expanded ? DS.sidebar.expanded : DS.sidebar.collapsed }}
      >
        <div className="flex h-[72px] shrink-0 items-center px-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-white/15 text-[10px] font-bold text-white">A</span>
          {expanded && <span className="ml-3 truncate text-[13px] font-semibold whitespace-nowrap text-white">Faculty Portal</span>}
        </div>

        <nav className="ds-sidebar-scroll flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
          <div className="mb-1.5 px-3">
            {expanded ? (
              <p className="text-[10px] font-semibold tracking-[0.14em] whitespace-nowrap text-white/45 uppercase">My Workspace</p>
            ) : (
              <div aria-hidden="true" className="bg-white/15 h-px w-6" />
            )}
          </div>
          {WORKSPACE_NAV.map(({ key, icon: Icon, label }) => {
            const isActive = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={isActive ? 'page' : undefined}
                title={label}
                className={cn(
                  'relative mb-1 flex h-10 w-full items-center rounded-lg border-l-4 px-2 text-[13px] font-medium transition-colors duration-200',
                  isActive ? 'border-accent bg-white text-primary shadow-sm' : 'border-transparent text-white/85 hover:bg-white/10 hover:text-white',
                )}
              >
                <span className="flex w-5 shrink-0 items-center justify-center"><Icon className="size-5" /></span>
                {expanded && <span className="ml-2 whitespace-nowrap">{label}</span>}
              </button>
            );
          })}

          <div className="mt-4 mb-1.5 px-3">
            {expanded ? (
              <p className="text-[10px] font-semibold tracking-[0.14em] whitespace-nowrap text-white/45 uppercase">Manager & Team Controls</p>
            ) : (
              <div aria-hidden="true" className="bg-white/15 h-px w-6" />
            )}
          </div>
          {MANAGER_NAV.map(({ key, icon: Icon, label }) => {
            const isActive = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={isActive ? 'page' : undefined}
                title={label}
                className={cn(
                  'relative mb-1 flex h-10 w-full items-center rounded-lg border-l-4 px-2 text-[13px] font-medium transition-colors duration-200',
                  isActive ? 'border-accent bg-white text-primary shadow-sm' : 'border-transparent text-white/85 hover:bg-white/10 hover:text-white',
                )}
              >
                <span className="flex w-5 shrink-0 items-center justify-center"><Icon className="size-5" /></span>
                {expanded && <span className="ml-2 whitespace-nowrap">{label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 px-3 pb-4 pt-2">
          {expanded ? (
            <div className="rounded-lg bg-white/10 p-3">
              <p className="truncate text-xs font-medium whitespace-nowrap text-white">{emp.employeeName}</p>
              <p className="mt-0.5 truncate text-[11px] whitespace-nowrap text-white/60">{emp.employeeId} • Manager / Lead</p>
            </div>
          ) : (
            <div aria-hidden="true" className="bg-white/15 mx-1 h-px w-6" />
          )}
        </div>
      </aside>

      {/* ══ Main column: 72px header chrome + tab content ══ */}
      {/* Same shell as MainLayoutTemplate: containerType feeds the header's
          full-bleed math (100cqw), px-4/md:px-8 + centered max-w-7xl keep the
          card frames (and the header title) inset from the sidebar exactly like
          the admin portal — instead of hugging the sidebar edge. */}
      <main style={{ containerType: 'inline-size' }} className="flex min-w-0 flex-1 flex-col px-4 pb-10 md:px-8">
        <div className="mx-auto w-full max-w-7xl">
        <HeaderTemplate
          title={currentMeta?.title || 'Employee Self-Service (ESS)'}
          description="Ambrits IELTS & PTE Training Institute • Personal Faculty Portal"
          showGlobalActions={false}
          actions={
            <>
              {/* min-w-0 lets the persona select yield width — with an ellipsis —
                  when the sidebar squeeze hits, so the title block never gets starved. */}
              <div className="flex min-w-0 items-center gap-2 text-xs">
                <span className="text-muted hidden whitespace-nowrap font-semibold sm:inline">Viewing Persona:</span>
                <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                  {/* Full "Name (ID) — Department" shows at idle (auto width, no
                      clipping — like the real portal's native select); when the
                      hover-expanded sidebar pushes the column narrower, the trigger
                      yields width and the text ellipsizes (shrink chain: wrapper
                      min-w-0 → trigger min-w-0/overflow-hidden → [&>span] truncate).
                      Full text stays readable in the dropdown options. */}
                  <SelectTrigger className="h-8 w-auto min-w-0 overflow-hidden text-xs font-semibold whitespace-nowrap text-slate-900 [&>span]:min-w-0 [&>span]:truncate">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((e) => (
                      <SelectItem key={e.employeeId} value={e.employeeId}>
                        {e.employeeName} ({e.employeeId}) — {e.department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* DS primary button (was the real portal's #0f172a slate chrome) */}
              <button
                type="button"
                onClick={navigateToAdmin}
                className="bg-primary inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap text-white hover:bg-primary-dark"
              >
                <ShieldCheck className="size-3.5" /> Switch to Admin Portal
              </button>
              <button
                type="button"
                onClick={navigateToAdmin}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold whitespace-nowrap text-[#334155] hover:bg-slate-50"
              >
                <ArrowLeft className="size-3.5" /> Back to App
              </button>
            </>
          }
        />

        {/* Persona strip (admin viewing as) — the real portal renders this
            EmployeeSelfService admin-switcher ONLY on the ESS dashboard tab;
            every other tab shows just its own content. */}
        {tab === 'ess' && (
          <div className="mt-4">
            <div className="bg-card flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-2.5">
              <div className="flex items-center gap-2 text-[13px] text-slate-600">
                <User className="text-muted size-4" />
                <span>Viewing Employee Self-Service as: <strong className="font-semibold text-slate-800">{emp.employeeName}</strong> (<code className="text-xs">{emp.employeeId}</code>)</span>
              </div>
              <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                <SelectTrigger className="h-9 w-auto min-w-56 max-w-80 text-xs font-semibold text-slate-900"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.employeeId} value={e.employeeId}>{e.employeeName} ({e.employeeId})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-4 pt-4">
          {tab === 'ess' && <EssDashboardTab key={emp.employeeId} emp={emp} facts={facts} balanceRows={balanceRows} myLeave={myLeave} />}
          {tab === 'my_expenses' && <MyExpensesTab key={emp.employeeId} emp={emp} />}
          {tab === 'my_performance' && <MyPerformanceTab key={emp.employeeId} emp={emp} />}
          {tab === 'directory' && <DirectoryTab />}
          {tab === 'team' && <TeamTab key={emp.employeeId} emp={emp} />}
          {tab === 'team_expenses' && <ExpenseApprovalsTab key={emp.employeeId} emp={emp} />}
          {tab === 'team_performance' && <TeamPerformanceTab />}
          </div>
        </div>
      </main>
    </div>
  );
}
