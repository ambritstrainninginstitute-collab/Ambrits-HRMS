// web/src/modules/hrms/components/leave/GlobalLeavePolicyModal.jsx
// Admin Modal to configure Institute-wide Default Annual Leave Quotas

import React, { useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';

const STATUTORY_DEFAULTS = {
  CL: { id: 'CL', name: 'Casual Leave', quota: 12, paid: true, color: '#0a4ca3' },
  SL: { id: 'SL', name: 'Sick Leave', quota: 8, paid: true, color: '#dc2626' },
  EL: { id: 'EL', name: 'Earned Leave', quota: 10, paid: true, color: '#16a34a' },
  AL: { id: 'AL', name: 'Annual Leave', quota: 15, paid: true, color: '#0d9488' },
  ML: { id: 'ML', name: 'Maternity Leave', quota: 182, paid: true, color: '#c026d3' },
  PL: { id: 'PL', name: 'Paternity Leave', quota: 15, paid: true, color: '#7c3aed' },
  LOP: { id: 'LOP', name: 'Loss of Pay', quota: 30, paid: false, color: '#d97706' },
  COMP: { id: 'COMP', name: 'Compensatory Off', quota: 4, paid: true, color: '#ea580c' },
};

export default function GlobalLeavePolicyModal({
  isOpen,
  onClose,
  currentPolicy = null,
  onSaveSuccess = null,
}) {
  const [quotas, setQuotas] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const initial = {};
    Object.keys(STATUTORY_DEFAULTS).forEach((k) => {
      initial[k] = currentPolicy?.[k]?.quota ?? currentPolicy?.[k] ?? STATUTORY_DEFAULTS[k].quota;
    });
    setQuotas(initial);
  }, [currentPolicy, isOpen]);

  if (!isOpen) return null;

  const handleQuotaChange = (k, val) => {
    const num = Math.max(0, parseInt(val, 10) || 0);
    setQuotas((prev) => ({ ...prev, [k]: num }));
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const policyPayload = {};
      Object.keys(STATUTORY_DEFAULTS).forEach((k) => {
        policyPayload[k] = {
          ...STATUTORY_DEFAULTS[k],
          quota: Number(quotas[k] ?? STATUTORY_DEFAULTS[k].quota),
        };
      });
      await db.saveLeavePolicy(policyPayload);
      toast.success('Policies Updated', 'Institute global leave quotas saved successfully!');
      if (typeof onSaveSuccess === 'function') onSaveSuccess(policyPayload);
      onClose();
    } catch (err) {
      console.error('[GlobalLeavePolicyModal] Save error:', err);
      toast.error('Save Failed', err?.message || 'Could not update institute leave policies.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Reset all institutional quotas to statutory standards?')) {
      const reset = {};
      Object.keys(STATUTORY_DEFAULTS).forEach((k) => {
        reset[k] = STATUTORY_DEFAULTS[k].quota;
      });
      setQuotas(reset);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: 16,
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 14,
          width: 640,
          maxWidth: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid #e5e7eb',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid #e5e7eb',
            background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)',
            color: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#ffffff' }}>
              Institute Leave Policies &amp; Annual Quotas
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#bfdbfe' }}>
              Set standard annual leave quotas for all Ambrits faculty and staff members.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              borderRadius: 8,
              width: 32,
              height: 32,
              color: '#ffffff',
              fontSize: 16,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
            {Object.entries(STATUTORY_DEFAULTS).map(([id, meta]) => (
              <div
                key={id}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '12px 14px',
                  background: '#f8fafc',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1e293b' }}>{meta.name}</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    Default: {meta.quota} d/yr • {meta.paid ? 'Paid' : 'Unpaid'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="number"
                    min="0"
                    max="365"
                    value={quotas[id] != null ? quotas[id] : meta.quota}
                    onChange={(e) => handleQuotaChange(id, e.target.value)}
                    style={{
                      width: 64,
                      padding: '5px 8px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      fontWeight: 700,
                      textAlign: 'center',
                      background: '#ffffff',
                    }}
                  />
                  <span style={{ fontSize: 11, color: '#64748b' }}>days</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid #e5e7eb',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '6px 12px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              color: '#dc2626',
              cursor: 'pointer',
            }}
          >
            ↺ Reset to Statutory Standards
          </button>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSubmitting}
              style={{
                padding: '8px 20px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                background: '#0a4ca3',
                border: 'none',
                color: '#ffffff',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 4px rgba(10, 76, 163, 0.25)',
              }}
            >
              {isSubmitting ? 'Saving...' : '💾 Save Global Policies'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
