import React, { useState } from 'react';
import ModalHero from '../common/ModalHero';
import { toast } from '../../../../components/Toast';
import { localDateKey } from '../../services/hrmsAccountUtils';

export const SEPARATION_CATEGORIES = [
  'Resigned (Notice Served)',
  'On Notice Period',
  'Absconded / Did Not Report',
  'Terminated',
  'Mutual Separation',
  'Contract Concluded',
];

export default function EmployeeSeparationModal({ employee, isOpen, onClose, onConfirm }) {
  const [separationCategory, setSeparationCategory] = useState('Resigned (Notice Served)');
  const [separationDate, setSeparationDate] = useState(() => localDateKey(new Date()));
  const [rehireEligible, setRehireEligible] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  // Hooks above run on every render; bail out only after them (Rules of Hooks), so toggling isOpen can never crash.
  if (!isOpen || !employee) return null;

  const initials = (employee.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!remarks.trim()) {
      setError('HR Remarks & Legal Notes are required.');
      toast.error('Validation Error', 'HR Remarks & Legal Notes are required.');
      return;
    }
    setError('');
    onConfirm?.({
      separationCategory,
      separationDate,
      rehireEligible: Boolean(rehireEligible),
      remarks: remarks.trim(),
    });
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="hrms-modal-content hrms-modal-slim"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 540, padding: 24, direction: 'ltr', textAlign: 'left' }}
      >
        <ModalHero
          inset={24}
          icon="logout"
          title="Initiate Corporate Separation"
          subtitle="Formally transition employee to separated talent archive."
          onClose={onClose}
        />

        {/* Employee Name & ID display banner */}
        <div
          style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 8,
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            direction: 'ltr',
            textAlign: 'left',
          }}
        >
          {employee.avatar ? (
            <img
              src={employee.avatar}
              alt={employee.name}
              style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <div
              className="hrms-avatar hrms-avatar-fallback"
              style={{ width: 44, height: 44, fontSize: 16 }}
            >
              {initials}
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0, direction: 'ltr', textAlign: 'left' }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#0F172A' }}>{employee.name}</div>
            <div style={{ fontSize: 12, color: '#64748B', display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
              <span><strong>ID:</strong> {employee.employeeId || employee.id}</span>
              <span>•</span>
              <span>{employee.designation || employee.role || 'Staff'}</span>
              <span>•</span>
              <span>{employee.department || 'General'}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Separation Category select */}
          <label style={{ fontSize: 13, fontWeight: 600, color: '#334155', display: 'flex', flexDirection: 'column', gap: 6, direction: 'ltr', textAlign: 'left' }}>
            Separation Category *
            <select
              className="hrms-stage-select"
              value={separationCategory}
              onChange={(e) => setSeparationCategory(e.target.value)}
              style={{
                direction: 'ltr',
                textAlign: 'left',
                width: '100%',
                padding: '8px 10px',
                fontSize: 13,
                borderRadius: 6,
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
              }}
            >
              {SEPARATION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          {/* Effective Date picker */}
          <label style={{ fontSize: 13, fontWeight: 600, color: '#334155', display: 'flex', flexDirection: 'column', gap: 6, direction: 'ltr', textAlign: 'left' }}>
            Effective Separation Date *
            <input
              type="date"
              required
              className="hrms-cell-input"
              value={separationDate}
              onChange={(e) => setSeparationDate(e.target.value)}
              style={{
                direction: 'ltr',
                textAlign: 'left',
                width: '100%',
                padding: '8px 10px',
                fontSize: 13,
                borderRadius: 6,
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
              }}
            />
          </label>

          {/* Rehire Eligibility radio/toggle */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, direction: 'ltr', textAlign: 'left' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Rehire Eligibility *</span>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', fontWeight: 500, color: rehireEligible ? '#166534' : '#64748B', direction: 'ltr', textAlign: 'left' }}>
                <input
                  type="radio"
                  name="rehireEligibility"
                  checked={rehireEligible === true}
                  onChange={() => setRehireEligible(true)}
                  style={{ direction: 'ltr', textAlign: 'left', accentColor: '#16A34A' }}
                />
                ✅ Eligible for Rehire
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', fontWeight: 500, color: !rehireEligible ? '#991B1B' : '#64748B', direction: 'ltr', textAlign: 'left' }}>
                <input
                  type="radio"
                  name="rehireEligibility"
                  checked={rehireEligible === false}
                  onChange={() => setRehireEligible(false)}
                  style={{ direction: 'ltr', textAlign: 'left', accentColor: '#DC2626' }}
                />
                🚫 Ineligible / Flagged
              </label>
            </div>
          </div>

          {/* HR Remarks & Legal Notes */}
          <label style={{ fontSize: 13, fontWeight: 600, color: '#334155', display: 'flex', flexDirection: 'column', gap: 6, direction: 'ltr', textAlign: 'left' }}>
            HR Remarks &amp; Legal Notes *
            <textarea
              required
              rows={3}
              placeholder="Record reason for separation, asset clearances, handover completion, or legal settlement notes..."
              value={remarks}
              onChange={(e) => {
                setRemarks(e.target.value);
                if (error) setError('');
              }}
              style={{
                direction: 'ltr',
                textAlign: 'left',
                width: '100%',
                padding: '8px 10px',
                fontSize: 13,
                borderRadius: 6,
                border: error ? '1px solid #DC2626' : '1px solid #CBD5E1',
                background: '#FFFFFF',
                resize: 'vertical',
                minHeight: 70,
              }}
            />
            {error && (
              <span style={{ color: '#DC2626', fontSize: 12, fontWeight: 600, direction: 'ltr', textAlign: 'left' }}>⚠️ {error}</span>
            )}
          </label>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10, direction: 'ltr', textAlign: 'left' }}>
            <button
              type="button"
              className="hrms-btn-sm btn-print"
              onClick={onClose}
              style={{ padding: '8px 16px', direction: 'ltr', textAlign: 'left' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="hrms-btn-sm"
              style={{
                background: '#DC2626',
                color: '#FFFFFF',
                border: 'none',
                padding: '8px 18px',
                borderRadius: 6,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                direction: 'ltr',
                textAlign: 'left',
              }}
            >
              🚪 Confirm Separation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
