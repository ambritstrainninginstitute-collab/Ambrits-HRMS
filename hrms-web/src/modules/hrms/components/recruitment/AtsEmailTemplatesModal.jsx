import React, { useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import {
  getAtsSettings,
  saveAtsSettings,
  DEFAULT_ATS_TEMPLATES,
  interpolateAtsTemplate,
} from '../../services/AtsEmailService';
import { setAtsStagePassword } from '../../services/atsPasswordClient';
import { toast } from '../../../../components/Toast';

const STAGE_KEYS = [
  { key: 'applied', label: '1. Application Received' },
  { key: 'walkin', label: '2. Walk-in Registration' },
  { key: 'screening', label: '3. Moved to Screening' },
  { key: 'shortlisted', label: '4. Shortlisted' },
  { key: 'interview', label: '5. Interview Invitation' },
  { key: 'selected', label: '6. Selected (Background Verification)' },
  { key: 'offer', label: '7. Offer of Employment' },
  { key: 'joined', label: '8. Joined (welcome)' },
  { key: 'rejected', label: '9. Rejection (polite, no reason shown)' },
];

const AVAILABLE_TOKENS = [
  { token: '{{candidateName}}', label: 'Candidate Name' },
  { token: '{{position}}', label: 'Position / Role' },
  { token: '{{department}}', label: 'Department' },
  { token: '{{company}}', label: 'Company Name' },
  { token: '{{interviewDate}}', label: 'Interview Date' },
  { token: '{{interviewDay}}', label: 'Interview Day' },
  { token: '{{interviewTime}}', label: 'Interview Time' },
  { token: '{{interviewRound}}', label: 'Interview Round' },
  { token: '{{interviewMode}}', label: 'Interview Mode' },
  { token: '{{interviewer}}', label: 'Interviewer' },
  { token: '{{salary}}', label: 'Offered Salary' },
  { token: '{{joiningDate}}', label: 'Joining Date' },
  { token: '{{location}}', label: 'Location' },
];

const SAMPLE = {
  candidateName: 'Zainab Mirza',
  position: 'Academic Counselor',
  department: 'Student Admissions',
  company: 'Ambrits Training Hub',
  interviewDate: '2026-10-25',
  interviewDay: 'Sunday',
  interviewTime: '11:30 AM',
  interviewRound: 'Round 1 — Teaching Demo',
  interviewMode: 'On-site — Mehdipatnam Campus, Hyderabad (Opp. Hassan Hotel)',
  interviewer: 'AL Hannan',
  salary: '₹45,000 / month',
  joiningDate: '2026-11-01',
  location: 'Main Campus — 3rd Floor, Sudha Nilayam, Mehdipatnam, Hyderabad - 500028',
  interviewNotes: 'Please carry educational certificates.',
  offerNotes: 'Probation period of 3 months.',
};

export default function AtsEmailTemplatesModal({ isOpen, onClose, canSetPassword = true }) {
  const [activeTab, setActiveTab] = useState('templates'); // 'templates' | 'security'
  const [selectedStage, setSelectedStage] = useState('shortlisted');
  const [newPassword, setNewPassword] = useState('');
  const [settingPw, setSettingPw] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [templates, setTemplates] = useState(DEFAULT_ATS_TEMPLATES);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const s = getAtsSettings();
      setNewPassword('');
      setTemplates(s.templates || DEFAULT_ATS_TEMPLATES);
      setSavedNotice(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentTpl = templates[selectedStage] || DEFAULT_ATS_TEMPLATES[selectedStage];

  const handleUpdateCurrent = (field, val) => {
    setTemplates((prev) => ({
      ...prev,
      [selectedStage]: {
        ...prev[selectedStage],
        [field]: val,
      },
    }));
  };

  // at the cursor in the message box (at the end if it was never clicked)
  const insertToken = (token) => {
    const curBody = currentTpl.body || '';
    const box = document.getElementById('ats-tpl-body');
    const at = Number.isInteger(box?.selectionStart) ? box.selectionStart : curBody.length;
    handleUpdateCurrent('body', `${curBody.slice(0, at)}${token}${curBody.slice(at)}`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAtsSettings({ templates });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      console.warn('Save ATS settings error:', err);
      toast.error('Save failed', err?.message || 'Could not save ATS settings. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset all ATS email templates to factory defaults?')) setTemplates(DEFAULT_ATS_TEMPLATES);
  };

  const handleSetPassword = async () => {
    setSettingPw(true);
    try {
      await setAtsStagePassword(newPassword);
      setNewPassword('');
      toast.success('Password updated', 'The stage authorization password was changed.');
    } catch (err) {
      toast.error('Could not set password', err?.message || 'Try again.');
    } finally {
      setSettingPw(false);
    }
  };

  const samplePreview = interpolateAtsTemplate(currentTpl.body, SAMPLE);

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
      <div
        className="hrms-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 960, width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 14,
          padding: 24,
          boxShadow: '0 25px 30px -5px rgba(0, 0, 0, 0.25)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#E0E7FF',
                color: '#4338CA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <HrmsIcon name="mail" size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1E293B' }}>
                Candidate emails
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                Change the emails candidates get at each hiring step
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

        {/* Navigation Tabs */}
        <div role="tablist" style={{ display: 'flex', gap: 8, marginBottom: 16, borderBottom: '1px solid #E2E8F0', paddingBottom: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" role="tab" aria-selected={activeTab === 'templates'} onClick={() => setActiveTab('templates')}
            className={`hrms-btn-sm ${activeTab === 'templates' ? 'btn-pay' : 'btn-undo'}`} style={{ padding: '8px 14px', fontSize: 13, fontWeight: 700 }}>
            ✉️ Emails to candidates
          </button>
          {canSetPassword && (
            <button type="button" role="tab" aria-selected={activeTab === 'security'} onClick={() => setActiveTab('security')}
              className={`hrms-btn-sm ${activeTab === 'security' ? 'btn-pay' : 'btn-undo'}`} style={{ padding: '8px 14px', fontSize: 13, fontWeight: 700 }}>
              🔒 Password for moving candidates
            </button>
          )}
          {savedNotice && <span role="status" style={{ marginLeft: 'auto', fontSize: 13, color: '#16A34A', fontWeight: 700 }}>✓ Saved</span>}
        </div>

        {/* Tab Body */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {activeTab === 'templates' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, alignItems: 'start' }}>
              {/* Which email */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B', marginBottom: 6 }}>1. Pick the email to change</div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {STAGE_KEYS.map((s) => {
                    const on = selectedStage === s.key;
                    return (
                      <button key={s.key} type="button" onClick={() => setSelectedStage(s.key)} aria-pressed={on}
                        style={{ textAlign: 'left', border: on ? '2px solid #0A4CA3' : '1px solid #E2E8F0', background: on ? '#EFF6FF' : '#FFF',
                          color: on ? '#0A4CA3' : '#334155', fontWeight: on ? 700 : 500, borderRadius: 8, padding: '10px 12px', fontSize: 13, cursor: 'pointer', minHeight: 44 }}>
                        {s.label.replace(/^\d+\.\s*/, '')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Edit + preview */}
              <div style={{ gridColumn: 'span 2', minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B', marginBottom: 6 }}>2. Change the words</div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Subject (the title of the email)</label>
                <input type="text" className="hrms-cell-input" aria-label="Email subject" style={{ width: '100%', boxSizing: 'border-box', fontSize: 14, marginBottom: 12 }}
                  value={currentTpl.subject || ''} onChange={(e) => handleUpdateCurrent('subject', e.target.value)} />

                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Message</label>
                <textarea id="ats-tpl-body" rows={10} className="hrms-cell-input" aria-label="Email message"
                  style={{ width: '100%', boxSizing: 'border-box', fontSize: 14, lineHeight: 1.6, fontFamily: 'inherit' }}
                  value={currentTpl.body || ''} onChange={(e) => handleUpdateCurrent('body', e.target.value)} />

                <div style={{ fontSize: 12, color: '#64748B', margin: '8px 0 6px' }}>
                  Add details that fill in by themselves (click one to put it where your cursor is):
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                  {AVAILABLE_TOKENS.map((t) => (
                    <button key={t.token} type="button" onClick={() => insertToken(t.token)} title={`Adds ${t.token}`}
                      style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', color: '#166534', borderRadius: 999, fontSize: 12, padding: '4px 10px', cursor: 'pointer', fontWeight: 600 }}>
                      + {t.label}
                    </button>
                  ))}
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B', marginBottom: 6 }}>3. Check how the candidate will see it</div>
                <div style={{ border: '1px solid #E2E8F0', borderRadius: 10, overflow: 'hidden' }} data-testid="ats-preview">
                  <div style={{ background: '#F8FAFC', padding: '8px 12px', fontSize: 13, borderBottom: '1px solid #E2E8F0' }}>
                    <strong>{interpolateAtsTemplate(currentTpl.subject || '', SAMPLE)}</strong>
                  </div>
                  <div style={{ padding: 12, fontSize: 13, color: '#334155', whiteSpace: 'pre-wrap', lineHeight: 1.6, maxHeight: 220, overflowY: 'auto', background: '#FFF' }}>
                    {samplePreview}
                  </div>
                </div>
                <button type="button" className="hrms-btn-sm btn-undo" style={{ marginTop: 8, fontSize: 12 }}
                  onClick={() => setTemplates((prev) => ({ ...prev, [selectedStage]: { ...DEFAULT_ATS_TEMPLATES[selectedStage] } }))}>
                  Restore the original wording of this email
                </button>
              </div>
            </div>
          ) : (
            <div style={{ padding: '8px 0' }}>
              <div
                style={{
                  background: '#FEF3C7',
                  border: '1px solid #FCD34D',
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 18,
                }}
              >
                <h4 style={{ margin: '0 0 6px', fontSize: 14, color: '#92400E', fontWeight: 800 }}>
                  🛡️ Accidental Candidate Move Protection
                </h4>
                <p style={{ margin: 0, fontSize: 12, color: '#78350F', lineHeight: 1.5 }}>
                  To prevent unauthorized or accidental switching of candidates between hiring stages (Screening, Shortlisted, Interview, Selected, Offer), an authorization password prompt appears on every move.
                </p>
              </div>

              <div style={{ maxWidth: 420 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                  Set a new Stage Transition Authorization Password
                </label>
                <div style={{ position: 'relative', marginBottom: 8 }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="hrms-cell-input"
                    style={{ width: '100%', paddingRight: 40, fontSize: 14, boxSizing: 'border-box' }}
                    value={newPassword}
                    placeholder="New password (min 8 characters)"
                    autoComplete="new-password"
                    onChange={(e) => setNewPassword(e.target.value)}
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
                <small style={{ color: '#64748B', fontSize: 11, display: 'block', marginBottom: 10 }}>
                  The password is stored on the server and can never be viewed again, only replaced.
                </small>
                <button
                  type="button"
                  onClick={handleSetPassword}
                  className="hrms-btn-sm btn-pay"
                  disabled={settingPw || newPassword.length < 8}
                  style={{ padding: '8px 18px', fontSize: 13, fontWeight: 700 }}
                >
                  {settingPw ? 'Saving...' : 'Set Password'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #E2E8F0',
            paddingTop: 14,
            marginTop: 10,
          }}
        >
          <button
            type="button"
            onClick={handleResetDefaults}
            className="hrms-btn-sm btn-undo"
            style={{ fontSize: 12, color: '#DC2626' }}
          >
            Restore original wording of all emails
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              className="hrms-btn-sm btn-undo"
              style={{ padding: '8px 14px', fontSize: 13 }}
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="hrms-btn-sm btn-pay"
              disabled={saving}
              style={{ padding: '8px 18px', fontSize: 13, fontWeight: 700 }}
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
