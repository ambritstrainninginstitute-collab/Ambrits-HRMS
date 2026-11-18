import React, { useEffect, useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { dmy, registerRows, REGISTER_HEADER } from './payslipArchiveRows';
import { downloadCsv } from '../../services/downloadCsv';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const timeOf = (t) => { const d = t?.toDate ? t.toDate() : null; return d ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''; };

// What was paid, when and how, cycle by cycle: HR's answer when someone says "you did not pay me". The payslip archive is the
// document for the employee; this is the evidence. A payslip typed in the archive is a payment made outside Mark Paid (paid,
// never marked), so it is listed too, tagged "Recorded later", since nobody confirmed it through the payroll password.
const refOf = (r) => r.data?.txnId || '';
const sum = (list) => list.reduce((t, r) => t + Number(r.netPay || 0), 0);

export default function SalaryPaidHistory() {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const [emp, setEmp] = useState('');
  const [month, setMonth] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [proof, setProof] = useState({ url: '', error: '' });

  useEffect(() => {
    let live = true;
    db.getPayslips({}).then((r) => live && setRows(r || [])).catch(() => { if (live) { setFailed(true); setRows([]); } });
    return () => { live = false; };
  }, []);

  const months = useMemo(() => [...new Set((rows || []).map((r) => r.monthKey))].sort().reverse(), [rows]);
  const { shown, prev } = useMemo(() => {
    const s = q.trim().toLowerCase();
    const who = (rows || []).filter((r) => (!emp || r.employeeId === emp) && (!s || `${r.name} ${r.employeeId}`.toLowerCase().includes(s)));
    const prevKey = month && months[months.indexOf(month) + 1]; // months is newest first
    return { shown: who.filter((r) => !month || r.monthKey === month), prev: prevKey ? { key: prevKey, total: sum(who.filter((r) => r.monthKey === prevKey)) } : null };
  }, [rows, month, q, months, emp]);
  const people = useMemo(() => [...new Map((rows || []).map((r) => [r.employeeId, r.name || r.employeeId])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]))), [rows]);

  // A failed AIMS booking: ask the server again, and show it as sent until the next load.
  const retry = (r) => (ev) => {
    ev.stopPropagation();
    db.retryAimsSync(r.id)
      .then(() => setRows((all) => all.map((x) => (x.id === r.id ? { ...x, aimsSyncFailed: null, aimsRetrySent: true } : x))))
      .catch((e) => setRows((all) => all.map((x) => (x.id === r.id ? { ...x, aimsSyncFailed: { ...x.aimsSyncFailed, error: e?.message || 'Retry failed' } } : x))));
  };
  const exportRegister = () => downloadCsv(`Salary_Register_${month || 'all'}.csv`, REGISTER_HEADER.join(','), registerRows(shown));

  const view = (r) => {
    setOpen(r); setProof({ url: '', error: '' });
    if (!r.paymentProof?.path) return;
    db.getPaymentProofUrl(r.paymentProof.path).then((url) => setProof({ url, error: '' })).catch(() => setProof({ url: '', error: 'The screenshot could not be opened.' }));
  };

  return (
    <div className="hrms-card hrms-span-2" data-testid="salary-paid-history">
      <h3 className="hrms-card-title"><HrmsIcon name="creditCard" size={16} /> Salary Paid History</h3>
      <div className="hrms-job-actions" style={{ flexWrap: 'wrap', margin: '8px 0 12px' }}>
        <select className="hrms-cell-input" aria-label="Cycle month" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">All cycles</option>
          {months.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="hrms-cell-input" aria-label="Employee filter" value={emp} onChange={(e) => setEmp(e.target.value)}>
          <option value="">All employees</option>
          {people.map(([id, name]) => <option key={id} value={id}>{name} ({id})</option>)}
        </select>
        <input className="hrms-cell-input" aria-label="Employee" placeholder="Search employee name or ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="hrms-btn-sm btn-print" data-testid="register-export" disabled={!shown.length} onClick={exportRegister}
          title="Every component of the payments shown, for the accountant (reconcile with AIMS Salaries)">Download salary register (CSV)</button>
      </div>
      {rows?.length > 0 && !failed && (
        <p data-testid="paid-total" style={{ margin: '0 0 10px', fontSize: 13 }}>
          <strong>{shown.length}</strong> payment{shown.length === 1 ? '' : 's'}, total <strong>{inr(sum(shown))}</strong>
          {prev && <span className="hrms-cell-muted"> · previous cycle ({prev.key}): {inr(prev.total)}</span>}
        </p>
      )}
      <p className="hrms-cell-muted" style={{ margin: '0 0 10px', fontSize: 12 }}>Paid someone but never marked it? Add it in Payslip Archive (Generate payslip) with the date and mode it was paid; it shows here as Recorded later.</p>
      {failed && <p role="alert" style={{ color: '#b91c1c' }}>Payment history could not be loaded. Check your connection and reload.</p>}
      {rows === null ? <p className="hrms-cell-muted">Loading…</p> : !failed && shown.length === 0 ? <p className="hrms-cell-muted">No payments found.</p> : !failed && (
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead><tr><th>Employee</th><th>Cycle</th><th className="amt">Paid</th><th>Paid on</th><th>Mode</th><th>Reference</th><th>Paid by</th><th>Proof</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} data-testid="paid-row" onClick={() => view(r)} style={{ cursor: 'pointer' }}>
                  <td>{r.name} <span className="hrms-cell-muted">{r.employeeId}</span></td>
                  <td>{r.cycleLabel || r.monthKey}{r.source === 'manual' && <div className="hrms-cell-muted" data-testid="recorded-later" style={{ fontSize: 11 }}>Recorded later</div>}</td>
                  <td className="amt">{inr(r.netPay)}
                    {r.aimsSyncFailed && (
                      <div data-testid="aims-failed" style={{ fontSize: 11, color: '#b91c1c' }} title={r.aimsSyncFailed.error || ''}>
                        Not in AIMS <button type="button" className="hrms-btn-sm btn-undo" data-testid="aims-retry" onClick={retry(r)}>Retry</button>
                      </div>
                    )}
                    {r.aimsRetrySent && <div className="hrms-cell-muted" style={{ fontSize: 11 }}>AIMS retry sent</div>}
                  </td>
                  <td>{dmy(r.paidDate)} {timeOf(r.paidAt)}</td>
                  <td>{r.payMethod || '—'}</td>
                  <td>{refOf(r) || '—'}</td>
                  <td>{r.paidBy || '—'}</td>
                  <td>{r.paymentProof?.path ? 'Screenshot' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <div className="hrms-modal-overlay" onClick={() => setOpen(null)}>
          <div className="hrms-modal-content" data-testid="paid-detail" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, padding: 20 }}>
            <h3 style={{ margin: '0 0 8px' }}>{open.name}: {open.cycleLabel || open.monthKey}</h3>
            <p style={{ margin: '0 0 4px' }}>Paid <strong>{inr(open.netPay)}</strong> on {dmy(open.paidDate)} {timeOf(open.paidAt)}</p>
            <p style={{ margin: '0 0 4px' }}>Mode: <strong>{open.payMethod || '—'}</strong>{refOf(open) && <> · Ref. {refOf(open)}</>}</p>
            <p style={{ margin: '0 0 10px' }}>{open.source === 'manual' ? 'Recorded later in the Payslip Archive (not through Mark Paid).' : `Marked by: ${open.paidBy || '—'}`}</p>
            {proof.url && <a href={proof.url} target="_blank" rel="noreferrer"><img src={proof.url} alt={`Payment proof for ${open.name}`} style={{ maxWidth: '100%', maxHeight: '60vh', borderRadius: 8 }} /></a>}
            {proof.error && <p role="alert" style={{ color: '#b91c1c' }}>{proof.error}</p>}
            {open.paymentProof?.path && !proof.url && !proof.error && <p className="hrms-cell-muted">Loading screenshot…</p>}
            {!open.paymentProof?.path && open.payMethod !== 'Cash' && <p className="hrms-cell-muted">No screenshot on file for this older payment.</p>}
            <div style={{ textAlign: 'right', marginTop: 12 }}><button type="button" data-testid="paid-close" className="hrms-btn-sm btn-undo" onClick={() => setOpen(null)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
