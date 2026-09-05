// web/src/modules/hrms/dev/ScenarioSwitcher.jsx
// Dev-only toolbar for one-click edge-case testing.
// Renders a floating bar at bottom of screen ONLY in development mode.
// Set a scenario → it overrides the entire payroll dataset instantly.

import React, { useState } from 'react';
import { HRMS_DEFAULTS, formatINR } from '../config/hrmsDefaults';

const SCENARIOS = {
  reset: {
    label: '↺ Reset',
    color: '#64748b',
    description: 'Restore default August 2026 data',
    patch: null, // null = reset
  },
  perfectMonth: {
    label: '⭐ Perfect Month',
    color: '#16a34a',
    description: 'All staff 26/26 days → 0-leave bonus auto-applied',
    patch: (records) => records.map(r => ({
      ...r,
      daysPresent: 26, absentDays: 0, leavesTaken: 0,
      lopDeduction: 0, status: 'Draft'
    })),
  },
  heavyLop: {
    label: '🔴 Heavy LOP Cap',
    color: '#dc2626',
    description: 'Employee absent 13 of 26 days — tests 50% cap',
    patch: (records) => records.map((r, i) => i === 0 ? {
      ...r,
      daysPresent: 13, absentDays: 13, leavesTaken: 13,
      lopDeduction: Math.round((r.baseSalary / 26) * 13),
      status: 'Draft'
    } : r),
  },
  highAimsIncentive: {
    label: '💰 Big AIMS Bonus',
    color: '#0284c7',
    description: 'Inject ₹15,000 AIMS admission incentive into payroll row 1',
    patch: (records) => records.map((r, i) => i === 1 ? {
      ...r,
      customIncentive: 15000,
      status: 'Draft'
    } : r),
  },
  midMonthJoiner: {
    label: '📅 Mid-Month Joiner',
    color: '#f59e0b',
    description: 'Joined on 15th Aug → pro-rated 13/26 days base salary',
    patch: (records) => records.map((r, i) => i === 2 ? {
      ...r,
      isMidMonthJoiner: true,
      payableDays: 13,
      daysPresent: 13,
      absentDays: 0,
      leavesTaken: 0,
      lopDeduction: 0,
      status: 'Draft',
      note: 'Joined mid-month (15th August)'
    } : r),
  },
  assetDamage50Cap: {
    label: '🛡️ 50% Asset Cap',
    color: '#e11d48',
    description: 'Lost ₹45,000 laptop against ₹38,000 salary — proves 50% statutory floor',
    patch: (records) => records.map((r, i) => i === 4 ? {
      ...r,
      otherDeduction: 45000,
      status: 'Draft',
      note: 'Lost Dell Latitude laptop (₹45,000 value)'
    } : r),
  },
  missingBiometric: {
    label: '👁️ Missing Punch',
    color: '#7c3aed',
    description: 'Employee has no biometric record for 3 days → flags for review',
    patch: (records) => records.map((r, i) => i === 3 ? {
      ...r,
      daysPresent: 23, absentDays: 3, leavesTaken: 0,
      lopDeduction: Math.round((r.baseSalary / 26) * 3),
      biometricMissing: true,
      status: 'Review Required'
    } : r),
  },
};

export function ScenarioSwitcher({ onApply }) {
  const [active, setActive] = useState(null);

  if (import.meta.env.PROD) return null; // Never shows in production

  return (
    <div style={{
      position: 'fixed', bottom: 0, left: 0, right: 0,
      background: '#0f172a', borderTop: '2px solid #1e293b',
      padding: '10px 20px', display: 'flex', alignItems: 'center',
      gap: '10px', zIndex: 9999, flexWrap: 'wrap'
    }}>
      <span style={{ color: '#64748b', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        🧪 Scenario Switcher (Dev Only)
      </span>

      {Object.entries(SCENARIOS).map(([key, scenario]) => (
        <button
          key={key}
          title={scenario.description}
          onClick={() => {
            setActive(key === 'reset' ? null : key);
            onApply(key === 'reset' ? null : scenario.patch);
          }}
          style={{
            padding: '5px 12px',
            background: active === key ? scenario.color : 'transparent',
            color: active === key ? '#fff' : scenario.color,
            border: `1.5px solid ${scenario.color}`,
            borderRadius: '4px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          {scenario.label}
        </button>
      ))}

      {active && (
        <span style={{ color: '#94a3b8', fontSize: '11px', marginLeft: 'auto' }}>
          Active: <strong style={{ color: '#f8fafc' }}>{SCENARIOS[active]?.description}</strong>
        </span>
      )}
    </div>
  );
}
