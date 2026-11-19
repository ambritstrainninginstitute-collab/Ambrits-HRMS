import React, { useState, useMemo } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import AppraisalHistory from './AppraisalHistory';

const fmtINR = (val) => Number(val || 0).toLocaleString('en-IN');

export default function SalaryAppraisalSection({
  payroll = [],
  employees = [],
  onApplyAppraisal,
  onRemoveAppraisals,
  onBackToPayroll,
  calculateNetPay,
  grossEarningsOf,
}) {
  const [historyKey, setHistoryKey] = useState(0); // bumped after every grant or removal so the history list reloads
  const [isRemoving, setIsRemoving] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(() => {
    return payroll.length > 0 ? (payroll[0].empDocId || payroll[0].employeeId) : '';
  });

  // Appraisal Form State
  const [appraisalDate, setAppraisalDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [appraisalPercentage, setAppraisalPercentage] = useState(10);
  const [appraisalNotes, setAppraisalNotes] = useState('Annual Performance Appraisal');
  const [customBaseOverride, setCustomBaseOverride] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');

  // Selected Row & Employee
  const selectedRow = useMemo(() => {
    return payroll.find(
      (r) => (r.empDocId || r.employeeId) === selectedEmpId || r.id === selectedEmpId || r.employeeId === selectedEmpId
    ) || payroll[0] || null;
  }, [payroll, selectedEmpId]);

  const selectedEmp = useMemo(() => {
    if (!selectedRow) return null;
    const targetId = selectedRow.empDocId || selectedRow.employeeId;
    return employees.find((e) => e.id === targetId || e.employeeId === targetId) || selectedRow;
  }, [employees, selectedRow]);

  // Current Base Salary baseline for calculation
  const baselineSalary = useMemo(() => {
    if (customBaseOverride !== '') return Number(customBaseOverride) || 0;
    if (selectedRow) {
      return Number(selectedRow.baseSalary) || 0;
    }
    return 0;
  }, [selectedRow, customBaseOverride]);

  // Dynamic live calculations
  const pct = Number(appraisalPercentage) || 0;
  const hikeAmount = pct > 0 ? Math.round((baselineSalary * pct) / 100) : 0;
  const revisedBaseSalary = baselineSalary + hikeAmount;

  // Dynamic Gross & Net estimation
  const currentGross = selectedRow && typeof grossEarningsOf === 'function'
    ? grossEarningsOf(selectedRow)
    : (baselineSalary || 0);

  const currentNet = selectedRow && typeof calculateNetPay === 'function'
    ? calculateNetPay(selectedRow)
    : (baselineSalary || 0);

  // Projected Gross & Net with revised base
  const projectedRow = useMemo(() => {
    if (!selectedRow) return null;
    return {
      ...selectedRow,
      baseSalary: revisedBaseSalary,
    };
  }, [selectedRow, revisedBaseSalary]);

  const projectedGross = projectedRow && typeof grossEarningsOf === 'function'
    ? grossEarningsOf(projectedRow)
    : revisedBaseSalary;

  const projectedNet = projectedRow && typeof calculateNetPay === 'function'
    ? calculateNetPay(projectedRow)
    : revisedBaseSalary;

  // Overall Appraisal KPIs
  const appraisedRows = useMemo(() => {
    return payroll.filter((r) => Number(r.appraisalPercentage || 0) > 0);
  }, [payroll]);

  const totalAppraised = appraisedRows.length;
  const avgHikePct = appraisedRows.length > 0
    ? (appraisedRows.reduce((sum, r) => sum + Number(r.appraisalPercentage || 0), 0) / appraisedRows.length).toFixed(1)
    : '0.0';

  const totalIncrementImpact = appraisedRows.reduce((sum, r) => {
    const base = Number(r.baseSalary) || 0;
    const p = Number(r.appraisalPercentage) || 0;
    const inc = p > 0 && base > 0 ? Math.round((base * p) / 100) : (Number(r.appraisalIncrement) || 0);
    return sum + (inc > 0 ? inc : 0);
  }, 0);

  const latestAppraisalDate = useMemo(() => {
    const dates = appraisedRows.map((r) => r.appraisalDate).filter(Boolean);
    if (dates.length === 0) return 'None recorded';
    dates.sort().reverse();
    return dates[0];
  }, [appraisedRows]);

  // Handle Select Change
  const handleSelectEmployee = (id) => {
    setSelectedEmpId(id);
    setCustomBaseOverride('');
    const found = payroll.find(
      (r) => (r.empDocId || r.employeeId) === id || r.id === id || r.employeeId === id
    );
    if (found) {
      if (found.appraisalPercentage) {
        setAppraisalPercentage(found.appraisalPercentage);
      }
      if (found.appraisalDate) {
        setAppraisalDate(found.appraisalDate);
      }
      if (found.appraisalNotes) {
        setAppraisalNotes(found.appraisalNotes);
      }
    }
  };

  // Quick Preset % Hike
  const applyPreset = (presetPct) => {
    setAppraisalPercentage(presetPct);
  };

  // Submit Appraisal
  const handleGrantAppraisal = async (e) => {
    e?.preventDefault();
    if (!selectedRow) return;
    if (pct <= 0) {
      alert('Please enter a valid appraisal percentage (> 0%).');
      return;
    }
    setIsApplying(true);
    try {
      await onApplyAppraisal({
        employeeId: selectedRow.employeeId,
        empDocId: selectedRow.empDocId || selectedRow.employeeId,
        employeeName: selectedRow.name,
        department: selectedRow.department,
        baseSalary: baselineSalary,
        previousBaseSalary: baselineSalary,
        appraisalPercentage: pct,
        appraisalDate,
        appraisalIncrement: hikeAmount,
        newBaseSalary: revisedBaseSalary,
        notes: appraisalNotes,
      });
      setHistoryKey((k) => k + 1);
    } finally {
      setIsApplying(false);
    }
  };

  // Undo: one employee, or every employee that has a hike. Asks first; the removal is logged in the history.
  const removeAppraisals = async (rows, question) => {
    if (!onRemoveAppraisals || !rows.length || isRemoving) return;
    if (!window.confirm(question)) return;
    setIsRemoving(true);
    try {
      await onRemoveAppraisals(rows);
      setHistoryKey((k) => k + 1);
    } finally {
      setIsRemoving(false);
    }
  };

  // Pre-load employee from register into calculator
  const handleLoadIntoCalculator = (row) => {
    setSelectedEmpId(row.empDocId || row.employeeId);
    setCustomBaseOverride('');
    setAppraisalPercentage(row.appraisalPercentage || 10);
    setAppraisalDate(row.appraisalDate || new Date().toISOString().split('T')[0]);
    setAppraisalNotes(row.appraisalNotes || 'Salary Appraisal Revision');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtered payroll for register
  const filteredRegister = useMemo(() => {
    if (!filterQuery) return payroll;
    const q = filterQuery.toLowerCase();
    return payroll.filter(
      (r) =>
        r.name?.toLowerCase().includes(q) ||
        r.employeeId?.toLowerCase().includes(q) ||
        r.department?.toLowerCase().includes(q)
    );
  }, [payroll, filterQuery]);

  return (
    <div className="hrms-mod-stack" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Top Header & Navigation Banner ── */}
      <div
        className="hrms-card"
        style={{
          background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)',
          color: '#FFFFFF',
          padding: '20px 24px',
          borderRadius: 12,
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.15)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span
                style={{
                  background: '#10B981',
                  color: '#FFFFFF',
                  padding: '3px 10px',
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                }}
              >
                Dynamic Appraisal Engine
              </span>
              <span style={{ fontSize: 13, color: '#9ca3af' }}>Pay & Talent • Payroll Integration</span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px 0', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 8 }}>
              📈 Employee Appraisals & Salary Revisions
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: '#d1d5db', maxWidth: 750, lineHeight: 1.5 }}>
              Configure appraisal effective dates, assign dynamic percentage hikes (% hike), and immediately recalculate revised base salaries, gross earnings, and net take-home pay across the payroll register.
            </p>
          </div>

          {onBackToPayroll && (
            <button
              type="button"
              onClick={onBackToPayroll}
              className="hrms-btn-sm"
              style={{
                background: 'rgba(255, 255, 255, 0.12)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                transition: 'all 0.15s ease',
              }}
            >
              ← Back to Full Payroll Sheet
            </button>
          )}
        </div>
      </div>

      {/* ── 4 Dynamic Appraisal KPIs ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
          gap: 14,
        }}
      >
        <div
          className="hrms-card"
          style={{
            padding: '16px 20px',
            borderLeft: '4px solid #0a4ca3',
            background: '#FFFFFF',
            borderRadius: 10,
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Appraised Staff
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#1f2937' }}>{totalAppraised}</span>
            <span style={{ fontSize: 13, color: '#6b7280' }}>/ {payroll.length} Employees</span>
          </div>
          <div style={{ fontSize: 11.5, color: '#0a4ca3', marginTop: 4, fontWeight: 600 }}>
            Active salary hikes recorded
          </div>
        </div>

        <div
          className="hrms-card"
          style={{
            padding: '16px 20px',
            borderLeft: '4px solid #4d8f22',
            background: '#FFFFFF',
            borderRadius: 10,
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Avg Appraisal Hike
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#4d8f22' }}>+{avgHikePct}%</span>
            <span style={{ fontSize: 13, color: '#6b7280' }}>mean increment</span>
          </div>
          <div style={{ fontSize: 11.5, color: '#4d8f22', marginTop: 4, fontWeight: 600 }}>
            Across all appraised faculty
          </div>
        </div>

        <div
          className="hrms-card"
          style={{
            padding: '16px 20px',
            borderLeft: '4px solid #083a7d',
            background: '#FFFFFF',
            borderRadius: 10,
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Monthly Outlay Addition
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
            <span style={{ fontSize: 24, fontWeight: 800, color: '#083a7d' }}>+₹{fmtINR(totalIncrementImpact)}</span>
            <span style={{ fontSize: 12, color: '#6b7280' }}>/ month</span>
          </div>
          <div style={{ fontSize: 11.5, color: '#083a7d', marginTop: 4, fontWeight: 600 }}>
            Dynamic gross impact
          </div>
        </div>

        <div
          className="hrms-card"
          style={{
            padding: '16px 20px',
            borderLeft: '4px solid #4d8f22',
            background: '#FFFFFF',
            borderRadius: 10,
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Latest Effective Date
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#4d8f22' }}>
              {latestAppraisalDate !== 'None recorded' ? latestAppraisalDate : 'Current Cycle'}
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: '#4d8f22', marginTop: 4, fontWeight: 600 }}>
            Appraisal grant schedule
          </div>
        </div>
      </div>

      {/* ── Dynamic Appraisal Calculator & Grant Panel ── */}
      <div
        className="hrms-card"
        style={{
          background: '#FFFFFF',
          borderRadius: 12,
          padding: '24px',
          border: '1px solid #e5e7eb',
          boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 8 }}>
              ⚡ Dynamic Appraisal Grant & Live Calculator
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: 13, color: '#6b7280' }}>
              Select an employee, pick the appraisal effective date, and choose or type the hike percentage. The revised base salary and take-home pay update in real time.
            </p>
          </div>
          {selectedRow?.appraisalPercentage > 0 && (
            <span
              style={{
                background: '#ECFDF5',
                color: '#047857',
                border: '1px solid #A7F3D0',
                fontSize: 12,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 20,
              }}
            >
              Current Appraisal: +{selectedRow.appraisalPercentage}% on {selectedRow.appraisalDate || 'Active'}
            </span>
          )}
        </div>

        <form onSubmit={handleGrantAppraisal}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
              gap: 20,
              marginBottom: 24,
            }}
          >
            {/* 1. Employee Selection */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                1. Select Employee
              </label>
              <select
                value={selectedEmpId}
                onChange={(e) => handleSelectEmployee(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #d1d5db',
                  background: '#f9fafb',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#1f2937',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                {payroll.map((r) => (
                  <option key={r.id} value={r.empDocId || r.employeeId}>
                    {r.name} ({r.employeeId}) • {r.department} • Base: ₹{fmtINR(r.baseSalary)}
                  </option>
                ))}
              </select>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <span style={{ fontSize: 12, color: '#6b7280' }}>Current Base Salary:</span>
                <strong style={{ fontSize: 13, color: '#1f2937' }}>₹{fmtINR(baselineSalary)}</strong>
                {selectedRow?.previousBaseSalary && selectedRow.previousBaseSalary !== selectedRow.baseSalary && (
                  <span style={{ fontSize: 11, color: '#6b7280' }}>(Original Baseline: ₹{fmtINR(selectedRow.previousBaseSalary)})</span>
                )}
              </div>
            </div>

            {/* 2. Appraisal Effective Date */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                2. Appraisal Effective Date
              </label>
              <input
                type="date"
                value={appraisalDate}
                onChange={(e) => setAppraisalDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1.5px solid #d1d5db',
                  background: '#FFFFFF',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#1f2937',
                  outline: 'none',
                }}
                required
              />
              <span style={{ display: 'block', fontSize: 11.5, color: '#6b7280', marginTop: 4 }}>
                Date on which this revised salary goes into effect
              </span>
            </div>

            {/* 3. Appraisal Percentage Hike */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                3. Appraisal Hike Percentage (%)
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={appraisalPercentage}
                  onChange={(e) => setAppraisalPercentage(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 36px 9px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #10B981',
                    background: '#FFFFFF',
                    fontSize: 16,
                    fontWeight: 800,
                    color: '#047857',
                    outline: 'none',
                  }}
                  placeholder="e.g. 15"
                  required
                />
                <span style={{ position: 'absolute', right: 12, fontSize: 15, fontWeight: 800, color: '#047857' }}>
                  %
                </span>
              </div>
              {/* or type the raise in rupees: the % follows */}
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', margin: '10px 0 6px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                OR Hike Amount (₹ per month){!baselineSalary && ' — pick an employee first'}
              </label>
              <input
                type="number"
                min="0"
                aria-label="Hike amount" step="any"
                placeholder="or hike amount ₹"
                value={hikeAmount || ''}
                onChange={(e) => setAppraisalPercentage(baselineSalary > 0 ? +((Number(e.target.value) || 0) * 100 / baselineSalary).toFixed(6) : 0)}
                style={{ width: '100%', marginTop: 6, padding: '8px 12px', borderRadius: 8, border: '1.5px solid #10B981', fontSize: 14 }}
              />

              {/* Quick Preset Buttons */}
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                {[5, 8, 10, 12, 15, 20, 25].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applyPreset(p)}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 700,
                      background: pct === p ? '#10B981' : '#f3f4f6',
                      color: pct === p ? '#FFFFFF' : '#4b5563',
                      border: '1px solid',
                      borderColor: pct === p ? '#059669' : '#e5e7eb',
                      cursor: 'pointer',
                      transition: 'all 0.1s ease',
                    }}
                  >
                    +{p}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Live Dynamic Calculation Preview Card ── */}
          <div
            style={{
              background: '#f9fafb',
              border: '1.5px solid #e5e7eb',
              borderRadius: 10,
              padding: '18px 22px',
              marginBottom: 20,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#4b5563', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                🔴 Dynamic Calculation Breakdown
              </span>
              <span style={{ fontSize: 12, color: '#0369A1', background: '#E0F2FE', padding: '2px 8px', borderRadius: 12, fontWeight: 700 }}>
                Effective Date: {appraisalDate}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16,
                padding: '14px 16px',
                background: '#FFFFFF',
                borderRadius: 8,
                border: '1px solid #d1d5db',
              }}
            >
              <div>
                <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600, display: 'block' }}>Base Salary Before</span>
                <strong style={{ fontSize: 17, color: '#374151' }}>₹{fmtINR(baselineSalary)}</strong>
              </div>

              <span style={{ fontSize: 20, fontWeight: 800, color: '#9ca3af' }}>+</span>

              <div>
                <span style={{ fontSize: 11, color: '#047857', fontWeight: 600, display: 'block' }}>
                  Hike (+{pct}%)
                </span>
                <strong style={{ fontSize: 17, color: '#059669' }}>+₹{fmtINR(hikeAmount)}</strong>
              </div>

              <span style={{ fontSize: 20, fontWeight: 800, color: '#9ca3af' }}>=</span>

              <div
                style={{
                  background: '#ECFDF5',
                  border: '1.5px solid #10B981',
                  borderRadius: 8,
                  padding: '6px 14px',
                }}
              >
                <span style={{ fontSize: 11, color: '#047857', fontWeight: 700, display: 'block' }}>
                  🎯 Revised Base Monthly Salary
                </span>
                <strong style={{ fontSize: 20, color: '#065F46' }}>₹{fmtINR(revisedBaseSalary)}</strong>
              </div>

              <div style={{ borderLeft: '1px solid #e5e7eb', paddingLeft: 16 }}>
                <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600, display: 'block' }}>Estimated Revised Net Take-Home</span>
                <strong style={{ fontSize: 17, color: '#083a7d' }}>
                  ₹{fmtINR(projectedNet)}
                </strong>
                <span style={{ fontSize: 11, color: '#059669', display: 'block', fontWeight: 700 }}>
                  (+₹{fmtINR(Math.max(0, projectedNet - currentNet))} net increase)
                </span>
              </div>
            </div>

            {/* Notes & Justification */}
            <div style={{ marginTop: 14 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4b5563', marginBottom: 4 }}>
                Appraisal Reason / Remarks:
              </label>
              <input
                type="text"
                value={appraisalNotes}
                onChange={(e) => setAppraisalNotes(e.target.value)}
                placeholder="e.g. Annual Appraisal, Key Counselor Milestones, Excellent Attendance"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid #d1d5db',
                  fontSize: 13,
                  color: '#374151',
                }}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
            <button
              type="submit"
              disabled={isApplying || pct <= 0}
              style={{
                background: '#047857',
                color: '#FFFFFF',
                border: 'none',
                padding: '11px 24px',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 2px 8px rgba(4, 120, 87, 0.25)',
              }}
            >
              <HrmsIcon name="trendUp" size={16} />
              {isApplying ? 'Applying Appraisal...' : `✨ Apply ${pct}% Appraisal (New Base: ₹${fmtINR(revisedBaseSalary)})`}
            </button>
          </div>
        </form>
      </div>

      {/* ── Active Appraisals & Salary Revisions Register ── */}
      <div
        className="hrms-card"
        style={{
          background: '#FFFFFF',
          borderRadius: 12,
          padding: '20px 24px',
          border: '1px solid #e5e7eb',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1f2937' }}>
              Staff Appraisal & Hike Register ({payroll.length} Employees)
            </h3>
            <p style={{ margin: '3px 0 0 0', fontSize: 12.5, color: '#6b7280' }}>
              Full overview of baseline salaries, granted percentage hikes, effective dates, and revised base salaries.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {totalAppraised > 0 && onRemoveAppraisals && (
              <button
                type="button"
                data-testid="appraisal-remove-all"
                disabled={isRemoving}
                onClick={() => removeAppraisals(
                  appraisedRows,
                  `Remove the appraisal of ${appraisedRows.length} employee${appraisedRows.length === 1 ? '' : 's'}? Every salary goes back to the base before the hike. Each removal is kept in the appraisal history.`
                )}
                style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #b91c1c', background: '#FFFFFF', color: '#b91c1c', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
              >
                {isRemoving ? 'Removing…' : `Remove all appraisals (${appraisedRows.length})`}
              </button>
            )}
            <input
              type="text"
              placeholder="Search employee or department..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                border: '1px solid #d1d5db',
                fontSize: 12.5,
                width: 240,
              }}
            />
          </div>
        </div>

        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Employee Name</th>
                <th>Department</th>
                <th>Baseline Salary</th>
                <th>Appraisal Effective Date</th>
                <th>Hike %</th>
                <th>Increment Amount</th>
                <th>Revised Base Salary</th>
                <th>Remarks / Notes</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRegister.map((row) => {
                const hasAppraisal = Number(row.appraisalPercentage || 0) > 0;
                const base = Number(row.baseSalary || 0);
                const pct = Number(row.appraisalPercentage || 0);
                const inc = pct > 0 && base > 0 ? Math.round((base * pct) / 100) : (Number(row.appraisalIncrement) || 0);
                const revised = base + inc;

                return (
                  <tr key={row.id} style={{ background: hasAppraisal ? '#F0FDF4' : 'inherit' }}>
                    <td><code>{row.employeeId}</code></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong>{row.name}</strong>
                        {hasAppraisal && (
                          <span style={{ fontSize: 10, background: '#DCFCE7', color: '#15803D', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>
                            Appraised
                          </span>
                        )}
                      </div>
                    </td>
                    <td><span className="hrms-dept-pill">{row.department}</span></td>
                    <td>₹{fmtINR(base)}</td>
                    <td>
                      {hasAppraisal && row.appraisalDate ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: '#1f2937' }}>
                          📅 {row.appraisalDate}
                        </span>
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: 12 }}>—</span>
                      )}
                    </td>
                    <td>
                      {hasAppraisal ? (
                        <span
                          style={{
                            background: '#D1FAE5',
                            color: '#065F46',
                            border: '1px solid #6EE7B7',
                            padding: '3px 8px',
                            borderRadius: 12,
                            fontWeight: 800,
                            fontSize: 12,
                          }}
                        >
                          📈 +{row.appraisalPercentage}%
                        </span>
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: 12 }}>0%</span>
                      )}
                    </td>
                    <td>
                      {hasAppraisal && inc > 0 ? (
                        <strong style={{ color: '#059669' }}>+₹{fmtINR(inc)}</strong>
                      ) : (
                        <span style={{ color: '#9ca3af' }}>—</span>
                      )}
                    </td>
                    <td>
                      <strong style={{ color: hasAppraisal ? '#065F46' : '#1f2937', fontSize: 13.5 }}>
                        ₹{fmtINR(hasAppraisal ? revised : base)}
                      </strong>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, color: '#4b5563' }}>
                        {row.appraisalNotes || (hasAppraisal ? 'Performance Hike' : 'Standard')}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleLoadIntoCalculator(row)}
                        className="hrms-btn-sm"
                        style={{
                          background: hasAppraisal ? '#eaf1fa' : '#f9fafb',
                          border: '1px solid',
                          borderColor: hasAppraisal ? '#93C5FD' : '#d1d5db',
                          color: hasAppraisal ? '#083a7d' : '#374151',
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 700,
                          padding: '3px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        {hasAppraisal ? '⚡ Adjust Hike' : '+ Grant Hike'}
                      </button>
                      {hasAppraisal && onRemoveAppraisals && (
                        <button
                          type="button"
                          data-testid="appraisal-remove-row"
                          disabled={isRemoving}
                          onClick={() => removeAppraisals([row], `Remove the +${row.appraisalPercentage}% appraisal of ${row.name}? Their salary goes back to the base before the hike. The removal is kept in the appraisal history.`)}
                          style={{ marginLeft: 6, background: '#FFFFFF', border: '1px solid #FCA5A5', color: '#b91c1c', borderRadius: 6, fontSize: 11.5, fontWeight: 700, padding: '3px 8px', cursor: 'pointer' }}
                        >
                          ↩ Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Appraisal history: every hike given and every hike removed ── */}
      <AppraisalHistory refreshKey={historyKey} />
    </div>
  );
}
