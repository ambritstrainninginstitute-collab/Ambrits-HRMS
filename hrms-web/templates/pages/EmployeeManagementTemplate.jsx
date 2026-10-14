import * as React from 'react';
import { Download, Pencil, Phone, Plus, Search, UserPlus, X, Zap } from 'lucide-react';
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { EmployeeAttendanceModalTemplate } from './EmployeeAttendanceModalTemplate';
import { EmployeeProfileModal } from './EmployeeProfileModalTemplate';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { employees } from '../data/hrmsFixtures';

/**
 * EmployeeManagementTemplate — content mirror of the REAL 'Central Employee
 * Database & Lifecycle' screen (web/src/modules/hrms/components/employee/
 * EmployeeDatabase.jsx): lifecycle summary chips → filter button row with
 * stage counts → roster DataTable with exact columns (Employee, Designation,
 * Department, Contact, Joined, Base Salary, Status, Action) → Add modal.
 * Uses the seeded roster (Counseling/Trainer/Overseas/Housekeeping). UI only.
 */

const SEED_ROSTER = [
  { employeeId: 'AMB-001', name: 'Habiba', designation: 'Counselor', department: 'Counseling', email: 'habiba@ambrits.test', phone: '9391993919', joiningDate: '2024-01-01', baseSalary: 18000, status: 'Active' },
  { employeeId: 'AMB-002', name: 'AL Hannan', designation: 'Counselor', department: 'Counseling', email: 'alhannan@ambrits.test', phone: '9391993920', joiningDate: '2024-01-01', baseSalary: 20000, status: 'Active' },
  { employeeId: 'AMB-003', name: 'Safa Mahveen', designation: 'Trainer', department: 'Trainer', email: 'safa@ambrits.test', phone: '—', joiningDate: '2024-01-01', baseSalary: 25000, status: 'Active' },
  { employeeId: 'AMB-004', name: 'SYID', designation: 'Overseas Specialist', department: 'Overseas', email: 'syid@ambrits.test', phone: '—', joiningDate: '2023-06-01', baseSalary: 30000, status: 'Active' },
  { employeeId: 'AMB-005', name: 'Sabita', designation: 'Maid', department: 'Housekeeping', email: 'sabita@ambrits.test', phone: '9391993922', joiningDate: '2024-01-01', baseSalary: 9000, status: 'Active' },
];

const STAGES = ['Active', 'Probation', 'Confirmed', 'Notice Period', 'Relieved'];
const counts = { total: SEED_ROSTER.length };
STAGES.forEach((s) => { counts[s] = SEED_ROSTER.filter((e) => e.status === s).length; });

const STATUS_TONE = {
  Active: 'bg-emerald-100 text-emerald-700',
  Probation: 'bg-amber-100 text-amber-700',
  Confirmed: 'bg-blue-100 text-blue-700',
  'Notice Period': 'bg-red-100 text-red-600',
  Relieved: 'bg-slate-100 text-slate-500',
};

