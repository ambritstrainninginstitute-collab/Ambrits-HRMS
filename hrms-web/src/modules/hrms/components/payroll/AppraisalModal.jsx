import React, { useState, useMemo } from 'react';
import HrmsIcon from '../common/HrmsIcon';

const fmtINR = (val) => Number(val || 0).toLocaleString('en-IN');

export default function AppraisalModal({
  row,
  onClose,
  onApplyAppraisal,
  onRemoveAppraisals,
}) {
  if (!row) return null;

  const [baseSalary, setBaseSalary] = useState(() => {
    return Number(row.baseSalary) || Number(row.previousBaseSalary) || 0;
  });

  const [appraisalDate, setAppraisalDate] = useState(() => {
    return row.appraisalDate || new Date().toISOString().split('T')[0];
  });
  const [appraisalPercentage, setAppraisalPercentage] = useState(() => {
    return row.appraisalPercentage || 10;
  });
  const [notes, setNotes] = useState(() => {
    return row.appraisalNotes || 'Performance Appraisal';
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dynamic recalculations
  const numBase = Math.max(0, Number(baseSalary) || 0);
  const pct = Number(appraisalPercentage) || 0;
  const hikeAmount = pct > 0 ? Math.round((numBase * pct) / 100) : 0;
  const revisedBase = numBase + hikeAmount;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (pct <= 0) {
      alert('Please enter a percentage greater than 0%.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onApplyAppraisal({
        employeeId: row.employeeId,
        empDocId: row.empDocId || row.employeeId,
        employeeName: row.name,
        department: row.department,
        baseSalary: numBase,
        previousBaseSalary: numBase,
        appraisalPercentage: pct,
        appraisalDate,
        appraisalIncrement: hikeAmount,
        newBaseSalary: revisedBase,
        notes,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 14,
          width: '100%',
          maxWidth: 520,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
          border: '1px solid #e5e7eb',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)',
            color: '#FFFFFF',
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  background: '#10B981',
                  color: '#FFFFFF',
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 10,
                  textTransform: 'uppercase',
                }}
              >
                Dynamic Salary Hike
              </span>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>{row.employeeId}</span>
            </div>
            <h3 style={{ margin: '4px 0 0 0', fontSize: 17, fontWeight: 800, color: '#FFFFFF' }}>
              📈 Grant / Adjust Appraisal: {row.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#9ca3af',
              fontSize: 20,
              cursor: 'pointer',
              lineHeight: 1,
              padding: 4,
            }}
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '20px 24px' }}>
          {/* Staff Info */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 12px',
              background: '#f9fafb',
              borderRadius: 8,
              border: '1px solid #e5e7eb',
              marginBottom: 14,
            }}
          >
            <div>
              <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600, display: 'block' }}>
                Department & Role
              </span>
              <strong style={{ fontSize: 13, color: '#374151' }}>
                {row.department} {row.role ? `• ${row.role}` : ''}
              </strong>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: 10, color: '#083a7d', background: '#eaf1fa', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                Bidirectional Sync
              </span>
            </div>
          </div>

          {/* Editable Base Salary */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
              💰 Base Salary (₹)
              <span style={{ fontSize: 11, fontWeight: 400, color: '#6b7280', marginLeft: 6 }}>
                (Base amount upon which appraisal is calculated — syncs back to payroll table)
              </span>
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <span style={{ position: 'absolute', left: 10, fontSize: 13, fontWeight: 700, color: '#6b7280' }}>₹</span>
              <input
                type="number"
                min="0"
                value={baseSalary || ''}
                onChange={(e) => setBaseSalary(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 24px',
                  borderRadius: 6,
                  border: '1.5px solid #d1d5db',
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#1f2937',
                }}
                placeholder="10000"
                required
              />
            </div>
          </div>

          {/* Inputs grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>
                📅 Appraisal Date
              </label>
              <input
                type="date"
                value={appraisalDate}
                onChange={(e) => setAppraisalDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1.5px solid #d1d5db',
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#1f2937',
                }}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>
                📈 Appraisal Percentage (%)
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
                    padding: '8px 30px 8px 10px',
                    borderRadius: 6,
                    border: '1.5px solid #10B981',
                    fontSize: 14,
                    fontWeight: 800,
                    color: '#047857',
                  }}
                  required
                />
                <span style={{ position: 'absolute', right: 10, fontSize: 14, fontWeight: 800, color: '#047857' }}>
                  %
                </span>
              </div>
              {/* or type the raise in rupees: the % follows */}
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', margin: '8px 0 5px' }}>
                OR Hike Amount (₹ per month)
              </label>
              <input
                type="number"
                min="0"
                aria-label="Hike amount" step="any"
                value={hikeAmount || ''}
                onChange={(e) => setAppraisalPercentage(numBase > 0 ? +((Number(e.target.value) || 0) * 100 / numBase).toFixed(6) : 0)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1.5px solid #10B981', fontSize: 14, fontWeight: 800, color: '#047857' }}
              />
            </div>
          </div>

          {/* Presets */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Quick Presets:</span>
            {[5, 8, 10, 12, 15, 20, 25].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAppraisalPercentage(p)}
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 700,
                  background: pct === p ? '#10B981' : '#f3f4f6',
                  color: pct === p ? '#FFFFFF' : '#4b5563',
                  border: '1px solid',
                  borderColor: pct === p ? '#059669' : '#e5e7eb',
                  cursor: 'pointer',
                }}
              >
                +{p}%
              </button>
            ))}
          </div>

          {/* Dynamic Live Calculation Card */}
          <div
            style={{
              background: '#F0FDF4',
              border: '1.5px solid #86EFAC',
              borderRadius: 8,
              padding: '12px 16px',
              marginBottom: 16,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: '#166534', textTransform: 'uppercase', marginBottom: 6 }}>
              Dynamic Calculation Preview
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span style={{ fontSize: 11, color: '#15803D' }}>Hike Amount:</span>
                <strong style={{ fontSize: 15, color: '#166534', display: 'block' }}>+₹{fmtINR(hikeAmount)}</strong>
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#16A34A' }}>➔</div>
              <div>
                <span style={{ fontSize: 11, color: '#15803D' }}>Revised Base Salary:</span>
                <strong style={{ fontSize: 18, color: '#065F46', display: 'block' }}>₹{fmtINR(revisedBase)} / mo</strong>
              </div>
            </div>
            <div style={{ marginTop: 6, fontSize: 11.5, color: '#15803D', fontStyle: 'italic' }}>
              Formula: ₹{fmtINR(numBase)} + {pct}% (+₹{fmtINR(hikeAmount)}) = ₹{fmtINR(revisedBase)} effective {appraisalDate}
            </div>
          </div>

          {/* Notes */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
              Appraisal Remarks / Justification:
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Annual hike, Outstanding student reviews, Promotion"
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: 6,
                border: '1px solid #d1d5db',
                fontSize: 13,
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
            {Number(row.appraisalPercentage) > 0 && onRemoveAppraisals && (
              <button
                type="button"
                data-testid="appraisal-remove"
                disabled={isSubmitting}
                onClick={async () => {
                  if (!window.confirm(`Remove the +${row.appraisalPercentage}% appraisal of ${row.name}? Their salary goes back to the base before the hike. The removal is kept in the appraisal history.`)) return;
                  setIsSubmitting(true);
                  try { await onRemoveAppraisals([row]); onClose(); } finally { setIsSubmitting(false); }
                }}
                style={{ marginRight: 'auto', padding: '8px 16px', borderRadius: 6, border: '1px solid #b91c1c', background: '#FFFFFF', color: '#b91c1c', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                Remove appraisal
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 16px',
                borderRadius: 6,
                border: '1px solid #d1d5db',
                background: '#FFFFFF',
                color: '#4b5563',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || pct <= 0}
              style={{
                padding: '8px 18px',
                borderRadius: 6,
                border: 'none',
                background: '#047857',
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 2px 6px rgba(4, 120, 87, 0.3)',
              }}
            >
              <HrmsIcon name="trendUp" size={14} />
              {isSubmitting ? 'Applying...' : `Save & Apply to Payroll`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
