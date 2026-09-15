// web/src/modules/hrms/components/settings/HrmsSettings.jsx
// Dynamic Rules UI — Rashad Ahmed (Institute Owner & Director) edits all institute policies live.
// Writes to Firestore hrms_settings/rules. Zero redeploy required.

import React, { useState } from 'react';
import { useHrmsConfig } from '../../config/HrmsConfig';
import { formatINR } from '../../config/hrmsDefaults';

const Field = ({ label, hint, value, onChange, type = 'number', min, max }) => (
  <div style={{ marginBottom: '16px' }}>
    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px', textTransform: 'uppercase' }}>
      {label}
    </label>
    <input
      type={type}
      min={min}
      max={max}
      value={value}
      onChange={e => onChange(type === 'number' ? parseFloat(e.target.value) : e.target.value)}
      style={{
        width: '100%', padding: '8px 12px', border: '1px solid #e2e8f0',
        borderRadius: '6px', fontSize: '14px', outline: 'none',
        background: '#f8fafc',
      }}
    />
    {hint && <small style={{ color: '#94a3b8', fontSize: '11px' }}>{hint}</small>}
  </div>
);

const Toggle = ({ label, hint, value, onChange }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
    <div>
      <div style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>{label}</div>
      {hint && <div style={{ fontSize: '11px', color: '#94a3b8' }}>{hint}</div>}
    </div>
    <button
      onClick={() => onChange(!value)}
      style={{
        width: '42px', height: '22px', borderRadius: '11px', border: 'none',
        background: value ? '#2563eb' : '#cbd5e1', cursor: 'pointer',
        position: 'relative', transition: 'background 0.2s',
      }}
    >
      <div style={{
        width: '16px', height: '16px', borderRadius: '50%', background: '#fff',
        position: 'absolute', top: '3px',
        left: value ? '23px' : '3px', transition: 'left 0.2s',
      }} />
    </button>
  </div>
);