const fmtDate = (iso) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${iso.slice(0, 4)}`;
};
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export function EmployeeManagementTemplate() {
  const [statusFilter, setStatusFilter] = React.useState('All');
  const [deptFilter, setDeptFilter] = React.useState('All');
  const [search, setSearch] = React.useState('');
  const [showAdd, setShowAdd] = React.useState(false);
  const [attendanceEmp, setAttendanceEmp] = React.useState(null);
  const [profileEmp, setProfileEmp] = React.useState(null);

  const rows = SEED_ROSTER.filter((e) => {
    if (statusFilter !== 'All' && e.status !== statusFilter) return false;
    if (deptFilter !== 'All' && e.department !== deptFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return [e.name, e.employeeId, e.department, e.designation, e.email].some((v) => v.toLowerCase().includes(q));
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Central Employee Database & Lifecycle" description="Ambrits Training Institute • Production Isolated Portal" />

      {/* Summary bar */}
      <div className="flex flex-wrap gap-2.5">
        {[
          { label: 'Total Employees', n: counts.total },
          { label: 'Active', n: counts.Active },
          { label: 'On Probation', n: counts.Probation },
          { label: 'Confirmed', n: counts.Confirmed },
          { label: 'On Notice', n: counts['Notice Period'] },
          { label: 'Relieved', n: counts.Relieved },
        ].map((c) => (
          <div key={c.label} className="bg-card border-line rounded-lg border px-3.5 py-2 text-sm shadow-sm">
            <strong className="text-primary">{c.n}</strong> <span className="text-muted">{c.label}</span>
          </div>
        ))}
      </div>

      {/* Filter bar + roster table */}
      <div className="bg-card border-line rounded-xl border shadow-sm">
        <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={() => setStatusFilter('All')} className={cn('border-line rounded-lg border px-3 py-1.5 text-xs font-bold', statusFilter === 'All' ? 'bg-primary text-white' : 'bg-card text-muted')}>
              All ({counts.total})
            </button>
            {STAGES.map((s) => (
              <button key={s} onClick={() => setStatusFilter(s)} className={cn('border-line rounded-lg border px-3 py-1.5 text-xs font-bold', statusFilter === s ? 'bg-primary text-white' : 'bg-card text-muted')}>
                {s} ({counts[s]})
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="border-line bg-card rounded-lg border px-2.5 py-1.5 text-xs font-semibold">
              {['All', 'Counseling', 'Trainer', 'Overseas', 'Housekeeping'].map((d) => <option key={d}>{d === 'All' ? 'All Departments' : d}</option>)}
            </select>
            <Button variant="outline" size="sm"><Download /> Export CSV</Button>
            <Button variant="default" size="sm" className="font-bold" onClick={() => setShowAdd((v) => !v)}><UserPlus /> Add Employee</Button>
          </div>
        </div>

        <div className="border-line flex flex-wrap items-center gap-2.5 border-b bg-surface/60 px-4 py-3">
          <div className="relative min-w-70 flex-1">
            {/* Real DataTable toolbar: magnifier inside the search field */}
            <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employees by name, ID, department, designation, email..."
              className="border-line bg-card w-full rounded-lg border py-2 pl-8 pr-3 text-xs"
            />
          </div>
          <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{rows.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
              {['Employee', 'Designation', 'Department', 'Contact', 'Joined', 'Base Salary', 'Status', 'Action'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
            </tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.employeeId} className="border-line hover:bg-surface/60 border-t">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="ds-gradient flex size-9 items-center justify-center rounded-full text-[11px] font-bold text-white">{e.name.slice(0, 2).toUpperCase()}</span>
                      <div><p className="font-bold">{e.name}</p><p className="text-muted text-[11px]">{e.employeeId}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">{e.designation}</td>
                  <td className="px-4 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-[11px] font-bold">{e.department}</span></td>
                  <td className="px-4 py-3"><p className="text-xs">{e.email}</p><p className="text-muted flex items-center gap-1 text-[11px]"><Phone className="size-2.5" /> {e.phone}</p></td>
                  <td className="px-4 py-3 text-xs">{fmtDate(e.joiningDate)}</td>
                  <td className="px-4 py-3 text-sm font-extrabold text-emerald-700">{inr(e.baseSalary)}</td>
                  <td className="px-4 py-3"><span className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', STATUS_TONE[e.status])}>{e.status}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setAttendanceEmp(e)}>📅 Attendance</Button>
                      <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setProfileEmp(e)}><Pencil className="size-3" /> Edit / Profile</Button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} className="text-muted px-4 py-10 text-center text-sm">No employees match "{statusFilter}".</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance history modal — the exact real-screen 📅 Attendance target */}
      {attendanceEmp && <EmployeeAttendanceModalTemplate employee={attendanceEmp} onClose={() => setAttendanceEmp(null)} />}

      {/* Employee profile modal — the exact real-screen ✏️ Edit / Profile target */}
      {profileEmp && <EmployeeProfileModal employee={profileEmp} onClose={() => setProfileEmp(null)} />}

      {/* Add Employee modal (rendered on demand) */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-card flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><UserPlus className="size-4.5" /></span>
              <div className="flex-1">
                <h3 className="text-base font-bold">Enroll New Employee</h3>
                <p className="text-xs text-white/75">Register staff directly into the Ambrits HRMS isolated database.</p>
              </div>
              <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowAdd(false)}><X className="size-4.5" /></button>
            </div>
            <form className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-6 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setShowAdd(false); }}>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Full Name *<input required placeholder="e.g. Farhan Siddiqui" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Employee ID<input placeholder="e.g. AMB-006" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Email Address *<input required type="email" placeholder="e.g. farhan@ambrits.com" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Phone Number<input placeholder="e.g. +91 98765 43210" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Department
                <select className="border-line bg-card rounded-md border px-2.5 py-2 text-sm text-ink">
                  {['Academic Faculty & Counseling', 'Student Counseling & Admissions', 'Academic Faculty', 'Overseas & PTE Faculty', 'Campus Operations', 'Executive Leadership'].map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Designation / Role<input placeholder="e.g. Faculty Trainer" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Reporting Manager
                <select className="border-line bg-card rounded-md border px-2.5 py-2 text-sm text-ink"><option>Rashad Ahmed (Director)</option>{employees.map((e) => <option key={e.employeeId}>{e.employeeName}</option>)}</select>
              </label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Monthly Base Salary (₹)<input type="number" min="0" step="500" placeholder="e.g. 45000" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Lifecycle Stage
                <select className="border-line bg-card rounded-md border px-2.5 py-2 text-sm text-ink"><option>Probation</option><option>Confirmed</option><option>Active</option></select>
              </label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Joining Date<input type="date" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">PAN Number<input placeholder="e.g. ABCDE1234F" maxLength={10} className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm uppercase text-ink" /></label>
              <label className="text-muted flex flex-col gap-1 text-xs font-semibold">Date of Birth<input type="date" className="border-line bg-surface rounded-md border px-2.5 py-2 text-sm text-ink" /></label>
              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
                <Button type="submit" variant="default" size="sm" className="font-bold"><Plus /> Enroll Employee</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
