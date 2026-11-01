import React, { useState, useMemo, useEffect, useRef } from 'react';
import { format, addDays } from 'date-fns';
import HrmsIcon from '../common/HrmsIcon';
import { getAtsSettings, interpolateAtsTemplate, DEFAULT_ATS_TEMPLATES, resolveCandidateEmail } from '../../services/AtsEmailService';
import LetterPreview from '../letters/LetterPreview';
import LetterToolbar from '../letters/LetterToolbar';
import { offerLetterBody } from '../letters/offerLetterPdf';

export default function AtsOfferModal({
  isOpen,
  candidate,
  onClose,
  onConfirm,
  initialSendEmail = true,
}) {
  const defaultJoining = useMemo(() => format(addDays(new Date(), 14), 'yyyy-MM-dd'), []);
  const initialSalary = candidate?.offeredSalary || candidate?.salary || (candidate?.expectedSalary ? `₹${Number(candidate.expectedSalary).toLocaleString('en-IN')} / month` : '');

  const [salary, setSalary] = useState(initialSalary);
  const [joiningDate, setJoiningDate] = useState(defaultJoining);
  const [location, setLocation] = useState('Main Campus — 3rd Floor, Sudha Nilayam, Mehdipatnam, Hyderabad - 500028');
  const [notes, setNotes] = useState('Probation period of 3 months applies with performance evaluation at end of term.');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [termsError, setTermsError] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [isCustomizingBody, setIsCustomizingBody] = useState(false);
  const [customBody, setCustomBody] = useState('');
  const bodyRef = useRef(null);

  useEffect(() => {
    if (isOpen && candidate) {
      const email = resolveCandidateEmail(candidate);
      setRecipientEmail(email);
      setEmailError('');
      setSalary(candidate.offeredSalary || candidate.salary || (candidate.expectedSalary ? `₹${Number(candidate.expectedSalary).toLocaleString('en-IN')} / month` : ''));
      setJoiningDate(candidate.joiningDate || defaultJoining);
      setLocation(candidate.workLocation || candidate.location || 'Main Campus — 3rd Floor, Sudha Nilayam, Mehdipatnam, Hyderabad - 500028');
      setNotes(candidate.offerNotes || candidate.notes || 'Probation period of 3 months applies with performance evaluation at end of term.');
      setSendEmail(initialSendEmail);
      setShowPreview(false);
      setIsCustomizingBody(false);
      setCustomBody('');
    }
  }, [isOpen, candidate, defaultJoining]);

  const candidateEmail = String(recipientEmail || '').trim();

  const previewVars = {
    candidateName: candidate?.name || 'Candidate',
    position: candidate?.position || 'Faculty Trainer',
    department: candidate?.department || 'Academic Faculty & Counseling',
    company: 'Ambrits Training Hub',
    salary,
    joiningDate,
    location,
    offerNotes: notes ? `Notes from HR: ${notes}` : '',
    recipientEmail: candidateEmail,
  };

  const letterData = useMemo(() => {
    const candidateName = candidate?.name || 'Candidate';
    const position = candidate?.position || 'Faculty Trainer';
    const department = candidate?.department || 'Academic Faculty & Operations';
    const cleanSalary = salary;

    const base = {
      date: new Date().toISOString().split('T')[0],
      employeeName: candidateName,
      candidateName: candidateName,
      designation: position,
      position: position,
      department: department,
      salary: cleanSalary,
      offeredSalary: cleanSalary,
      joiningDate: joiningDate,
      location: location,
      workLocation: location,
      offerNotes: notes,
    };

    if (isCustomizingBody && customBody) {
      base.letterBody = customBody;
    }
    return base;
  }, [candidate, salary, joiningDate, location, notes, isCustomizingBody, customBody]);

  if (!isOpen || !candidate) return null;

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
    if (!String(salary || '').trim() || !joiningDate) {
      setTermsError('Offered salary and joining date are required.');
      return;
    }
    setTermsError('');
    onConfirm?.({
      offeredSalary: salary,
      joiningDate,
      workLocation: location,
      offerNotes: notes,
      sendEmail: Boolean(sendEmail),
      recipientEmail: cleanEmail,
      customVars: previewVars,
      letterBody: isCustomizingBody && customBody ? customBody : offerLetterBody(letterData),
    });
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
      <div
        className="hrms-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 1240,
          width: '96vw',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 14,
          padding: 0,
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <style>{`
          .ats-offer-modal-grid {
            display: grid;
            grid-template-columns: minmax(360px, 440px) 1fr;
            gap: 0;
            flex: 1;
            min-height: 0;
            overflow: hidden;
          }
          @media (max-width: 960px) {
            .ats-offer-modal-grid {
              grid-template-columns: 1fr;
              overflow-y: auto;
            }
            .ats-offer-modal-preview-col {
              border-left: none !important;
              border-top: 1px solid #E2E8F0;
              min-height: 520px;
            }
          }
        `}</style>

        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: '1px solid #E2E8F0',
            background: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: '#DCFCE7',
                color: '#16A34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <HrmsIcon name="wallet" size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1E293B' }}>
                  Extend Employment Offer
                </h3>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: '#DCFCE7',
                    color: '#15803D',
                    padding: '2px 8px',
                    borderRadius: 12,
                  }}
                >
                  Selected ➔ Offer
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                Set compensation, review official Ambrits letterhead template, and issue offer to <strong>{candidate.name}</strong> ({candidate.position || 'Candidate'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#94A3B8',
              fontSize: 20,
              padding: 6,
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Content Grid: Form (Left) + Official Letterhead Live Preview (Right) */}
        <div className="ats-offer-modal-grid">
          {/* Left Column: Form & Configuration */}
          <div
            style={{
              padding: '20px 24px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              background: '#FFFFFF',
            }}
          >
            <form noValidate onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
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

              {/* Optional Wording Customizer */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                    Letter Wording
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isCustomizingBody) {
                        setIsCustomizingBody(true);
                        if (!customBody) setCustomBody(offerLetterBody(letterData));
                      } else {
                        setIsCustomizingBody(false);
                      }
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#0284C7',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0,
                      textDecoration: 'underline',
                    }}
                  >
                    {isCustomizingBody ? 'Use Auto-Generated Wording' : 'Customize Letter Text'}
                  </button>
                </div>
                {isCustomizingBody && (
                  <div>
                    <LetterToolbar targetRef={bodyRef} value={customBody} onChange={setCustomBody} />
                    <textarea
                      ref={bodyRef}
                      rows={5}
                      className="hrms-cell-input"
                      style={{ width: '100%', boxSizing: 'border-box', fontSize: 11.5, fontFamily: 'monospace' }}
                      value={customBody}
                      onChange={(e) => setCustomBody(e.target.value)}
                      placeholder="Type custom offer letter content..."
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <span style={{ fontSize: 10.5, color: '#64748B' }}>
                        Updates live letterhead preview on right. Blank lines separate paragraphs.
                      </span>
                      <button
                        type="button"
                        onClick={() => setCustomBody(offerLetterBody(letterData))}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#4B5563',
                          fontSize: 10.5,
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        }}
                      >
                        Reset to template
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Recipient Email */}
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
                  marginBottom: 16,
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
                      maxHeight: 140,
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

              {termsError && <div role="alert" style={{ color: '#B91C1C', fontSize: 12, fontWeight: 600 }}>{termsError}</div>}
              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 'auto', paddingTop: 12 }}>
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

          {/* Right Column: Live Official Ambrits Letterhead Preview */}
          <div
            className="ats-offer-modal-preview-col"
            style={{
              background: '#F1F5F9',
              borderLeft: '1px solid #E2E8F0',
              padding: '16px 20px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16 }}>📄</span>
                <div>
                  <h4 style={{ margin: 0, fontSize: 13, fontWeight: 800, color: '#1E293B' }}>
                    Official Letterhead Document Preview
                  </h4>
                  <span style={{ fontSize: 11, color: '#64748B' }}>
                    Live document preview generated same-to-same with client signature &amp; seal
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    background: '#E0E7FF',
                    color: '#3730A3',
                    padding: '2px 8px',
                    borderRadius: 6,
                  }}
                >
                  Official Template
                </span>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    background: '#DCFCE7',
                    color: '#166534',
                    padding: '2px 8px',
                    borderRadius: 6,
                  }}
                >
                  Director Sign &amp; Seal
                </span>
              </div>
            </div>

            {/* Scrollable letterhead preview frame */}
            <div
              style={{
                background: '#CBD5E1',
                borderRadius: 10,
                padding: '14px 10px',
                overflowY: 'auto',
                flex: 1,
                minHeight: 460,
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)',
              }}
            >
              <LetterPreview templateId="LT-OFF" data={letterData} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
