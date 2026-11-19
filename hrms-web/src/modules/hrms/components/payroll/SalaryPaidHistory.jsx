import React, { useEffect, useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { dmy, registerRows, REGISTER_HEADER, paymentsByDay, monthName } from './payslipArchiveRows';
import { downloadCsv } from '../../services/downloadCsv';
import PayslipGenerateForm from './PayslipGenerateForm';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const timeOf = (t) => { const d = t?.toDate ? t.toDate() : null; return d ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''; };

// What was paid, when and how, cycle by cycle: HR's answer when someone says "you did not pay me". The payslip archive is the
// document for the employee; this is the evidence. A payslip typed in the archive is a payment made outside Mark Paid (paid,
// never marked), so it is listed too, tagged "Recorded later", since nobody confirmed it through the payroll password.
const refOf = (r) => r.data?.txnId || '';
const monthLabel = (k) => (/^\d{4}-\d{2}$/.test(k || '') ? `${monthName(k.slice(5))} ${k.slice(0, 4)}` : k || '');
const initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const MODE_TONE = { Cash: ['#FEF3C7', '#92400E'], UPI: ['#EDE9FE', '#5B21B6'] };
const modeChip = (m) => { const [bg, fg] = MODE_TONE[m] || ['#DBEAFE', '#1E40AF']; return m ? <span style={{ background: bg, color: fg, borderRadius: 999, padding: '2px 10px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{m}</span> : '—'; };
const fieldLabel = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600, color: 'var(--hrms-muted, #64748b)', flex: '1 1 150px', minWidth: 0 };
const sum = (list) => list.reduce((t, r) => t + Number(r.netPay || 0), 0);

export default function SalaryPaidHistory({ due = [], onPay }) {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const [emp, setEmp] = useState('');
  const [month, setMonth] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [mode, setMode] = useState(''); // Cash / UPI / Bank Transfer ...
  const [more, setMore] = useState(false); // the date and payment-mode filters live in a panel
  const [group, setGroup] = useState('day'); // list grouped by the day paid, or by salary month
  const [open, setOpen] = useState(null);
  const [proof, setProof] = useState({ url: '', error: '' });
  const [form, setForm] = useState(null); // {} = record a past payment; { employeeId, monthKey, data } = edit one
  const [note, setNote] = useState('');
  const [choose, setChoose] = useState(false); // Record a payment: pick a salary due on the sheet, or an older month
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    db.getPayslips({}).then((r) => live && setRows(r || [])).catch(() => { if (live) { setFailed(true); setRows([]); } });
    return () => { live = false; };
  }, [tick]);

  const months = useMemo(() => [...new Set((rows || []).map((r) => r.monthKey))].sort().reverse(), [rows]);
  const { shown, prev, perMonth } = useMemo(() => {
    const s = q.trim().toLowerCase();
    const inRange = (r) => { const d = String(r.paidDate || r.data?.paidDate || '').slice(0, 10); return (!from || d >= from) && (!to || d <= to); };
    const who = (rows || []).filter((r) => (!emp || r.employeeId === emp) && (!mode || r.payMethod === mode) && (!s || `${r.name} ${r.employeeId}`.toLowerCase().includes(s)) && inRange(r));
    const prevKey = month && months[months.indexOf(month) + 1]; // months is newest first
    // totals per month ignore the month filter itself, so the month chips always show every month
    const perMonth = new Map();
    who.forEach((r) => { const m = perMonth.get(r.monthKey) || { total: 0, count: 0 }; m.total += Number(r.netPay || 0); m.count += 1; perMonth.set(r.monthKey, m); });
    return { shown: who.filter((r) => !month || r.monthKey === month), perMonth, prev: prevKey ? { key: prevKey, total: perMonth.get(prevKey)?.total || 0 } : null };
  }, [rows, month, q, months, emp, from, to, mode]);
  const byDay = useMemo(() => paymentsByDay(shown), [shown]);
  // the same list grouped by salary month instead (newest month first), each with its own total
  const byMonth = useMemo(() => {
    const g = new Map();
    shown.forEach((r) => { if (!g.has(r.monthKey)) g.set(r.monthKey, []); g.get(r.monthKey).push(r); });
    return [...g].sort(([x], [y]) => String(y).localeCompare(String(x))).map(([key, list]) => ({ day: key, list: [...list].sort((x, y) => String(x.name).localeCompare(String(y.name))), total: sum(list), month: true }));
  }, [shown]);
  const groups = group === 'month' ? byMonth : byDay;
  const modes = useMemo(() => [...new Set((rows || []).map((r) => r.payMethod).filter(Boolean))].sort(), [rows]);
  // quick paid-date ranges
  const preset = (kind) => {
    const n = new Date(); const key = (d) => d.toLocaleDateString('en-CA');
    const y = n.getFullYear(); const m = n.getMonth();
    const r = kind === 'this' ? [new Date(y, m, 1), new Date(y, m + 1, 0)]
      : kind === 'last' ? [new Date(y, m - 1, 1), new Date(y, m, 0)]
      : kind === 'three' ? [new Date(y, m - 2, 1), new Date(y, m + 1, 0)]
      : [new Date(y, 0, 1), new Date(y, 11, 31)];
    setFrom(key(r[0])); setTo(key(r[1])); setMonth('');
  };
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <h3 className="hrms-card-title" style={{ margin: 0 }}><HrmsIcon name="creditCard" size={16} /> Payment History</h3>
          <p className="hrms-cell-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>Every salary paid. Pick a month above, or switch to "Salary month" to see it month by month. Forgot a cash or UPI payment? Press Record a payment. Click a row to see or edit it.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="hrms-btn-sm btn-print" data-testid="past-month-payslip" style={{ minHeight: 44 }} onClick={() => { setNote(''); setChoose(false); setForm({}); }}>Payslip for a past month</button>
        <button type="button" className="hrms-btn-sm btn-pay" data-testid="record-past-payment" style={{ minHeight: 44 }} onClick={() => { setNote(''); if (due.length && onPay) setChoose(true); else setForm({}); }}>+ Record a payment</button>
        </div>
      </div>
      {rows?.length > 0 && !failed && (
        <div className="hrms-grid-4" data-testid="history-kpis" style={{ margin: '12px 0' }}>
          {[['Total paid', inr(sum(shown))], ['Payments', shown.length], ['Employees', new Set(shown.map((r) => r.employeeId)).size], ['Recorded later', shown.filter((r) => r.source === 'manual').length]].map(([l, v]) => (
            <div key={l} className="hrms-kpi-card" style={{ padding: 12 }}><span className="hrms-kpi-label">{l}</span><span className="hrms-kpi-val" style={{ fontSize: 20 }}>{v}</span></div>
          ))}
        </div>
      )}
      {choose && (
        <div data-testid="record-choose" style={{ border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 10, padding: 12, margin: '8px 0 12px' }}>
          <strong style={{ display: 'block', marginBottom: 6 }}>Which salary did you pay?</strong>
          {due.map((d) => (
            <button key={d.id} type="button" className="hrms-btn-sm btn-print" data-testid="record-due" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', minHeight: 44, marginBottom: 6 }}
              onClick={() => { setChoose(false); onPay(d.id); }}>
              <span>{d.name} <span className="hrms-cell-muted">{d.cycle}</span></span><strong>{inr(d.net)}</strong>
            </button>
          ))}
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button type="button" className="hrms-btn-sm btn-undo" data-testid="record-older" style={{ minHeight: 44 }} onClick={() => { setChoose(false); setForm({}); }}>An older month (before HRMS)</button>
            <button type="button" className="hrms-btn-sm btn-undo" style={{ minHeight: 44 }} onClick={() => setChoose(false)}>Cancel</button>
          </div>
        </div>
      )}
      {form && <PayslipGenerateForm key={form.data ? `e-${form.employeeId}-${form.monthKey}` : 'new'} prefill={form} onClose={() => setForm(null)}
        onDone={(msg) => { setForm(null); setOpen(null); setNote(msg || (form.data ? 'Payment updated.' : 'Past payment recorded.')); setTick((t) => t + 1); }} />}
      {note && <p role="status" data-testid="history-note" style={{ margin: '0 0 8px', color: '#15803d' }}>{note}</p>}
      {rows?.length > 0 && !failed && (
        <div data-testid="month-chips" role="tablist" aria-label="Pick a month" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '4px 0 10px', margin: '4px 0 4px' }}>
          {[['', 'All months', 0, [...perMonth.values()].reduce((t, x) => t + x.count, 0)], ...months.slice(0, 12).map((m) => [m, monthLabel(m), perMonth.get(m)?.total || 0, perMonth.get(m)?.count || 0])].map(([k, label, total, count], i) => {
            const on = month === k;
            return (
              <button key={k || 'all'} type="button" role="tab" aria-selected={on} data-testid={`chip-${k || 'all'}`} onClick={() => setMonth(k)}
                style={{ flex: '0 0 auto', textAlign: 'left', cursor: 'pointer', borderRadius: 12, padding: '8px 14px', minWidth: 118, minHeight: 44,
                  border: on ? '2px solid #16a34a' : '1px solid #e5e7eb', background: on ? '#f0fdf4' : '#fff', opacity: i > 0 && !count ? 0.5 : 1 }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1f2937' }}>{label}</span>
                <span style={{ display: 'block', fontSize: 12, color: '#64748b' }}>{i === 0 ? `${count} payments` : `${count} · ${inr(total)}`}</span>
              </button>
            );
          })}
        </div>
      )}
      {(() => {
        const dd = (k) => String(k).split('-').reverse().join('-');
        const chips = [
          month && ['Month', monthLabel(month), () => setMonth('')],
          emp && ['Employee', people.find(([id]) => id === emp)?.[1] || emp, () => setEmp('')],
          mode && ['Paid by', mode, () => setMode('')],
          from && ['Paid from', dd(from), () => setFrom('')],
          to && ['Paid to', dd(to), () => setTo('')],
          q && ['Search', q, () => setQ('')],
        ].filter(Boolean);
        const moreCount = [mode, from, to].filter(Boolean).length;
        const ctl = { minHeight: 42, fontSize: 14, borderRadius: 10, width: '100%', boxSizing: 'border-box' };
        const lab = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600, color: '#64748b', minWidth: 0 };
        return (
          <div data-testid="history-filters" style={{ margin: '8px 0 14px', padding: 14, borderRadius: 14, background: '#f8fafc', border: '1px solid var(--hrms-border, #e5e7eb)' }}>
            <div className="hrms-fill-inputs" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'minmax(220px, 2fr) minmax(150px, 1fr) minmax(170px, 1fr) auto auto', alignItems: 'end' }}>
              <label style={lab}>Search
                <input className="hrms-cell-input" style={ctl} aria-label="Search employee" placeholder="🔍 Type a name or employee ID" value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
              <label style={lab}>Month
                <select className="hrms-cell-input" style={ctl} aria-label="Cycle month" value={month} onChange={(e) => setMonth(e.target.value)}>
                  <option value="">All months</option>
                  {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
                </select>
              </label>
              <label style={lab}>Employee
                <select className="hrms-cell-input" style={ctl} aria-label="Employee filter" value={emp} onChange={(e) => setEmp(e.target.value)}>
                  <option value="">All employees</option>
                  {people.map(([id, name]) => <option key={id} value={id}>{name} ({id})</option>)}
                </select>
              </label>
              <button type="button" className="hrms-btn-sm btn-print" data-testid="more-filters" aria-expanded={more} style={{ minHeight: 42, borderRadius: 10, fontSize: 13.5 }} onClick={() => setMore((v) => !v)}>
                {more ? 'Fewer filters ▴' : `More filters${moreCount ? ` (${moreCount})` : ''} ▾`}
              </button>
              <button type="button" className="hrms-btn-sm btn-print" data-testid="register-export" style={{ minHeight: 42, borderRadius: 10, fontSize: 13.5 }} disabled={!shown.length} onClick={exportRegister}
                title="Every component of the payments shown, for the accountant (reconcile with AIMS Salaries)">⬇ Download CSV</button>
            </div>
            {more && (
              <div className="hrms-fill-inputs" data-testid="more-panel" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', marginTop: 12, paddingTop: 12, borderTop: '1px dashed #cbd5e1' }}>
                <label style={lab}>Paid by
                  <select className="hrms-cell-input" style={ctl} aria-label="Payment mode filter" value={mode} onChange={(e) => setMode(e.target.value)}>
                    <option value="">Cash, UPI, bank…</option>
                    {modes.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </label>
                <label style={lab}>Paid from
                  <input className="hrms-cell-input" style={ctl} type="date" aria-label="Paid from" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label style={lab}>Paid to
                  <input className="hrms-cell-input" style={ctl} type="date" aria-label="Paid to" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
                <div style={{ ...lab, gridColumn: '1 / -1' }}>
                  <span>Quick dates (the day it was paid)</span>
                  <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[['This month', 'this'], ['Last month', 'last'], ['Last 3 months', 'three'], ['This year', 'year']].map(([l, k]) => (
                      <button key={k} type="button" className="hrms-btn-sm btn-print" data-testid={`quick-${k}`} style={{ minHeight: 36, borderRadius: 999, padding: '4px 14px' }} onClick={() => preset(k)}>{l}</button>
                    ))}
                  </span>
                </div>
              </div>
            )}
            {chips.length > 0 && (
              <div data-testid="active-filters" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
                <span style={{ fontSize: 12, color: '#64748b' }}>Showing:</span>
                {chips.map(([k, v, off]) => (
                  <button key={k} type="button" onClick={off} aria-label={`Remove ${k} filter`} style={{ border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#166534', borderRadius: 999, padding: '4px 10px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                    {k}: {v} ✕
                  </button>
                ))}
                <button type="button" className="hrms-btn-sm btn-undo" style={{ minHeight: 30 }} onClick={() => { setMonth(''); setEmp(''); setFrom(''); setTo(''); setQ(''); setMode(''); }}>Clear all</button>
              </div>
            )}
          </div>
        );
      })()}
      {rows?.length > 0 && !failed && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', margin: '0 0 10px' }}>
          <p data-testid="paid-total" style={{ margin: 0, fontSize: 13 }}>
            <strong>{shown.length}</strong> payment{shown.length === 1 ? '' : 's'}, total <strong>{inr(sum(shown))}</strong>
            {prev && <span className="hrms-cell-muted"> · previous month ({monthLabel(prev.key)}): {inr(prev.total)}</span>}
          </p>
          <span role="group" aria-label="Group the list by" style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 12.5, color: '#64748b' }}>
            Show by
            {[['day', 'Day paid'], ['month', 'Salary month']].map(([k, l]) => (
              <button key={k} type="button" data-testid={`group-${k}`} aria-pressed={group === k} className={`hrms-btn-sm ${group === k ? 'btn-pay' : 'btn-print'}`} style={{ minHeight: 34 }} onClick={() => setGroup(k)}>{l}</button>
            ))}
          </span>
        </div>
      )}
      {failed && <p role="alert" style={{ color: '#b91c1c' }}>Payment history could not be loaded. Check your connection and reload.</p>}
      {rows === null ? <p className="hrms-cell-muted">Loading…</p> : !failed && shown.length === 0 ? <p className="hrms-cell-muted">No payments found.</p> : !failed && (
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead><tr><th>Employee</th><th>Cycle</th><th className="amt">Paid</th><th>Paid on</th><th>Mode</th><th>Reference</th><th>Paid by</th><th>Proof</th></tr></thead>
            <tbody>
              {groups.flatMap(({ day, list, total, month: isMonth }) => [
                <tr key={`d-${day}`} data-testid="paid-day" style={{ background: 'var(--hrms-surface-2, #f8fafc)' }}>
                  <td colSpan={8} style={{ fontWeight: 700, fontSize: 13, borderLeft: '3px solid #16a34a' }}>
                    {isMonth ? monthLabel(day) : day ? new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : 'Date not recorded'}
                    <span className="hrms-cell-muted" style={{ fontWeight: 400 }}> · {list.length} payment{list.length === 1 ? '' : 's'} · </span>{inr(total)}
                  </td>
                </tr>,
                ...list.map((r) => (
                <tr key={r.id} data-testid="paid-row" onClick={() => view(r)} style={{ cursor: 'pointer' }}>
                  <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span aria-hidden="true" style={{ width: 32, height: 32, flex: '0 0 32px', borderRadius: '50%', background: '#DCFCE7', color: '#166534', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700 }}>{initials(r.name)}</span>
                    <span><strong style={{ display: 'block' }}>{r.name}</strong><span className="hrms-cell-muted" style={{ fontSize: 12 }}>{r.employeeId}</span></span>
                  </div></td>
                  <td>{r.data?.cycleWindowLabel || r.cycleLabel || monthLabel(r.monthKey)}{r.source === 'manual' && <div className="hrms-cell-muted" data-testid="recorded-later" style={{ fontSize: 11 }}>Recorded later</div>}</td>
                  <td className="amt"><strong>{inr(r.netPay)}</strong>
                    {r.aimsSyncFailed && (
                      <div data-testid="aims-failed" style={{ fontSize: 11, color: '#b91c1c' }} title={r.aimsSyncFailed.error || ''}>
                        Not in AIMS <button type="button" className="hrms-btn-sm btn-undo" data-testid="aims-retry" onClick={retry(r)}>Retry</button>
                      </div>
                    )}
                    {r.aimsRetrySent && <div className="hrms-cell-muted" style={{ fontSize: 11 }}>AIMS retry sent</div>}
                  </td>
                  <td>{dmy(r.paidDate)} {timeOf(r.paidAt)}</td>
                  <td>{modeChip(r.payMethod)}</td>
                  <td>{refOf(r) || '—'}</td>
                  <td>{r.paidBy || '—'}</td>
                  <td>{r.paymentProof?.path ? <span style={{ color: '#0a4ca3', fontWeight: 600 }}>📎 View</span> : '—'}</td>
                </tr>
                )),
              ])}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <div className="hrms-modal-overlay" onClick={() => setOpen(null)}>
          <div className="hrms-modal-content" data-testid="paid-detail" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, padding: 20 }}>
            <h3 style={{ margin: '0 0 8px' }}>{open.name}: {open.data?.cycleWindowLabel || open.cycleLabel || monthLabel(open.monthKey)}</h3>
            <p style={{ margin: '0 0 4px' }}>Paid <strong>{inr(open.netPay)}</strong> on {dmy(open.paidDate)} {timeOf(open.paidAt)}</p>
            <p style={{ margin: '0 0 4px' }}>Mode: <strong>{open.payMethod || '—'}</strong>{refOf(open) && <> · Ref. {refOf(open)}</>}</p>
            <p style={{ margin: '0 0 10px' }}>{open.source === 'manual' ? 'Recorded later in the Payslip Archive (not through Mark Paid).' : `Marked by: ${open.paidBy || '—'}`}</p>
            {proof.url && <a href={proof.url} target="_blank" rel="noreferrer"><img src={proof.url} alt={`Payment proof for ${open.name}`} style={{ maxWidth: '100%', maxHeight: '60vh', borderRadius: 8 }} /></a>}
            {proof.error && <p role="alert" style={{ color: '#b91c1c' }}>{proof.error}</p>}
            {open.paymentProof?.path && !proof.url && !proof.error && <p className="hrms-cell-muted">Loading screenshot…</p>}
            {!open.paymentProof?.path && open.payMethod !== 'Cash' && <p className="hrms-cell-muted">No screenshot on file for this older payment.</p>}
            {open.data?.editHistory?.length > 0 && (
              <div data-testid="edit-history" style={{ marginTop: 10 }}>
                <strong style={{ fontSize: 13 }}>Change history</strong>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12 }}>
                  {open.data.editHistory.map((h, i) => <li key={i}>{dmy(h.at)} · {h.by}: {h.field} {String(h.from || '—')} → {String(h.to || '—')}</li>)}
                </ul>
              </div>
            )}
            <div style={{ textAlign: 'right', marginTop: 12 }}><button type="button" data-testid="paid-edit" className="hrms-btn-sm btn-pay" style={{ marginRight: 8 }}
              onClick={() => { setNote(''); setForm({ employeeId: open.employeeId, monthKey: open.monthKey, data: { ...open.data, paymentProof: open.paymentProof || null, paidBy: open.paidBy || null } }); setOpen(null); }}>Edit</button><button type="button" data-testid="paid-close" className="hrms-btn-sm btn-undo" onClick={() => setOpen(null)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
