import React, { useEffect, useRef, useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import { bankOf, PAY_METHODS, paymentPatch, exitKeyOf, salaryOn } from '../../services/payrollRules';
import { isInactiveEmployee } from '../../services/hrmsAccountUtils';
import { auth } from '../../../../config/firebase';
import { dayAfter, planFromNextCycle, componentsOf, totalsOf, applyComponents, amountsDiffer, EARNINGS, DEDUCTIONS, AMOUNT_FIELDS } from './payslipEdit';
import { verifyPayrollPassword } from '../../services/atsPasswordClient';
import { salaryDayOf, calcPayrollCycleWindow } from '../../../../services/salaryCycle';
import { localDateKey } from '../../services/hrmsAccountUtils';
import { editTrail, buildManualPayslip, monthRange, monthName } from './payslipArchiveRows';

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
// module level on purpose: a component defined inside the form would remount (and drop keyboard focus) on every keystroke
const Fld = ({ label, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--hrms-muted, #64748b)' }}>{label}</span>{children}
  </div>
);
const ZERO = Object.fromEntries([...EARNINGS, ...DEDUCTIONS].map(([k]) => [k, '']));
const profileDet = (e) => ({ designation: e?.designation || '', department: e?.department || '', bankName: bankOf(e).bankName, ifsc: bankOf(e).ifsc });
// blanks only: what HR already typed or saved wins over the profile
const fillBlank = (cur, fromProfile) => Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v === '' && fromProfile[k] ? fromProfile[k] : v]));
const DET_NUMBERS = [['workingDays', 'Working days'], ['daysPresent', 'Days present'], ['absentDays', 'Days absent'], ['lopDays', 'LOP days']];
const DET_FIELDS = ['designation', 'department', 'workingDays', 'daysPresent', 'absentDays', 'coveredDays', 'lopDays', 'bankName', 'ifsc'];
const lastDay = (k) => { const [y, m] = k.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

// HR: create a payslip for one employee+month from typed rupee amounts, then resolve the employee's request (if any).
// Saved under employeeId_month, so re-saving the same month overwrites it rather than duplicating.
// No default paid date: HR must pick the real one (a silent "today" dated old salaries today).
// "To month" creates the same payslip for every month in the range (past years): each is dated its month's last day;
// months that already have a payslip, or fall before the joining date, are skipped.
// prefill.data = edit a saved payslip: a payroll-paid one keeps its amounts (only date, mode, bank and reference change).
export default function PayslipGenerateForm({ prefill = {}, onClose, onDone }) {
  const edit = prefill.data || null;
  const rootRef = useRef(null);
  useEffect(() => { rootRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }, []); // show HR the form that just opened
  const [emps, setEmps] = useState([]);
  const [f, setF] = useState({
    employeeId: prefill.employeeId || '', monthKey: prefill.monthKey || (edit ? '' : lastMonth()), toMonth: '',
    paidDate: edit?.paidDate || '', payMethod: edit?.payMethod || PAY_METHODS[0], bankAccount: edit?.bankAccount || '', txnId: edit?.txnId || '',
  });
  const [original] = useState(() => (edit ? componentsOf(edit) : null));
  const [lines, setLines] = useState(original || ZERO); // every amount (new or edit), totals live
  // The details printed at the top of the payslip. Blank attendance days are filled from attendance at save; blank bank
  // details from the employee profile.
  const [det, setDet] = useState(() => ({
    designation: edit?.designation || '', department: edit?.department || '',
    workingDays: edit?.workingDays ?? '', daysPresent: edit?.daysPresent ?? '', absentDays: edit?.absentDays ?? '',
    coveredDays: edit && edit.absentDays != null ? (Number(edit.coveredDays) || 0) + (Number(edit.paidLeaveDays) || 0) : '',
    lopDays: edit?.lopDays ?? '', bankName: edit?.bankName || edit?.bank?.bankName || '', ifsc: edit?.ifsc || edit?.bank?.ifsc || '',
  }));
  const [password, setPassword] = useState('');
  const [scope, setScope] = useState('month'); // amounts edited: 'month' = this payslip only, 'ongoing' = also the salary from the next cycle
  const [err, setErr] = useState('');
  const [filledFrom, setFilledFrom] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    db.getEmployees().then((r) => {
      setEmps(r || []);
      // a payslip saved without bank details (or designation) picks up the ones now on the profile
      setF((p) => (p.bankAccount ? p : { ...p, bankAccount: acctOf((r || []).find((e) => e.employeeId === p.employeeId)) }));
      const prof = profileDet((r || []).find((e) => e.employeeId === prefill.employeeId));
      // the person's department / designation follow the profile (HR can still retype); bank details only fill blanks
      setDet((p) => ({ ...fillBlank(p, prof), designation: prof.designation || p.designation, department: prof.department || p.department }));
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
    const seeded = { ...ZERO, baseSalary: pay ? String(pay) : '' };
    setF((p) => ({ ...p, employeeId: id, bankAccount: acctOf(emp) || p.bankAccount }));
    setDet({ ...profileDet(emp), workingDays: '', daysPresent: '', absentDays: '', coveredDays: '', lopDays: '' }); // a new person: their profile, attendance read at save
    setLines(seeded);
    setFilledFrom(pay ? 'the salary on record' : '');
    if (!id || edit) return;
    const last = await Promise.resolve().then(() => db.getPayslips({ employeeIds: [id] }))
      .then((r) => (r || []).find((s) => s.monthKey !== f.monthKey), () => null); // unreadable: the salary on record stays
    if (!last) return;
    // only if HR has not typed over the amounts (or picked someone else) while the payslip was loading
    setLines((p) => {
      if (p !== seeded) return p;
      setFilledFrom(`the ${monthName(last.monthKey.slice(5))} ${last.monthKey.slice(0, 4)} payslip`); // idempotent, safe if run twice
      return componentsOf(last.data || {});
    });
    setF((p) => (p.employeeId !== id ? p : { ...p, payMethod: last.payMethod || p.payMethod, bankAccount: p.bankAccount || last.data?.bankAccount || '' }));
  };
  const bulk = !edit && f.toMonth > f.monthKey;
  const live = totalsOf(lines);
  const amountsChanged = Boolean(edit && amountsDiffer(lines, original));
  const needsPassword = amountsChanged && edit.source !== 'manual'; // a payroll payment is booked in AIMS: changing it is a money action
  const setLine = (k) => (e) => setLines((p) => ({ ...p, [k]: e.target.value }));
  const setD = (k) => (e) => setDet((p) => ({ ...p, [k]: e.target.value }));
  // typed details -> payslip fields; blanks are left out so attendance / the profile can fill them
  const detPatch = () => {
    const o = {};
    for (const k of ['designation', 'department', 'bankName', 'ifsc']) if (String(det[k]).trim()) o[k] = String(det[k]).trim();
    for (const [k, label] of DET_NUMBERS) {
      if (det[k] === '') continue;
      const x = Number(det[k]);
      if (!Number.isFinite(x) || x < 0) throw new Error(`${label} must be a number, 0 or more.`);
      o[k] = x;
    }
    if (det.coveredDays !== '') { const x = Number(det.coveredDays); if (!Number.isFinite(x) || x < 0) throw new Error('Paid leave used must be a number, 0 or more.'); o.coveredDays = x; o.paidLeaveDays = 0; }
    return o;
  };

  const save = async () => {
    if (saving) return;
    setErr('');
    try {
      const employee = emps.find((e) => e.employeeId === f.employeeId)
        || (f.employeeId ? { employeeId: f.employeeId, name: edit?.name || '', department: edit?.department || '' } : null);
      // one typed payslip from the breakdown: every line kept (HRA, incentive, PF...), totals worked out from them
      const mk = (monthKey, extra = {}) => {
        const t = totalsOf(lines);
        // the typed-payslip checks first (negative gross, deductions above gross), then the line-by-line checks
        const built = buildManualPayslip({ ...f, ...extra, monthKey, basic: lines.baseSalary, gross: t.gross, deductions: t.deductions, employee }, today());
        if (!(t.gross > 0)) throw new Error('Enter the basic salary (or any earning).');
        return applyComponents(built, lines);
      };
      if (bulk) {
        const joined = String(employee?.joiningDate || '').slice(0, 7); const left = exitKeyOf(employee).slice(0, 7);
        const asked = monthRange(f.monthKey, f.toMonth).filter((k) => k <= today().slice(0, 7));
        const slips = asked.filter((k) => k >= joined && (!left || k <= left))
          .map((k) => mk(k, { paidDate: lastDay(k) < today() ? lastDay(k) : today(), txnId: '' }));
        const { workingDays: _w, daysPresent: _p, absentDays: _a, coveredDays: _c, paidLeaveDays: _pl, lopDays: _l, ...shared } = detPatch(); // each month reads its own attendance
        for (const p of slips) Object.assign(p, await cycleOf(employee, p.cycleEndDate.slice(0, 7)), shared);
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
            ...(edit.source === 'manual' && edit.cycleEndDate ? await cycleOf(employee, edit.cycleEndDate.slice(0, 7)) : {}), ...detPatch() } // a typed payslip re-reads its cycle and days; what HR typed wins
        : { ...mk(f.monthKey), ...await cycleOf(employee, f.monthKey), ...detPatch() };
      setSaving(true);
      // a new one never replaces a payslip already there (a paid month's real payslip); corrections go through Edit
      if (edit) await db.savePayslip({ ...payload, editedAt: today(), editHistory: [...(edit.editHistory || []), ...editTrail(edit, payload, auth.currentUser?.email || 'HR', today(), ['paidDate', 'payMethod', 'txnId', 'bankAccount', ...DET_FIELDS, ...(amountsChanged ? AMOUNT_FIELDS : [])])] });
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

  const box = { border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 10, padding: 12, margin: 0, gridColumn: '1 / -1' };
  const grid = { display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' };
  const dIn = (k, label, extra = {}) => <input className="hrms-cell-input" aria-label={label} value={det[k]} onChange={setD(k)} {...extra} />;

  return (
    <div ref={rootRef} data-testid="payslip-generate-form" className="hrms-fill-inputs" style={{ margin: '8px 0 12px', padding: 14, border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 12, display: 'grid', gap: 12 }}>
      <fieldset style={box}>
        <legend style={{ fontWeight: 700, fontSize: 13 }}>Who and which month</legend>
        <div style={grid}>
          <Fld label="Employee">
            <select className="hrms-cell-input" aria-label="Employee" disabled={!!edit} value={f.employeeId} onChange={pick}>
              <option value="">Select employee</option>
              {f.employeeId && !emps.some((e) => e.employeeId === f.employeeId) && <option value={f.employeeId}>{f.employeeId}</option>}
              {emps.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId}){isInactiveEmployee(e) ? ' · left' : ''}</option>)}
            </select>
          </Fld>
          <Fld label="Month">
            <input className="hrms-cell-input" type="month" aria-label="Month" disabled={!!edit} value={f.monthKey} onChange={set('monthKey')} />
          </Fld>
          {!edit && (
            <Fld label="Till month (leave empty for just one month)">
              <input className="hrms-cell-input" type="month" aria-label="To month" min={f.monthKey} max={today().slice(0, 7)} value={f.toMonth} onChange={set('toMonth')} />
            </Fld>
          )}
        </div>
        {!edit && f.employeeId && /^\d{4}-\d{2}$/.test(f.monthKey) && <p data-testid="payslip-cycle" style={{ margin: '8px 0 0', fontSize: 13 }}>Salary cycle: <strong>{cycleLabel(emps.find((e) => e.employeeId === f.employeeId), f.monthKey)}</strong></p>}
      </fieldset>

      <fieldset style={box}>
        <legend style={{ fontWeight: 700, fontSize: 13 }}>Amounts</legend>
        <div data-testid="payslip-breakdown" style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {[['Earnings', EARNINGS, live.gross, '#15803d'], ['Deductions', DEDUCTIONS, live.deductions, '#b91c1c']].map(([title, list, total, color]) => (
            <div key={title} style={{ border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 8, padding: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color, marginBottom: 6 }}>{title}</div>
              {list.map(([k, label]) => (
                <label key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 4 }}>
                  {label}
                  <input className="hrms-cell-input" type="number" min="0" step="any" aria-label={label} data-testid={`line-${k}`} value={lines[k]} onChange={setLine(k)} placeholder="0" onFocus={(e) => e.target.select()} onWheel={(e) => e.currentTarget.blur()} style={{ width: 130, textAlign: 'left' }}
                    disabled={k === 'loanEmi' && edit?.loanBalance != null} title={k === 'loanEmi' && edit?.loanBalance != null ? 'Recovered from a tracked loan: change it in the loan, not here' : undefined} />
                </label>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--hrms-border, #e5e7eb)', paddingTop: 6, fontWeight: 700 }}>
                <span>Total {title.toLowerCase()}</span><span>₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>
          ))}
        </div>
        <div data-testid="payslip-live-net" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 8, background: live.net < 0 ? '#fef2f2' : '#f0fdf4', fontSize: 15 }}>
          Gross ₹{live.gross.toLocaleString('en-IN')} − Deductions ₹{live.deductions.toLocaleString('en-IN')} = <strong>Net ₹{live.net.toLocaleString('en-IN')}</strong>
          {amountsChanged && <span className="hrms-cell-muted" style={{ marginLeft: 8 }}>(was ₹{totalsOf(original).net.toLocaleString('en-IN')})</span>}
        </div>
        {!edit && filledFrom && <p className="hrms-cell-muted" data-testid="payslip-filled-from" style={{ margin: '8px 0 0' }}>Amounts copied from {filledFrom}. Check them, pick the paid date and save.</p>}
        {amountsChanged && (
          <div data-testid="edit-scope" style={{ marginTop: 10, display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
            <label><input type="radio" name="edit-scope" data-testid="scope-month" checked={scope === 'month'} onChange={() => setScope('month')} /> This month only</label>
            <label><input type="radio" name="edit-scope" data-testid="scope-ongoing" checked={scope === 'ongoing'} onChange={() => setScope('ongoing')} /> From now on (monthly salary Rs {(Number(lines.baseSalary) || 0).toLocaleString('en-IN')} from the next salary cycle)</label>
          </div>
        )}
        {needsPassword && (
          <input className="hrms-cell-input" type="password" autoComplete="off" aria-label="Payroll password" data-testid="edit-password" placeholder="Payroll password (amounts of a paid salary)" value={password} onChange={(e) => setPassword(e.target.value)} style={{ marginTop: 10, width: '100%', boxSizing: 'border-box' }} />
        )}
      </fieldset>

      <fieldset style={box}>
        <legend style={{ fontWeight: 700, fontSize: 13 }}>Payment</legend>
        <div style={grid}>
          {!bulk && (
            <Fld label="Paid on">
              <input className="hrms-cell-input" type="date" aria-label="Paid date" max={today()} value={f.paidDate} onChange={set('paidDate')} />
              <span style={{ display: 'flex', gap: 6 }}>
                {[['Today', 0], ['Yesterday', 1]].map(([l, back]) => {
                  const d = new Date(); d.setDate(d.getDate() - back); const k = d.toLocaleDateString('en-CA');
                  return <button key={l} type="button" className="hrms-btn-sm btn-print" data-testid={`paid-${l.toLowerCase()}`} onClick={() => setF((p) => ({ ...p, paidDate: k }))}>{l}</button>;
                })}
              </span>
            </Fld>
          )}
          <Fld label="Paid by">
            <select className="hrms-cell-input" aria-label="Payment mode" value={f.payMethod} onChange={set('payMethod')}>
              {PAY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Fld>
          {!bulk && <Fld label="Reference no. (UTR)"><input className="hrms-cell-input" aria-label="Reference number" placeholder="Optional" value={f.txnId} onChange={set('txnId')} /></Fld>}
          <Fld label="Bank name">{dIn('bankName', 'Bank name', { placeholder: 'From the profile' })}</Fld>
          <Fld label="Account number"><input className="hrms-cell-input" aria-label="Bank account" placeholder="From the profile" inputMode="numeric" value={f.bankAccount} onChange={(e) => setF((p) => ({ ...p, bankAccount: e.target.value.replace(/\s/g, '') }))} /></Fld>
          <Fld label="IFSC"><input className="hrms-cell-input" aria-label="IFSC" placeholder="From the profile" maxLength={11} value={det.ifsc} onChange={(e) => setDet((p) => ({ ...p, ifsc: e.target.value.replace(/\s/g, '').toUpperCase() }))} /></Fld>
        </div>
      </fieldset>

      <fieldset style={box}>
        <legend style={{ fontWeight: 700, fontSize: 13 }}>Details printed at the top of the payslip</legend>
        <div style={grid}>
          <Fld label="Designation">{dIn('designation', 'Designation')}</Fld>
          <Fld label="Department">{dIn('department', 'Department')}</Fld>
          {[['workingDays', 'Working days'], ['daysPresent', 'Days present'], ['absentDays', 'Days absent'], ['coveredDays', 'Paid leave used'], ['lopDays', 'LOP days']].map(([k, label]) => (
            <Fld key={k} label={label}>{dIn(k, label, { type: 'number', min: '0', placeholder: 'From attendance', onFocus: (e) => e.target.select(), onWheel: (e) => e.currentTarget.blur() })}</Fld>
          ))}
        </div>
        <p className="hrms-cell-muted" style={{ margin: '8px 0 0', fontSize: 12 }}>Leave a day count empty and it is filled from attendance for this salary cycle.</p>
      </fieldset>

      {bulk && <p className="hrms-cell-muted" style={{ margin: 0 }}>Creates one payslip per month with these amounts, each dated the last day of its month. Existing payslips are not touched; edit any month afterwards.</p>}
      {err && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{err}</p>}
      <div style={{ display: 'flex', gap: 8, position: 'sticky', bottom: 0, background: '#fff', padding: '10px 0', borderTop: '1px solid var(--hrms-border, #e5e7eb)', zIndex: 5 }}>
        <button type="button" className="hrms-btn-sm btn-pay" style={{ minHeight: 40 }} disabled={saving} onClick={save}>{saving ? 'Saving…' : edit ? 'Save changes' : bulk ? 'Create payslips' : 'Save payslip'}</button>
        <button type="button" className="hrms-btn-sm btn-print" style={{ minHeight: 40 }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
