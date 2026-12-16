import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable } from 'firebase/storage';
import { firestore, storage } from '../../../../config/firebase';
import { EDITABLE, slotStatuses, submitBlockers, sniffType } from './bgvRules';
import './ApplyPage.css';
import './Bgv.css';

// Public page behind the secret BGV link (/bgv/:token). No login: the token is the case id, and the
// rules let a signed-out visitor read that one case and change only their own keys while it's open.
const MAX = 10 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const rid = () => Math.random().toString(36).slice(2, 10);
const MARK = { missing: 'miss', pending: 'add', verified: 'ok', rejected: 'bad' };
const WORDS = { missing: 'Needed', pending: 'Added, waiting for HR', verified: 'Verified by HR', rejected: 'Rejected' };
const PATHS = { check: 'm4 12.5 5 5L20 6.5', cross: 'M6 6l12 12M18 6 6 18', up: 'M12 19V6M6 11l6-6 6 6' };
const Svg = ({ d, size = 16, sw = 3 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const Tick = ({ on, disabled, onChange, children }) => (
  <label className={`bgv-tile${on ? ' on' : ''}`}>
    <input type="checkbox" checked={on} disabled={disabled} onChange={onChange} />
    <span className="bgv-box">{on && <Svg d={PATHS.check} size={14} sw={3.4} />}</span>
    <span>{children}</span>
  </label>
);

export default function BgvUploadPage() {
  const { token: link } = useParams();
  const [token, setToken] = useState(link); // the case id: the link part, plus this candidate's emailed code
  const [code, setCode] = useState('');
  const [ask, setAsk] = useState(false); // true once the link alone did not open a case, so the code is needed
  const [bgv, setBgv] = useState(undefined);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [up, setUp] = useState(null); // { key, pct } while a file is going up
  const [over, setOver] = useState(''); // slot key a file is being dragged over

  // Only the exact id (link + code) can be read. A case made before codes existed is just the link, so try that first.
  const open = (id) => getDoc(doc(firestore, 'hrms_bgv', id))
    .then((s) => { if (!s.exists()) return false; setToken(id); setBgv(s.data()); return true; }).catch(() => false);
  useEffect(() => { open(link).then((ok) => { if (!ok) setAsk(true); }); }, [link]); // eslint-disable-line react-hooks/exhaustive-deps
  const enterCode = async (e) => {
    e.preventDefault();
    setError('');
    if (!(await open(link + code.replace(/\s/g, '').toUpperCase()))) setError('That code is not right, or the link has expired. Check the email HR sent you.');
  };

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
        {bgv && <p className="gf-sub">Hello, {bgv.name}</p>}
        {bgv?.position && <div className="gf-chips"><span className="gf-chip">{bgv.position}</span></div>}
      </div></header>
      {children}
    </div><p className="gf-foot">Powered by Ambrits HRMS</p></div>
  );
  const notice = (text) => shell(<div className="gf-card gf-notice"><p className="apply-center">{text}</p></div>);

  if (ask && !bgv) {
    return shell(
      <div className="gf-card gf-notice">
        <form onSubmit={enterCode} className="bgv-f" data-testid="bgv-code-form">
          <label>Enter your access code
            <input value={code} onChange={(ev) => setCode(ev.target.value)} placeholder="8-character code from your email" autoComplete="off" autoCapitalize="characters" maxLength={12} aria-label="Access code" />
          </label>
          {error && <p role="alert" style={{ color: '#B3261E' }}>{error}</p>}
          <button type="submit" className="bgv-btn" disabled={code.trim().length < 8}>Open my checklist</button>
        </form>
      </div>,
    );
  }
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
  const added = slots.filter((s) => s.status === 'pending' || s.status === 'verified').length;
  const rejected = slots.filter((s) => s.status === 'rejected').length;
  const expires = new Date(bgv.expiresAt?.toDate?.() || bgv.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  const upload = run('upload', async (slot, file) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) throw new Error('Upload a PDF, JPG or PNG file.');
    if (file.size > MAX) throw new Error('The file is larger than 10 MB.');
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (sniffType(head) !== file.type) throw new Error("This file doesn't look like a real PDF, JPG or PNG. Pick the correct file.");
    const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
    const path = `bgv_uploads/${token}/${slot.replace(/[^\w-]/g, '_')}-${Date.now().toString(36)}.${ext}`;
    setUp({ key: slot, pct: 0 });
    try {
      await new Promise((resolve, reject) => {
        const task = uploadBytesResumable(ref(storage, path), file, { contentType: file.type });
        task.on('state_changed', (s) => setUp({ key: slot, pct: Math.round((s.bytesTransferred / s.totalBytes) * 100) }), reject, resolve);
      });
      await save({ files: { ...bgv.files, [rid()]: { slot, path, name: file.name.slice(0, 120), size: file.size, type: file.type, uploadedAt: new Date().toISOString() } } });
    } finally { setUp(null); }
  });
  const removeFile = run('remove', async (id) => {
    const { [id]: _gone, ...rest } = bgv.files;
    await save({ files: rest });
  });
  const saveDetails = run('details', () => save({ isFresher: bgv.isFresher, employers }));
  const submit = run('submit', () => save({ isFresher: bgv.isFresher, employers, status: 'submitted', submittedAt: serverTimestamp() }));

  // One upload control, used three ways: the button picks a file, the box beside it takes a dropped file.
  const picker = (s, label, cls = '') => (
    <label className={`bgv-btn ${cls}`}>
      <Svg d={PATHS.up} size={16} sw={2.4} />{label}
      <input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={Boolean(busy)} aria-label={`${label}: ${s.label}`}
        onChange={(e) => { upload(s.key, e.target.files?.[0]); e.target.value = ''; }} />
    </label>
  );
  const dropBox = (s, title, label) => (
    <div className={`bgv-drop${over === s.key ? ' over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(s.key); }} onDragLeave={() => setOver('')}
      onDrop={(e) => { e.preventDefault(); setOver(''); if (!busy) upload(s.key, e.dataTransfer.files?.[0]); }}>
      <div className="t"><b>{title}</b><br />PDF, JPG or PNG, up to 10 MB</div>
      {picker(s, label)}
    </div>
  );
  const slotRow = (s) => {
    const going = up?.key === s.key;
    const kind = going ? 'up' : MARK[s.status];
    return (
      <div key={s.key} className="bgv-slot" data-testid={`bgv-slot-${s.key}`}>
        <span className={`bgv-mark ${kind}`}>{kind === 'ok' || kind === 'add' ? <Svg d={PATHS.check} /> : kind === 'bad' ? <Svg d={PATHS.cross} sw={2.6} /> : kind === 'up' ? <Svg d={PATHS.up} sw={2.6} /> : null}</span>
        <div className="bgv-grow">
          <div><span className="bgv-lbl">{s.label}</span><span className={`bgv-st ${kind}`}>{going ? `Uploading ${up.pct}%` : WORDS[s.status]}</span></div>
          {s.files.map((f, i) => (
            <React.Fragment key={f.id}>
              <div className="bgv-file"><span>{f.name}</span>
                {f.status !== 'verified' && <button type="button" className="bgv-link red" disabled={Boolean(busy)} onClick={() => removeFile(f.id)}>Remove</button>}
                {s.status === 'pending' && !going && i === s.files.length - 1 && picker(s, 'Replace', 'o sm')}
              </div>
              {f.status === 'rejected' && <div className="bgv-note"><b>HR says:</b> {f.note}</div>}
            </React.Fragment>
          ))}
          {going && <div className="bgv-meter" role="progressbar" aria-valuenow={up.pct} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${up.pct}%` }} /></div>}
          {s.status === 'missing' && !going && dropBox(s, 'Drop the file here', 'Choose file')}
          {s.status === 'rejected' && !going && dropBox(s, 'Upload the corrected file', 'Upload again')}
        </div>
      </div>
    );
  };

  return shell(
    <main className="gf-main">
      <p className="bgv-lead">We check your identity, education and past jobs before we send your offer letter. Add clear PDF, JPG or PNG files, up to 10 MB each. This link works until {expires}.</p>
      {bgv.status === 'returned' && bgv.returnNote && (
        <div className="bgv-alert" role="alert">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#B3261E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4M12 17.5v.01" /></svg>
          <div><b>HR needs changes:</b> {bgv.returnNote}</div>
        </div>
      )}

      <section className="bgv-sec">
        <h2>Your details</h2>
        <Tick on={Boolean(bgv.consentAt)} disabled={Boolean(busy)}
          onChange={run('consent', async (e) => {
            // Tick at once (a slow phone shows nothing otherwise and the candidate taps again), put it back if the save fails.
            const was = bgv.consentAt || null;
            const now = e.target.checked ? new Date().toISOString() : null;
            setBgv((b) => ({ ...b, consentAt: now }));
            try { await save({ consentAt: now }); } catch (err) { setBgv((b) => ({ ...b, consentAt: was })); throw err; }
          })}>
          I agree that Ambrits Training Hub may check these documents and contact my previous employers.
        </Tick>
        <Tick on={Boolean(bgv.isFresher)} onChange={(e) => setBgv({ ...bgv, isFresher: e.target.checked })}>I am a fresher (no previous job)</Tick>
      </section>

      {!bgv.isFresher && (
        <section className="bgv-sec">
          <h2>Previous employers</h2>
          <p className="bgv-sub">Add every job you want us to check. We use the dates to work out which payslips you need.</p>
          {employers.map((e, i) => (
            <div key={e.id} className="bgv-emp" data-testid="bgv-employer">
              <div className="bgv-grid">
                <div className="bgv-f"><label>Company<input placeholder="Company name" value={e.company || ''} onChange={(ev) => setEmp(i, { company: ev.target.value })} /></label></div>
                <div className="bgv-f"><label>Your designation<input placeholder="Your designation" value={e.designation || ''} onChange={(ev) => setEmp(i, { designation: ev.target.value })} /></label></div>
                <div className="bgv-f"><label>Started<input type="month" value={e.from || ''} onChange={(ev) => setEmp(i, { from: ev.target.value })} /></label></div>
                {!e.current && <div className="bgv-f"><label>Ended<input type="month" value={e.to || ''} onChange={(ev) => setEmp(i, { to: ev.target.value })} /></label></div>}
                <div className="bgv-f"><label>HR or manager name<input placeholder="HR / manager name" value={e.hrName || ''} onChange={(ev) => setEmp(i, { hrName: ev.target.value })} /></label></div>
                <div className="bgv-f"><label>Their email or phone<input placeholder="HR / manager email or phone" value={e.hrContact || ''} onChange={(ev) => setEmp(i, { hrContact: ev.target.value })} /></label></div>
              </div>
              <div className="bgv-emp-foot">
                <Tick on={Boolean(e.current)} onChange={(ev) => setEmp(i, { current: ev.target.checked, to: '' })}>I still work here</Tick>
                <span className="bgv-grow" />
                <button type="button" className="bgv-link red" onClick={() => setBgv({ ...bgv, employers: employers.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            </div>
          ))}
          <div className="bgv-actions">
            <button type="button" className="bgv-link" onClick={() => setBgv({ ...bgv, employers: [...employers, { id: rid() }] })}>+ Add employer</button>
            <span className="bgv-grow" />
            <button type="button" className="bgv-btn o" disabled={Boolean(busy)} onClick={saveDetails}>{busy === 'details' ? 'Saving…' : 'Save details'}</button>
          </div>
        </section>
      )}

      <section className="bgv-sec">
        <h2>Documents</h2>
        <p className="bgv-sub">{added} of {slots.length} added. Each file stays private to HR.{slots.some((s) => s.key.startsWith('payslip:')) && " If you are missing a payslip, a bank statement that shows that month's salary also works."}</p>
        <div className="bgv-rows">
          {slots.map(slotRow)}
          {!bgv.isFresher && !employers.length && <p className="bgv-sub">Add and save your previous employers to see the employment documents and payslips needed.</p>}
        </div>
      </section>

      <div className="bgv-foot">
        <div className="bgv-sum">
          <b>{added} of {slots.length} added{rejected ? `. ${rejected} need${rejected === 1 ? 's' : ''} a new upload.` : ''}</b>
          <div className="bgv-bar" aria-hidden="true"><i style={{ width: `${slots.length ? Math.round((added / slots.length) * 100) : 0}%` }} /></div>
          {error ? <p className="bgv-err" role="alert" style={{ margin: '8px 0 0' }}>{error}</p>
            : blockers.length > 0 && <p className="bgv-why" style={{ marginTop: 8 }}>{blockers[0].replace(/\.$/, '')}{blockers.length > 1 ? ` (and ${blockers.length - 1} more)` : ''}</p>}
        </div>
        <button type="button" className="bgv-btn" disabled={Boolean(busy) || blockers.length > 0} onClick={submit} data-testid="bgv-submit">
          {busy === 'submit' ? 'Submitting…' : 'Submit for verification'}
        </button>
      </div>
    </main>
  );
}
