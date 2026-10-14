import React, { useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';

// Look & feel of one application form. Stored on the form doc as `theme` and
// read by the public page. Every field is optional; blanks fall back to
// DEFAULT_THEME, so an old form with no theme still renders.
export const DEFAULT_THEME = {
  color: '#0f9d3a',        // Ambrits green (from the logo)
  background: '#eef7f0',   // soft tint behind the cards, like Google Forms
  logoUrl: '', bannerUrl: '',
  nextLabel: 'Next', backLabel: 'Back', submitLabel: 'Submit application',
  thankYou: 'Your application has been received. Shortlisted candidates will be contacted.',
};
export const themeOf = (form) => ({ ...DEFAULT_THEME, ...Object.fromEntries(
  Object.entries(form?.theme || {}).filter(([, v]) => v !== '' && v != null)) });

const STACK = { display: 'flex', flexDirection: 'column', gap: 6 };

export default function FormTheme({ theme = {}, onChange, builtInBanner = '' }) {
  const t = { ...DEFAULT_THEME, ...theme };
  const [busy, setBusy] = useState('');
  // Functional update: two uploads finishing out of order must both land.
  // Spreading the `theme` prop here let the second upload erase the first.
  const set = (patch) => onChange((prev) => ({ ...prev, ...patch }));

  const upload = async (key, file) => {
    if (!file) return;
    setBusy(key);
    try {
      set({ [key]: await db.uploadFormAsset(file) });
    } catch (err) {
      toast.error('Upload Failed', err?.message || 'Could not upload the image');
    } finally {
      setBusy('');
    }
  };

  const image = (key, label, hint) => (
    <div style={STACK}>
      <span className="hrms-theme-field-label">{label} <small className="hrms-cell-muted">{hint}</small></span>
      <div className="hrms-theme-upload">
        {(t[key] || (key === 'bannerUrl' && builtInBanner)) && <img src={t[key] || builtInBanner} alt="" className="hrms-theme-preview" />}
        {key === 'bannerUrl' && !t[key] && builtInBanner && <span className="hrms-cell-muted">Built-in banner shown on the form. Upload a picture to replace it.</span>}
        <div className="hrms-job-actions">
          <input type="file" accept="image/*" aria-label={label} onChange={(e) => upload(key, e.target.files[0])} disabled={!!busy} />
          {busy === key && <span className="hrms-cell-muted">Uploading…</span>}
          {t[key] && <button type="button" className="hrms-btn-sm btn-undo" onClick={() => set({ [key]: '' })}>Remove</button>}
        </div>
      </div>
    </div>
  );

  const text = (key, label) => (
    <label key={key} style={STACK} className="hrms-theme-field-label">{label}
      <input className="hrms-cell-input" value={theme[key] ?? ''} placeholder={DEFAULT_THEME[key]} aria-label={label}
        onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="hrms-mod-stack hrms-theme-editor" data-testid="form-theme">
      <div className="hrms-grid-4">
        {image('logoUrl', 'Logo', '(PNG or JPG, square, under 5 MB, shown in the header)')}
        {image('bannerUrl', 'Banner image', '(PNG or JPG, wide e.g. 1600 × 400, under 5 MB)')}
        <label style={STACK} className="hrms-theme-field-label">Theme colour
          <input type="color" value={t.color} aria-label="Theme colour" onChange={(e) => set({ color: e.target.value })} />
        </label>
        <label style={STACK} className="hrms-theme-field-label">Page background
          <input type="color" value={t.background} aria-label="Page background" onChange={(e) => set({ background: e.target.value })} />
        </label>
      </div>
      <div className="hrms-grid-4">
        {text('nextLabel', 'Next button')}
        {text('backLabel', 'Back button')}
        {text('submitLabel', 'Submit button')}
        {text('thankYou', 'Thank-you message')}
      </div>
    </div>
  );
}
