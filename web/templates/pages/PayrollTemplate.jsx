import * as React from 'react';
import { ClipboardList, CreditCard, FileText, LayoutGrid, Lightbulb, Printer, RefreshCw, ShieldCheck, TrendingUp } from 'lucide-react';
// Real flow labels: Payroll Sheet → Appraisals → Review → Approval → Payslip → Payment
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';

/**
 * PayrollTemplate — content mirror of the REAL 'Payroll Management' screen
 * (HrmsAdminPortal.jsx MODULE 7 + PayrollStageViews/PayslipPrint): Balanced
 * Payroll Mode banner → six CLICKABLE workflow stages, each opening its real
 * stage screen (Appraisals calculator + register, Review checklist, Approval
 * sign-off queue, Payment transfers) → payroll sheet whose Action column has
 * the real Payslip + status-advancing button (Review / Approve / Mark Paid /
 * Paid ✓) → A4 Form XIX payslip overlay from the row's Payslip button. UI only.
 */

const PAYROLL_CYCLE = 'Current 30-Day Cycle';

const REVISED_BASE = (r) => r.baseSalary + Math.round((r.baseSalary * (r.appraisalPercentage || 0)) / 100);
const GROSS = (r) =>
  REVISED_BASE(r) + (r.customHra || 0) + (r.customAllowances || 0) + (r.customBonus || 0) + (r.customIncentive || 0) + (r.overtimeHours || 0) * (r.overtimeRate || 0);
const DEDUCTIONS = (r) =>
  (r.lopDeduction || 0) + (r.otherDeduction || 0) + (r.customLoanEmi || 0) + (r.customAdvance || 0) + (r.customPf || 0) + (r.customTax || 0) + (r.customPt || 0) + (r.customEsi || 0);
const NET = (r) => Math.max(0, GROSS(r) - DEDUCTIONS(r));
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

// Days fields mirror the real screens: the SHEET shows the 30-day cycle cell
// (19/30) while the PAYSLIP grid shows the work-month values (26 working
// days) — AL Hannan reads 24 present / 2 LOP days exactly as on the real
// payslip. cycleWindowLabel feeds the real "PAY PERIOD: 19 Aug – 18 Sept" badge.
// Components mirror the live seeded screen: every deduction input is 0 and
// net = base + AIMS incentive (AL Hannan +12,000 → 32,000; Habiba +3,300 →
// 21,300; everyone else plain base).
const CYCLE_WINDOW = '19 Aug – 18 Sept';
const baseRow = (over) => ({
  appraisalPercentage: 0, customHra: 0, customAllowances: 0, customBonus: 0, customIncentive: 0,
  overtimeHours: 0, overtimeRate: 0, lopDeduction: 0, otherDeduction: 0,
  customLoanEmi: 0, customAdvance: 0, customPf: 0, customTax: 0, customPt: 0, customEsi: 0,
  daysPresent: 19, workingDays: 30, absentDays: 2, payslipDaysPresent: 24, payslipWorkingDays: 26,
  cycleWindowLabel: CYCLE_WINDOW, status: 'Pending', paidDate: null, txnId: null, payMethod: null, reviewedBy: null, approvedBy: null,
  ...over,
});
const INITIAL_ROWS = [
  baseRow({ id: 'PR-001', employeeId: 'AMB-002', name: 'AL Hannan', role: 'manager', department: 'Counseling', baseSalary: 20000, customIncentive: 12000 }),
  baseRow({ id: 'PR-002', employeeId: 'AMB-001', name: 'Habiba', role: 'Counselor', department: 'Counseling', baseSalary: 18000, customIncentive: 3300 }),
  baseRow({ id: 'PR-003', employeeId: 'AMB-003', name: 'Safa Mahveen', role: 'Trainer', department: 'Trainer', baseSalary: 25000 }),
  baseRow({ id: 'PR-004', employeeId: 'AMB-004', name: 'SYID', role: 'Overseas Specialist', department: 'Overseas', baseSalary: 30000 }),
  baseRow({ id: 'PR-005', employeeId: 'AMB-005', name: 'Sabita', role: 'Maid', department: 'Housekeeping', baseSalary: 9000 }),
];

const STEP_ICONS = { sheet: LayoutGrid, appraisals: TrendingUp, review: ClipboardList, approval: ShieldCheck, payslip: FileText, payment: CreditCard };
const STEP_BLURBS = {
  sheet: 'Full editable payroll sheet for the cycle — every employee, every component, fed from the attendance register.',
  appraisals: 'Dynamic salary appraisals — grant percentage hikes, record effective dates, and dynamically revise base pay.',
  review: 'Draft rows awaiting HR review — verify components, then send for approval.',
  approval: "Reviewed payrolls waiting for the Principal's approval.",
  payslip: 'Printable A4 payslips for reviewed and approved rows.',
  payment: 'Bank transfers for approved salaries — “Mark as Paid” settles with a TXN ID.',
};

const STATUS_CLS = {
  Pending: 'bg-amber-100 text-amber-700',
  Draft: 'bg-amber-100 text-amber-700',
  'In Review': 'bg-blue-100 text-blue-700',
  Approved: 'bg-emerald-100 text-emerald-700',
  Paid: 'bg-green-600 text-white',
};
// Real button labels per status (HrmsAdminPortal MODULE 7): Pending → Mark Paid.
const ACTION_LABEL = (s) => (s === 'Paid' ? 'Paid ✓' : s === 'Draft' ? 'Review' : s === 'In Review' ? 'Approve' : 'Mark Paid');

/** Indian-numbering amount-in-words, same algorithm as PayslipPrint.jsx. */
function convertINRToWords(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 'Zero Rupees Only';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const inWords = (num) => {
    if (num === 0) return '';
    if (num < 20) return a[num] + ' ';
    if (num < 100) return b[Math.floor(num / 10)] + (num % 10 !== 0 ? '-' + a[num % 10] : '') + ' ';
    if (num < 1000) return a[Math.floor(num / 100)] + ' Hundred ' + (num % 100 !== 0 ? 'and ' + inWords(num % 100) : '');
    return '';
  };
  let str = '';
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = n % 1000;
  if (crore > 0) str += inWords(crore) + 'Crore ';
  if (lakh > 0) str += inWords(lakh) + 'Lakh ';
  if (thousand > 0) str += inWords(thousand) + 'Thousand ';
  if (hundred > 0) str += inWords(hundred);
  return 'Rupees ' + str.trim() + ' Only';
}

