import React, { useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import MailChoice from './MailChoice';
import { initialMailChoice, mailChoiceError } from './mailChoiceRules';

const REASON_PRESETS = [
  'Salary expectation exceeds approved budget',
  'Lacks required domain experience & technical skills',
  'Did not meet criteria in technical / demo evaluation',
  'Communication & role alignment below threshold',
  'Working shift / branch location mismatch',
  'Position filled / vacancy closed',
  'Candidate withdrew or declined interview',
];

/**
 * Mandatory Rejection Assessment Modal.
 * Prompts HR for an explicit, structured justification before marking a candidate as Rejected.
 * Persists rejectionReason and rejectedAt to the candidate's permanent record.
 */
export default function RejectCandidateModal({ candidate, isOpen, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [prospective, setProspective] = useState(false);
  const [mail, setMail] = useState(() => initialMailChoice({ candidate, forward: false }));

  useEffect(() => {
    if (candidate) {
      setMail(initialMailChoice({ candidate, forward: false }));
      setReason(candidate.rejectionReason || '');
      setProspective(Boolean(candidate.prospective));
      setError('');
      setSubmitting(false);
    }
  }, [candidate, isOpen]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose?.();
    };
    if (isOpen) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen || !candidate) return null;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const clean = reason.trim();
    if (!clean) {
      setError('Please provide a mandatory reason for declining this candidate.');
      return;
    }
    const mailErr = candidate.editOnly ? '' : mailChoiceError(mail, candidate);
    if (mailErr) { setError(mailErr); return; }
    setError('');
    setSubmitting(true);
    try {
      await onConfirm(clean, candidate.editOnly ? null : mail, prospective); // the reason stays internal: only the mail choice goes with it
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Failed to record rejection. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChipClick = (preset) => {
    setError('');
    if (!reason.trim()) {
      setReason(preset);
    } else if (!reason.includes(preset)) {
      setReason((prev) => `${prev.trim()}\n• ${preset}`);
    }
  };

  return (
    <div
      className="hrms-modal-overlay"
      onClick={() => { if (!submitting) onClose?.(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="hrms-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-cand-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 540,
          background: '#ffffff',
          borderRadius: 14,
          padding: 0,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 22px',
            borderBottom: '1px solid #F1F5F9',
            background: '#FEF2F2',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#FEE2E2',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <HrmsIcon name="alertCircle" size={20} />
            </div>
            <div>
              <h3 id="reject-cand-title" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#991B1B' }}>
                Candidate Rejection Assessment
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#B91C1C' }}>
                Mandatory justification for moving candidate to Past Records
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: submitting ? 'not-allowed' : 'pointer',
              color: '#64748B',
              padding: 4,
              borderRadius: 6,
            }}
            title="Cancel"
            aria-label="Close"
          >
            <HrmsIcon name="x" size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px', minHeight: 0 }}>
          {/* Candidate Snapshot Bar */}
          <div
            style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
              {candidate.name}
            </div>
            <div style={{ fontSize: 12, color: '#64748B' }}>
              {candidate.position || 'Applicant'} · {candidate.email || candidate.phone || 'No direct contact'}
            </div>
          </div>

          {/* Quick Presets */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Quick Selection Presets (click to insert):
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleChipClick(preset)}
                  style={{
                    background: '#F1F5F9',
                    border: '1px solid #E2E8F0',
                    borderRadius: 16,
                    padding: '4px 10px',
                    fontSize: 11.5,
                    color: '#334155',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.background = '#E2E8F0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.background = '#F1F5F9'; }}
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Mandatory Reason Textarea */}
          <div style={{ marginBottom: 12 }}>
            <label
              htmlFor="rejection-reason-input"
              style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#1E293B', marginBottom: 6 }}
            >
              Detailed Reason for Rejection <span style={{ color: '#EF4444' }}>*</span>
            </label>
            <textarea
              id="rejection-reason-input"
              rows={4}
              value={reason}
              onChange={(e) => { setReason(e.target.value); if (error) setError(''); }}
              placeholder="Detail reasons candidate was declined (e.g. specific evaluation notes, salary discrepancy, missing credentials)..."
              autoFocus
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: error ? '1.5px solid #EF4444' : '1px solid #CBD5E1',
                fontSize: 13,
                lineHeight: 1.5,
                color: '#1E293B',
                fontFamily: 'inherit',
                outline: 'none',
                resize: 'vertical',
                minHeight: 90,
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 11, color: '#64748B' }}>
              <span>Saved permanently into past candidate profile for audit and re-application cross-checking.</span>
              <span>{reason.length} chars</span>
            </div>
          </div>

          {!candidate.editOnly && (
            <div role="radiogroup" aria-label="Where should this candidate go?" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8, margin: '0 0 12px' }}>
              {[[false, 'Move to Rejected', 'Not a fit. Kept in Past Candidates.', '#B91C1C', '#FEF2F2'],
                [true, '★ Move to Prospective', 'Good candidate: call them later when a role opens.', '#166534', '#F0FDF4']].map(([v, title, sub, fg, bg]) => (
                <label key={title} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer', padding: 10, borderRadius: 8,
                  border: `2px solid ${prospective === v ? fg : '#E2E8F0'}`, background: prospective === v ? bg : '#fff' }}>
                  <input type="radio" name="reject-where" data-testid={v ? 'reject-prospective' : 'reject-plain'} checked={prospective === v} onChange={() => setProspective(v)} style={{ marginTop: 3 }} />
                  <span><strong style={{ color: fg, display: 'block', fontSize: 14 }}>{title}</strong><span style={{ fontSize: 12, color: '#64748B' }}>{sub}</span></span>
                </label>
              ))}
            </div>
          )}

          {!candidate.editOnly && (
            <div style={{ marginBottom: 12 }}>
              <MailChoice candidate={candidate} stageKey="rejected" value={mail} onChange={setMail} label="Send a polite rejection email" />
              <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>The reason above is for your records only. It is never put in the email.</div>
            </div>
          )}

          {error && (
            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: 6,
                padding: '8px 12px',
                fontSize: 12,
                color: '#B91C1C',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <HrmsIcon name="alertCircle" size={14} /> {error}
            </div>
          )}
        </div>

        {/* Sticky Actions Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 10,
            padding: '14px 22px',
            borderTop: '1px solid #E2E8F0',
            background: '#F8FAFC',
          }}
        >
          <button
            type="button"
            className="hrms-btn-sm btn-undo"
            onClick={onClose}
            disabled={submitting}
            style={{ padding: '7px 16px', fontSize: 13 }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="hrms-btn-sm"
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              padding: '7px 18px',
              fontSize: 13,
              fontWeight: 600,
              background: '#DC2626',
              color: '#ffffff',
              border: 'none',
              borderRadius: 7,
              cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <HrmsIcon name="alertCircle" size={14} />
            {submitting ? 'Recording Rejection…' : 'Confirm Rejection'}
          </button>
        </div>
      </div>
    </div>
  );
}
