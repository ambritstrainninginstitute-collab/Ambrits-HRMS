import * as React from 'react';
import { Banknote, Clock, Search, ShieldCheck, Plus, Paperclip, X } from 'lucide-react';
import { AvatarTemplate } from '../components/PageHeaderTemplate';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { formatINR, EXPENSE_CATEGORIES } from '../data/hrmsTypes';

/**
 * ExpenseClaimsTemplate — content mirror of the REAL 'Expense Claims' screen
 * (ExpenseModule.jsx): 3 metric cards (Total Expense Claims / Pending Approval
 * (Tier 1 & 2) / Total Reimbursed) → claims table with filter buttons
 * (All Claims / Pending / Reimbursed + Submit Expense Claim) and the exact
 * real columns (Expense & Merchant, Claimant, Amount, Date Incurred,
 * Approval Stage, Actions) with the real two-tier pipeline statuses
 * (Pending_Manager → Pending_Finance → Approved → Reimbursed), then the real
 * 'Submit New Expense Claim' modal fields and the Review & Approval modal.
 * UI only.
 */

const CLAIMS = [
  { id: 'exp-1', title: 'Travel reimbursement for student counseling drive', merchant: 'Uber', category: 'Travel & Fuel', employeeName: 'AL Hannan', employeeId: 'AMB-002', department: 'Counseling', amount: 1240, incurredDate: '2026-09-26', status: 'Pending_Manager', receipt: true, history: [{ actorName: 'AL Hannan', actorRole: 'Employee', action: 'submit', comments: 'Submitted new expense claim' }] },
  { id: 'exp-2', title: 'IELTS mock test stationery bundle', merchant: 'Amazon', category: 'Office & Stationery', employeeName: 'Habiba', employeeId: 'AMB-001', department: 'Counseling', amount: 860, incurredDate: '2026-09-24', status: 'Pending_Finance', receipt: true, history: [{ actorName: 'Habiba', actorRole: 'Employee', action: 'submit', comments: 'Submitted new expense claim' }, { actorName: 'SYID', actorRole: 'Manager', action: 'approve', comments: 'Verified receipts — approved' }] },
  { id: 'exp-3', title: 'Housekeeping supplies refill', merchant: 'Local Store', category: 'Miscellaneous', employeeName: 'Sabita', employeeId: 'AMB-005', department: 'Housekeeping', amount: 2100, incurredDate: '2026-09-21', status: 'Approved', receipt: false, history: [{ actorName: 'Sabita', actorRole: 'Employee', action: 'submit', comments: 'Submitted new expense claim' }, { actorName: 'SYID', actorRole: 'Manager', action: 'approve', comments: 'Approved' }, { actorName: 'Ambrits Administration', actorRole: 'Director / Admin', action: 'approve', comments: 'Final approval' }] },
  { id: 'exp-4', title: 'Trainer certification subscription', merchant: 'Coursera', category: 'Software & Subscriptions', employeeName: 'Safa Mahveen', employeeId: 'AMB-003', department: 'Trainer', amount: 4500, incurredDate: '2026-09-12', status: 'Reimbursed', paymentReference: 'TXN-UPI-9848123', receipt: true, history: [{ actorName: 'Safa Mahveen', actorRole: 'Employee', action: 'submit', comments: 'Submitted new expense claim' }, { actorName: 'Ambrits Administration', actorRole: 'Director / Admin', action: 'reimburse', comments: 'Settled via UPI' }] },
  { id: 'exp-5', title: 'Overseas client visit fuel', merchant: 'Fuel Station', category: 'Travel & Fuel', employeeName: 'SYID', employeeId: 'AMB-004', department: 'Overseas', amount: 1750, incurredDate: '2026-09-18', status: 'Rejected', receipt: true, history: [{ actorName: 'SYID', actorRole: 'Employee', action: 'submit', comments: 'Submitted new expense claim' }, { actorName: 'Rasshad Ahmed', actorRole: 'Director / Admin', action: 'reject', comments: 'Missing receipt for toll segment' }] },
  { id: 'exp-6', title: 'Cafeteria refreshments — parent seminar', merchant: 'Cafe', category: 'Food & Refreshments', employeeName: 'Habiba', employeeId: 'AMB-001', department: 'Counseling', amount: 1180, incurredDate: '2026-09-28', status: 'Draft', receipt: false, history: [] },
];

