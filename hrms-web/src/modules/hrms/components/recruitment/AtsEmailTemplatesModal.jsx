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

  const insertToken = (token) => {
    const curBody = currentTpl.body || '';
    handleUpdateCurrent('body', `${curBody} ${token}`);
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

  const samplePreview = interpolateAtsTemplate(currentTpl.body, {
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
  });

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
      <div
        className="hrms-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 820,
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
                ATS Email Templates &amp; Transition Security
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                Customize stage automation emails and stage lock password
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
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, borderBottom: '1px solid #E2E8F0', paddingBottom: 8 }}>
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`hrms-btn-sm ${activeTab === 'templates' ? 'btn-pay' : 'btn-undo'}`}
            style={{ padding: '6px 14px', fontSize: 12, fontWeight: 700 }}
          >
            ✉️ Stage Email Templates
          </button>
          {canSetPassword && (
            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className={`hrms-btn-sm ${activeTab === 'security' ? 'btn-pay' : 'btn-undo'}`}
              style={{ padding: '6px 14px', fontSize: 12, fontWeight: 700 }}
            >
              🔒 Stage Lock Password
            </button>
          )}

          {savedNotice && (
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#16A34A', fontWeight: 700, alignSelf: 'center' }}>
              ✓ Settings saved successfully!
            </span>
          )}
        </div>

        {/* Tab Body */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {activeTab === 'templates' ? (
            <div>
              {/* Stage Selector */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
                {STAGE_KEYS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSelectedStage(s.key)}
                    style={{
                      border: selectedStage === s.key ? '2px solid #0A4CA3' : '1px solid #CBD5E1',
                      background: selectedStage === s.key ? '#EFF6FF' : '#FFF',
                      color: selectedStage === s.key ? '#0A4CA3' : '#475569',
                      fontWeight: selectedStage === s.key ? 800 : 600,
                      borderRadius: 8,
                      padding: '6px 12px',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Subject */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Email Subject Template *
                </label>
                <input
                  type="text"
                  className="hrms-cell-input"
                  style={{ width: '100%', boxSizing: 'border-box', fontSize: 13, fontWeight: 600 }}
                  value={currentTpl.subject || ''}
                  onChange={(e) => handleUpdateCurrent('subject', e.target.value)}
                />
              </div>

              {/* Dynamic Tokens Guide */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginBottom: 4 }}>
                  Click token to append to email body:
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {AVAILABLE_TOKENS.map((t) => (
                    <button
                      key={t.token}
                      type="button"
                      onClick={() => insertToken(t.token)}
                      style={{
                        background: '#F1F5F9',
                        border: '1px solid #CBD5E1',
                        borderRadius: 4,
                        fontSize: 10,
                        padding: '2px 6px',
                        cursor: 'pointer',
                        color: '#0F172A',
                        fontWeight: 600,
                      }}
                      title={`Insert ${t.token}`}
                    >
                      + {t.label} ({t.token})
                    </button>
                  ))}
                </div>
              </div>

              {/* Body */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Email Message Body Template *
                </label>
                <textarea
                  rows={8}
                  className="hrms-cell-input"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    fontSize: 12,
                    fontFamily: 'monospace',
                    lineHeight: 1.5,
                  }}
                  value={currentTpl.body || ''}
                  onChange={(e) => handleUpdateCurrent('body', e.target.value)}
                />
              </div>

              {/* Live Preview */}
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 10,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: '#334155', marginBottom: 6 }}>
                  🔍 Live Preview (Sample Applicant):
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#475569',
                    whiteSpace: 'pre-wrap',
                    background: '#FFF',
                    padding: 10,
                    borderRadius: 6,
                    border: '1px solid #CBD5E1',
                    maxHeight: 120,
                    overflowY: 'auto',
                  }}
                >
                  {samplePreview}
                </div>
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
            Reset to Factory Defaults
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
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
