import React, { useEffect, useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { STAGES, stageOf } from './AtsPipeline';
import { OTHER_ROLE, buildWalkIn, findDuplicates, localDate, validateWalkIn } from './candidateIntake';

// Joined is not offered on purpose: move the card to Joined on the board, which also creates the employee and onboarding.
// Offer and Joined are reached through the pipeline only: Offer needs a passed background verification.
const BOARD_STAGES = STAGES.map((s) => s.key).filter((k) => k !== 'Joined' && k !== 'Offer');
const PAST_STAGES = ['Rejected', 'No Response'];

const blank = (mode) => ({
  name: '', phone: '', email: '', jobId: '', otherRole: '', experience: '', salary: '',
  date: localDate(), stage: mode === 'past' ? 'Rejected' : 'Applied', notes: '', sendEmail: mode !== 'past',
});

/**
 * Add a walk-in: someone who came to the office instead of using the online form.
 * Opened from the hiring board ("Add Walk-in") and from Past Candidates ("Add Past Candidate"). Both save the same
 * kind of record into the same list as the form applicants; only the stage choices differ (board: Applied..Offer,
 * Past Candidates: Rejected / No Response). Anyone already on file with the same mobile or email is shown first.
 */
export default function AddCandidateModal({ mode = 'pipeline', jobs = [], candidates = [], onSave, onOpenExisting, onClose }) {
  const [f, setF] = useState(() => blank(mode));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const dirty = !!(f.name || f.phone || f.email || f.experience || f.salary || f.notes);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dups = useMemo(() => findDuplicates(candidates, { phone: f.phone, email: f.email }), [candidates, f.phone, f.email]);
  const stages = mode === 'past' ? PAST_STAGES : BOARD_STAGES;

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const problem = validateWalkIn(f);
    if (problem) { setError(problem); return; }
    setError('');
    setSaving(true);
    try {
      await onSave(buildWalkIn(f, jobs.find((j) => j.id === f.jobId)));
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save the candidate. Please try again.');
      setSaving(false);
    }
  };

  return (
    // A click outside only closes a pristine form, so half-typed details are never lost to a stray click.
    <div className="hrms-modal-overlay" onClick={() => { if (!dirty) onClose(); }}>
      <div className="hrms-modal-content hrms-job-form-modal" role="dialog" aria-modal="true" aria-labelledby="add-cand-title"
        data-testid="add-candidate-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680, padding: 0 }}>
        <div className="hrms-job-form-head">
          <div className="hrms-job-form-head-icon"><HrmsIcon name="user" size={18} /></div>
          <div>
            <h3 id="add-cand-title">{mode === 'past' ? 'Add Past Candidate' : 'Add Walk-in Candidate'}</h3>
            <p>{mode === 'past'
              ? 'Record someone who came to the office and was already turned down or did not respond.'
              : 'For people who come to the office instead of using the online form.'}</p>
          </div>
          <button type="button" className="hrms-job-form-close" aria-label="Close" onClick={onClose}><HrmsIcon name="x" size={16} /></button>
        </div>

        <form onSubmit={submit} noValidate className="hrms-mod-stack hrms-job-form">
          <section className="hrms-job-form-block">
            <h4 className="hrms-job-form-block-title"><HrmsIcon name="user" size={14} /> Candidate</h4>
            <div className="hrms-grid-4">
              <label>Full name*
                <input name="name" value={f.name} onChange={set('name')} maxLength={100} autoFocus />
              </label>
              <label>Mobile*
                <input name="phone" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} maxLength={20} placeholder="10-digit number" />
              </label>
              <label>Email
                <input name="email" type="email" value={f.email} onChange={set('email')} maxLength={200} />
              </label>
              <label>Applying for*
                <select name="jobId" value={f.jobId} onChange={set('jobId')}>
                  <option value="">Select role…</option>
                  {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
                  <option value={OTHER_ROLE}>Other role…</option>
                </select>
              </label>
              {f.email && mode !== 'past' ? (
                <div style={{ gridColumn: '1 / -1', marginTop: 4 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
                    <input
                      type="checkbox"
                      name="sendEmail"
                      checked={f.sendEmail !== false}
                      onChange={(e) => setF((p) => ({ ...p, sendEmail: e.target.checked }))}
                      style={{ width: 16, height: 16, accentColor: '#2563eb' }}
                    />
                    <span>Send acknowledgment email to candidate ({f.email})</span>
                  </label>
                </div>
              ) : null}
              {f.jobId === OTHER_ROLE && (
                <label>Role*
                  <input name="otherRole" value={f.otherRole} onChange={set('otherRole')} maxLength={100} placeholder="e.g. Receptionist" />
                </label>
              )}
            </div>
          </section>

          {dups.length > 0 && (
            <div role="alert" data-testid="walkin-duplicates" className="hrms-mt"
              style={{ background: 'var(--warning-light, #fef3c7)', border: '1px solid var(--warning, #d97706)', borderRadius: 8, padding: '10px 12px', fontSize: 13 }}>
              <strong>{dups.length === 1 ? 'This person is already on file' : `${dups.length} people on file share this mobile or email`}</strong>
              <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
                {dups.map((c) => (
                  <li key={c.id}>
                    {c.name} · {c.position || '—'} · {stageOf(c)} · {c.source || '—'}{' '}
                    <button type="button" className="hrms-btn-sm btn-undo" onClick={() => onOpenExisting(c)}>Open record</button>
                  </li>
                ))}
              </ul>
              <span>Open their record to move or reopen it. Add anyway only if this is a new application.</span>
            </div>
          )}

          <section className="hrms-job-form-block">
            <h4 className="hrms-job-form-block-title"><HrmsIcon name="clipboard" size={14} /> Details</h4>
            <div className="hrms-grid-4">
              <label>Experience (years)
                <input name="experience" type="number" min="0" max="60" step="0.5" value={f.experience} onChange={set('experience')} />
              </label>
              <label>Expected salary (₹ / month)
                <input name="salary" type="number" min="0" step="500" value={f.salary} onChange={set('salary')} />
              </label>
              <label>Walked in on
                <input name="date" type="date" max={localDate()} value={f.date} onChange={set('date')} />
              </label>
              <label>{mode === 'past' ? 'Outcome' : 'Starting stage'}
                <select name="stage" value={f.stage} onChange={set('stage')}>
                  {stages.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <label>Notes
              <textarea name="notes" rows={3} maxLength={500} value={f.notes} onChange={set('notes')}
                placeholder="Anything HR should remember: who referred them, how the chat went, what they were told." />
            </label>
          </section>

          {error && <p role="alert" data-testid="walkin-error" style={{ color: 'var(--error, #dc2626)', fontSize: 13, margin: '12px 0 0' }}>{error}</p>}
          <div className="hrms-job-form-actions">
            <button type="submit" className="hrms-btn-sm btn-pay" disabled={saving} data-testid="walkin-save">
              {saving ? 'Saving…' : dups.length ? 'Add anyway' : mode === 'past' ? 'Add past candidate' : 'Add candidate'}
            </button>
            <button type="button" className="hrms-btn-sm btn-undo" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
