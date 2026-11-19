import React, { useEffect, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import PayslipPrint from './PayslipPrint';
import { db } from '../../services/HrmsDataAdapter';
import { callHrMail, payslipMailData, payslipPdfMailData, payslipTemplate, recipientEmail, pdfToBase64 } from '../../services/hrMailClient';
import { withProfileBank } from '../../services/payrollRules';
import { buildPayslipPdf } from './payslipPdf';
import { dmy, years, monthName, essMonthState, monthKeysOfYear, monthKeyOf } from './payslipArchiveRows';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const REQ_KEY = (id) => `payslipReq:${id}`;
const readReq = (id) => { try { return JSON.parse(localStorage.getItem(REQ_KEY(id)) || '[]'); } catch (_) { return []; } };
const saveReq = (id, v) => { try { localStorage.setItem(REQ_KEY(id), JSON.stringify(v)); } catch (_) { /* optional */ } };

// Sends the payslip as a PDF attachment with the HR-editable email text, then stamps the saved payslip so the list shows it
// went. Throws (and stamps nothing) when there is no personal email or the send fails. Always called after the payment is
// saved, so a mail failure never undoes a payment. Used by the HR page (SalaryPaidHistory) and Mark Paid.
export async function mailPayslip(payslip, employee) {
  const to = recipientEmail(employee);
  if (!to) throw new Error('No personal email on file.');
  const template = await payslipTemplate();
  const full = withProfileBank(payslip, employee); // department, designation and blank bank details come from the profile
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

// An employee's own saved payslips by month ("My Payslips"): ready ones open for print, missing ones can be requested from HR.
// (HR's list of every payslip is the Payments & payslips page, SalaryPaidHistory.)
export default function PayslipArchive({ employeeIds, requester }) {
  const [rows, setRows] = useState(null);
  const [year, setYear] = useState('');
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState({});
  const [asked, setAsked] = useState(() => (requester?.employeeId ? readReq(requester.employeeId) : []));
  const [err, setErr] = useState('');

  useEffect(() => {
    let live = true;
    db.getPayslips({ employeeIds }).then((r) => live && setRows(r)).catch(() => live && setRows([]));
    return () => { live = false; };
  }, [employeeIds?.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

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