const STAGE_META = {
  Pending_Manager: { label: 'Tier 1: Manager Review', cls: 'bg-amber-100 text-amber-700' },
  Pending_HR: { label: 'Tier 2: HR/Admin Review', cls: 'bg-blue-100 text-blue-700' },
  Pending_Admin: { label: 'Tier 2: HR/Admin Review', cls: 'bg-blue-100 text-blue-700' },
  Pending_Finance: { label: 'Tier 2: Finance Review', cls: 'bg-violet-100 text-violet-700' },
  Approved: { label: 'Fully Approved', cls: 'bg-emerald-100 text-emerald-700' },
  Reimbursed: { label: 'Reimbursed / Paid', cls: 'bg-teal-100 text-teal-700' },
  Rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-700' },
  Draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600' },
};

const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const totalClaimed = CLAIMS.reduce((s, e) => s + e.amount, 0);
const pendingAmount = CLAIMS.filter((e) => e.status.startsWith('Pending')).reduce((s, e) => s + e.amount, 0);
const pendingCount = CLAIMS.filter((e) => e.status.startsWith('Pending')).length;
const reimbursedTotal = CLAIMS.filter((e) => e.status === 'Reimbursed').reduce((s, e) => s + e.amount, 0);

/** Actions cell — mirrors the real role/status-driven action buttons. */
function ActionsCell({ claim }) {
  if (claim.status === 'Draft') return <Button variant="outline" size="sm" className="h-7 text-[11px]">Submit Claim</Button>;
  if (claim.status === 'Pending_Manager') {
    return (
      <span className="flex justify-end gap-1.5">
        <Button variant="default" size="sm" className="h-7 text-[11px]">Approve</Button>
        <Button variant="outline" size="sm" className="h-7 text-[11px]">Reject</Button>
      </span>
    );
  }
  if (claim.status.startsWith('Pending_')) {
    return (
      <span className="flex justify-end gap-1.5">
        <Button variant="default" size="sm" className="h-7 bg-emerald-600 text-[11px] hover:bg-emerald-700">Approve (Final)</Button>
        <Button variant="outline" size="sm" className="h-7 text-[11px]">Reject</Button>
      </span>
    );
  }
  if (claim.status === 'Approved') return <Button variant="default" size="sm" className="h-7 bg-teal-700 text-[11px] hover:bg-teal-800">Reimburse</Button>;
  return <span className="text-muted text-[11px] italic">{claim.employeeId === 'AMB-001' ? 'Your Claim (In Review)' : 'Read-only'}</span>;
}