export default function HrmsSettings() {
  const { config, save } = useHrmsConfig();
  const [form, setForm] = useState({
    workingDaysPerMonth:    config.calendarPolicy?.workingDaysPerMonth    ?? 26,
    gracePeriodMinutes:     config.calendarPolicy?.gracePeriodMinutes      ?? 15,
    allowManualWebPunch:    config.calendarPolicy?.allowManualWebPunch     ?? false,
    lopDivisor:             config.leavePolicy?.lopDivisor                 ?? 26,
    zeroLeaveBonusActive:   config.leavePolicy?.zeroLeaveBonusActive       ?? true,
    noticePeriodDays:       config.exitPolicy?.noticePeriodDays            ?? 60,
    probationDays:          config.lifecycleRules?.probationDays           ?? 14,
    assetPenaltyCapPercent: config.salaryPolicy?.assetPenaltyCapPercent    ?? 50,
    minimumSalaryINR:       config.salaryPolicy?.minimumSalary             ?? 32000,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const set = (key, val) => {
    setForm(prev => ({ ...prev, [key]: val }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    await save({
      calendarPolicy:  {
        workingDaysPerMonth: form.workingDaysPerMonth,
        gracePeriodMinutes: form.gracePeriodMinutes,
        allowManualWebPunch: form.allowManualWebPunch,
      },
      leavePolicy:     { lopDivisor: form.lopDivisor, zeroLeaveBonusActive: form.zeroLeaveBonusActive },
      exitPolicy:      { noticePeriodDays: form.noticePeriodDays },
      lifecycleRules:  { probationDays: form.probationDays },
      salaryPolicy:    { assetPenaltyCapPercent: form.assetPenaltyCapPercent, minimumSalary: form.minimumSalaryINR },
    });
    setSaving(false);
    setSaved(true);
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>Institute Rules & Policy Settings</h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          All changes take effect instantly — no redeploy needed.
          Payroll calculations update on next refresh.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>

        {/* Calendar & Attendance */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
            Calendar & Attendance
          </h3>
          <Field
            label="Working Days per Month"
            hint="Standard: 26 days (Mon–Sat)"
            value={form.workingDaysPerMonth}
            min={20} max={31}
            onChange={v => set('workingDaysPerMonth', v)}
          />
          <Field
            label="Grace Period (Minutes)"
            hint="Late arrival forgiven within this window"
            value={form.gracePeriodMinutes}
            min={0} max={60}
            onChange={v => set('gracePeriodMinutes', v)}
          />
          <Toggle
            label="Emergency Web Punch Fallback (AT-01)"
            hint="Turn ON ONLY if biometric machine offline. Unlocks web punch for staff."
            value={form.allowManualWebPunch}
            onChange={v => set('allowManualWebPunch', v)}
          />
          {form.allowManualWebPunch && (
            <div style={{ background: '#fffbeb', border: '1px solid #f59e0b', borderRadius: '6px', padding: '8px 12px', fontSize: '11.5px', color: '#92400e', marginBottom: '14px' }}>
              Notice: Emergency punch active. Faculty web portal displays Clock In / Out buttons with audit reason "manual_admin_override".
            </div>
          )}
        </div>

        {/* Payroll Rules */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
            Payroll Calculation Rules
          </h3>
          <Field
            label="LOP Divisor"
            hint="LOP = Base ÷ Divisor × Absent Days (standard: 26)"
            value={form.lopDivisor}
            min={20} max={31}
            onChange={v => set('lopDivisor', v)}
          />
          <Toggle
            label="Zero-Leave Monthly Bonus"
            hint="Eligible staff earn 1 extra day salary if 0 leaves in month"
            value={form.zeroLeaveBonusActive}
            onChange={v => set('zeroLeaveBonusActive', v)}
          />
          <Field
            label="Minimum Salary Floor (₹ INR)"
            hint="Payslip cannot fall below this after deductions"
            value={form.minimumSalaryINR}
            min={10000} max={100000}
            onChange={v => set('minimumSalaryINR', v)}
          />
        </div>

        {/* Exit & Lifecycle */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
            Faculty Lifecycle Rules
          </h3>
          <Field
            label="Notice Period (Days)"
            hint="Mandatory notice before last working day (standard: 60)"
            value={form.noticePeriodDays}
            min={14} max={120}
            onChange={v => set('noticePeriodDays', v)}
          />
          <Field
            label="Probation Period (Days)"
            hint="Initial evaluation period for new faculty (standard: 14)"
            value={form.probationDays}
            min={7} max={90}
            onChange={v => set('probationDays', v)}
          />
        </div>

        {/* Asset Policy */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
            Asset Penalty Policy
          </h3>
          <Field
            label="Max Salary Deduction for Asset Loss (%)"
            hint="Cap: deduction cannot exceed this % of net salary (standard: 50%)"
            value={form.assetPenaltyCapPercent}
            min={10} max={100}
            onChange={v => set('assetPenaltyCapPercent', v)}
          />
          <div style={{ padding: '12px', background: '#fef9c3', borderRadius: '6px', fontSize: '12px', color: '#854d0e' }}>
            Statutory safeguard: Currently capped at <strong>{form.assetPenaltyCapPercent}%</strong> of net salary.
            Minimum take-home guaranteed = <strong>{100 - form.assetPenaltyCapPercent}% of Net Pay</strong>.
          </div>
        </div>
      </div>

      {/* Save Button & Data Source Controls */}
      <div style={{ marginTop: '24px', display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          onClick={handleSave}
          disabled={saving}
          title="Save HRMS policy configuration to isolated overlay"
          style={{
            background: saving ? '#94a3b8' : '#2563eb', color: '#fff',
            border: 'none', padding: '10px 24px', borderRadius: '6px',
            fontWeight: 700, fontSize: '14px', cursor: saving ? 'wait' : 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 6
          }}
        >
          {saving ? 'Saving...' : '💾 Save Rules & Policies'}
        </button>

        {saved && <span style={{ color: '#16a34a', fontSize: '13px', fontWeight: 600 }}>Rules saved — payroll recalculates on next load.</span>}
      </div>

      {/* Cloud Firestore & Mock Isolation Controls */}
      <div style={{ marginTop: '30px', padding: '18px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#0f172a' }}>🌐 Database Engine & Sync Gateway</h4>
        <p style={{ margin: '0 0 14px 0', fontSize: '12px', color: '#64748b' }}>
          Ambrits HRMS operates with isolated overlay architecture: Real-time Cloud Firestore synchronization with isolated hrms_* mutation collections protecting production client data.
        </p>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => {
              const cur = window.localStorage.getItem('HRMS_DATA_SOURCE') === 'firestore' ? 'mock' : 'firestore';
              window.localStorage.setItem('HRMS_DATA_SOURCE', cur);
              window.location.reload();
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: '#fff',
              fontSize: '12.5px',
              fontWeight: 600,
              color: '#1e293b',
              cursor: 'pointer',
            }}
          >
            🔄 Active Storage: <strong>{(typeof window !== 'undefined' && window.localStorage.getItem('HRMS_DATA_SOURCE') === 'firestore') ? 'Cloud Firestore (Live)' : 'Local Fast Mock DB (Isolated)'}</strong> (Click to Toggle)
          </button>
        </div>
      </div>
    </div>
  );
}