const EmployeeCell = ({ row }) => (
  <span className="flex items-center gap-2.5">
    <span className="ds-gradient flex size-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white">{row.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')}</span>
    <span>
      <span className="block font-bold">{row.name}</span>
      <span className="text-muted block text-[10px]">{row.department}</span>
    </span>
  </span>
);

export function PayrollTemplate() {
  const [stage, setStage] = React.useState('sheet');
  const [rows, setRows] = React.useState(INITIAL_ROWS);
  const [reviewSelection, setReviewSelection] = React.useState([]);
  const [payslipTarget, setPayslipTarget] = React.useState(null);

  // ── Live flow-step subs, computed like the real portal ──
  const draftCount = rows.filter((r) => r.status === 'Draft' || r.status === 'Pending').length;
  const inReviewCount = rows.filter((r) => r.status === 'In Review').length;
  const approvedCount = rows.filter((r) => r.status === 'Approved').length;
  const paidCount = rows.filter((r) => r.status === 'Paid').length;
  const appraisedCount = rows.filter((r) => (r.appraisalPercentage || 0) > 0).length;
  const FLOW_STEPS = [
    { key: 'sheet', label: 'Payroll Sheet', sub: `${PAYROLL_CYCLE} • ${rows.length} drafts`, done: true },
    { key: 'appraisals', label: 'Appraisals', sub: `${appraisedCount} active hikes`, done: appraisedCount > 0 },
    { key: 'review', label: 'Review', sub: `${draftCount} draft rows`, done: draftCount === 0 },
    { key: 'approval', label: 'Approval', sub: "Principal's sign-off", done: approvedCount + paidCount === rows.length },
    { key: 'payslip', label: 'Payslip', sub: approvedCount + paidCount > 0 ? 'ready to print' : 'after approval', done: approvedCount + paidCount > 0 },
    { key: 'payment', label: 'Payment', sub: `${paidCount}/${rows.length} paid`, done: paidCount === rows.length },
  ];

  const totalGross = rows.reduce((s, r) => s + GROSS(r), 0);
  const totalDed = rows.reduce((s, r) => s + DEDUCTIONS(r), 0);
  const totalNet = rows.reduce((s, r) => s + NET(r), 0);

  // Real status machine: Pending/Draft → In Review → Approved → Paid (click resets Paid).
  const advanceStatus = (id) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (r.status === 'Paid') return { ...r, status: 'Pending', paidDate: null, txnId: null, payMethod: null, reviewedBy: null, approvedBy: null };
        if (r.status === 'Pending' || r.status === 'Draft') return { ...r, status: 'In Review', reviewedBy: 'HR Manager' };
        if (r.status === 'In Review') return { ...r, status: 'Approved', approvedBy: 'Ambrits Academic Director' };
        return { ...r, status: 'Paid', paidDate: new Date().toISOString().split('T')[0], txnId: `TXN-${Date.now().toString().slice(-6)}`, payMethod: 'Bank Transfer' };
      }),
    );
  };
  const sendForApproval = (ids) => {
    setRows((prev) => prev.map((r) => (ids.includes(r.id) && (r.status === 'Draft' || r.status === 'Pending') ? { ...r, status: 'In Review', reviewedBy: 'HR Manager' } : r)));
    setReviewSelection([]);
  };
  const approveRow = (id) => setRows((prev) => prev.map((r) => (r.id === id && r.status === 'In Review' ? { ...r, status: 'Approved', approvedBy: 'Ambrits Academic Director' } : r)));
  const approveAll = () => setRows((prev) => prev.map((r) => (r.status === 'In Review' ? { ...r, status: 'Approved', approvedBy: 'Ambrits Academic Director' } : r)));
  const markPaid = (id) => setRows((prev) => prev.map((r) => (r.id === id && r.status === 'Approved' ? { ...r, status: 'Paid', paidDate: new Date().toISOString().split('T')[0], txnId: `TXN-${Date.now().toString().slice(-6)}`, payMethod: 'Bank Transfer' } : r)));

  const reviewPending = rows.filter((r) => r.status === 'Draft' || r.status === 'Pending');
  const reviewDone = rows.filter((r) => r.status !== 'Draft' && r.status !== 'Pending');
  const approvalPending = rows.filter((r) => r.status === 'In Review');
  const approvalDone = rows.filter((r) => r.status === 'Approved' || r.status === 'Paid');
  const payPending = rows.filter((r) => r.status === 'Approved');
  const payPaid = rows.filter((r) => r.status === 'Paid');
  const paidTotal = payPaid.reduce((s, r) => s + NET(r), 0);
  const pendingTotal = payPending.reduce((s, r) => s + NET(r), 0);
  const activeStep = FLOW_STEPS.find((s) => s.key === stage);

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Payroll Management (Gross − Deductions = Net)" description="Ambrits Training Institute • Production Isolated Portal" />

      {/* Balanced Payroll Mode banner */}
      <div className="bg-card border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 shadow-sm md:px-5">
        <p className="text-ink max-w-4xl text-[13px]">
          <Lightbulb className="mr-1.5 inline size-4 text-amber-500" />
          <strong>Balanced Payroll Mode ({PAYROLL_CYCLE}):</strong> Gross (Basic + HRA + Allowances + Bonus + Incentive + OT) − Deductions (LOP + Tax + PF + Loan + Advance + Other) = <strong>Net Salary</strong>. Type into the boxes to adjust LOP, bonuses or deductions before approval.
        </p>
        <Button variant="outline" size="sm"><RefreshCw /> Refresh cycle &amp; incentives</Button>
      </div>

      {/* Workflow flow steps — every step CLICKABLE, opens its stage screen */}
      <div className="flex flex-wrap gap-2">
        {FLOW_STEPS.map((s) => {
          const Icon = STEP_ICONS[s.key];
          return (
            <button key={s.key} type="button" onClick={() => setStage(s.key)} className={cn('rounded-lg border px-3.5 py-2 text-left transition-colors', stage === s.key ? 'border-primary bg-primary/5 ring-primary/20 ring-1' : 'border-line bg-card hover:border-primary/30')}>
              <span className={cn('flex items-center gap-1.5 text-xs font-bold', s.done ? 'text-emerald-700' : 'text-ink')}>{s.done ? '✓' : <Icon className="size-3.5" />} {s.label}</span>
              <span className="text-muted block text-[10.5px]">{s.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Stage banner (real: shown for every stage except the sheet) */}
      {activeStep && stage !== 'sheet' && (
        <div className="border-primary/30 bg-primary/5 flex items-start gap-2 rounded-xl border p-3.5">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" />
          <p className="text-ink text-[13px]"><strong>{activeStep.label}:</strong> {STEP_BLURBS[stage]}</p>
        </div>
      )}

      {/* ── SHEET / PAYSLIP stages: quick bar + formula strip + payroll sheet ── */}
      {(stage === 'sheet' || stage === 'payslip') && (
        <>
          {/* Dynamic Salary Appraisals quick bar */}
          <div className="border-emerald-200 bg-emerald-50 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-emerald-800 flex items-center gap-1.5 text-[13.5px] font-extrabold"><TrendingUp className="size-4 text-emerald-600" /> Dynamic Salary Appraisals &amp; Increments:</span>
              <span className="border-emerald-300 bg-emerald-100 text-emerald-800 rounded-full border px-2.5 py-0.5 text-xs font-bold">{appraisedCount} of {rows.length} Employees Appraised</span>
              <span className="text-emerald-900/70 text-xs">Set effective date &amp; percentage hike (% hike) with live base/gross recalculation.</span>
            </div>
            <Button variant="default" size="sm" className="bg-emerald-700 hover:bg-emerald-800 font-bold" onClick={() => setStage('appraisals')}><TrendingUp /> Open Dynamic Appraisal Section &amp; Calculator →</Button>
          </div>

          {/* Formula strip */}
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl">
            <div className="border-emerald-200 bg-emerald-50 flex-1 rounded-xl border p-4 text-center">
              <p className="text-emerald-800 text-xs font-bold tracking-wide uppercase">Gross Salary</p>
              <p className="text-2xl font-extrabold text-emerald-700">{inr(totalGross)}</p>
            </div>
            <span className="text-2xl font-extrabold text-slate-400">−</span>
            <div className="border-red-200 bg-red-50 flex-1 rounded-xl border p-4 text-center">
              <p className="text-red-800 text-xs font-bold tracking-wide uppercase">Deductions</p>
              <p className="text-2xl font-extrabold text-red-600">{inr(totalDed)}</p>
            </div>
            <span className="text-2xl font-extrabold text-slate-400">=</span>
            <div className="border-primary/30 bg-primary/5 flex-1 rounded-xl border p-4 text-center">
              <p className="text-primary text-xs font-bold tracking-wide uppercase">Net Salary</p>
              <p className="text-primary text-2xl font-extrabold">{inr(totalNet)}</p>
            </div>
          </div>

          {/* Payroll sheet — the real screen has NO header/actions here: the
              formula strip flows straight into the table. */}
          <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
            <table className="w-full min-w-250 text-xs">
              <thead>
                <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                  {['Emp ID', 'Employee Name', 'Dept', 'Basic Salary', 'Appraisal (% / Date)', 'HRA', 'Allowances', 'Bonuses', 'Incentives', 'Overtime', 'Present / Days', 'Gross (₹)', 'LOP Ded.', 'Loans (EMI)', 'Salary Advance', 'Tax (TDS)', 'Statutory (PF)', 'Prof. Tax (PT)', 'Other Ded.', 'Total Ded. (₹)', 'Net Salary (₹)', 'Status', 'Action'].map((h) => <th key={h} className="px-2.5 py-2.5 whitespace-nowrap">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-line border-t hover:bg-surface/50">
                    <td className="px-2.5 py-2.5"><code className="text-[11px]">{r.employeeId}</code></td>
                    <td className="px-2.5 py-2.5">
                      <p className="font-bold">{r.name}</p>
                      <p className="text-muted text-[10px]">📅 {r.cycleWindowLabel} · Day 19</p>
                    </td>
                    <td className="px-2.5 py-2.5"><span className="bg-primary/10 text-primary whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold">{r.department}</span></td>
                    <td className="px-2.5 py-2.5"><input defaultValue={r.baseSalary} className="border-line w-20 rounded border px-1.5 py-1 text-right font-bold" /></td>
                    <td className="px-2.5 py-2.5 text-muted">0% / —</td>
                    <td className="px-2.5 py-2.5">{inr(r.customHra)}</td>
                    <td className="px-2.5 py-2.5">{inr(r.customAllowances)}</td>
                    <td className="px-2.5 py-2.5">{inr(r.customBonus)}</td>
                    <td className="px-2.5 py-2.5">{inr(r.customIncentive)}</td>
                    <td className="px-2.5 py-2.5">{r.overtimeHours ? `${r.overtimeHours}h × ₹${r.overtimeRate}` : '—'}</td>
                    <td className="text-muted px-2.5 py-2.5">{r.daysPresent}/{r.workingDays}</td>
                    <td className="px-2.5 py-2.5 font-bold text-emerald-700">{inr(GROSS(r))}</td>
                    <td className="px-2.5 py-2.5">{r.lopDeduction ? inr(r.lopDeduction) : '—'}</td>
                    <td className="px-2.5 py-2.5">{r.customLoanEmi ? inr(r.customLoanEmi) : '—'}</td>
                    <td className="px-2.5 py-2.5">{r.customAdvance ? inr(r.customAdvance) : '—'}</td>
                    <td className="px-2.5 py-2.5">{inr(r.customTax)}</td>
                    <td className="px-2.5 py-2.5">{inr(r.customPf)}</td>
                    <td className="px-2.5 py-2.5">{r.customPt ? inr(r.customPt) : '—'}</td>
                    <td className="px-2.5 py-2.5">{r.otherDeduction ? inr(r.otherDeduction) : '—'}</td>
                    <td className="px-2.5 py-2.5 font-bold text-red-600">{inr(DEDUCTIONS(r))}</td>
                    <td className="px-2.5 py-2.5 font-extrabold text-emerald-700">{inr(NET(r))}</td>
                    <td className="px-2.5 py-2.5"><span className={cn('rounded px-1.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap', STATUS_CLS[r.status])}>{r.status}</span></td>
                    {/* Real Action column: Payslip + status-advancing button */}
                    <td className="px-2.5 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Button variant="outline" size="sm" className="h-6 gap-1 px-2 text-[10px]" onClick={() => setPayslipTarget(r)}><FileText className="size-3" /> Payslip</Button>
                        <button
                          type="button"
                          onClick={() => advanceStatus(r.id)}
                          title={r.status === 'Paid' ? 'Click to reset status' : 'Click to settle salary & push to AIMS expenses'}
                          className={cn(
                            'h-6 rounded-md px-2 text-[10px] font-bold whitespace-nowrap transition-colors',
                            r.status === 'Paid' ? 'border-emerald-600 bg-white text-emerald-700 border' : 'bg-emerald-600 text-white hover:bg-emerald-700',
                          )}
                        >
                          {ACTION_LABEL(r.status)}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-line bg-surface border-t-2 font-extrabold">
                  <td className="px-2.5 py-2.5" colSpan={11}>Cycle Grand Total</td>
                  <td className="px-2.5 py-2.5 text-emerald-700">{inr(totalGross)}</td>
                  <td className="px-2.5 py-2.5" colSpan={8} />
                  <td className="text-primary px-2.5 py-2.5">{inr(totalNet)}</td>
                  <td className="px-2.5 py-2.5" colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {/* ── APPRAISALS stage: SalaryAppraisalSection mirror ── */}
      {stage === 'appraisals' && (
        <AppraisalStage rows={rows} onBack={() => setStage('sheet')} />
      )}

      {/* ── REVIEW stage: Pending Review checklist + Already Reviewed register ── */}
      {stage === 'review' && (
        <>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-ink text-sm font-bold">Pending Review ({reviewPending.length})</h3>
                <p className="text-muted text-xs">Select employees and send for approval</p>
              </div>
              <Button variant="default" size="sm" className="font-bold" disabled={reviewSelection.length === 0} onClick={() => sendForApproval(reviewSelection)}><TrendingUp /> Send for Approval ({reviewSelection.length})</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                    <th className="w-9 px-3 py-2.5"><input type="checkbox" checked={reviewPending.length > 0 && reviewSelection.length === reviewPending.length} onChange={(e) => setReviewSelection(e.target.checked ? reviewPending.map((r) => r.id) : [])} /></th>
                    <th className="px-3 py-2.5">Employee</th>
                    <th className="px-3 py-2.5">Department</th>
                    <th className="px-3 py-2.5">Gross Earnings</th>
                    <th className="px-3 py-2.5">Deductions</th>
                    <th className="px-3 py-2.5">Net Salary</th>
                    <th className="px-3 py-2.5">Issues</th>
                  </tr>
                </thead>
                <tbody>
                  {reviewPending.map((r) => {
                    const issues = [];
                    if ((r.lopDeduction || 0) > 0) issues.push('LOP deduction present');
                    if ((r.otherDeduction || 0) > 0) issues.push('Other deduction present');
                    return (
                      <tr key={r.id} className={cn('border-line border-t', reviewSelection.includes(r.id) && 'bg-primary/5')}>
                        <td className="px-3 py-2.5"><input type="checkbox" checked={reviewSelection.includes(r.id)} onChange={() => setReviewSelection((prev) => (prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id]))} /></td>
                        <td className="px-3 py-2.5"><EmployeeCell row={r} /></td>
                        <td className="px-3 py-2.5"><span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px] font-bold">{r.department}</span></td>
                        <td className="px-3 py-2.5">{inr(GROSS(r))}</td>
                        <td className="px-3 py-2.5">{inr(DEDUCTIONS(r))}</td>
                        <td className="px-3 py-2.5 font-bold">{inr(NET(r))}</td>
                        <td className="px-3 py-2.5">{issues.length === 0 ? <span className="text-emerald-600 font-bold">✓</span> : <span className="text-amber-600 text-[11px] font-semibold">{issues.join(' · ')}</span>}</td>
                      </tr>
                    );
                  })}
                  {reviewPending.length === 0 && (
                    <tr><td colSpan={7} className="text-muted px-3 py-8 text-center">No drafts awaiting review — everything has been sent for approval.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <h3 className="text-ink text-sm font-bold">Already Reviewed / Approved ({reviewDone.length})</h3>
            <p className="text-muted mb-3 text-xs">Rows that have cleared the review checkpoint</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                    {['Employee', 'Reviewed By', 'Approved By', 'Net Salary', 'Status'].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {reviewDone.map((r) => (
                    <tr key={r.id} className="border-line border-t">
                      <td className="px-3 py-2.5"><EmployeeCell row={r} /></td>
                      <td className="px-3 py-2.5">{r.reviewedBy || 'HR Manager'}</td>
                      <td className="px-3 py-2.5">{r.approvedBy || (r.status === 'In Review' ? '—' : 'Ambrits Academic Director')}</td>
                      <td className="px-3 py-2.5 font-bold">{inr(NET(r))}</td>
                      <td className="px-3 py-2.5"><span className={cn('rounded px-1.5 py-0.5 text-[10px] font-extrabold', STATUS_CLS[r.status])}>{r.status}</span></td>
                    </tr>
                  ))}
                  {reviewDone.length === 0 && (
                    <tr><td colSpan={5} className="text-muted px-3 py-8 text-center">Nothing reviewed yet this cycle.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── APPROVAL stage: sign-off queue + Approved/Paid register ── */}
      {stage === 'approval' && (
        <>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-ink text-sm font-bold">Awaiting Approval ({approvalPending.length})</h3>
                <p className="text-muted text-xs">Reviewed payrolls waiting for the Principal&apos;s sign-off</p>
              </div>
              {approvalPending.length > 0 && (
                <Button variant="default" size="sm" className="font-bold" onClick={approveAll}><ShieldCheck /> Approve All ({approvalPending.length})</Button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                    {['Employee', 'Reviewed By', 'Gross Earnings', 'Net Salary', 'Action'].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {approvalPending.map((r) => (
                    <tr key={r.id} className="border-line border-t">
                      <td className="px-3 py-2.5"><EmployeeCell row={r} /></td>
                      <td className="px-3 py-2.5">{r.reviewedBy || 'HR Manager'}</td>
                      <td className="px-3 py-2.5">{inr(GROSS(r))}</td>
                      <td className="px-3 py-2.5 font-bold">{inr(NET(r))}</td>
                      <td className="px-3 py-2.5"><Button variant="default" size="sm" className="h-7 font-bold" onClick={() => approveRow(r.id)}><ShieldCheck /> Approve</Button></td>
                    </tr>
                  ))}
                  {approvalPending.length === 0 && (
                    <tr><td colSpan={5} className="text-muted px-3 py-8 text-center">No payrolls awaiting approval.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <h3 className="text-ink text-sm font-bold">Approved / Paid ({approvalDone.length})</h3>
            <p className="text-muted mb-3 text-xs">Signed off and settled or ready for payment</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                    {['Employee', 'Approved By', 'Net Salary', 'Status'].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {approvalDone.map((r) => (
                    <tr key={r.id} className="border-line border-t">
                      <td className="px-3 py-2.5"><EmployeeCell row={r} /></td>
                      <td className="px-3 py-2.5">{r.approvedBy || 'Ambrits Academic Director'}</td>
                      <td className="px-3 py-2.5 font-bold">{inr(NET(r))}</td>
                      <td className="px-3 py-2.5"><span className={cn('rounded px-1.5 py-0.5 text-[10px] font-extrabold', STATUS_CLS[r.status])}>{r.status}</span></td>
                    </tr>
                  ))}
                  {approvalDone.length === 0 && (
                    <tr><td colSpan={4} className="text-muted px-3 py-8 text-center">No approved payrolls yet this cycle.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── PAYMENT stage: KPIs + pending transfers + payment history ── */}
      {stage === 'payment' && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Paid</p>
              <p className="text-ink mt-1 text-2xl font-extrabold">{inr(paidTotal)}</p>
              <p className="text-muted text-xs">{payPaid.length} employee{payPaid.length === 1 ? '' : 's'}</p>
            </div>
            <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Pending Payment</p>
              <p className="text-ink mt-1 text-2xl font-extrabold">{inr(pendingTotal)}</p>
              <p className="text-muted text-xs">{payPending.length} employee{payPending.length === 1 ? '' : 's'}</p>
            </div>
            <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Payout</p>
              <p className="text-primary mt-1 text-2xl font-extrabold">{inr(paidTotal + pendingTotal)}</p>
              <p className="text-muted text-xs">{rows.length} employees</p>
            </div>
          </div>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <h3 className="text-ink text-sm font-bold">Pending Payments ({payPending.length})</h3>
            <p className="text-muted mb-3 text-xs">Approved payrolls awaiting bank transfer</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                    {['Employee', 'Bank Account', 'Net Salary', 'Actions'].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {payPending.map((r) => (
                    <tr key={r.id} className="border-line border-t">
                      <td className="px-3 py-2.5"><EmployeeCell row={r} /></td>
                      <td className="px-3 py-2.5"><code className="text-[11px]">—</code></td>
                      <td className="px-3 py-2.5 font-bold">{inr(NET(r))}</td>
                      <td className="px-3 py-2.5"><Button variant="default" size="sm" className="h-7 font-bold" onClick={() => markPaid(r.id)}><TrendingUp /> Mark as Paid</Button></td>
                    </tr>
                  ))}
                  {payPending.length === 0 && (
                    <tr><td colSpan={4} className="text-muted px-3 py-8 text-center">No pending transfers — every approved salary is settled.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="bg-card border-line rounded-xl border p-4.5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-ink text-sm font-bold">Payment History ({payPaid.length})</h3>
                <p className="text-muted text-xs">Settled transactions for this payroll cycle</p>
              </div>
              <input placeholder="Search by name or TXN ID" className="border-line w-64 rounded-lg border px-3 py-1.5 text-xs" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-170 text-xs">
                <thead>
                  <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                    {['Employee', 'Bank Account', 'Amount', 'Pay Date', 'Method', 'Transaction ID', 'Status'].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {payPaid.map((r) => (
                    <tr key={r.id} className="border-line border-t">
                      <td className="px-3 py-2.5"><EmployeeCell row={r} /></td>
                      <td className="px-3 py-2.5"><code className="text-[11px]">—</code></td>
                      <td className="px-3 py-2.5 font-bold">{inr(NET(r))}</td>
                      <td className="px-3 py-2.5">{r.paidDate || '—'}</td>
                      <td className="px-3 py-2.5">{r.payMethod || 'Bank Transfer'}</td>
                      <td className="px-3 py-2.5"><code className="text-[11px]">{r.txnId || '—'}</code></td>
                      <td className="px-3 py-2.5"><span className="rounded bg-green-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">✓ Paid</span></td>
                    </tr>
                  ))}
                  {payPaid.length === 0 && (
                    <tr><td colSpan={7} className="text-muted px-3 py-8 text-center">No payments recorded yet this cycle.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── A4 Form XIX Payslip overlay (real PayslipPrint mirror) ── */}
      {payslipTarget && (
        <PayslipOverlay row={payslipTarget} onClose={() => setPayslipTarget(null)} />
      )}
    </div>
  );
}

/* ── Appraisals stage screen (SalaryAppraisalSection mirror) ── */
function AppraisalStage({ rows, onBack }) {
  const [selectedId, setSelectedId] = React.useState(rows[0]?.employeeId);
  const [pct, setPct] = React.useState(10);
  const [appraisalDate, setAppraisalDate] = React.useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = React.useState('Annual Performance Appraisal');
  const selected = rows.find((r) => r.employeeId === selectedId) || rows[0];
  const baseline = selected ? selected.baseSalary : 0;
  const hikeAmount = pct > 0 ? Math.round((baseline * pct) / 100) : 0;
  const revisedBase = baseline + hikeAmount;
  const projectedNet = selected ? NET({ ...selected, baseSalary: revisedBase }) : 0;
  const currentNet = selected ? NET(selected) : 0;
  const appraisedRows = rows.filter((r) => (r.appraisalPercentage || 0) > 0);
  const totalIncrement = appraisedRows.reduce((s, r) => s + Math.round((r.baseSalary * (r.appraisalPercentage || 0)) / 100), 0);

  return (
    <>
      {/* Dark header banner */}
      <div className="bg-slate-900 flex flex-wrap items-center justify-between gap-4 rounded-xl p-5 text-white shadow-md md:px-6" style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)' }}>
        <div>
          <div className="mb-1 flex items-center gap-2.5">
            <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase">Dynamic Appraisal Engine</span>
            <span className="text-[13px] text-slate-400">Pay &amp; Talent • Payroll Integration</span>
          </div>
          <h2 className="text-[22px] font-extrabold">📈 Employee Appraisals &amp; Salary Revisions</h2>
          <p className="text-slate-300 mt-1.5 max-w-3xl text-[13.5px] leading-relaxed">Configure appraisal effective dates, assign dynamic percentage hikes (% hike), and immediately recalculate revised base salaries, gross earnings, and net take-home pay across the payroll register.</p>
        </div>
        <Button variant="outline" size="sm" className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white font-bold" onClick={onBack}>← Back to Full Payroll Sheet</Button>
      </div>

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-4">
        <div className="bg-card border-emerald-500 rounded-xl border border-l-4 p-4 shadow-sm">
          <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Appraised Staff</p>
          <p className="text-ink mt-1 text-2xl font-extrabold">{appraisedRows.length} <span className="text-muted text-[13px] font-semibold">/ {rows.length} Employees</span></p>
          <p className="mt-1 text-[11.5px] font-semibold text-emerald-600">Active salary hikes recorded</p>
        </div>
        <div className="bg-card border-blue-500 rounded-xl border border-l-4 p-4 shadow-sm">
          <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Avg Appraisal Hike</p>
          <p className="mt-1 text-2xl font-extrabold text-blue-600">+{appraisedRows.length ? (appraisedRows.reduce((s, r) => s + r.appraisalPercentage, 0) / appraisedRows.length).toFixed(1) : '0.0'}%</p>
          <p className="text-muted mt-1 text-[11.5px] font-semibold">mean increment</p>
        </div>
        <div className="bg-card border-violet-500 rounded-xl border border-l-4 p-4 shadow-sm">
          <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Monthly Outlay Addition</p>
          <p className="mt-1 text-2xl font-extrabold text-violet-600">+₹{totalIncrement.toLocaleString('en-IN')} <span className="text-muted text-xs font-semibold">/ month</span></p>
          <p className="mt-1 text-[11.5px] font-semibold text-violet-600">Dynamic gross impact</p>
        </div>
        <div className="bg-card border-amber-500 rounded-xl border border-l-4 p-4 shadow-sm">
          <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Latest Effective Date</p>
          <p className="mt-1 text-xl font-extrabold text-amber-600">{appraisedRows.some((r) => r.appraisalDate) ? appraisedRows.map((r) => r.appraisalDate).filter(Boolean).sort().reverse()[0] : 'Current Cycle'}</p>
          <p className="mt-1 text-[11.5px] font-semibold text-amber-600">Appraisal grant schedule</p>
        </div>
      </div>

      {/* Calculator & grant panel */}
      <div className="bg-card border-line rounded-xl border p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-ink text-[17px] font-extrabold">⚡ Dynamic Appraisal Grant &amp; Live Calculator</h3>
            <p className="text-muted mt-1 text-[13px]">Select an employee, pick the appraisal effective date, and choose or type the hike percentage. The revised base salary and take-home pay update in real time.</p>
          </div>
          {(selected?.appraisalPercentage || 0) > 0 && (
            <span className="border-emerald-200 bg-emerald-50 text-emerald-700 rounded-full border px-2.5 py-1 text-xs font-bold">Current Appraisal: +{selected.appraisalPercentage}% on {selected.appraisalDate || 'Active'}</span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <label className="block">
            <span className="text-ink mb-1.5 block text-[11px] font-bold tracking-wide uppercase">1. Select Employee</span>
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="border-line w-full rounded-lg border bg-surface px-3 py-2.5 text-[13px] font-semibold">
              {rows.map((r) => <option key={r.id} value={r.employeeId}>{r.name} ({r.employeeId}) • {r.department} • Base: ₹{r.baseSalary.toLocaleString('en-IN')}</option>)}
            </select>
            <span className="text-muted mt-2 block text-xs">Current Base Salary: <strong className="text-ink">₹{baseline.toLocaleString('en-IN')}</strong></span>
          </label>
          <label className="block">
            <span className="text-ink mb-1.5 block text-[11px] font-bold tracking-wide uppercase">2. Appraisal Effective Date</span>
            <input type="date" value={appraisalDate} onChange={(e) => setAppraisalDate(e.target.value)} className="border-line w-full rounded-lg border px-3 py-2 text-[13px] font-semibold" />
            <span className="text-muted mt-1.5 block text-[11.5px]">Date on which this revised salary goes into effect</span>
          </label>
          <div>
            <span className="text-ink mb-1.5 block text-[11px] font-bold tracking-wide uppercase">3. Appraisal Hike Percentage (%)</span>
            <div className="relative">
              <input type="number" min="0" max="100" step="0.1" value={pct} onChange={(e) => setPct(Number(e.target.value))} placeholder="e.g. 15" className="border-emerald-500 w-full rounded-lg border px-3 py-2 pr-9 text-base font-extrabold text-emerald-700" />
              <span className="absolute top-1/2 right-3 -translate-y-1/2 text-[15px] font-extrabold text-emerald-700">%</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[5, 8, 10, 12, 15, 20, 25].map((p) => (
                <button key={p} type="button" onClick={() => setPct(p)} className={cn('rounded-md border px-2 py-0.5 text-[11.5px] font-bold', pct === p ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-line bg-surface text-slate-600')}>+{p}%</button>
              ))}
            </div>
          </div>
        </div>

        {/* Live calculation breakdown */}
        <div className="border-line bg-surface mt-6 rounded-xl border p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-extrabold tracking-wide text-slate-600 uppercase">🔴 Dynamic Calculation Breakdown</span>
            <span className="bg-sky-100 text-sky-800 rounded-full px-2 py-0.5 text-xs font-bold">Effective Date: {appraisalDate}</span>
          </div>
          <div className="border-line bg-card flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">
            <div>
              <span className="text-muted block text-[11px] font-semibold">Base Salary Before</span>
              <strong className="text-[17px] text-slate-700">₹{baseline.toLocaleString('en-IN')}</strong>
            </div>
            <span className="text-xl font-extrabold text-slate-400">+</span>
            <div>
              <span className="block text-[11px] font-semibold text-emerald-700">Hike (+{pct}%)</span>
              <strong className="text-[17px] text-emerald-600">+₹{hikeAmount.toLocaleString('en-IN')}</strong>
            </div>
            <span className="text-xl font-extrabold text-slate-400">=</span>
            <div className="border-emerald-500 bg-emerald-50 rounded-lg border p-2 px-3.5">
              <span className="block text-[11px] font-bold text-emerald-700">🎯 Revised Base Monthly Salary</span>
              <strong className="text-xl text-emerald-800">₹{revisedBase.toLocaleString('en-IN')}</strong>
            </div>
            <div className="border-line border-l pl-4">
              <span className="text-muted block text-[11px] font-semibold">Estimated Revised Net Take-Home</span>
              <strong className="text-[17px] text-blue-700">₹{projectedNet.toLocaleString('en-IN')}</strong>
              <span className="block text-[11px] font-bold text-emerald-600">(+₹{Math.max(0, projectedNet - currentNet).toLocaleString('en-IN')} net increase)</span>
            </div>
          </div>
          <label className="mt-4 block">
            <span className="text-muted mb-1 block text-xs font-semibold">Appraisal Reason / Remarks:</span>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Annual Appraisal, Key Counselor Milestones, Excellent Attendance" className="border-line w-full rounded-md border px-3 py-2 text-[13px]" />
          </label>
        </div>
        <div className="mt-5 flex justify-end">
          <Button variant="default" size="sm" className="bg-emerald-700 hover:bg-emerald-800 px-5 py-2 font-extrabold" disabled={pct <= 0}>
            <TrendingUp /> ✨ Apply {pct}% Appraisal (New Base: ₹{revisedBase.toLocaleString('en-IN')})
          </Button>
        </div>
      </div>

      {/* Register */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm md:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-ink text-base font-extrabold">Staff Appraisal &amp; Hike Register ({rows.length} Employees)</h3>
            <p className="text-muted mt-0.5 text-[12.5px]">Full overview of baseline salaries, granted percentage hikes, effective dates, and revised base salaries.</p>
          </div>
          <input placeholder="Search employee or department..." className="border-line w-60 rounded-md border px-3 py-1.5 text-[12.5px]" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-190 text-xs">
            <thead>
              <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                {['Emp ID', 'Employee Name', 'Department', 'Baseline Salary', 'Appraisal Effective Date', 'Hike %', 'Increment Amount', 'Revised Base Salary', 'Remarks / Notes', 'Action'].map((h) => <th key={h} className="px-3 py-2.5 whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const has = (r.appraisalPercentage || 0) > 0;
                const inc = has ? Math.round((r.baseSalary * r.appraisalPercentage) / 100) : 0;
                return (
                  <tr key={r.id} className={cn('border-line border-t', has && 'bg-emerald-50/60')}>
                    <td className="px-3 py-2.5"><code className="text-[11px]">{r.employeeId}</code></td>
                    <td className="px-3 py-2.5"><strong>{r.name}</strong>{has && <span className="ml-1.5 rounded bg-emerald-100 px-1 py-0.5 text-[10px] font-bold text-emerald-700">Appraised</span>}</td>
                    <td className="px-3 py-2.5"><span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px] font-bold">{r.department}</span></td>
                    <td className="px-3 py-2.5">₹{r.baseSalary.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2.5">{has && r.appraisalDate ? <span className="font-semibold">📅 {r.appraisalDate}</span> : <span className="text-muted">—</span>}</td>
                    <td className="px-3 py-2.5">{has ? <span className="border-emerald-300 bg-emerald-100 text-emerald-800 rounded-full border px-2 py-0.5 font-extrabold">📈 +{r.appraisalPercentage}%</span> : <span className="text-muted">0%</span>}</td>
                    <td className="px-3 py-2.5">{has && inc > 0 ? <strong className="text-emerald-600">+₹{inc.toLocaleString('en-IN')}</strong> : <span className="text-muted">—</span>}</td>
                    <td className="px-3 py-2.5"><strong className={cn('text-[13px]', has ? 'text-emerald-800' : 'text-ink')}>₹{(has ? r.baseSalary + inc : r.baseSalary).toLocaleString('en-IN')}</strong></td>
                    <td className="text-muted px-3 py-2.5">{r.appraisalNotes || (has ? 'Performance Hike' : 'Standard')}</td>
                    <td className="px-3 py-2.5"><Button variant="outline" size="sm" className="h-6 px-2 text-[11px] font-bold">{has ? '⚡ Adjust Hike' : '+ Grant Hike'}</Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ── A4 Form XIX payslip overlay (exact real-screen mirror) ── */
export function PayslipOverlay({ row, onClose }) {
  const num = (v) => Number(v) || 0;
  // Real earnings: Basic (appraisal-inclusive label when hiked) + Performance
  // Incentive; HRA/allowances only when explicitly set. On the seeded screen
  // components are empty → the slip shows exactly two earnings lines.
  const basicLabel = num(row.appraisalPercentage) > 0
    ? `Basic Monthly Salary (Incl. +${row.appraisalPercentage}% Appraisal${row.appraisalDate ? ' on ' + row.appraisalDate : ''})`
    : 'Basic Monthly Salary';
  const earningsList = [
    { label: basicLabel, amount: num(row.baseSalary) },
    { label: 'Performance Incentive', amount: num(row.payslipIncentive != null ? row.payslipIncentive : row.customIncentive) },
  ];
  if (num(row.customHra) > 0) earningsList.push({ label: 'House Rent Allowance (HRA)', amount: num(row.customHra) });
  if (num(row.customAllowances) > 0) earningsList.push({ label: 'Special / Other Allowances', amount: num(row.customAllowances) });
  const overtimePay = num(row.overtimeHours) * num(row.overtimeRate);
  if (overtimePay > 0) earningsList.push({ label: `Overtime (${num(row.overtimeHours)}h × ${inr(row.overtimeRate)})`, amount: overtimePay });
  // Real deductions: LOP row always present; other lines only when set.
  const deductionsList = [{ label: 'Loss of Pay (LOP)', amount: num(row.lopDeduction) }];
  if (num(row.otherDeduction) > 0) deductionsList.push({ label: 'Asset / Recovery / Other Deductions', amount: num(row.otherDeduction) });
  if (num(row.customTax) > 0) deductionsList.push({ label: 'Income Tax (TDS)', amount: num(row.customTax) });
  if (num(row.customPf) > 0) deductionsList.push({ label: 'Provident Fund (PF)', amount: num(row.customPf) });
  if (num(row.customEsi) > 0) deductionsList.push({ label: 'Employee State Insurance (ESI)', amount: num(row.customEsi) });
  if (num(row.customPt) > 0) deductionsList.push({ label: 'Professional Tax (PT)', amount: num(row.customPt) });
  if (num(row.customLoanEmi) > 0) deductionsList.push({ label: 'Loan EMI', amount: num(row.customLoanEmi) });
  if (num(row.customAdvance) > 0) deductionsList.push({ label: 'Salary Advance Recovery', amount: num(row.customAdvance) });
  const grossEarnings = earningsList.reduce((s, i) => s + i.amount, 0);
  const totalDeductions = deductionsList.reduce((s, i) => s + i.amount, 0);
  const netPay = Math.max(0, grossEarnings - totalDeductions);
  const maxRows = Math.max(earningsList.length, deductionsList.length, 2);
  const tableRows = Array.from({ length: maxRows }, (_, i) => ({ earning: earningsList[i] || null, deduction: deductionsList[i] || null }));
  const netInWords = convertINRToWords(netPay);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="p-8 md:px-10">
          {/* Institute header — logo, name, centre line, Form XIX line, PAY PERIOD badge */}
          <div className="flex items-center gap-5 border-b-2 border-slate-900 pb-4">
            <img
              src="/ambrits_logo.png"
              alt="Ambrits Institute"
              className="block h-15 w-auto shrink-0 object-contain"
              onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/logo.png'; }}
            />
            <div className="flex-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900 uppercase">Ambrits IELTS &amp; PTE Training Institute</h2>
                  <p className="mt-0.5 text-[11.5px] font-medium text-slate-600">Official Academic &amp; Test Preparation Centre • Hyderabad, Telangana — 500029</p>
                  <p className="mt-0.5 text-[10.5px] italic text-slate-500">Form XIX Register of Wages [Rule 26(2) of Minimum Wages / Payment of Wages Act]</p>
                </div>
                <span className="shrink-0 rounded border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold tracking-wide text-blue-700 uppercase">Pay Period: {row.cycleWindowLabel}</span>
              </div>
            </div>
          </div>

          {/* Employee info grid — real labels and work-month values */}
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs md:grid-cols-4">
            {[
              ['Employee Name', row.name, 'text-slate-900'],
              ['Employee ID', row.employeeId, 'text-blue-600'],
              ['Designation', row.role || row.department || 'Faculty / Staff', 'text-slate-900'],
              ['Department', row.department, 'text-slate-900'],
              ['Total Working Days', `${row.payslipWorkingDays ?? row.workingDays ?? '—'} Days`, 'text-slate-900'],
              ['Days Worked / Present', `${row.payslipDaysPresent ?? row.daysPresent ?? '—'} Days`, 'text-emerald-600'],
              ['Loss of Pay (LOP) Days', `${row.absentDays ?? '—'} Day(s)`, num(row.lopDeduction) > 0 ? 'text-red-600' : 'text-slate-600'],
              ['Bank Account / Mode', 'Not on file', 'text-slate-900'],
            ].map(([label, val, cls]) => (
              <div key={label}>
                <span className="block text-[10.5px] font-semibold text-slate-500 uppercase">{label}</span>
                <strong className={cn('text-[13px]', cls)}>{val}</strong>
              </div>
            ))}
          </div>

          {/* Form XIX two-column earnings & deductions table */}
          <table className="mt-4 w-full border-collapse text-xs">
            <thead>
              <tr>
                {['EARNINGS & ALLOWANCES', 'AMOUNT (₹)', 'DEDUCTIONS & RECOVERIES', 'AMOUNT (₹)'].map((h, i) => (
                  <th key={h} className={cn('border border-slate-300 bg-slate-100 px-3 py-2 text-[12px] font-bold', i % 2 === 1 ? 'text-right' : 'text-left')}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((t, idx) => (
                <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className={cn('border border-slate-200 px-3 py-2', t.earning ? 'text-slate-700' : 'text-slate-400')}>{t.earning ? t.earning.label : '—'}</td>
                  <td className={cn('border border-slate-200 px-3 py-2 text-right', t.earning ? 'font-semibold text-slate-900' : 'text-slate-400')}>{t.earning ? inr(t.earning.amount) : '—'}</td>
                  <td className={cn('border border-slate-200 px-3 py-2', t.deduction ? 'text-slate-700' : 'text-slate-400')}>{t.deduction ? t.deduction.label : '—'}</td>
                  <td className={cn('border border-slate-200 px-3 py-2 text-right', t.deduction ? (t.deduction.amount > 0 ? 'font-semibold text-red-600' : 'text-slate-600') : 'text-slate-400')}>{t.deduction ? inr(t.deduction.amount) : '—'}</td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-extrabold">
                <td className="border border-slate-300 px-3 py-2.5 text-[12px] uppercase">Gross Earnings (A)</td>
                <td className="border border-slate-300 px-3 py-2.5 text-right text-[13px] text-slate-900">{inr(grossEarnings)}</td>
                <td className="border border-slate-300 px-3 py-2.5 text-[12px] uppercase">Total Deductions (B)</td>
                <td className={cn('border border-slate-300 px-3 py-2.5 text-right text-[13px]', totalDeductions > 0 ? 'text-red-600' : 'text-slate-600')}>{inr(totalDeductions)}</td>
              </tr>
            </tbody>
          </table>

          {/* Net payable box */}
          <div className="mt-4 flex items-center justify-between gap-4 rounded-md border border-emerald-300 bg-emerald-50 p-4">
            <div>
              <span className="block text-xs font-bold tracking-wide text-green-700 uppercase">Net Salary Payable (A − B)</span>
              <span className="mt-0.5 block text-[11.5px] font-semibold text-emerald-700">Amount in Words: <em>{netInWords}</em></span>
            </div>
            <span className="text-2xl font-extrabold text-green-700">{inr(netPay)}</span>
          </div>

          {/* Form XIX Legal Disclaimer & Signature Blocks with Seal — one row, as on the real slip */}
          <div className="mt-7 flex items-end justify-between pt-3">
            <div className="w-50 text-center">
              <div className="border-t border-dashed border-slate-500 pt-1.5 text-[11px] font-semibold text-slate-600">Employee Signature</div>
              <div className="mt-0.5 text-[9.5px] text-slate-400">Acknowledged &amp; Verified</div>
            </div>
            <div className="-rotate-2 rounded-lg border-2 border-dashed border-blue-400 bg-blue-50 px-4 py-2 text-center text-blue-700">
              <div className="text-[9px] font-extrabold tracking-widest uppercase">Ambrits IELTS &amp; PTE Academy</div>
              <div className="my-0.5 text-[11px] font-extrabold text-blue-600">★ VERIFIED PAYSLIP ★</div>
              <div className="text-[8.5px] text-slate-500">OFFICIAL PAYROLL DISBURSEMENT</div>
            </div>
            <div className="w-55 text-center">
              <div className="border-t border-dashed border-slate-500 pt-1.5 text-[11px] font-semibold text-slate-600">Authorized HR / Director Signatory</div>
              <div className="mt-0.5 text-[9.5px] text-slate-400">Ambrits Educational Management</div>
            </div>
          </div>
          <div className="mt-5 border-t border-slate-100 pt-2.5 text-center text-[10px] text-slate-400">
            This is a computer-generated salary slip issued by Ambrits IELTS &amp; PTE Training Institute pursuant to Form XIX requirements. No alteration permitted.
          </div>

          {/* Modal actions */}
          <div className="mt-6 flex justify-end gap-2.5">
            <Button variant="default" size="sm" className="font-bold" onClick={() => window.print()}><Printer /> Print / Save PDF (A4)</Button>
            <Button variant="outline" size="sm" onClick={onClose}>Close Window</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
