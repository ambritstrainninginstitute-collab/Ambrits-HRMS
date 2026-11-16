import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { dmy } from './payslipArchiveRows';
import { arrearsDue } from '../../services/payrollRules';
import { isInactiveEmployee } from '../../services/hrmsAccountUtils';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const today = () => new Date().toLocaleDateString('en-CA');

// Salary changes set ahead ("from 1 January, 25,000"). Payroll picks them up by itself for every cycle that starts on or
// after the date (payrollRules.salaryOn); nothing has to be remembered or switched on the day.
// onAddArrears(employeeId, amount): puts a back-dated change's shortfall on that employee's current payroll row.
export default function SalaryPlanCard({ employees = [], onSaved, onAddArrears }) {
  const [form, setForm] = useState({ employeeId: '', from: '', base: '', note: '' });
  const [msg, setMsg] = useState({ text: '', bad: false });
  const [arrears, setArrears] = useState(null); // { emp, total, cycles } after a back-dated change
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState('');
  const staff = useMemo(() => employees.filter((e) => e.employeeId && !isInactiveEmployee(e)).sort((a, b) => String(a.name).localeCompare(String(b.name))), [employees]);
  const rows = useMemo(() => staff.flatMap((e) => (e.salaryPlan || []).map((p) => ({ e, p }))).sort((a, b) => a.p.from.localeCompare(b.p.from)), [staff]);

  const save = async (emp, plan, text) => {
    setBusy(true); setMsg({ text: '', bad: false });
    try {
      await db.updateEmployee(emp.id, { salaryPlan: plan });
      onSaved?.(emp.id, plan);
      setMsg({ text, bad: false });
      return true;
    } catch (e) { setMsg({ text: e?.message || 'Could not save the salary change.', bad: true }); return false; } finally { setBusy(false); }
  };

  const add = async (ev) => {
    ev.preventDefault();
    const emp = staff.find((e) => e.employeeId === form.employeeId);
    const base = Number(form.base);
    const bad = !emp ? 'Pick the employee.' : !/^\d{4}-\d{2}-\d{2}$/.test(form.from) ? 'Pick the date the new salary starts.'
      : !(Number.isFinite(base) && base > 0) ? 'Enter the new monthly salary (more than 0).' : '';
    if (bad) { setMsg({ text: bad, bad: true }); return; }
    const plan = [...(emp.salaryPlan || []).filter((p) => p.from !== form.from), { from: form.from, base, note: form.note.trim() }]
      .sort((a, b) => a.from.localeCompare(b.from));
    setArrears(null);
    if (await save(emp, plan, `${emp.name}: ${inr(base)} from ${dmy(form.from)} saved.`)) {
      setForm({ employeeId: '', from: '', base: '', note: '' });
      // Back-dated: cycles already paid at the old salary leave arrears; work them out from the paid payslips.
      if (form.from < today()) {
        const slips = await Promise.resolve().then(() => db.getPayslips({ employeeIds: [emp.employeeId] })).catch(() => []);
        const due = arrearsDue({ ...emp, salaryPlan: plan }, slips || []);
        if (due.total > 0) setArrears({ emp, ...due });
      }
    }
  };
  const addArrears = async () => {
    const a = arrears; setArrears(null);
    const ok = await onAddArrears?.(a.emp.employeeId, a.total);
    setMsg(ok === false ? { text: `${a.emp.name}: the current cycle is already paid. Add the arrears next cycle (Edit amounts on the payslip).`, bad: true }
      : { text: `${a.emp.name}: ${inr(a.total)} arrears added to the current payroll. Review it on the sheet before paying.`, bad: false });
  };

  const remove = ({ e, p }) => {
    const key = `${e.id}|${p.from}`;
    if (del !== key) { setDel(key); return; }
    setDel('');
    save(e, (e.salaryPlan || []).filter((x) => x.from !== p.from), `${e.name}: the change from ${dmy(p.from)} is removed.`);
  };

  const set = (k) => (ev) => setForm((f) => ({ ...f, [k]: ev.target.value }));
  return (
    <div className="hrms-card hrms-span-2" data-testid="salary-plan" style={{ marginTop: 16 }}>
      <h3 className="hrms-card-title"><HrmsIcon name="calendar" size={16} /> Scheduled salary changes</h3>
      <p className="hrms-cell-muted" style={{ margin: '4px 0 12px', fontSize: 12 }}>
        The new salary applies by itself from the first salary cycle that starts on or after the date. Earlier cycles keep the old salary.
      </p>
      <form className="hrms-job-actions" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }} onSubmit={add}>
        <select className="hrms-cell-input" aria-label="Employee" value={form.employeeId} onChange={set('employeeId')}>
          <option value="">Employee…</option>
          {staff.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name} ({inr(e.baseSalary)})</option>)}
        </select>
        <input className="hrms-cell-input" type="date" aria-label="Starts on" value={form.from} onChange={set('from')} />
        <input className="hrms-cell-input" type="number" min="1" inputMode="numeric" aria-label="New monthly salary" placeholder="New monthly salary" value={form.base} onChange={set('base')} />
        <input className="hrms-cell-input" aria-label="Note" placeholder="Note (optional)" value={form.note} onChange={set('note')} />
        <button type="submit" className="hrms-btn-sm btn-pay" data-testid="salary-plan-add" disabled={busy}>{busy ? 'Saving…' : 'Schedule'}</button>
      </form>
      {msg.text && <p role={msg.bad ? 'alert' : 'status'} data-testid="salary-plan-msg" style={{ margin: '0 0 10px', fontSize: 13, color: msg.bad ? '#b91c1c' : '#047857' }}>{msg.text}</p>}
      {arrears && (
        <div className="hrms-flow-banner" data-testid="salary-plan-arrears" style={{ marginBottom: 10, alignItems: 'center' }}>
          <HrmsIcon name="lightbulb" size={14} />
          <span><strong>Arrears:</strong> {arrears.cycles.length} cycle{arrears.cycles.length === 1 ? '' : 's'} ({arrears.cycles.join(', ')}) were paid at the old salary. Difference: <strong>{inr(arrears.total)}</strong>.</span>
          {onAddArrears && <button type="button" className="hrms-btn-sm btn-pay" data-testid="salary-plan-arrears-add" onClick={addArrears}>Add to current payroll</button>}
        </div>
      )}
      {rows.length === 0 ? <p className="hrms-cell-muted">No salary changes scheduled.</p> : (
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead><tr><th>Employee</th><th className="amt">Salary on record</th><th className="amt">New salary</th><th>From</th><th>Note</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => {
                const key = `${r.e.id}|${r.p.from}`;
                return (
                  <tr key={key} data-testid="salary-plan-row">
                    <td>{r.e.name} <span className="hrms-cell-muted">{r.e.employeeId}</span></td>
                    <td className="amt">{inr(r.e.baseSalary)}</td>
                    <td className="amt">{inr(r.p.base)}</td>
                    <td>{dmy(r.p.from)}</td>
                    <td>{r.p.note || '—'}</td>
                    <td>{r.p.from <= today() ? 'Started' : 'Upcoming'}</td>
                    <td><button type="button" className="hrms-btn-sm btn-undo" data-testid="salary-plan-remove" disabled={busy} onClick={() => remove(r)}>{del === key ? 'Confirm remove' : 'Remove'}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
