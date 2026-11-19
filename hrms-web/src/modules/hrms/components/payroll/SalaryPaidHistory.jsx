import React, { useEffect, useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { maskEmail } from '../../services/hrMailClient';
import { dmy, registerRows, REGISTER_HEADER, paymentsByDay, monthName } from './payslipArchiveRows';
import { downloadCsv } from '../../services/downloadCsv';
import PayslipGenerateForm from './PayslipGenerateForm';
import PayslipPrint from './PayslipPrint';
import { mailPayslip } from './PayslipArchive';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const timeOf = (t) => { const d = t?.toDate ? t.toDate() : null; return d ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''; };

// ONE page for what was paid, when and how: the evidence when someone says "you did not pay me", and the payslips themselves
// (view, mail, edit). A payslip typed here is a payment made outside Mark Paid (paid, never marked), so it is listed too, tagged
// "Recorded later", since nobody confirmed it through the payroll password.
const refOf = (r) => r.data?.txnId || '';
const monthLabel = (k) => (/^\d{4}-\d{2}$/.test(k || '') ? `${monthName(k.slice(5))} ${k.slice(0, 4)}` : k || '');
const initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const MODE_TONE = { Cash: ['#FEF3C7', '#92400E'], UPI: ['#EDE9FE', '#5B21B6'] };
const chip = (text, bg, fg) => <span style={{ background: bg, color: fg, borderRadius: 999, padding: '2px 10px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{text}</span>;
const modeChip = (m) => { if (!m) return null; const [bg, fg] = MODE_TONE[m] || ['#DBEAFE', '#1E40AF']; return chip(m, bg, fg); };
const sum = (list) => list.reduce((t, r) => t + Number(r.netPay || 0), 0);
const lab = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600, color: '#64748b', minWidth: 0 };
const ctl = { minHeight: 40, fontSize: 14, borderRadius: 10, width: '100%', boxSizing: 'border-box' };
const act = { minHeight: 34, borderRadius: 8, padding: '4px 12px', fontSize: 13, fontWeight: 600 }; // every row button: one size

export default function SalaryPaidHistory({ due = [], onPay, onSavePaid }) {
  const [rows, setRows] = useState(null);
  const [reqs, setReqs] = useState([]); // employees asking HR for a payslip
  const [failed, setFailed] = useState(false);
  const [emp, setEmp] = useState('');
  const [month, setMonth] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [mode, setMode] = useState(''); // Cash / UPI / Bank Transfer ...
  const [group, setGroup] = useState('day'); // list grouped by the day paid, or by salary month
  const [dates, setDates] = useState(false); // the date filters live in a panel
  const [menu, setMenu] = useState(false); // ⋯ More
  const [open, setOpen] = useState(null);
  const [slip, setSlip] = useState(null); // payslip shown for print
  const [proof, setProof] = useState({ url: '', error: '' });
  const [form, setForm] = useState(null); // {} = record a past payment; { employeeId, monthKey, data } = edit one
  const [note, setNote] = useState('');
  const [mailNote, setMailNote] = useState('');
  const [busy, setBusy] = useState({});
  const [del, setDel] = useState(''); // payslip id awaiting the second (confirming) click
  const [choose, setChoose] = useState(false); // Record a payment: pick a salary due on the sheet, or an older month
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    db.getPayslips({}).then((r) => live && setRows(r || [])).catch(() => { if (live) { setFailed(true); setRows([]); } });
    Promise.resolve().then(() => db.getPayslipRequests()).then((r) => live && setReqs(r || [])).catch(() => live && setReqs([]));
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
  const people = useMemo(() => [...new Map((rows || []).map((r) => [r.employeeId, r.name || r.employeeId])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]))), [rows]);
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
  const clearAll = () => { setMonth(''); setEmp(''); setFrom(''); setTo(''); setQ(''); setMode(''); };

  // A failed AIMS booking: ask the server again, and show it as sent until the next load.
  const retry = (r) => (ev) => {
    ev.stopPropagation();
    db.retryAimsSync(r.id)
      .then(() => setRows((all) => all.map((x) => (x.id === r.id ? { ...x, aimsSyncFailed: null, aimsRetrySent: true } : x))))
      .catch((e) => setRows((all) => all.map((x) => (x.id === r.id ? { ...x, aimsSyncFailed: { ...x.aimsSyncFailed, error: e?.message || 'Retry failed' } } : x))));
  };
  const exportRegister = () => { setMenu(false); downloadCsv(`Salary_Register_${month || 'all'}.csv`, REGISTER_HEADER.join(','), registerRows(shown)); };

  const mail = async (r) => {
    if (busy[r.id]) return;
    setBusy((b) => ({ ...b, [r.id]: true })); setMailNote('');
    try {
      const e = (await db.getEmployees()).find((x) => x.employeeId === r.employeeId);
      const to2 = await mailPayslip({ ...r.data, paymentProof: r.paymentProof || null, paidBy: r.paidBy || null }, e);
      setMailNote(`✅ Sent successfully: ${r.name}'s payslip was emailed to ${maskEmail(to2)}.`);
      db.notifyHr({ type: 'payslip', title: 'Payslip emailed', body: `${r.name}: ${r.monthKey} sent to ${maskEmail(to2)}`, link: '/hrms/payroll/history' }).catch(() => {});
      setTick((t) => t + 1);
    } catch (e) {
      setMailNote(`❌ Failed: ${r.name}'s payslip was not sent. ${e?.message || 'Could not send the mail.'}`);
      db.notifyHr({ type: 'payslip', title: 'Payslip email failed', body: `${r.name}: ${r.monthKey} not sent`, link: '/hrms/payroll/history' }).catch(() => {});
    }
    setBusy((b) => ({ ...b, [r.id]: false }));
  };
  const edit = (r) => { setNote(''); setForm({ employeeId: r.employeeId, monthKey: r.monthKey, data: { ...r.data, paymentProof: r.paymentProof || null, paidBy: r.paidBy || null } }); setOpen(null); };
  // Only a typed (manual) payslip is deleted here; a payroll payment is withdrawn with Undo payment on the payroll sheet.
  const remove = (r) => (del === r.id
    ? db.deletePayslip({ employeeId: r.employeeId, cycleEndDate: `${r.monthKey}-01` }).then(() => { setDel(''); setTick((t) => t + 1); }).catch((e) => setMailNote(`❌ ${e?.message || 'Could not delete.'}`))
    : setDel(r.id));

  const view = (r) => {
    setOpen(r); setProof({ url: '', error: '' });
    if (!r.paymentProof?.path) return;
    db.getPaymentProofUrl(r.paymentProof.path).then((url) => setProof({ url, error: '' })).catch(() => setProof({ url: '', error: 'The screenshot could not be opened.' }));
  };

  const dd = (k) => String(k).split('-').reverse().join('-');
  const filterChips = [
    month && ['Month', monthLabel(month), () => setMonth('')],
    emp && ['Employee', people.find(([id]) => id === emp)?.[1] || emp, () => setEmp('')],
    mode && ['Paid by', mode, () => setMode('')],
    from && ['Paid from', dd(from), () => setFrom('')],
    to && ['Paid to', dd(to), () => setTo('')],
    q && ['Search', q, () => setQ('')],
  ].filter(Boolean);
  const hasRows = rows?.length > 0 && !failed;

  return (
    <div className="hrms-card hrms-span-2" data-testid="payslip-archive">
      <div data-testid="salary-paid-history">
        {/* ── Title + the ONE main action ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 240, flex: '1 1 320px' }}>
            <h3 className="hrms-card-title" style={{ margin: 0 }}><HrmsIcon name="creditCard" size={16} /> Payments & payslips</h3>
            <p className="hrms-cell-muted" style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.5 }}>Every salary paid, with its payslip. Forgot a cash or UPI payment? Add it here.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, position: 'relative' }}>
            <button type="button" className="hrms-btn-sm btn-pay" data-testid="record-past-payment" style={{ minHeight: 42, borderRadius: 10, padding: '0 18px', fontSize: 14, fontWeight: 700 }}
              onClick={() => { setNote(''); setMenu(false); if (due.length && onPay) setChoose(true); else setForm({}); }}>+ Record a payment</button>
            <button type="button" className="hrms-btn-sm btn-print" data-testid="more-actions" aria-expanded={menu} aria-label="More actions" style={{ minHeight: 42, borderRadius: 10, padding: '0 14px', fontSize: 16 }} onClick={() => setMenu((v) => !v)}>⋯</button>
            {menu && (
              <div role="menu" style={{ position: 'absolute', right: 0, top: 48, zIndex: 20, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,.12)', padding: 6, minWidth: 240, whiteSpace: 'nowrap', display: 'grid', gap: 4 }}>
                <button type="button" role="menuitem" className="hrms-btn-sm btn-print" data-testid="register-export" disabled={!shown.length} style={{ ...act, width: '100%', textAlign: 'left', border: 'none', background: 'transparent' }} onClick={exportRegister}
                  title="Every component of the payments shown, for the accountant (reconcile with AIMS Salaries)">⬇ Download list (CSV)</button>
                {onSavePaid && (
                  <button type="button" role="menuitem" className="hrms-btn-sm btn-print" data-testid="payslip-save-paid" style={{ ...act, width: '100%', textAlign: 'left', border: 'none', background: 'transparent' }}
                    onClick={async () => { setMenu(false); await onSavePaid(); setTick((t) => t + 1); }}>🗂 Save all paid payslips</button>
                )}
              </div>
            )}
          </div>
        </div>

        {choose && (
          <div data-testid="record-choose" style={{ border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 12, padding: 14, margin: '12px 0' }}>
            <strong style={{ display: 'block', marginBottom: 8 }}>Which salary did you pay?</strong>
            {due.map((d) => (
              <button key={d.id} type="button" className="hrms-btn-sm btn-print" data-testid="record-due" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', minHeight: 44, marginBottom: 6 }}
                onClick={() => { setChoose(false); onPay(d.id); }}>
                <span>{d.name} <span className="hrms-cell-muted">{d.cycle}</span></span><strong>{inr(d.net)}</strong>
              </button>
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button type="button" className="hrms-btn-sm btn-undo" data-testid="record-older" style={{ minHeight: 40 }} onClick={() => { setChoose(false); setForm({}); }}>An older month (before HRMS)</button>
              <button type="button" className="hrms-btn-sm btn-undo" style={{ minHeight: 40 }} onClick={() => setChoose(false)}>Cancel</button>
            </div>
          </div>
        )}
        {form && <PayslipGenerateForm key={form.data ? `e-${form.employeeId}-${form.monthKey}` : `new-${form.alertId || ''}-${form.employeeId || ''}-${form.monthKey || ''}`} prefill={form} onClose={() => setForm(null)}
          onDone={(msg) => { setForm(null); setOpen(null); setNote(msg || (form.data ? 'Payment updated.' : 'Past payment recorded.')); setTick((t) => t + 1); }} />}
        {note && <p role="status" data-testid="history-note" style={{ margin: '10px 0 0', color: '#15803d', fontWeight: 600 }}>{note}</p>}
        {mailNote && <p role="status" data-testid="payslip-note" style={{ margin: '10px 0 0', fontWeight: 600, color: mailNote.startsWith('❌') ? '#b91c1c' : '#15803d' }}>{mailNote}</p>}

        {/* ── Employees asking HR for a payslip ── */}
        {reqs.length > 0 && (
          <div data-testid="payslip-requests" style={{ margin: '12px 0 0', padding: 12, border: '1px solid #f59e0b', borderRadius: 12, background: 'rgba(245,158,11,.08)' }}>
            <strong>Payslip requests ({reqs.length})</strong>
            {reqs.map((a) => (
              <div key={a.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                <span>{a.employeeName} <span className="hrms-cell-muted">{a.employeeId}</span> · {monthLabel(String(a.monthKey))}</span>
                <button type="button" className="hrms-btn-sm btn-pay" style={act} onClick={() => { setNote(''); setForm({ employeeId: a.employeeId, monthKey: a.monthKey, alertId: a.id }); }}>Create payslip</button>
              </div>
            ))}
          </div>
        )}

        {/* ── One slim summary instead of four big cards ── */}
        {hasRows && (
          <div data-testid="history-kpis" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 28px', margin: '14px 0 6px', padding: '10px 14px', borderRadius: 12, background: '#f8fafc', border: '1px solid #e5e7eb' }}>
            {[['Total paid', inr(sum(shown))], ['Payments', shown.length], ['Employees', new Set(shown.map((r) => r.employeeId)).size], ['Recorded later', shown.filter((r) => r.source === 'manual').length]].map(([l, v]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><strong style={{ fontSize: 20, color: '#111827' }}>{v}</strong><span style={{ fontSize: 12.5, color: '#64748b' }}>{l}</span></div>
            ))}
          </div>
        )}

        {/* ── Month cards: every month with its total ── */}
        {hasRows && (
          <div data-testid="month-chips" role="tablist" aria-label="Pick a month" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '8px 0 10px' }}>
            {[['', 'All months', 0, [...perMonth.values()].reduce((t, x) => t + x.count, 0)], ...months.map((m) => [m, monthLabel(m), perMonth.get(m)?.total || 0, perMonth.get(m)?.count || 0])].map(([k, label, total, count], i) => {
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

        {/* ── One filter bar ── */}
        {hasRows && (
          <div data-testid="history-filters" style={{ margin: '4px 0 12px' }}>
            <div className="hrms-fill-inputs" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'minmax(220px, 2fr) minmax(170px, 1fr) minmax(140px, 1fr) auto', alignItems: 'end' }}>
              <label style={lab}>Search
                <input className="hrms-cell-input" style={ctl} aria-label="Search employee" placeholder="🔍 Type a name or employee ID" value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
              <label style={lab}>Employee
                <select className="hrms-cell-input" style={ctl} aria-label="Employee filter" value={emp} onChange={(e) => setEmp(e.target.value)}>
                  <option value="">All employees</option>
                  {people.map(([id, name]) => <option key={id} value={id}>{name} ({id})</option>)}
                </select>
              </label>
              <label style={lab}>Payment method
                <select className="hrms-cell-input" style={ctl} aria-label="Payment mode filter" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="">All methods</option>
                  {modes.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
              <button type="button" className="hrms-btn-sm btn-print" data-testid="more-filters" aria-expanded={dates} style={{ minHeight: 40, borderRadius: 10, fontSize: 14, padding: '0 16px' }} onClick={() => setDates((v) => !v)}>
                {dates ? 'Dates ▴' : `Dates${from || to ? ' (set)' : ''} ▾`}
              </button>
            </div>
            {dates && (
              <div className="hrms-fill-inputs" data-testid="more-panel" style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', marginTop: 10, padding: 12, borderRadius: 12, background: '#f8fafc', border: '1px solid #e5e7eb' }}>
                <label style={lab}>Paid from<input className="hrms-cell-input" style={ctl} type="date" aria-label="Paid from" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
                <label style={lab}>Paid to<input className="hrms-cell-input" style={ctl} type="date" aria-label="Paid to" value={to} onChange={(e) => setTo(e.target.value)} /></label>
                <div style={{ ...lab, gridColumn: '1 / -1' }}>
                  <span>Quick dates (the day it was paid)</span>
                  <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[['This month', 'this'], ['Last month', 'last'], ['Last 3 months', 'three'], ['This year', 'year']].map(([l, k]) => (
                      <button key={k} type="button" className="hrms-btn-sm btn-print" data-testid={`quick-${k}`} style={{ minHeight: 34, borderRadius: 999, padding: '4px 14px' }} onClick={() => preset(k)}>{l}</button>
                    ))}
                  </span>
                </div>
              </div>
            )}
            {filterChips.length > 0 && (
              <div data-testid="active-filters" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
                <span style={{ fontSize: 12, color: '#64748b' }}>Showing:</span>
                {filterChips.map(([k, v, off]) => (
                  <button key={k} type="button" onClick={off} aria-label={`Remove ${k} filter`} style={{ border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#166534', borderRadius: 999, padding: '4px 10px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>{k}: {v} ✕</button>
                ))}
                <button type="button" className="hrms-btn-sm btn-undo" style={{ minHeight: 30 }} onClick={clearAll}>Clear all</button>
              </div>
            )}
          </div>
        )}

        {hasRows && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', margin: '0 0 8px' }}>
            <p data-testid="paid-total" style={{ margin: 0, fontSize: 13 }}>
              <strong>{shown.length}</strong> payment{shown.length === 1 ? '' : 's'}, total <strong>{inr(sum(shown))}</strong>
              {prev && <span className="hrms-cell-muted"> · previous month ({monthLabel(prev.key)}): {inr(prev.total)}</span>}
            </p>
            <span role="group" aria-label="Group the list by" style={{ display: 'inline-flex', alignItems: 'center', fontSize: 12.5, color: '#64748b', gap: 8 }}>
              Group by
              <span style={{ display: 'inline-flex', border: '1px solid #d1d5db', borderRadius: 10, overflow: 'hidden' }}>
                {[['day', 'Date paid'], ['month', 'Month']].map(([k, l]) => (
                  <button key={k} type="button" data-testid={`group-${k}`} aria-pressed={group === k} onClick={() => setGroup(k)}
                    style={{ border: 'none', padding: '6px 14px', minHeight: 34, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: group === k ? '#16a34a' : '#fff', color: group === k ? '#fff' : '#374151' }}>{l}</button>
                ))}
              </span>
            </span>
          </div>
        )}

        {failed && <p role="alert" style={{ color: '#b91c1c' }}>Payment history could not be loaded. Check your connection and reload.</p>}
        {rows === null ? <p className="hrms-cell-muted">Loading…</p> : !failed && shown.length === 0 ? (
          <div data-testid="payslip-empty" style={{ textAlign: 'center', padding: '28px 12px', border: '1px dashed #cbd5e1', borderRadius: 12 }}>
            <p style={{ margin: '0 0 6px', fontWeight: 600 }}>No payments found.</p>
            <p className="hrms-cell-muted" style={{ margin: 0 }}>{filterChips.length ? 'Nothing matches these filters. Try removing one.' : 'Press "+ Record a payment" to add the first one.'}</p>
          </div>
        ) : !failed && (
          <div className="hrms-table-container hrms-table-flush">
            <table className="hrms-table">
              <thead><tr><th>Employee</th><th>Pay period</th><th className="amt">Net pay</th><th>Paid</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
              <tbody>
                {groups.flatMap(({ day, list, total, month: isMonth }) => [
                  <tr key={`d-${day}`} data-testid="paid-day" style={{ background: '#f8fafc' }}>
                    <td colSpan={6} style={{ fontWeight: 700, fontSize: 13, borderLeft: '3px solid #16a34a' }}>
                      {isMonth ? monthLabel(day) : day ? new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : 'Date not recorded'}
                      <span className="hrms-cell-muted" style={{ fontWeight: 400 }}> · {list.length} payment{list.length === 1 ? '' : 's'} · </span>{inr(total)}
                    </td>
                  </tr>,
                  ...list.map((r) => (
                    <tr key={r.id} data-testid="paid-row" onClick={() => view(r)} style={{ cursor: 'pointer' }}>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span aria-hidden="true" style={{ width: 34, height: 34, flex: '0 0 34px', borderRadius: '50%', background: '#DCFCE7', color: '#166534', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700 }}>{initials(r.name)}</span>
                        <span><strong style={{ display: 'block' }}>{r.name}</strong><span className="hrms-cell-muted" style={{ fontSize: 12 }}>{r.employeeId}</span></span>
                      </div></td>
                      <td style={{ fontSize: 13 }}>{r.data?.cycleWindowLabel || r.cycleLabel || monthLabel(r.monthKey)}<div className="hrms-cell-muted" style={{ fontSize: 11.5 }}>{monthLabel(r.monthKey)} salary</div></td>
                      <td className="amt"><strong>{inr(r.netPay)}</strong></td>
                      <td>
                        <div>{dmy(r.paidDate)} <span className="hrms-cell-muted" style={{ fontSize: 12 }}>{timeOf(r.paidAt)}</span></div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>{modeChip(r.payMethod)}{refOf(r) && <span className="hrms-cell-muted" style={{ fontSize: 11.5 }}>Ref {refOf(r)}</span>}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                          {r.source === 'manual' && <span data-testid="recorded-later">{chip('Recorded later', '#F1F5F9', '#475569')}</span>}
                          {r.data?.mailedAt && <span data-testid="payslip-mailed">{chip(`Mailed ${dmy(r.data.mailedAt)}`, '#DCFCE7', '#166534')}</span>}
                          {r.paymentProof?.path && chip('📎 Proof', '#E0F2FE', '#075985')}
                        </div>
                        {r.aimsSyncFailed && (
                          <div data-testid="aims-failed" style={{ fontSize: 11.5, color: '#b91c1c', marginTop: 4 }} title={r.aimsSyncFailed.error || ''}>
                            Not in AIMS <button type="button" className="hrms-btn-sm btn-undo" data-testid="aims-retry" onClick={retry(r)}>Retry</button>
                          </div>
                        )}
                        {r.aimsRetrySent && <div className="hrms-cell-muted" style={{ fontSize: 11.5 }}>AIMS retry sent</div>}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <span style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="hrms-btn-sm btn-print" data-testid="payslip-view" style={act} onClick={() => setSlip(r.data)}>Payslip</button>
                          <button type="button" className="hrms-btn-sm btn-print" data-testid="payslip-mail" style={act} disabled={!!busy[r.id]} onClick={() => mail(r)}>{busy[r.id] ? 'Sending…' : 'Mail'}</button>
                          <button type="button" className="hrms-btn-sm btn-print" data-testid="payslip-edit" style={act} onClick={() => edit(r)}>Edit</button>
                          {r.source === 'manual' && (
                            <button type="button" className="hrms-btn-sm btn-print" data-testid="payslip-delete" style={{ ...act, color: '#b91c1c', borderColor: '#fecaca', background: del === r.id ? '#fef2f2' : '#fff' }} onClick={() => remove(r)}>{del === r.id ? 'Confirm delete' : 'Delete'}</button>
                          )}
                        </span>
                      </td>
                    </tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>
        )}

        {slip && <PayslipPrint payslipData={slip} onClose={() => setSlip(null)} />}
        {open && (
          <div className="hrms-modal-overlay" onClick={() => setOpen(null)}>
            <div className="hrms-modal-content" data-testid="paid-detail" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, padding: 20 }}>
              <h3 style={{ margin: '0 0 8px' }}>{open.name}: {open.data?.cycleWindowLabel || open.cycleLabel || monthLabel(open.monthKey)}</h3>
              <p style={{ margin: '0 0 4px' }}>Paid <strong>{inr(open.netPay)}</strong> on {dmy(open.paidDate)} {timeOf(open.paidAt)}</p>
              <p style={{ margin: '0 0 4px' }}>Mode: <strong>{open.payMethod || '—'}</strong>{refOf(open) && <> · Ref. {refOf(open)}</>}</p>
              <p style={{ margin: '0 0 10px' }}>{open.source === 'manual' ? 'Recorded later here (not through Mark Paid).' : `Marked by: ${open.paidBy || '—'}`}</p>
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
              <div style={{ textAlign: 'right', marginTop: 12 }}><button type="button" data-testid="paid-edit" className="hrms-btn-sm btn-pay" style={{ ...act, marginRight: 8 }}
                onClick={() => edit(open)}>Edit</button><button type="button" data-testid="paid-close" className="hrms-btn-sm btn-undo" style={act} onClick={() => setOpen(null)}>Close</button></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
