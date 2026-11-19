import React, { useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { bankOf } from '../../services/payrollRules';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const REVIEWER = 'HR Manager';
const APPROVER = 'Ambrits Academic Director';

const initials = (name = '') =>
  (name || '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'EM';

// Same employee-cell pattern as the portal's employee database tables:
// .hrms-emp-cell-name + .hrms-avatar-fallback + name / subtitle.
const EmployeeCell = ({ row }) => (
  <div className="hrms-emp-cell-name">
    <span className="hrms-avatar-fallback">{initials(row.name)}</span>
    <span>
      <strong>{row.name}</strong>
      <small>{row.department}</small>
    </span>
  </div>
);

/**
 * REVIEW STAGE — "Pending Review" checklist with bulk "Send for Approval",
 * plus an "Already Reviewed / Approved" register. Uses the portal's native
 * card / table / KPI styling.
 */
export function PayrollReviewView({
  rows, netOf, grossOf, dedOf, selection, onToggle, onToggleAll, onSend,
}) {
  const pending = rows.filter((r) => r.status === 'Draft' || r.status === 'Pending');
  const reviewed = rows.filter((r) => r.status !== 'Draft' && r.status !== 'Pending');
  const selCount = selection.length;

  return (
    <div className="hrms-mod-stack">
      <div className="hrms-card">
        <div className="hrms-ob-head" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="hrms-card-title">Pending Review ({pending.length})</h3>
            <p className="hrms-card-desc" style={{ marginBottom: 0 }}>Select employees and send for approval</p>
          </div>
          <button
            type="button"
            className="hrms-btn-sm btn-pay"
            disabled={selCount === 0}
            onClick={() => onSend(selection)}
            title={selCount === 0 ? 'Select employees to send for approval' : 'Send selected for approval'}
          >
            <HrmsIcon name="trendUp" size={13} /> Send for Approval ({selCount})
          </button>
        </div>
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={pending.length > 0 && selCount === pending.length}
                    onChange={(e) => onToggleAll(e.target.checked ? pending.map((r) => r.id) : [])}
                  />
                </th>
                <th>Employee</th>
                <th>Department</th>
                <th>Gross Earnings</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Issues</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((row) => {
                const issues = [];
                if ((row.absentDays || 0) > 0) issues.push(`${row.absentDays} absent day(s): ${row.coveredDays || 0} from paid leave, ${row.lopDays || 0} cut`);
                if (row.noAttendance) issues.push('No attendance found for this cycle');
                if ((row.lopDeduction || 0) > 0) issues.push('LOP deduction present');
                if ((row.otherDeduction || 0) > 0) issues.push('Other deduction present');
                return (
                  <tr key={row.id} className={selection.includes(row.id) ? 'hrms-row-selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selection.includes(row.id)}
                        onChange={() => onToggle(row.id)}
                      />
                    </td>
                    <td><EmployeeCell row={row} /></td>
                    <td><span className="hrms-dept-pill">{row.department}</span></td>
                    <td>{inr(grossOf(row))}</td>
                    <td>{inr(dedOf(row))}</td>
                    <td><strong>{inr(netOf(row))}</strong></td>
                    <td>
                      {issues.length === 0
                        ? <span className="hrms-issue-ok">✓</span>
                        : <span className="hrms-issue-warn">{issues.join(' · ')}</span>}
                    </td>
                  </tr>
                );
              })}
              {pending.length === 0 && (
                <tr><td colSpan={7} className="hrms-stage-empty">No drafts awaiting review — everything has been sent for approval.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="hrms-card">
        <h3 className="hrms-card-title">Already Reviewed / Approved ({reviewed.length})</h3>
        <p className="hrms-card-desc">Rows that have cleared the review checkpoint</p>
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Reviewed By</th>
                <th>Approved By</th>
                <th>Net Salary</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reviewed.map((row) => (
                <tr key={row.id}>
                  <td><EmployeeCell row={row} /></td>
                  <td>{row.reviewedBy || REVIEWER}</td>
                  <td>{row.approvedBy || (row.status === 'In Review' ? '—' : APPROVER)}</td>
                  <td><strong>{inr(netOf(row))}</strong></td>
                  <td>
                    <span className={`hrms-badge ${row.status === 'Paid' ? 'badge-paid' : row.status === 'Approved' ? 'badge-approved' : 'badge-review'}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
              {reviewed.length === 0 && (
                <tr><td colSpan={5} className="hrms-stage-empty">Nothing reviewed yet this cycle.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/**
 * APPROVAL STAGE — "Awaiting Approval" queue with per-row / bulk approve,
 * plus the "Approved / Paid" register.
 */
export function PayrollApprovalView({ rows, netOf, grossOf, onApprove, onApproveAll }) {
  const pending = rows.filter((r) => r.status === 'In Review');
  const approved = rows.filter((r) => r.status === 'Approved' || r.status === 'Paid');

  return (
    <div className="hrms-mod-stack">
      <div className="hrms-card">
        <div className="hrms-ob-head" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="hrms-card-title">Awaiting Approval ({pending.length})</h3>
            <p className="hrms-card-desc" style={{ marginBottom: 0 }}>Reviewed payrolls waiting for the Principal&apos;s sign-off</p>
          </div>
          {pending.length > 0 && (
            <button type="button" className="hrms-btn-sm btn-pay" onClick={onApproveAll} title="Approve all reviewed payrolls for payout">
              <HrmsIcon name="shieldCheck" size={13} /> Approve All ({pending.length})
            </button>
          )}
        </div>
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Reviewed By</th>
                <th>Gross Earnings</th>
                <th>Net Salary</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((row) => (
                <tr key={row.id}>
                  <td><EmployeeCell row={row} /></td>
                  <td>{row.reviewedBy || REVIEWER}</td>
                  <td>{inr((grossOf || (() => 0))(row))}</td>
                  <td><strong>{inr(netOf(row))}</strong></td>
                  <td>
                    <button type="button" className="hrms-btn-sm btn-pay" onClick={() => onApprove(row.id)} title="Sign off and approve payroll">
                      <HrmsIcon name="shieldCheck" size={13} /> Approve
                    </button>
                  </td>
                </tr>
              ))}
              {pending.length === 0 && (
                <tr><td colSpan={5} className="hrms-stage-empty">No payrolls awaiting approval.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="hrms-card">
        <h3 className="hrms-card-title">Approved / Paid ({approved.length})</h3>
        <p className="hrms-card-desc">Signed off and settled or ready for payment</p>
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Approved By</th>
                <th>Net Salary</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {approved.map((row) => (
                <tr key={row.id}>
                  <td><EmployeeCell row={row} /></td>
                  <td>{row.approvedBy || APPROVER}</td>
                  <td><strong>{inr(netOf(row))}</strong></td>
                  <td>
                    <span className={`hrms-badge ${row.status === 'Paid' ? 'badge-paid' : 'badge-approved'}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
              {approved.length === 0 && (
                <tr><td colSpan={4} className="hrms-stage-empty">No approved payrolls yet this cycle.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/**
 * PAYMENT STAGE — KPI cards (Paid / Pending / Total Payout), the pending
 * transfer queue with "Mark as Paid", and a searchable payment history.
 * KPIs reuse the portal's .hrms-kpi-card pattern.
 */
export function PayrollPaymentView({ rows, netOf, employees, onMarkPaid, onOpenHistory }) {
  const [copied, setCopied] = useState('');
  const copy = (text) => { try { navigator.clipboard?.writeText(text); setCopied(text); setTimeout(() => setCopied(''), 1500); } catch (_) { /* clipboard blocked: the number is still on screen */ } };
  const [search, setSearch] = useState('');
  const paid = rows.filter((r) => r.status === 'Paid');
  const pending = rows.filter((r) => r.status !== 'Paid'); // review/approval are optional: one-person office pays directly
  const paidTotal = paid.reduce((s, r) => s + netOf(r), 0);
  const pendingTotal = pending.reduce((s, r) => s + netOf(r), 0);

  const bankFor = (r) => bankOf(employees.find((e) => e.employeeId === r.employeeId) || r);
  const q = search.trim().toLowerCase();
  const history = paid.filter((r) => {
    if (!q) return true;
    const acct = bankFor(r).accountNumber;
    return r.name.toLowerCase().includes(q) || (r.txnId || '').toLowerCase().includes(q) || acct.includes(q);
  });

  return (
    <div className="hrms-mod-stack">
      {/* KPI cards — portal .hrms-kpi-card pattern with HRDashboard icon tiles */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-hrdash-kpi-ic" style={{ background: '#dcfce7', color: '#16a34a' }}>
            <HrmsIcon name="shieldCheck" size={20} />
          </span>
          <span className="hrms-kpi-label">Paid</span>
          <span className="hrms-kpi-val">{inr(paidTotal)}</span>
          <span className="hrms-kpi-sub">{paid.length} employee{paid.length === 1 ? '' : 's'}</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-hrdash-kpi-ic" style={{ background: '#fef3c7', color: '#d97706' }}>
            <HrmsIcon name="clock" size={20} />
          </span>
          <span className="hrms-kpi-label">Pending Payment</span>
          <span className="hrms-kpi-val">{inr(pendingTotal)}</span>
          <span className="hrms-kpi-sub">{pending.length} employee{pending.length === 1 ? '' : 's'}</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-hrdash-kpi-ic" style={{ background: '#dbe7f5', color: '#0a4ca3' }}>
            <HrmsIcon name="creditCard" size={20} />
          </span>
          <span className="hrms-kpi-label">Total Payout</span>
          <span className="hrms-kpi-val">{inr(paidTotal + pendingTotal)}</span>
          <span className="hrms-kpi-sub">{rows.length} employees</span>
        </div>
      </div>

      {/* Pending transfer queue */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">Pending Payments ({pending.length})</h3>
        <p className="hrms-card-desc">Salaries not paid yet. Paying by bank? The bank details are shown so you can copy them. Paid already in cash or UPI? Press Mark as Paid and pick the real date.</p>
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Salary cycle</th>
                <th>Pay to (bank details)</th>
                <th>Net Salary</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((row) => {
                const bank = bankFor(row);
                return (
                  <tr key={row.id}>
                    <td><EmployeeCell row={row} />{row.status !== 'Approved' && <small style={{ display: 'block', color: '#6b7280', fontSize: 11 }}>Not approved yet</small>}</td>
                    <td style={{ fontSize: 12.5 }}>{row.cycleWindowLabel || row.cycle || '—'}</td>
                    <td data-testid="pay-to-cell">
                      {bank.accountNumber || bank.bankName ? (
                        <>
                          {bank.bankName && <strong style={{ display: 'block', fontSize: 13 }}>{bank.bankName}</strong>}
                          {bank.accountNumber
                            ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><code>{bank.accountNumber}</code>
                                <button type="button" className="hrms-btn-sm btn-print" style={{ padding: '2px 8px' }} onClick={() => copy(bank.accountNumber)}>{copied === bank.accountNumber ? 'Copied ✓' : 'Copy'}</button></span>
                            : <small style={{ display: 'block', color: '#b45309', fontSize: 11.5 }}>Account number missing: add it in the employee profile</small>}
                          {bank.ifsc && <small style={{ display: 'block', color: '#6b7280', fontSize: 11.5 }}>IFSC {bank.ifsc}</small>}
                        </>
                      ) : (
                        <small style={{ color: '#6b7280', fontSize: 12 }}>No bank details on the profile.<br />Fine for cash or UPI; for a bank transfer add them in Employee Management.</small>
                      )}
                    </td>
                    <td><strong>{inr(netOf(row))}</strong></td>
                    <td>
                      <button
                        type="button"
                        className="hrms-btn-sm btn-pay"
                        onClick={() => onMarkPaid(row.id)}
                        title="Mark salary transfer as paid and log transaction ID"
                      >
                        <HrmsIcon name="trendUp" size={13} /> Mark as Paid
                      </button>
                    </td>
                  </tr>
                );
              })}
              {pending.length === 0 && (
                <tr><td colSpan={5} className="hrms-stage-empty">No pending transfers — every approved salary is settled.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment history */}
      <div className="hrms-card">
        <div className="hrms-ob-head" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="hrms-card-title">Paid in this cycle ({paid.length})</h3>
            <p className="hrms-card-desc" style={{ marginBottom: 0 }}>Salaries already settled in the current salary cycle.{onOpenHistory && <> Older months and every payment: <button type="button" data-testid="open-full-history" className="hrms-btn-sm btn-print" style={{ marginLeft: 4 }} onClick={onOpenHistory}>See all payments →</button></>}</p>
          </div>
          <input
            type="text"
            className="hrms-directory-search"
            style={{ maxWidth: 260 }}
            placeholder="Search by name or TXN ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Bank Account</th>
                <th>Amount</th>
                <th>Pay Date</th>
                <th>Method</th>
                <th>Transaction ID</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => {
                const bank = bankFor(row);
                return (
                  <tr key={row.id}>
                    <td><EmployeeCell row={row} /></td>
                    <td><code>{bank.accountNumber || '—'}</code></td>
                    <td><strong>{inr(netOf(row))}</strong></td>
                    <td>{row.paidDate ? row.paidDate.split('-').reverse().join('-') : '—'}</td>
                    <td>{row.payMethod || 'Bank Transfer'}</td>
                    <td><code>{row.txnId || '—'}</code></td>
                    <td><span className="hrms-badge badge-paid">✓ Paid</span></td>
                  </tr>
                );
              })}
              {history.length === 0 && (
                <tr><td colSpan={7} className="hrms-stage-empty">{q ? `No payments match “${search}”.` : 'No salary paid yet in this cycle. Paid ones appear here, and every past payment is under "See all payments".'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
