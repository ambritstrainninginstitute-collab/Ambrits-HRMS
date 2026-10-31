import React from 'react';
import { previewAtsTemplate, resolveCandidateEmail } from '../../services/AtsEmailService';

// Tick box + "standard template / write my own". Controlled: value = { send, mode, subject, body } from mailChoice.js.
export default function MailChoice({ candidate, stageKey, value, onChange, label = 'Send email to candidate' }) {
  const email = resolveCandidateEmail(candidate);
  const set = (patch) => onChange({ ...value, ...patch });
  const pickMode = (mode) => {
    if (mode === 'custom' && !value.body) set({ mode, ...previewAtsTemplate(stageKey, candidate) }); // start from the standard wording
    else set({ mode });
  };
  return (
    <div data-testid="mail-choice" style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: '10px 12px', background: '#F8FAFC' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, color: '#1E293B', cursor: email ? 'pointer' : 'not-allowed' }}>
        <input type="checkbox" data-testid="mail-send" disabled={!email} checked={Boolean(value.send && email)} onChange={(e) => set({ send: e.target.checked })} />
        {label}{email ? <span style={{ fontWeight: 400, color: '#64748B' }}> ({email})</span> : <span style={{ fontWeight: 400, color: '#B45309' }}> (no email on file)</span>}
      </label>
      {value.send && email && (
        <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
          <div style={{ display: 'flex', gap: 16, fontSize: 12.5 }}>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="radio" name="mail-mode" data-testid="mail-mode-global" checked={value.mode === 'global'} onChange={() => pickMode('global')} /> Standard template</label>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="radio" name="mail-mode" data-testid="mail-mode-custom" checked={value.mode === 'custom'} onChange={() => pickMode('custom')} /> Write my own for this candidate</label>
          </div>
          {value.mode === 'custom' && (
            <>
              <input className="hrms-cell-input" data-testid="mail-subject" placeholder="Subject" value={value.subject} onChange={(e) => set({ subject: e.target.value })} style={{ width: '100%', boxSizing: 'border-box' }} />
              <textarea className="hrms-cell-input" data-testid="mail-body" rows={7} placeholder="Message" value={value.body} onChange={(e) => set({ body: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', fontSize: 12.5 }} />
              <span style={{ fontSize: 11, color: '#64748B' }}>Goes only to this candidate. {'{{candidateName}}'} and {'{{position}}'} are filled in.</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
