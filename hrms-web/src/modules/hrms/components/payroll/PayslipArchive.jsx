import React, { useEffect, useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import PayslipPrint from './PayslipPrint';
import PayslipGenerateForm from './PayslipGenerateForm';
import { db } from '../../services/HrmsDataAdapter';
import { callHrMail, payslipMailData, payslipPdfMailData, payslipTemplate, recipientEmail, maskEmail, pdfToBase64 } from '../../services/hrMailClient';
import { withProfileBank } from '../../services/payrollRules';
import { buildPayslipPdf } from './payslipPdf';
import { dmy, years, monthName, filterPayslips, emptyMessage, essMonthState, monthKeysOfYear, monthKeyOf } from './payslipArchiveRows';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const REQ_KEY = (id) => `payslipReq:${id}`;
const readReq = (id) => { try { return JSON.parse(localStorage.getItem(REQ_KEY(id)) || '[]'); } catch (_) { return []; } };
const saveReq = (id, v) => { try { localStorage.setItem(REQ_KEY(id), JSON.stringify(v)); } catch (_) { /* optional */ } };

// Sends the notice, then stamps the saved payslip so the archive shows it went. Throws (and stamps nothing) when there is
// no personal email or the send fails. Always called after the payment is saved, so a mail failure never undoes a payment.
export async function mailPayslip(payslip, employee) {
  const to = recipientEmail(employee);
  if (!to) throw new Error('No personal email on file.');
  const template = await payslipTemplate();
  const full = withProfileBank(payslip, employee); // blank bank details on the payslip come from the profile
  const mail = payslipMailData({ to, payslip: full, template });
  if (template.attachPdf === false) await callHrMail(mail);
  else {
    let pdf;
    try { pdf = await buildPayslipPdf(full, { note: template.pdfNote ?? undefined }); }
    catch (e) { throw new Error('Could not make the payslip PDF. Try again, or switch off the PDF attachment in Settings → Payslip email.'); }
    const who = String(full.name || 'Employee').replace(/[^\w]+/g, '_');
    await callHrMail(payslipPdfMailData({ ...mail.payload, pdfBase64: pdfToBase64(pdf), fileName: `Payslip_${who}_${monthKeyOf(full) || 'month'}.pdf` }));
  }
  await db.markPayslipMailed(payslip, to); // false = the payment was undone meanwhile: nothing to stamp
  return to;
}

// Saved payslips by month. Staff pass `employeeIds` (their own only) + `requester` (to ask HR for a missing month);
// HR passes none and also gets the employee box, pending requests, "Generate payslip" and "Save paid payslips".
export default function PayslipArchive({ employeeIds, requester, onSavePaid }) {
  const [rows, setRows] = useState(null);
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [q, setQ] = useState('');
  const [employeeId, setEmployeeId] = useState(() => (!employeeIds ? new URLSearchParams(window.location.search).get('emp') || '' : '')); // ?emp= from the profile's Payslips link
  const [open, setOpen] = useState(null);
  const [tick, setTick] = useState(0);
  const [reqs, setReqs] = useState([]);
  const [gen, setGen] = useState(null); // HR form prefill: {} or { employeeId, monthKey, alertId }
  const [busy, setBusy] = useState({});
  const [asked, setAsked] = useState(() => (requester?.employeeId ? readReq(requester.employeeId) : []));
  const [err, setErr] = useState('');
  const [del, setDel] = useState(''); // payslip id awaiting the second (confirming) click
  const admin = !employeeIds;
  const mail = async (r) => {
    if (busy[r.id]) return;
    setBusy((b) => ({ ...b, [r.id]: true })); setErr('');
    try {
      const emp = (await db.getEmployees()).find((e) => e.employeeId === r.employeeId);
      const to = await mailPayslip({ ...r.data, paymentProof: r.paymentProof || null, paidBy: r.paidBy || null }, emp);
      setErr(`✅ Sent successfully: ${r.name}'s payslip was emailed to ${maskEmail(to)}.`);
      db.notifyHr({ type: 'payslip', title: 'Payslip emailed', body: `${r.name}: ${r.monthKey} sent to ${maskEmail(to)}`, link: '/hrms/payroll/history' }).catch(() => {});
      setTick((t) => t + 1);
    } catch (e) {
      setErr(`❌ Failed: ${r.name}'s payslip was not sent. ${e?.message || 'Could not send the mail.'}`);
      db.notifyHr({ type: 'payslip', title: 'Payslip email failed', body: `${r.name}: ${r.monthKey} not sent`, link: '/hrms/payroll/history' }).catch(() => {});
    }
    setBusy((b) => ({ ...b, [r.id]: false }));
  };

  useEffect(() => {
    let live = true;
    db.getPayslips(admin ? {} : { employeeIds }).then((r) => live && setRows(r)).catch(() => live && setRows([]));
    if (admin) db.getPayslipRequests().then((r) => live && setReqs(r || [])).catch(() => live && setReqs([]));
    return () => { live = false; };
  }, [admin, employeeIds?.join('|'), tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => filterPayslips(rows || [], { year, month, q, employeeId }), [rows, year, month, q, employeeId]);
  const people = useMemo(() => [...new Map((rows || []).map((r) => [r.employeeId, r.name || r.employeeId])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]))), [rows]); // everyone with a saved payslip, leavers included

  const request = async (monthKey) => {
    if (busy[monthKey] || !requester) return;
    setBusy((b) => ({ ...b, [monthKey]: true })); setErr('');
    try {
      await db.requestPayslip({ ...requester, monthKey });
      const next = [...new Set([...asked, monthKey])];
      setAsked(next); saveReq(requester.employeeId, next);
    } catch (e) { setErr(e?.message || 'Could not send the request.'); }
    setBusy((b) => ({ ...b, [monthKey]: false }));
  };

  if (!admin) {
    const yrs = years(rows || []);
    const y = Number(year) || yrs[0];
    const byKey = Object.fromEntries((rows || []).map((r) => [r.monthKey, r]));
    return (
      <div className="hrms-card hrms-span-2" data-testid="payslip-archive">
        <h3 className="hrms-card-title"><HrmsIcon name="fileText" size={16} /> My Payslips</h3>
        <div className="hrms-job-actions" style={{ margin: '8px 0 12px' }}>
          <select className="hrms-cell-input" aria-label="Year" value={y} onChange={(e) => setYear(e.target.value)}>
            {yrs.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        {err && <p role="alert" style={{ color: '#b91c1c', margin: '0 0 8px' }}>{err}</p>}
        {rows === null ? <p className="hrms-cell-muted">Loading…</p> : (
          <ul data-testid="payslip-months" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
            {monthKeysOfYear(y).map((k) => {
              const st = essMonthState(k, rows, asked); const r = byKey[k];
              return (
                <li key={k} data-testid="payslip-month" data-state={st}
                  style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between', padding: '10px 12px', border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 10 }}>
                  <div style={{ minWidth: 140 }}>
                    <strong>{monthName(k.slice(5))} {y}</strong>
                    <div className="hrms-cell-muted" style={{ fontSize: 12 }}>
                      {st === 'ready' ? `Net ${inr(r.netPay)}${r.paidDate ? ` · Paid ${dmy(r.paidDate)}` : ''}` : st === 'requested' ? 'Requested: HR will generate it' : 'Not generated yet'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {st === 'ready' && <>
                      <button type="button" className="hrms-btn-sm btn-print" onClick={() => setOpen(r.data)}><HrmsIcon name="downloadIn" size={13} /> Download</button>
                      <button type="button" className="hrms-btn-sm btn-print" onClick={() => setOpen(r.data)}>Print</button>
                    </>}
                    {st === 'requested' && <button type="button" className="hrms-btn-sm" disabled>Requested</button>}
                    {st === 'missing' && requester && (
                      <button type="button" className="hrms-btn-sm btn-pay" data-testid="payslip-request-btn" disabled={!!busy[k]} onClick={() => request(k)}>
                        {busy[k] ? 'Sending…' : 'Request payslip'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {open && <PayslipPrint payslipData={open} onClose={() => setOpen(null)} />}
      </div>
    );
  }

  return (
    <div className="hrms-card hrms-span-2" data-testid="payslip-archive">
      <h3 className="hrms-card-title"><HrmsIcon name="fileText" size={16} /> Payslip Archive</h3>
      {reqs.length > 0 && (
        <div data-testid="payslip-requests" style={{ margin: '8px 0', padding: 10, border: '1px solid #f59e0b', borderRadius: 10, background: 'rgba(245,158,11,.08)' }}>
          <strong>Payslip requests ({reqs.length})</strong>
          {reqs.map((a) => (
            <div key={a.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
              <span>{a.employeeName} <span className="hrms-cell-muted">{a.employeeId}</span> · {monthName(String(a.monthKey).slice(5))} {String(a.monthKey).slice(0, 4)}</span>
              <button type="button" className="hrms-btn-sm btn-pay" onClick={() => setGen({ employeeId: a.employeeId, monthKey: a.monthKey, alertId: a.id })}>Generate payslip</button>
            </div>
          ))}
        </div>
      )}
      <div className="hrms-job-actions" style={{ flexWrap: 'wrap', margin: '8px 0 12px' }}>
        <select className="hrms-cell-input" aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">All years</option>
          {years(rows || []).map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className="hrms-cell-input" aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">All months</option>
          {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{monthName(i + 1)}</option>)}
        </select>
        {admin && (
          <select className="hrms-cell-input" aria-label="Employee filter" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">All employees</option>
            {people.map(([id, name]) => <option key={id} value={id}>{name} ({id})</option>)}
          </select>
        )}
        <input className="hrms-cell-input" aria-label="Employee" placeholder="Search employee name or ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="hrms-btn-sm btn-print" data-testid="payslip-generate" onClick={() => setGen({})}>Generate payslip for month</button>
        {onSavePaid && (
          <button type="button" className="hrms-btn-sm btn-pay" data-testid="payslip-save-paid"
            onClick={async () => { await onSavePaid(); setTick((t) => t + 1); }}>
            Save paid payslips to archive
          </button>
        )}
      </div>
      {gen && <PayslipGenerateForm key={`${gen.employeeId}|${gen.monthKey}|${gen.data ? 'e' : ''}`} prefill={gen} onClose={() => setGen(null)} onDone={(msg) => { setGen(null); setErr(msg || ''); setTick((t) => t + 1); }} />}
      {err && <p role="status" data-testid="payslip-note" style={{ margin: '0 0 8px', fontWeight: 600, color: err.startsWith('❌') ? '#b91c1c' : err.startsWith('✅') ? '#15803d' : undefined }}>{err}</p>}
      {rows === null ? <p className="hrms-cell-muted">Loading…</p> : shown.length === 0 ? (
        <p className="hrms-cell-muted" data-testid="payslip-empty">
          {emptyMessage({ year, month, hasAny: rows.length > 0, admin })}
        </p>
      ) : (
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead><tr><th>Month</th><th>Employee</th><th>Pay period</th><th>Paid on</th><th className="amt">Net pay</th><th /></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} data-testid="payslip-row">
                  <td>{monthName(r.month)} {r.year}</td>
                  <td>{r.name} <span className="hrms-cell-muted">{r.employeeId}</span></td>
                  <td>{r.cycleLabel || '—'}</td>
                  <td>{(r.paidDate || r.data?.paidDate) ? `${dmy(r.paidDate || r.data.paidDate)}${(r.payMethod || r.data?.payMethod) ? ` · ${r.payMethod || r.data.payMethod}` : ''}` : '—'}{r.data?.mailedAt && <div className="hrms-cell-muted" data-testid="payslip-mailed" style={{ fontSize: 12 }}>Mailed {dmy(r.data.mailedAt)}</div>}</td>
                  <td className="amt">{inr(r.netPay)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" className="hrms-btn-sm btn-print" onClick={() => setOpen(r.data)}>View</button>{' '}
                    <button type="button" className="hrms-btn-sm btn-print" data-testid="payslip-mail" disabled={!!busy[r.id]} onClick={() => mail(r)}>{busy[r.id] ? 'Sending…' : r.data?.mailedAt ? 'Mail again' : 'Mail'}</button>{' '}
                    <button type="button" className="hrms-btn-sm btn-print" data-testid="payslip-edit" onClick={() => setGen({ employeeId: r.employeeId, monthKey: r.monthKey, data: { ...r.data, paymentProof: r.paymentProof || null, paidBy: r.paidBy || null } })}>Edit</button>{' '}
                    {/* Only a typed (manual) payslip is deleted here; a payroll payment is withdrawn with Undo payment on the payroll sheet. */}
                    {r.source === 'manual' && (
                      <button type="button" className="hrms-btn-sm btn-undo" data-testid="payslip-delete"
                        onClick={() => (del === r.id
                          ? db.deletePayslip({ employeeId: r.employeeId, cycleEndDate: `${r.monthKey}-01` }).then(() => { setDel(''); setTick((t) => t + 1); }).catch((e) => setErr(e?.message || 'Could not delete.'))
                          : setDel(r.id))}>
                        {del === r.id ? 'Confirm delete' : 'Delete'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <PayslipPrint payslipData={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
