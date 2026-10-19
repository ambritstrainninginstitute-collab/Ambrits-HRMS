import React, { useState, useMemo, useEffect } from 'react';
import { format, addDays } from 'date-fns';
import HrmsIcon from '../common/HrmsIcon';
import { getAtsSettings, interpolateAtsTemplate, DEFAULT_ATS_TEMPLATES, resolveCandidateEmail } from '../../services/AtsEmailService';

export default function AtsOfferModal({
  isOpen,
  candidate,
  onClose,
  onConfirm,
}) {
  const defaultJoining = useMemo(() => format(addDays(new Date(), 14), 'yyyy-MM-dd'), []);
  const initialSalary = candidate?.offeredSalary || candidate?.salary || (candidate?.expectedSalary ? `₹${Number(candidate.expectedSalary).toLocaleString('en-IN')} / month` : '₹45,000 / month');

  const [salary, setSalary] = useState(initialSalary);
  const [joiningDate, setJoiningDate] = useState(defaultJoining);
  const [location, setLocation] = useState('Main Campus — 3rd Floor, Sudha Nilayam, Mehdipatnam, Hyderabad - 500028');
  const [notes, setNotes] = useState('Probation period of 3 months applies with performance evaluation at end of term.');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (isOpen && candidate) {
      const email = resolveCandidateEmail(candidate);
      setRecipientEmail(email);
      setEmailError('');
      setSalary(candidate.offeredSalary || candidate.salary || (candidate.expectedSalary ? `₹${Number(candidate.expectedSalary).toLocaleString('en-IN')} / month` : '₹45,000 / month'));
      setJoiningDate(candidate.joiningDate || defaultJoining);
      setLocation(candidate.workLocation || candidate.location || 'Main Campus — 3rd Floor, Sudha Nilayam, Mehdipatnam, Hyderabad - 500028');
      setNotes(candidate.offerNotes || candidate.notes || 'Probation period of 3 months applies with performance evaluation at end of term.');
      setSendEmail(true);
      setShowPreview(false);
    }
  }, [isOpen, candidate, defaultJoining]);

  if (!isOpen || !candidate) return null;

  const candidateEmail = String(recipientEmail || '').trim();

  const previewVars = {
    candidateName: candidate.name || 'Candidate',
    position: candidate.position || 'Faculty Trainer',
    department: candidate.department || 'Academic Faculty & Counseling',
    company: 'Ambrits Training Hub',
    salary,
    joiningDate,
    location,
    offerNotes: notes ? `Notes from HR: ${notes}` : '',
    recipientEmail: candidateEmail,
  };

  const settings = getAtsSettings();
  const templateConfig = settings.templates?.offer || DEFAULT_ATS_TEMPLATES.offer;
  const previewSubject = interpolateAtsTemplate(templateConfig.subject, previewVars);
  const previewBody = interpolateAtsTemplate(templateConfig.body, previewVars);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const cleanEmail = String(recipientEmail || '').trim();
    if (sendEmail) {
      if (!cleanEmail) {
        setEmailError('Recipient email is required when sending notification. Please enter an email or uncheck the email checkbox.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setEmailError('Please enter a valid email address (e.g. candidate@example.com).');
        return;
      }
    }
    setEmailError('');
    onConfirm?.({
      offeredSalary: salary,
      joiningDate,
      workLocation: location,
      offerNotes: notes,
      sendEmail: Boolean(sendEmail),
      recipientEmail: cleanEmail,
      customVars: previewVars,
    });
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="hrms-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 580,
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
                background: '#DCFCE7',
                color: '#16A34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <HrmsIcon name="wallet" size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1E293B' }}>
                Extend Employment Offer
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                Set compensation and joining terms for <strong>{candidate.name}</strong>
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

        <form noValidate onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Offered Compensation (CTC) *
              </label>
              <input
                type="text"
                required
                className="hrms-cell-input"
                style={{ width: '100%', boxSizing: 'border-box' }}
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
              />
              <span style={{ fontSize: 11, color: '#64748B' }}>
                Expected: {candidate.expectedSalary ? `₹${Number(candidate.expectedSalary).toLocaleString('en-IN')}` : 'Not specified'}
              </span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Proposed Joining Date *
              </label>
              <input
                type="date"
                required
                className="hrms-cell-input"
                style={{ width: '100%', boxSizing: 'border-box' }}
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Work Location
            </label>
            <input
              type="text"
              className="hrms-cell-input"
              style={{ width: '100%', boxSizing: 'border-box' }}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Offer Terms / Notes
            </label>
            <textarea
              rows={2}
              className="hrms-cell-input"
              style={{ width: '100%', boxSizing: 'border-box', fontSize: 12 }}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Recipient Email & Notification Option */}
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Candidate Recipient Email {sendEmail && <span style={{ color: '#DC2626' }}>*</span>}
            </label>
            <input
              type="email"
              required={sendEmail}
              placeholder="candidate@example.com"
              className="hrms-cell-input"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                direction: 'ltr',
                textAlign: 'left',
                borderColor: emailError ? '#EF4444' : undefined,
              }}
              value={recipientEmail}
              onChange={(e) => {
                setRecipientEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
            />
            {emailError && (
              <div style={{ color: '#DC2626', fontSize: 11, fontWeight: 600, marginTop: 4 }}>
                ⚠️ {emailError}
              </div>
            )}
            {!recipientEmail && (
              <span style={{ fontSize: 11, color: '#DC2626', display: 'block', marginTop: 4 }}>
                ⚠️ No email found on candidate profile. Type recipient email above to dispatch notification.
              </span>
            )}
          </div>

          {/* Email Notification Option */}
          <div
            style={{
              background: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 14,
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => {
                  setSendEmail(e.target.checked);
                  if (emailError) setEmailError('');
                }}
              />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#166534' }}>
                ✉️ Send automated offer notification email
              </span>
            </label>
            <div style={{ fontSize: 11, color: '#4B5563', marginTop: 4, marginLeft: 24 }}>
              Destination: <strong>{candidateEmail || 'None entered (email will be skipped)'}</strong>
              {candidateEmail && (
                <button
                  type="button"
                  onClick={() => setShowPreview(!showPreview)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#0284C7',
                    fontWeight: 700,
                    cursor: 'pointer',
                    marginLeft: 10,
                    textDecoration: 'underline',
                  }}
                >
                  {showPreview ? 'Hide Preview' : 'Preview Email'}
                </button>
              )}
            </div>

            <div style={{ fontSize: 11, color: '#166534', marginTop: 8, marginLeft: 24, padding: '6px 10px', background: '#DCFCE7', borderRadius: 6, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <span style={{ fontSize: 13, lineHeight: 1 }}>📄</span>
              <span><strong>Attached Document:</strong> Official Ambrits Letterhead Offer Letter with Section II (Roles &amp; Responsibilities) &amp; Section III (Code of Conduct) reflecting the above salary and joining date.</span>
            </div>

            {showPreview && (
              <div
                style={{
                  marginTop: 10,
                  padding: 10,
                  background: '#FFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: 6,
                  fontSize: 11,
                  maxHeight: 150,
                  overflowY: 'auto',
                  whiteSpace: 'pre-wrap',
                }}
              >
                <div style={{ fontWeight: 800, color: '#1E293B', marginBottom: 4 }}>
                  Subject: {previewSubject}
                </div>
                <div style={{ color: '#475569' }}>{previewBody}</div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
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
            >
              Confirm Offer &amp; Advance
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
