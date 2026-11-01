import React, { useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { verifyAtsStagePassword } from '../../services/atsPasswordClient';
import MailChoice from './MailChoice';
import { MAIL_STAGES, initialMailChoice, mailChoiceError, isForwardMove } from './mailChoiceRules';

export default function AtsStagePasswordModal({
  isOpen,
  candidate,
  currentStage,
  targetStage,
  onClose,
  onSuccess,
}) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const mailStage = MAIL_STAGES.includes(targetStage);
  const [mail, setMail] = useState(() => initialMailChoice({ candidate, forward: isForwardMove(currentStage, targetStage) }));

  if (!isOpen || !candidate) return null;

  const handleConfirm = async (e) => {
    e?.preventDefault();
    if (busy) return;
    setError('');
    const mailErr = mailStage ? mailChoiceError(mail, candidate) : '';
    if (mailErr) { setError(mailErr); return; } // before the password check, so a typo in the message does not use up an attempt
    setBusy(true);
    try {
      const res = await verifyAtsStagePassword(password);
      if (res?.ok === true) {
        onSuccess?.(mailStage ? mail : null);
        return;
      }
      setError(
        res?.notSet
          ? 'No authorization password is set. Set an authorization password in ATS settings.'
          : 'Incorrect authorization password. Please re-enter.'
      );
    } catch (err) {
      // Fail closed: any failure means "not verified".
      setError(
        err?.code === 'functions/resource-exhausted'
          ? 'Too many wrong attempts. Try again in a few minutes.'
          : 'Could not verify the password. Check your connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
      <div
        className="hrms-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 440,
          borderRadius: 14,
          padding: 24,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#FEF3C7',
                color: '#D97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <HrmsIcon name="shieldCheck" size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1E293B' }}>
                Confirm Stage Transition
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                Password authorization required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#94A3B8',
              fontSize: 18,
              padding: 4,
            }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 8,
            padding: '12px 14px',
            marginBottom: 16,
          }}
        >
          <div style={{ fontSize: 13, color: '#334155', marginBottom: 4 }}>
            Candidate: <strong>{candidate.name}</strong> ({candidate.position || 'Applicant'})
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
            <span style={{ color: '#64748B' }}>Moving:</span>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 4,
                background: '#E2E8F0',
                color: '#334155',
                fontWeight: 700,
              }}
            >
              {currentStage}
            </span>
            <span style={{ color: '#94A3B8' }}>➔</span>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 4,
                background: '#DBEAFE',
                color: '#1D4ED8',
                fontWeight: 800,
              }}
            >
              {targetStage}
            </span>
          </div>
        </div>

        <form onSubmit={handleConfirm}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
            Admin / Authorization Password *
          </label>
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <input
              type={showPassword ? 'text' : 'password'}
              autoFocus
              className="hrms-cell-input"
              style={{
                width: '100%',
                paddingRight: 40,
                fontSize: 14,
                boxSizing: 'border-box',
                border: error ? '1px solid #EF4444' : '1px solid #CBD5E1',
              }}
              placeholder="Enter authorization password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: '#64748B',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {mailStage && (
            <div style={{ marginTop: 10 }}>
              <MailChoice candidate={candidate} stageKey={targetStage.toLowerCase()} value={mail} onChange={setMail} label={'Send "' + targetStage + '" email to candidate'} />
            </div>
          )}

          {error && (
            <div style={{ fontSize: 12, color: '#DC2626', fontWeight: 600, margin: '10px 0 12px' }}>
              ⚠️ {error}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
            <button
              type="button"
              onClick={onClose}
              className="hrms-btn-sm btn-undo"
              style={{ padding: '8px 14px', fontSize: 13 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="hrms-btn-sm btn-pay"
              style={{ padding: '8px 18px', fontSize: 13, fontWeight: 700 }}
              disabled={!password.trim() || busy}
            >
              {busy ? 'Checking...' : 'Confirm Move'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
