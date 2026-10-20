import React, { useState } from 'react';
import { WAGE_PARTS, DEFAULT_WAGE_PARTS, perDayWage, safeWageDays } from '../../services/wageBasis';

const inr = (n) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

const chip = (on) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 99, fontSize: 12.5, fontWeight: 700,
  border: on ? '1px solid #0a4ca3' : '1px dashed #9ca3af', background: on ? '#E8F0FB' : '#f9fafb', color: on ? '#0a4ca3' : '#4b5563', cursor: 'pointer',
});

// Per-day wage calculator for one payroll row. HR ticks the parts and the days; Save keeps it for that employee
// (used every month and by the 27th-day bonus). "Use as LOP" only fills this row's LOP deduction.
export default function WageCalculatorModal({ row, amounts, fallbackDays = 26, onSave, onApplyLop, onClose }) {
  const [parts, setParts] = useState(() => (Array.isArray(row.wageParts) ? row.wageParts : DEFAULT_WAGE_PARTS));
  const [days, setDays] = useState(() => String(safeWageDays(row.wageDays, fallbackDays)));
  const [lopDays, setLopDays] = useState(row?.absentDays > 0 ? String(row.absentDays) : ''); // the payslip's LOP days, so the ₹ applied matches them
  const [saving, setSaving] = useState(false);

  const daysOk = Number.isInteger(Number(days)) && Number(days) >= 20 && Number(days) <= 31;
  const calc = perDayWage({ parts, amounts, days, fallbackDays });
  const n = Math.max(0, Number(lopDays) || 0);
  const lopAmount = Math.round(calc.perDay * n);

  const save = async () => {
    setSaving(true);
    try { await onSave({ wageParts: calc.parts, wageDays: calc.days }); onClose(); } finally { setSaving(false); }
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose} data-testid="wage-calc">
      <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520, padding: 0, overflow: 'hidden', borderRadius: 14 }}>
        <div style={{ background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)', color: '#fff', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>{row.employeeId}</div>
            <h3 style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 800, color: '#fff' }}>Per-day wage: {row.name}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: 'none', background: 'transparent', color: '#fff', fontSize: 18, cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ padding: '16px 20px', display: 'grid', gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6 }}>Counted in the wage</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {WAGE_PARTS.filter((p) => parts.includes(p.key)).map((p) => (
                <button key={p.key} type="button" data-testid={`wage-part-${p.key}`} style={chip(true)} title={`Remove ${p.label}`} onClick={() => setParts(parts.filter((k) => k !== p.key))}>
                  {p.label} ₹{inr(amounts[p.key])} <span aria-hidden="true">×</span>
                </button>
              ))}
              {parts.length === 0 && <span style={{ fontSize: 12.5, color: '#b91c1c' }}>Nothing counted: the wage is ₹0.</span>}
            </div>
            {WAGE_PARTS.some((p) => !parts.includes(p.key)) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#6b7280' }}>Add:</span>
                {WAGE_PARTS.filter((p) => !parts.includes(p.key)).map((p) => (
                  <button key={p.key} type="button" data-testid={`wage-add-${p.key}`} style={chip(false)} onClick={() => setParts([...parts, p.key])}>
                    + {p.label} ₹{inr(amounts[p.key])}
                  </button>
                ))}
              </div>
            )}
            <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 6 }}>Bonus and incentives change every month, so they are not counted.</div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'grid', gap: 4 }}>
            Divide by days (20 to 31)
            <input type="number" min={20} max={31} className="hrms-cell-input" data-testid="wage-days" value={days} onChange={(e) => setDays(e.target.value)} style={{ maxWidth: 110 }} />
            {!daysOk && <span style={{ color: '#b91c1c', fontWeight: 600 }}>Use a whole number from 20 to 31. {calc.days} is used for now.</span>}
          </label>

          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 14px' }} data-testid="wage-result">
            <div style={{ fontSize: 12.5, color: '#166534' }}>₹{inr(calc.total)} ÷ {calc.days} days</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#14532d' }} data-testid="wage-perday">₹{inr(calc.perDay)} per day</div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'end', flexWrap: 'wrap' }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'grid', gap: 4 }}>
              Days to deduct
              <input type="number" min={0} step="0.5" className="hrms-cell-input" data-testid="wage-lop-days" value={lopDays} placeholder="0" onChange={(e) => setLopDays(e.target.value)} style={{ maxWidth: 110 }} />
            </label>
            <div style={{ fontSize: 13, fontWeight: 700, paddingBottom: 6 }} data-testid="wage-lop-amount">= ₹{inr(lopAmount)}</div>
            <button type="button" className="hrms-btn-sm" data-testid="wage-use-lop" disabled={lopAmount <= 0} onClick={() => { onApplyLop(lopAmount); onClose(); }}>Use as LOP</button>
          </div>
        </div>

        <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="hrms-btn-sm btn-undo" onClick={() => { setParts(DEFAULT_WAGE_PARTS); setDays(String(safeWageDays(null, fallbackDays))); }}>Reset</button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="hrms-btn-sm btn-undo" onClick={onClose}>Cancel</button>
            <button type="button" className="hrms-btn-sm" data-testid="wage-save" disabled={saving || !daysOk} onClick={save}>Save for {row.name?.split(' ')[0] || 'employee'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