export function ExpenseClaimsTemplate() {
  const [tab, setTab] = React.useState('all');
  // Real module keeps the claim form hidden; it opens from the toolbar button.
  const [showSubmitModal, setShowSubmitModal] = React.useState(false);
  const filtered = tab === 'pending' ? CLAIMS.filter((e) => e.status.startsWith('Pending') || e.status === 'Draft')
    : tab === 'reimbursed' ? CLAIMS.filter((e) => e.status === 'Reimbursed')
    : CLAIMS;

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Employee Expense Claims & Reimbursements" description="Two-tier approval pipeline: Manager review → Finance/Admin review → Reimbursement" />

      {/* Metrics row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Banknote className="size-4.5" /></span>
            <div>
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Expense Claims</p>
              <p className="text-ink text-xl font-extrabold">{formatINR(totalClaimed)}</p>
              <p className="text-muted text-[11px]">{CLAIMS.length} claims submitted</p>
            </div>
          </div>
        </div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600"><Clock className="size-4.5" /></span>
            <div>
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Pending Approval (Tier 1 &amp; 2)</p>
              <p className="text-xl font-extrabold text-amber-600">{formatINR(pendingAmount)}</p>
              <p className="text-muted text-[11px]">{pendingCount} awaiting signoff</p>
            </div>
          </div>
        </div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><ShieldCheck className="size-4.5" /></span>
            <div>
              <p className="text-muted text-[11px] font-bold tracking-wide uppercase">Total Reimbursed</p>
              <p className="text-xl font-extrabold text-emerald-600">{formatINR(reimbursedTotal)}</p>
              <p className="text-muted text-[11px]">Settled payouts</p>
            </div>
          </div>
        </div>
      </div>

      {/* Claims table with filter toolbar */}
      <div className="bg-card border-line overflow-hidden rounded-xl border shadow-sm">
        <div className="border-line flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {[['all', `All Claims (${CLAIMS.length})`], ['pending', `Pending (${pendingCount})`], ['reimbursed', 'Reimbursed']].map(([key, label]) => (
              <button key={key} type="button" onClick={() => setTab(key)} className={cn('rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors', tab === key ? 'border-primary bg-primary/5 text-primary' : 'border-line text-muted hover:border-primary/30')}>{label}</button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              {/* Real DataTable toolbar: magnifier inside the search field */}
              <Search className="text-muted pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
              <input placeholder="Search expense title, merchant, claimant..." className="border-line w-64 rounded-lg border py-1.5 pl-8 pr-3 text-xs" />
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{CLAIMS.length} records</span>
            <Button variant="default" size="sm" className="font-bold" onClick={() => setShowSubmitModal(true)}><Plus /> Submit Expense Claim</Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-215 text-xs">
            <thead>
              <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                <th className="px-4 py-2.5">Expense &amp; Merchant</th>
                <th className="px-4 py-2.5">Claimant</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5">Date Incurred</th>
                <th className="px-4 py-2.5">Approval Stage</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-line border-t hover:bg-surface/50">
                  <td className="px-4 py-3">
                    <p className="text-ink flex items-center gap-1 text-[13px] font-bold">{r.title}{r.receipt && <Paperclip className="text-primary size-3" />}</p>
                    <p className="text-muted text-[11px]">{r.merchant} • {r.category}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2.5">
                      <AvatarTemplate name={r.employeeName} size="sm" />
                      <span>
                        <span className="block text-[12px] font-semibold">{r.employeeName}</span>
                        <span className="text-muted block text-[10px]">{r.employeeId} • {r.department}</span>
                      </span>
                    </span>
                  </td>
                  <td className="text-ink px-4 py-3 text-right text-[13px] font-bold">{formatINR(r.amount)}</td>
                  <td className="px-4 py-3">{fmtDate(r.incurredDate)}</td>
                  <td className="px-4 py-3"><span className={cn('inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold', STAGE_META[r.status]?.cls)}>{STAGE_META[r.status]?.label || r.status}</span></td>
                  <td className="px-4 py-3 text-right"><ActionsCell claim={r} /></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={6} className="text-muted px-4 py-8 text-center text-xs">No expense claims found matching this view.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submit New Expense Claim — overlay modal, opens from the toolbar button (real anatomy: Employee Claimant → Expense Title → Category/Amount → Date/Merchant → Description → Receipt ≤5MB) */}
      {showSubmitModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowSubmitModal(false)}>
      <div className="bg-card border-line flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Banknote className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Submit New Expense Claim</h3>
            <p className="text-xs text-white/75">Two-tier approval — manager review, then finance/admin reimbursement.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowSubmitModal(false)}><X className="size-4.5" /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Employee Claimant</span>
            <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">
              {['AL Hannan (AMB-002) — Counseling', 'Habiba (AMB-001) — Counseling', 'Safa Mahveen (AMB-003) — Trainer', 'SYID (AMB-004) — Overseas', 'Sabita (AMB-005) — Housekeeping'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Expense Title *</span>
            <input placeholder="e.g. Travel reimbursement for student counseling drive" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Category *</span>
              <select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Amount (₹) *</span>
              <input type="number" placeholder="0" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
            </label>
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Date Incurred *</span>
              <input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
            </label>
            <label className="block">
              <span className="text-ink mb-1 block text-xs font-semibold">Merchant / Vendor *</span>
              <input placeholder="e.g. Uber / Fuel Station / Amazon" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
            </label>
          </div>
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Description / Justification</span>
            <textarea rows={2} placeholder="Additional context or purpose for this institute expense..." className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
          </label>
          <label className="block">
            <span className="text-ink mb-1 block text-xs font-semibold">Receipt / Bill (image or PDF, max 5MB)</span>
            <input type="file" className="border-line w-full rounded-lg border px-3 py-1.5 text-xs" />
          </label>
          <div className="mt-2 flex justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setShowSubmitModal(false)}>Cancel</Button>
            <Button variant="default" size="sm">Submit Claim</Button>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Review & Approval modal (content, shown inline as template) */}
      <div className="bg-card border-line max-w-md rounded-xl border p-6 shadow-sm">
        <h3 className="text-ink text-[15px] font-bold">Approve Expense Claim</h3>
        <div className="bg-surface border-line mt-3 rounded-lg border p-3.5 text-xs">
          <p className="text-ink font-semibold">IELTS mock test stationery bundle</p>
          <p className="text-muted mt-0.5">Claimant: Habiba (AMB-001) • {formatINR(860)}</p>
          <p className="text-muted mt-0.5">Current Stage: <span className="font-semibold">Pending_Finance</span></p>
          <p className="mt-1.5"><span className="text-primary text-[11px] font-semibold">View Receipt →</span></p>
        </div>
        <label className="mt-4 block">
          <span className="text-ink mb-1 block text-xs font-semibold">Reviewer Remarks</span>
          <input placeholder="Optional notes for audit log" className="border-line w-full rounded-lg border px-3 py-2 text-xs" />
        </label>
        <div className="mt-5 flex justify-end gap-2.5">
          <Button variant="outline" size="sm">Cancel</Button>
          <Button variant="default" size="sm" className="font-semibold">Confirm Approval</Button>
        </div>
      </div>
    </div>
  );
}
