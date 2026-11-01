import React, { useState, useMemo, useEffect } from 'react';
import { format, addDays } from 'date-fns';
import HrmsIcon from '../common/HrmsIcon';
import { getAtsSettings, interpolateAtsTemplate, DEFAULT_ATS_TEMPLATES, resolveCandidateEmail } from '../../services/AtsEmailService';

export default function AtsInterviewScheduleModal({
  isOpen,
  candidate,
  onClose,
  onConfirm,
  initialSendEmail = true,
  prefill = null,
}) {
  const defaultDate = useMemo(() => format(addDays(new Date(), 3), 'yyyy-MM-dd'), []);
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState('11:00 AM');
  const [round, setRound] = useState('Round 1 — Teaching Demo & Evaluation');
  const [mode, setMode] = useState('On-site — Mehdipatnam Campus, Hyderabad (Opp. Hassan Hotel)');
  const [interviewer, setInterviewer] = useState('AL Hannan & Faculty Panel');
  const [notes, setNotes] = useState('Please bring your original academic certificates and prepare a 15-minute subject demo.');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (isOpen && candidate) {
      const email = resolveCandidateEmail(candidate);
      setRecipientEmail(email);
      setEmailError('');
      setDate(defaultDate);
      setTime('11:00 AM');
      setRound('Round 1 — Teaching Demo & Evaluation');
      setMode('On-site — Mehdipatnam Campus, Hyderabad (Opp. Hassan Hotel)');
      setInterviewer('AL Hannan & Faculty Panel');
      setNotes('Please bring your original academic certificates and prepare a 15-minute subject demo.');
      setSendEmail(initialSendEmail);
      if (prefill?.date) setDate(prefill.date);
      if (prefill?.interviewer) setInterviewer(prefill.interviewer);
      setShowPreview(false);
    }
  }, [isOpen, candidate, defaultDate]);

  if (!isOpen || !candidate) return null;

  const candidateEmail = String(recipientEmail || '').trim();

  const formattedDay = (() => {
    try {
      if (!date) return '';
      const parts = String(date).split('-').map(Number);
      if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
        const d = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
        return format(d, 'EEEE');
      }
      const d = new Date(`${date}T12:00:00`);
      return isNaN(d.getTime()) ? '' : format(d, 'EEEE');
    } catch {
      return '';
    }
  })();

  const previewVars = {
    candidateName: candidate.name || 'Candidate',
    position: candidate.position || 'Faculty Member',
    department: candidate.department || 'Academic Faculty & Counseling',
    company: 'Ambrits Training Hub',
    interviewDate: date,
    interviewDay: formattedDay,
    interviewTime: time,
    interviewRound: round,
    interviewMode: mode,
    interviewer: interviewer,
    interviewNotes: notes ? `Notes from HR: ${notes}` : '',
    recipientEmail: candidateEmail,
  };

  const settings = getAtsSettings();
  const templateConfig = settings.templates?.interview || DEFAULT_ATS_TEMPLATES.interview;
  const previewSubject = interpolateAtsTemplate(templateConfig.subject, previewVars);
  const previewBody = interpolateAtsTemplate(templateConfig.body, previewVars);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const cleanEmail = String(recipientEmail || '').trim();
    if (sendEmail) {
      if (!cleanEmail) {
        setEmailError('Recipient email is required when sending invitation. Please enter an email or uncheck the email checkbox.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setEmailError('Please enter a valid email address (e.g. candidate@example.com).');
        return;
      }
    }
    setEmailError('');
    onConfirm?.({
      interviewDate: date,
      interviewDay: formattedDay,
      interviewTime: time,
      interviewRound: round,
      interviewMode: mode,
      interviewer,
      interviewNotes: notes,
      sendEmail: Boolean(sendEmail),
      recipientEmail: cleanEmail,
      customVars: previewVars,
    });
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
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
                background: '#DBEAFE',
                color: '#1D4ED8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <HrmsIcon name="calendar" size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1E293B' }}>
                Schedule Candidate Interview
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                Set interview date, time, and notify <strong>{candidate.name}</strong>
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
                Interview Date *
              </label>
              <input
                type="date"
                required
                className="hrms-cell-input"
                style={{ width: '100%', boxSizing: 'border-box' }}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <span style={{ fontSize: 11, color: '#64748B' }}>Day: {formattedDay || '—'}</span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Interview Time (AM / PM) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 11:30 AM or 03:00 PM"
                className="hrms-cell-input"
                style={{ width: '100%', boxSizing: 'border-box' }}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Interview Round
              </label>
              <select
                className="hrms-stage-select"
                style={{ width: '100%' }}
                value={round}
                onChange={(e) => setRound(e.target.value)}
              >
                <option value="Round 1 — Screening Call">Round 1 — Screening Call</option>
                <option value="Round 1 — Teaching Demo & Evaluation">Round 1 — Teaching Demo & Evaluation</option>
                <option value="Round 2 — Technical / Panel Evaluation">Round 2 — Technical / Panel Evaluation</option>
                <option value="Final Round — Director & Offer Panel">Final Round — Director & Offer Panel</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Mode / Venue
              </label>
              <select
                className="hrms-stage-select"
                style={{ width: '100%' }}
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="On-site — Hyderabad Campus">On-site — Hyderabad Campus</option>
                <option value="Video Call — Google Meet">Video Call — Google Meet</option>
                <option value="Phone Call Interview">Phone Call Interview</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Interviewer / Panel
            </label>
            <input
              type="text"
              placeholder="e.g. AL Hannan / Habiba / Director"
              className="hrms-cell-input"
              style={{ width: '100%', boxSizing: 'border-box' }}
              value={interviewer}
              onChange={(e) => setInterviewer(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Instructions / Notes for Candidate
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
                ⚠️ No email found on candidate profile. Type recipient email above to dispatch invitation.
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
                ✉️ Send automated interview invitation email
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
              Schedule &amp; Confirm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
