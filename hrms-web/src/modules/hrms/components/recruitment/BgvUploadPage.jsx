import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';
import { firestore, storage } from '../../../../config/firebase';
import { EDITABLE, slotStatuses, submitBlockers } from './bgvRules';
import './ApplyPage.css';

// Public page behind the secret BGV link (/bgv/:token). No login: the token is the case id, and the
// rules let a signed-out visitor read that one case and change only their own keys while it's open.
const MAX = 10 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const rid = () => Math.random().toString(36).slice(2, 10);
const BADGE = { verified: 'Verified', pending: 'Uploaded', rejected: 'Rejected', missing: 'Missing' };

export default function BgvUploadPage() {
  const { token } = useParams();
  const [bgv, setBgv] = useState(undefined);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getDoc(doc(firestore, 'hrms_bgv', token)).then((s) => setBgv(s.exists() ? s.data() : null)).catch(() => setBgv(null));
  }, [token]);

  const save = async (patch) => {
    setError('');
    const next = { ...bgv, ...patch };
    await updateDoc(doc(firestore, 'hrms_bgv', token), patch);
    setBgv(next);
  };
  const run = (label, fn) => async (...a) => {
    setBusy(label);
    try { await fn(...a); } catch (e) { setError(e?.code === 'permission-denied' ? 'This link has expired or the documents were already submitted.' : (e?.message || 'Something went wrong. Try again.')); }
    finally { setBusy(''); }
  };

  const shell = (children) => (
    <div className="gf-page"><div className="gf-wrap">
      <header className="gf-band gf-head"><div className="gf-band-in">
        <div className="gf-who"><span className="gf-chipmark"><img className="gf-logo" src="/ambrits_mark.png" alt="Logo" /></span><div><b>Ambrits Training Hub</b></div></div>
        <h1>Document verification</h1>
        {bgv && <p className="gf-sub">{bgv.name} · {bgv.position}</p>}
      </div></header>
      {children}
    </div><p className="gf-foot">Powered by Ambrits HRMS</p></div>
  );
  const notice = (text) => shell(<div className="gf-card gf-notice"><p className="apply-center">{text}</p></div>);

  if (bgv === undefined) return notice('Loading…');
  if (bgv === null) return notice('This link has expired or is incorrect. Please ask HR for a new one.');
  if (!EDITABLE.includes(bgv.status)) {
    return notice(bgv.status === 'submitted' ? 'Thank you. Your documents are with HR for verification. We will contact you if anything else is needed.'
      : 'Your document verification is complete. HR will contact you.');
  }

  const employers = bgv.employers || [];
  const setEmp = (i, patch) => setBgv({ ...bgv, employers: employers.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const slots = slotStatuses(bgv);
  const blockers = submitBlockers(bgv);

  const upload = run('upload', async (slot, file) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) throw new Error('Upload a PDF, JPG or PNG file.');
    if (file.size > MAX) throw new Error('The file is larger than 10 MB.');
    const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
    const path = `bgv_uploads/${token}/${slot.replace(/[^\w-]/g, '_')}-${Date.now().toString(36)}.${ext}`;
    await uploadBytes(ref(storage, path), file, { contentType: file.type });
    await save({ files: { ...bgv.files, [rid()]: { slot, path, name: file.name.slice(0, 120), size: file.size, type: file.type, uploadedAt: new Date().toISOString() } } });
  });
  const removeFile = run('remove', async (id) => {
    const { [id]: _gone, ...rest } = bgv.files;
    await save({ files: rest });
  });
  const saveDetails = run('details', () => save({ isFresher: bgv.isFresher, employers }));
  const submit = run('submit', () => save({ isFresher: bgv.isFresher, employers, status: 'submitted', submittedAt: serverTimestamp() }));

  return shell(
    <main className="gf-main">
      {bgv.status === 'returned' && bgv.returnNote && (
        <div className="gf-card"><p className="apply-error" role="alert"><b>HR needs changes:</b> {bgv.returnNote}</p></div>
      )}
      <div className="gf-card">
        <p className="apply-intro">Before we issue your offer letter we verify your identity, education and previous employment. Upload clear PDF, JPG or PNG files (max 10 MB each). This link stays valid until {new Date(bgv.expiresAt?.toDate?.() || bgv.expiresAt).toLocaleDateString('en-IN')}.</p>
        <label className="apply-opt">
          <input type="checkbox" checked={Boolean(bgv.consentAt)} disabled={Boolean(busy)}
            onChange={run('consent', async (e) => {
              // Tick at once (a slow phone shows nothing otherwise and the candidate taps again), put it back if the save fails.
              const was = bgv.consentAt || null;
              const now = e.target.checked ? new Date().toISOString() : null;
              setBgv((b) => ({ ...b, consentAt: now }));
              try { await save({ consentAt: now }); } catch (err) { setBgv((b) => ({ ...b, consentAt: was })); throw err; }
            })} />
          I agree that Ambrits Training Hub may verify these documents and contact my previous employers.
        </label>
        <label className="apply-opt">
          <input type="checkbox" checked={Boolean(bgv.isFresher)} onChange={(e) => setBgv({ ...bgv, isFresher: e.target.checked })} />
          I am a fresher (no previous job)
        </label>
      </div>

      {!bgv.isFresher && (
        <div className="gf-card">
          <h2>Previous employers</h2>
          {employers.map((e, i) => (
            <div key={e.id} className="apply-field" data-testid="bgv-employer">
              <input placeholder="Company name" value={e.company || ''} onChange={(ev) => setEmp(i, { company: ev.target.value })} />
              <input placeholder="Your designation" value={e.designation || ''} onChange={(ev) => setEmp(i, { designation: ev.target.value })} />
              <label>From <input type="month" value={e.from || ''} onChange={(ev) => setEmp(i, { from: ev.target.value })} /></label>
              {!e.current && <label>To <input type="month" value={e.to || ''} onChange={(ev) => setEmp(i, { to: ev.target.value })} /></label>}
              <label className="apply-opt"><input type="checkbox" checked={Boolean(e.current)} onChange={(ev) => setEmp(i, { current: ev.target.checked, to: '' })} /> I still work here</label>
              <input placeholder="HR / manager name" value={e.hrName || ''} onChange={(ev) => setEmp(i, { hrName: ev.target.value })} />
              <input placeholder="HR / manager email or phone" value={e.hrContact || ''} onChange={(ev) => setEmp(i, { hrContact: ev.target.value })} />
              <button type="button" className="gf-btn-text" onClick={() => setBgv({ ...bgv, employers: employers.filter((_, j) => j !== i) })}>Remove</button>
            </div>
          ))}
          <div className="apply-nav">
            <button type="button" className="gf-btn-text" onClick={() => setBgv({ ...bgv, employers: [...employers, { id: rid() }] })}>+ Add employer</button>
            <button type="button" className="gf-btn" disabled={Boolean(busy)} onClick={saveDetails}>{busy === 'details' ? 'Saving…' : 'Save details'}</button>
          </div>
        </div>
      )}

      <div className="gf-card">
        <h2>Documents</h2>
        {slots.map((s) => (
          <div key={s.key} className="apply-field" data-testid={`bgv-slot-${s.key}`}>
            <label className="apply-field-label">{s.label} <span className="gf-chip">{BADGE[s.status]}</span></label>
            {s.files.map((f) => (
              <p key={f.id} className="apply-intro">
                {f.name} {f.status === 'rejected' && <span className="apply-error">: rejected, {f.note}</span>}
                {f.status !== 'verified' && <button type="button" className="gf-btn-text" disabled={Boolean(busy)} onClick={() => removeFile(f.id)}>Remove</button>}
              </p>
            ))}
            {s.status !== 'verified' && (
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={Boolean(busy)} onChange={(e) => { upload(s.key, e.target.files?.[0]); e.target.value = ''; }} />
            )}
          </div>
        ))}
        {!bgv.isFresher && !employers.length && <p className="apply-intro">Add and save your previous employers to see the employment documents and payslips needed.</p>}
      </div>

      <div className="gf-card">
        {blockers.length > 0 && <div className="gf-list"><strong>Still needed</strong><ul>{blockers.map((b) => <li key={b}>{b}</li>)}</ul></div>}
        {error && <p className="gf-error apply-error" role="alert">{error}</p>}
        {busy === 'upload' && <p className="apply-intro">Uploading…</p>}
        <div className="apply-nav">
          <button type="button" className="gf-btn" disabled={Boolean(busy) || blockers.length > 0} onClick={submit} data-testid="bgv-submit">
            {busy === 'submit' ? 'Submitting…' : 'Submit for verification'}
          </button>
        </div>
      </div>
    </main>
  );
}
