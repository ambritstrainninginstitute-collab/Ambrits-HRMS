import React, { useEffect, useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import { PAY_METHODS } from '../../services/payrollRules';
import { buildManualPayslip } from './payslipArchiveRows';

const today = () => new Date().toLocaleDateString('en-CA'); // local YYYY-MM-DD

// HR: create a payslip for one employee+month from typed rupee amounts, then resolve the employee's request (if any).
// Saved under employeeId_month, so re-saving the same month overwrites it rather than duplicating.
// No default paid date: HR must pick the real one (a silent "today" dated old salaries today).
export default function PayslipGenerateForm({ prefill = {}, onClose, onDone }) {
  const [emps, setEmps] = useState([]);
  const [f, setF] = useState({ employeeId: prefill.employeeId || '', monthKey: prefill.monthKey || '', basic: '', gross: '', deductions: '', paidDate: '', payMethod: PAY_METHODS[0] });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { db.getEmployees().then((r) => setEmps(r || [])).catch(() => setEmps([])); }, []);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const gross = Number(f.gross); const ded = Number(f.deductions || 0);
  const net = Number.isFinite(gross) && Number.isFinite(ded) ? gross - ded : NaN;

  const save = async () => {
    if (saving) return;
    setErr('');
    try {
      const employee = emps.find((e) => e.employeeId === f.employeeId) || (f.employeeId ? { employeeId: f.employeeId, name: '' } : null);
      const payload = buildManualPayslip({ ...f, employee }, today());
      setSaving(true);
      await db.savePayslip(payload);
      if (prefill.alertId) await db.resolvePayslipRequest(prefill.alertId);
      onDone?.();
    } catch (e) { setErr(e?.message || 'Could not save.'); setSaving(false); }
  };

  return (
    <div data-testid="payslip-generate-form" style={{ margin: '8px 0 12px', padding: 12, border: '1px solid var(--hrms-border, #e5e7eb)', borderRadius: 10, display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
      <select className="hrms-cell-input" aria-label="Employee" value={f.employeeId} onChange={set('employeeId')}>
        <option value="">Select employee</option>
        {f.employeeId && !emps.some((e) => e.employeeId === f.employeeId) && <option value={f.employeeId}>{f.employeeId}</option>}
        {emps.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId})</option>)}
      </select>
      <input className="hrms-cell-input" type="month" aria-label="Month" value={f.monthKey} onChange={set('monthKey')} />
      <input className="hrms-cell-input" type="number" min="0" aria-label="Basic" placeholder="Basic (₹)" value={f.basic} onChange={set('basic')} />
      <input className="hrms-cell-input" type="number" min="0" aria-label="Gross" placeholder="Gross pay (₹)" value={f.gross} onChange={set('gross')} />
      <input className="hrms-cell-input" type="number" min="0" aria-label="Deductions" placeholder="Deductions (₹)" value={f.deductions} onChange={set('deductions')} />
      <input className="hrms-cell-input" type="date" aria-label="Paid date" max={today()} value={f.paidDate} onChange={set('paidDate')} />
      <select className="hrms-cell-input" aria-label="Payment mode" value={f.payMethod} onChange={set('payMethod')}>
        {PAY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <div style={{ alignSelf: 'center' }}>Net: <strong>{Number.isFinite(net) && f.gross !== '' ? `₹${net.toLocaleString('en-IN')}` : '—'}</strong></div>
      {err && <p role="alert" style={{ color: '#b91c1c', margin: 0, gridColumn: '1 / -1' }}>{err}</p>}
      <div style={{ display: 'flex', gap: 8, gridColumn: '1 / -1' }}>
        <button type="button" className="hrms-btn-sm btn-pay" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save payslip'}</button>
        <button type="button" className="hrms-btn-sm btn-print" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
