import React, { useEffect, useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import { bankOf, PAY_METHODS, paymentPatch, exitKeyOf, salaryOn } from '../../services/payrollRules';
import { isInactiveEmployee } from '../../services/hrmsAccountUtils';
import { auth } from '../../../../config/firebase';
import { dayAfter, planFromNextCycle, componentsOf, totalsOf, applyComponents, amountsDiffer, EARNINGS, DEDUCTIONS, AMOUNT_FIELDS } from './payslipEdit';
import { verifyPayrollPassword } from '../../services/atsPasswordClient';
import { salaryDayOf, calcPayrollCycleWindow } from '../../../../services/salaryCycle';
import { localDateKey } from '../../services/hrmsAccountUtils';
import { editTrail, buildManualPayslip, monthRange, amountsOf, monthName } from './payslipArchiveRows';

const today = () => new Date().toLocaleDateString('en-CA'); // local YYYY-MM-DD
const lastMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.toLocaleDateString('en-CA').slice(0, 7); };
const acctOf = (e) => bankOf(e).accountNumber;
// The cycle a month names (payroll's rule: "October 2026" = 10 Oct to 9 Nov for salary day 10), with the days present and
// absent the payroll sheet counts for it. No attendance found: the days stay "—", never invented.
export const cycleLabel = (employee, k) => {
  const [y, m] = k.split('-').map(Number);
  const { start, end } = calcPayrollCycleWindow(salaryDayOf(employee), new Date(y, m, 1));
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
};
const cycleOf = async (employee, k) => {
  const [y, m] = k.split('-').map(Number);
  const row = await Promise.resolve().then(() => db.getPayrollRecords(`${monthName(m)} ${y}`, { employeeIds: [employee.employeeId] }))
    .then((r) => (r || []).find((x) => x.employeeId === employee.employeeId), () => null);
  return { cycleWindowLabel: cycleLabel(employee, k),
    ...(row?.daysPresent != null ? { workingDays: row.workingDays, daysPresent: row.daysPresent, absentDays: row.absentDays } : {}) };
};
const lastDay = (k) => { const [y, m] = k.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

// HR: create a payslip for one employee+month from typed rupee amounts, then resolve the employee's request (if any).
// Saved under employeeId_month, so re-saving the same month overwrites it rather than duplicating.
// No default paid date: HR must pick the real one (a silent "today" dated old salaries today).
// "To month" creates the same payslip for every month in the range (past years): each is dated its month's last day;
// months that already have a payslip, or fall before the joining date, are skipped.
// prefill.data = edit a saved payslip: a payroll-paid one keeps its amounts (only date, mode, bank and reference change).
export default function PayslipGenerateForm({ prefill = {}, onClose, onDone }) {
  const edit = prefill.data || null;
  const [emps, setEmps] = useState([]);
  const [f, setF] = useState({
    employeeId: prefill.employeeId || '', monthKey: prefill.monthKey || (edit ? '' : lastMonth()), toMonth: '',
    basic: edit?.baseSalary ?? '', gross: edit?.grossSalary ?? '', deductions: edit?.totalDeductions ?? '',
    paidDate: edit?.paidDate || '', payMethod: edit?.payMethod || PAY_METHODS[0], bankAccount: edit?.bankAccount || '', txnId: edit?.txnId || '',
  });
  const [original] = useState(() => (edit ? componentsOf(edit) : null));
  const [lines, setLines] = useState(original); // edit: every amount, totals live
  const [password, setPassword] = useState('');
  const [scope, setScope] = useState('month'); // amounts edited: 'month' = this payslip only, 'ongoing' = also the salary from the next cycle
  const [err, setErr] = useState('');
  const [filledFrom, setFilledFrom] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    db.getEmployees().then((r) => {
      setEmps(r || []);
      // a payslip saved without a bank account picks up the one now on the profile
      setF((p) => (p.bankAccount ? p : { ...p, bankAccount: acctOf((r || []).find((e) => e.employeeId === p.employeeId)) }));
    }).catch(() => setEmps([]));
  }, []);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  // Picking an employee copies their latest payslip (amounts, mode, bank), so last month is one pick and a date away.
  // No payslip yet: the salary in force that month (a scheduled change included) and the bank account on record.
  // HR can still overtype any of it.
  const pick = async (e) => {
    const id = e.target.value;
    const emp = emps.find((x) => x.employeeId === id);
    const pay = salaryOn(emp, `${f.monthKey || today().slice(0, 7)}-01`).base;
    const seeded = { basic: pay ? String(pay) : f.basic, gross: pay ? String(pay) : f.gross, deductions: '' };
    setF((p) => ({ ...p, employeeId: id, ...seeded, bankAccount: acctOf(emp) || p.bankAccount }));
    setFilledFrom(pay ? 'the salary on record' : '');
    if (!id || edit) return;
    const last = await Promise.resolve().then(() => db.getPayslips({ employeeIds: [id] }))
      .then((r) => (r || []).find((s) => s.monthKey !== f.monthKey), () => null); // unreadable: the salary on record stays
    if (!last) return;
    const a = amountsOf(last);
    // only if HR has not typed over the amounts (or picked someone else) while the payslip was loading
    const untouched = (p) => p.employeeId === id && p.basic === seeded.basic && p.gross === seeded.gross && p.deductions === seeded.deductions;
    setF((p) => {
      if (!untouched(p)) return p;
      setFilledFrom(`the ${monthName(last.monthKey.slice(5))} ${last.monthKey.slice(0, 4)} payslip`); // idempotent, safe if run twice
      return { ...p, basic: String(a.basic), gross: String(a.gross), deductions: a.deductions ? String(a.deductions) : '',
        payMethod: last.payMethod || p.payMethod, bankAccount: p.bankAccount || last.data?.bankAccount || '' };
    });
  };
  const gross = Number(f.gross); const ded = Number(f.deductions || 0);
  const net = Number.isFinite(gross) && Number.isFinite(ded) ? gross - ded : NaN;
  const bulk = !edit && f.toMonth > f.monthKey;
  const live = lines ? totalsOf(lines) : null;
  const amountsChanged = Boolean(edit && lines && amountsDiffer(lines, original));
  const needsPassword = amountsChanged && edit.source !== 'manual'; // a payroll payment is booked in AIMS: changing it is a money action
  const setLine = (k) => (e) => setLines((p) => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    if (saving) return;
    setErr('');
    try {
      const employee = emps.find((e) => e.employeeId === f.employeeId)
        || (f.employeeId ? { employeeId: f.employeeId, name: edit?.name || '', department: edit?.department || '' } : null);
      if (bulk) {
        const joined = String(employee?.joiningDate || '').slice(0, 7); const left = exitKeyOf(employee).slice(0, 7);
        const asked = monthRange(f.monthKey, f.toMonth).filter((k) => k <= today().slice(0, 7));
        const slips = asked.filter((k) => k >= joined && (!left || k <= left))
          .map((k) => buildManualPayslip({ ...f, monthKey: k, paidDate: lastDay(k) < today() ? lastDay(k) : today(), txnId: '', employee }, today()));
        for (const p of slips) Object.assign(p, await cycleOf(employee, p.cycleEndDate.slice(0, 7)));
        if (!slips.length) throw new Error('No month in that range falls between the joining date and the last working day.');
        setSaving(true);
        let made = 0;
        for (const p of slips) if ((await db.savePayslip(p, { createOnly: true })).created !== false) made += 1;
        const outside = asked.length - slips.length;
        onDone?.(`Created ${made} payslip(s); skipped ${slips.length - made} that already existed.`
          + (outside ? ` ${outside} month(s) left out: before the joining date (${joined || 'not set'})${left ? ' or after the last working day' : ''}.` : ''));
        return;
      }
      if (needsPassword) {
        if (!password) throw new Error('Enter the payroll password to change the amounts of a paid salary.');
        const res = await verifyPayrollPassword(password).catch((e) => ({ failed: e }));
        if (res?.failed) throw new Error(res.failed?.code === 'functions/resource-exhausted' ? 'Too many wrong attempts. Try again in a few minutes.' : 'Could not verify the password. Check your connection and try again.');
        if (res?.ok !== true) throw new Error(res?.notSet ? 'No payroll password is set.' : 'Incorrect payroll password.');
      }
      // Edit: every amount from the breakdown (totals recomputed), then date, mode, bank and reference. AIMS follows the new net.
      // Amounts untouched: the saved payslip as it is (never re-derived), so a date-only edit cannot move the net or AIMS.
      const payload = edit
        ? { ...(amountsChanged ? applyComponents(edit, lines) : edit), ...paymentPatch({ paidDate: f.paidDate, payMethod: f.payMethod, employeeId: f.employeeId, txnRef: f.txnId }, today()), bankAccount: f.bankAccount.trim(),
            ...(edit.source === 'manual' && edit.cycleEndDate ? await cycleOf(employee, edit.cycleEndDate.slice(0, 7)) : {}) } // a typed payslip re-reads its cycle and days
        : { ...buildManualPayslip({ ...f, employee }, today()), ...await cycleOf(employee, f.monthKey) };
      setSaving(true);
      // a new one never replaces a payslip already there (a paid month's real payslip); corrections go through Edit
      if (edit) await db.savePayslip({ ...payload, editedAt: today(), editHistory: [...(edit.editHistory || []), ...editTrail(edit, payload, auth.currentUser?.email || 'HR', today(), ['paidDate', 'payMethod', 'txnId', 'bankAccount', ...(amountsChanged ? AMOUNT_FIELDS : [])])] });
      else if ((await db.savePayslip(payload, { createOnly: true }))?.created === false) throw new Error('A payslip for this month already exists. Use Edit on it in the list.');
      let note = '';
      if (edit && amountsChanged) {
        // the payroll sheet's Paid row for this same cycle follows the payslip (AIMS already does, through the trigger)
        if (edit.source !== 'manual') await db.syncPaidPayrollNet(f.employeeId, edit.cycleEndDate, payload.netPay).catch(() => {});
        if (scope === 'ongoing') {
          const emp = emps.find((e) => e.employeeId === f.employeeId);
          if (!emp) throw new Error('Payslip saved, but the employee record was not found, so the salary from next cycle is not changed.');
          const { end } = calcPayrollCycleWindow(salaryDayOf(emp), new Date());
          const plan = planFromNextCycle(emp.salaryPlan || [], localDateKey(end), Number(lines.baseSalary) || 0);
          await db.updateEmployee(emp.id || emp.employeeId, { salaryPlan: plan });
          note = `Payslip saved. From ${dayAfter(localDateKey(end)).split('-').reverse().join('/')}, the monthly salary is Rs ${(Number(lines.baseSalary) || 0).toLocaleString('en-IN')} everywhere (payroll, salary plan, profile).`;
        }
      }
      if (prefill.alertId) await db.resolvePayslipRequest(prefill.alertId);
      onDone?.(note || undefined);
    } catch (e) { setErr(e?.message || 'Could not save.'); setSaving(false); }
  };

  return (
    <div data-testid="payslip-generate-form" style={{ margin: '8px 0 12px', padding: 12, border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 10, display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
      <select className="hrms-cell-input" aria-label="Employee" disabled={!!edit} value={f.employeeId} onChange={pick}>
        <option value="">Select employee</option>
        {f.employeeId && !emps.some((e) => e.employeeId === f.employeeId) && <option value={f.employeeId}>{f.employeeId}</option>}
        {emps.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId}){isInactiveEmployee(e) ? ' · left' : ''}</option>)}
      </select>
      <input className="hrms-cell-input" type="month" aria-label="Month" disabled={!!edit} value={f.monthKey} onChange={set('monthKey')} />
      {!edit && f.employeeId && /^\d{4}-\d{2}$/.test(f.monthKey) && <small data-testid="payslip-cycle" style={{ alignSelf: 'center' }}>Cycle: {cycleLabel(emps.find((e) => e.employeeId === f.employeeId), f.monthKey)}</small>}
      {!edit && <input className="hrms-cell-input" type="month" aria-label="To month" title="Optional: create every month up to this one" min={f.monthKey} max={today().slice(0, 7)} value={f.toMonth} onChange={set('toMonth')} />}
      {!edit && (
        <>
          <input className="hrms-cell-input" type="number" min="0" aria-label="Basic" placeholder="Basic (₹)" value={f.basic} onChange={set('basic')} />
          <input className="hrms-cell-input" type="number" min="0" aria-label="Gross" placeholder="Gross pay (₹)" value={f.gross} onChange={set('gross')} />
          <input className="hrms-cell-input" type="number" min="0" aria-label="Deductions" placeholder="Deductions (₹)" value={f.deductions} onChange={set('deductions')} />
        </>
      )}
      {!bulk && <input className="hrms-cell-input" type="date" aria-label="Paid date" max={today()} value={f.paidDate} onChange={set('paidDate')} />}
      <select className="hrms-cell-input" aria-label="Payment mode" value={f.payMethod} onChange={set('payMethod')}>
        {PAY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <input className="hrms-cell-input" aria-label="Bank account" placeholder="Bank account no." value={f.bankAccount} onChange={set('bankAccount')} />
      {!bulk && <input className="hrms-cell-input" aria-label="Reference number" placeholder="Reference no. (UTR)" value={f.txnId} onChange={set('txnId')} />}
      {lines && (
        <div data-testid="payslip-breakdown" style={{ gridColumn: '1 / -1', display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {[['Earnings', EARNINGS, live.gross, '#15803d'], ['Deductions', DEDUCTIONS, live.deductions, '#b91c1c']].map(([title, list, total, color]) => (
            <fieldset key={title} style={{ border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 8, padding: 10, margin: 0 }}>
              <legend style={{ fontWeight: 700, fontSize: 13, color }}>{title}</legend>
              {list.map(([k, label]) => (
                <label key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 4 }}>
                  {label}
                  <input className="hrms-cell-input" type="number" min="0" aria-label={label} data-testid={`line-${k}`} value={lines[k]} onChange={setLine(k)} style={{ width: 120, textAlign: 'right' }}
                    disabled={k === 'loanEmi' && edit?.loanBalance != null} title={k === 'loanEmi' && edit?.loanBalance != null ? 'Recovered from a tracked loan: change it in the loan, not here' : undefined} />
                </label>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--hrms-border, #e5e7eb)', paddingTop: 6, fontWeight: 700 }}>
                <span>Total {title.toLowerCase()}</span><span>₹{total.toLocaleString('en-IN')}</span>
              </div>
            </fieldset>
          ))}
          <div data-testid="payslip-live-net" style={{ gridColumn: '1 / -1', padding: '10px 12px', borderRadius: 8, background: live.net < 0 ? '#fef2f2' : '#f0fdf4', fontSize: 15 }}>
            Gross ₹{live.gross.toLocaleString('en-IN')} − Deductions ₹{live.deductions.toLocaleString('en-IN')} = <strong>Net ₹{live.net.toLocaleString('en-IN')}</strong>
            {amountsChanged && <span className="hrms-cell-muted" style={{ marginLeft: 8 }}>(was ₹{totalsOf(original).net.toLocaleString('en-IN')})</span>}
          </div>
          {amountsChanged && (
            <div data-testid="edit-scope" style={{ gridColumn: '1 / -1', display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
              <label><input type="radio" name="edit-scope" data-testid="scope-month" checked={scope === 'month'} onChange={() => setScope('month')} /> This month only</label>
              <label><input type="radio" name="edit-scope" data-testid="scope-ongoing" checked={scope === 'ongoing'} onChange={() => setScope('ongoing')} /> From now on (monthly salary Rs {(Number(lines.baseSalary) || 0).toLocaleString('en-IN')} from the next salary cycle)</label>
            </div>
          )}
          {needsPassword && (
            <input className="hrms-cell-input" type="password" autoComplete="off" aria-label="Payroll password" data-testid="edit-password" placeholder="Payroll password (amounts of a paid salary)" value={password} onChange={(e) => setPassword(e.target.value)} style={{ gridColumn: '1 / -1' }} />
          )}
        </div>
      )}
      {!edit && <div style={{ alignSelf: 'center' }}>Net: <strong>{Number.isFinite(net) && f.gross !== '' ? `₹${net.toLocaleString('en-IN')}` : '—'}</strong></div>}
      {!edit && filledFrom && <p className="hrms-cell-muted" data-testid="payslip-filled-from" style={{ margin: 0, gridColumn: '1 / -1' }}>Amounts copied from {filledFrom}. Check them, pick the paid date and save.</p>}
      {bulk && <p className="hrms-cell-muted" style={{ margin: 0, gridColumn: '1 / -1' }}>Creates one payslip per month with these amounts, each dated the last day of its month. Existing payslips are not touched; edit any month afterwards.</p>}
      {err && <p role="alert" style={{ color: '#b91c1c', margin: 0, gridColumn: '1 / -1' }}>{err}</p>}
      <div style={{ display: 'flex', gap: 8, gridColumn: '1 / -1' }}>
        <button type="button" className="hrms-btn-sm btn-pay" disabled={saving} onClick={save}>{saving ? 'Saving…' : edit ? 'Save changes' : bulk ? 'Create payslips' : 'Save payslip'}</button>
        <button type="button" className="hrms-btn-sm btn-print" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
