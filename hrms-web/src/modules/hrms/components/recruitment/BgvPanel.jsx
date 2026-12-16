import React, { useEffect, useState } from 'react';
import { collection, doc, addDoc, query, orderBy, onSnapshot, updateDoc, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';
import { ref, getBlob } from 'firebase/storage';
import { firestore, storage, auth } from '../../../../config/firebase';
import { useAuth } from '../../../../context/AuthContext';
import { callHrMail } from '../../services/hrMailClient';
import { toast } from '../../../../components/Toast';
import { publicOrigin } from './applyChecks';
import { LINK_DAYS, slotStatuses, passBlockers, newCaseId, splitCaseId, OVERRIDE_REASON_MIN } from './bgvRules';
import './Bgv.css';

// HR side of pre-offer background verification, shown in the candidate popup.
// Request -> candidate uploads through the secret link -> HR verifies/rejects each file -> Send back or Pass/Fail.
const linkOf = (token) => `${publicOrigin()}/bgv/${splitCaseId(token).link}`;
// Each candidate has their own access code (the tail of the case id); it goes in the same email as the link. Older cases have none.
const codeLine = (token) => (splitCaseId(token).code ? `\nYour access code: ${splitCaseId(token).code}\n(Enter it on the page when asked. It is only for you.)\n` : '');
const expiry = () => Timestamp.fromDate(new Date(Date.now() + LINK_DAYS * 864e5));
const by = () => auth.currentUser?.email || 'HR';
const LABEL = { requested: 'Documents requested', returned: 'Sent back to candidate', submitted: 'Ready for your review', passed: 'Passed', failed: 'Failed' };
const Svg = ({ d, size = 14, sw = 3 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const CHECK = 'm4 12.5 5 5L20 6.5'; const CROSS = 'M6 6l12 12M18 6 6 18'; const DOT = 'M12 12h.01';

export default function BgvPanel({ candidate: c }) {
  const { isAdmin } = useAuth();
  const [bgv, setBgv] = useState(null);
  const [log, setLog] = useState([]);
  const [showLog, setShowLog] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const [notes, setNotes] = useState({}); // file id -> reject reason being typed
  const [rejecting, setRejecting] = useState(null); // file id whose reject reason box is open
  const [returnNote, setReturnNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState(undefined); // the secret link id, kept off the candidate card (hrms_bgv_index)

  useEffect(() => onSnapshot(doc(firestore, 'hrms_bgv_index', c.id), (s) => setToken(s.exists() ? s.data().token : null), () => setToken(null)), [c.id]);
  useEffect(() => {
    if (!token) { setBgv(null); return undefined; }
    return onSnapshot(doc(firestore, 'hrms_bgv', token), (s) => setBgv(s.exists() ? s.data() : null), () => setBgv(null));
  }, [token]);
  // Audit trail: every HR action on this case, recruitment-only (never the public candidate link). hrms_bgv/{token}/audit.
  useEffect(() => {
    if (!token) { setLog([]); return undefined; }
    return onSnapshot(query(collection(firestore, 'hrms_bgv', token, 'audit'), orderBy('at', 'desc')), (s) => setLog(s.docs.map((d) => d.data())), () => setLog([]));
  }, [token]);

  const act = (fn) => async (...a) => {
    setBusy(true);
    try { await fn(...a); } catch (e) { toast.error('BGV', e?.message || 'Could not save. Try again.'); } finally { setBusy(false); }
  };
  const mail = async (subject, body) => {
    if (!c.email) { toast.info('No email on file', 'Copy the link and send it to the candidate on WhatsApp.'); return; }
    try { await callHrMail({ kind: 'candidate_email', payload: { to: c.email, subject, body } }); toast.success('Email sent', c.email); }
    catch (e) { toast.error('Email failed', `${e?.message || 'Could not send'}. Copy the link and send it yourself.`); }
  };
  const setCase = (patch) => updateDoc(doc(firestore, 'hrms_bgv', token), patch);
  // One batch: the case and the card's status label can never disagree (the Offer gate reads the card, the rules read the case).
  const setCaseAndCard = (patch, bgvStatus) => { const b = writeBatch(firestore); b.update(doc(firestore, 'hrms_bgv', token), patch); b.update(doc(firestore, 'hrms_candidates', c.id), { bgvStatus }); return b.commit(); };
  const logEvent = (tok, action, note = '') => addDoc(collection(firestore, 'hrms_bgv', tok, 'audit'), { action, note, by: by(), at: serverTimestamp() });

  const request = act(async () => {
    const r = doc(firestore, 'hrms_bgv', newCaseId(doc(collection(firestore, 'hrms_bgv')).id));
    const b = writeBatch(firestore);
    b.set(r, {
      candidateId: c.id, name: c.name || '', position: c.position || '',
      status: 'requested', isFresher: false, employers: [], files: {}, review: {},
      expiresAt: expiry(), createdAt: serverTimestamp(), createdBy: by(),
    });
    b.set(doc(firestore, 'hrms_bgv_index', c.id), { token: r.id });
    b.update(doc(firestore, 'hrms_candidates', c.id), { bgvStatus: 'requested' });
    b.set(doc(collection(firestore, 'hrms_bgv', r.id, 'audit')), { action: 'requested', note: '', by: by(), at: serverTimestamp() }); // same batch: the trail can't lose its first entry
    await b.commit();
    await mail('Documents needed for your offer - Ambrits Training Hub',
      `Dear ${c.name},\n\nCongratulations on being selected. Before we issue your offer letter, please upload your verification documents here:\n${linkOf(r.id)}\n${codeLine(r.id)}\nYou will need: Aadhaar, PAN, highest degree, and for each previous employer the offer/appointment letter, the experience/relieving letter, and your last ${6} months' payslips (a bank statement showing the salary credit is fine for a missing month).\n\nThe link is valid for ${LINK_DAYS} days.\n\nRegards,\nHR, Ambrits Training Hub`);
  });

  const view = act(async (path) => {
    const url = URL.createObjectURL(await getBlob(ref(storage, path)));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  const review = act(async (id, status) => {
    const note = (notes[id] || '').trim();
    if (status === 'rejected' && !note) throw new Error("Write what's wrong so the candidate can fix it.");
    await setCase({ [`review.${id}`]: { status, path: bgv.files[id].path, slot: bgv.files[id].slot, note: status === 'rejected' ? note : '', by: by(), at: new Date().toISOString() } });
    await logEvent(token, status, `${bgv.files[id].slot}${note ? `: ${note}` : ''}`);
    setNotes({ ...notes, [id]: '' });
    setRejecting(null);
  });
  // First click opens the reason box, the second saves the rejection.
  const reject = (id) => (rejecting === id ? review(id, 'rejected') : setRejecting(id));
  const sendBack = act(async () => {
    const note = returnNote.trim();
    if (note.length < 3) throw new Error('Write a short note for the candidate.');
    const rejected = slotStatuses(bgv).filter((s) => s.status === 'rejected')
      .map((s) => `- ${s.label}: ${s.files.filter((f) => f.status === 'rejected').map((f) => f.note).join('; ')}`);
    await setCaseAndCard({ status: 'returned', returnNote: note, expiresAt: expiry() }, 'returned');
    await logEvent(token, 'returned', note);
    setReturnNote('');
    await mail('Please update your verification documents - Ambrits Training Hub',
      `Dear ${c.name},\n\nHR has reviewed your documents and needs a few changes.\n\nHR's note: ${note}\n${rejected.length ? `\nTo upload again:\n${rejected.join('\n')}\n` : ''}\nUse the same link (valid ${LINK_DAYS} more days):\n${linkOf(token)}\n${codeLine(token)}\nRegards,\nHR, Ambrits Training Hub`);
  });
  const decide = act(async (result) => {
    const reason = result === 'failed' ? (returnNote.trim() || '') : '';
    if (result === 'failed' && reason.length < 3) throw new Error('Write the reason for failing in the note box.');
    if (result === 'passed' && passBlockers(bgv).length) throw new Error(passBlockers(bgv).join(' '));
    await setCaseAndCard({ status: result, decidedAt: serverTimestamp(), decidedBy: by(), ...(reason && { failReason: reason }) }, result);
    await logEvent(token, result, reason);
    setReturnNote('');
    toast.success(result === 'passed' ? 'BGV passed' : 'BGV failed', result === 'passed' ? 'The offer letter is now unlocked.' : reason);
  });
  // Admin-only: pass despite open blockers, with a written reason. UI gate, not a rules one — recruitment HR can
  // already write any field on this case; this just names the action so it shows up distinctly in the log.
  const override = act(async () => {
    const reason = returnNote.trim();
    if (reason.length < OVERRIDE_REASON_MIN) throw new Error(`Write at least ${OVERRIDE_REASON_MIN} characters explaining the override.`);
    await setCaseAndCard({ status: 'passed', decidedAt: serverTimestamp(), decidedBy: by(), overrideReason: reason }, 'passed');
    await logEvent(token, 'overridden', reason);
    setReturnNote('');
    setOverriding(false);
    toast.success('BGV overridden and passed', 'The offer letter is now unlocked.');
  });
  const resendLink = act(async () => {
    await setCase({ expiresAt: expiry() });
    await logEvent(token, 'resent');
    await mail('Your document upload link - Ambrits Training Hub', `Dear ${c.name},\n\nHere is your link to upload your verification documents (valid ${LINK_DAYS} days):\n${linkOf(token)}\n${codeLine(token)}\nRegards,\nHR, Ambrits Training Hub`);
  });
  const copy = () => navigator.clipboard?.writeText(`${linkOf(token)}${codeLine(token)}`).then(() => toast.success('Link and code copied', 'Send both to the candidate.'));

  if (token === undefined) return <p className="hrms-cell-muted" data-testid="bgv-panel">Loading background verification…</p>;
  if (!token) {
    return (
      <div className="bgv-panel bgv-ask" data-testid="bgv-panel">
        <div className="bgv-title"><h3>Background verification</h3></div>
        <p className="bgv-facts" style={{ padding: '8px 0 12px' }}>Needed before the offer letter. The candidate gets a link to upload ID, degree, previous offer and relieving letters, and 6 months of payslips.</p>
        <button type="button" className="bgv-hb ok big" disabled={busy} onClick={request}>Request BGV documents</button>
      </div>
    );
  }
  if (!bgv) return <p className="hrms-cell-muted" data-testid="bgv-panel">Loading background verification…</p>;

  const slots = slotStatuses(bgv);
  const blockers = passBlockers(bgv);
  const open = ['requested', 'returned', 'submitted'].includes(bgv.status);
  const reviewing = bgv.status === 'submitted';
  const n = (k) => slots.filter((s) => s.status === k).length;
  const counts = { ok: n('verified'), rev: n('pending'), bad: n('rejected'), none: n('missing') };
  const employers = bgv.employers || [];
  return (
    <div className="bgv-panel" data-testid="bgv-panel">
      <div className="bgv-head">
        <div className="bgv-title">
          <h3>Background verification</h3>
          <span className={`bgv-pill ${bgv.status}`}>{LABEL[bgv.status] || bgv.status}</span>
          <span className="bgv-grow" />
          {open && splitCaseId(token).code && <span className="bgv-facts" data-testid="bgv-code">Code: <b>{splitCaseId(token).code}</b></span>}
          {open && <button type="button" className="bgv-link" onClick={copy}>Copy link</button>}
          {open && bgv.status !== 'submitted' && <button type="button" className="bgv-link" disabled={busy} onClick={resendLink}>Resend link</button>}
        </div>
        <div className="bgv-seg" role="img" aria-label={`${counts.ok} verified, ${counts.rev} to review, ${counts.bad} rejected, ${counts.none} missing`}>
          {counts.ok > 0 && <i style={{ flex: counts.ok, background: '#0D4D28' }} />}
          {counts.rev > 0 && <i style={{ flex: counts.rev, background: '#B6D63A' }} />}
          {counts.bad > 0 && <i style={{ flex: counts.bad, background: '#D9534F' }} />}
          {counts.none > 0 && <i style={{ flex: counts.none, background: '#DCE5DB' }} />}
        </div>
        <div className="bgv-legend">
          <span><i className="bgv-dot" style={{ background: '#0D4D28' }} />{counts.ok} verified</span>
          <span><i className="bgv-dot" style={{ background: '#B6D63A' }} />{counts.rev} to review</span>
          <span><i className="bgv-dot" style={{ background: '#D9534F' }} />{counts.bad} rejected</span>
          <span><i className="bgv-dot" style={{ background: '#DCE5DB' }} />{counts.none} not uploaded</span>
        </div>
      </div>
      {bgv.failReason && <p className="bgv-facts">Reason: {bgv.failReason}</p>}
      <p className="bgv-facts">{bgv.isFresher ? 'Fresher with no previous job.' : `${employers.length} previous employer${employers.length === 1 ? '' : 's'}.`} Consent {bgv.consentAt ? 'given' : 'not given yet'}.</p>
      {employers.length > 0 && (
        <div className="bgv-people">
          {employers.map((e) => <div key={e.id}><b>{e.company}</b>, {e.designation || 'no designation'}, {e.from} to {e.current ? 'now' : e.to}. HR contact: {e.hrName || 'none given'} {e.hrContact || ''}</div>)}
        </div>
      )}
      <div>
        {slots.map((s) => {
          const kind = s.status === 'verified' ? 'ok' : s.status === 'rejected' ? 'bad' : s.status === 'pending' ? 'rev' : 'none';
          const words = { verified: 'Verified', rejected: 'Rejected', missing: 'Not uploaded', pending: reviewing ? 'Waiting for your review' : 'Added' }[s.status];
          const openFile = s.files.find((f) => f.id === rejecting);
          return (
            <div key={s.key} className={`bgv-hrow${s.status === 'pending' && reviewing ? ' rev' : ''}`} data-testid={`bgv-row-${s.key}`}>
              <span className={`bgv-hmark ${kind}`}>{kind === 'ok' ? <Svg d={CHECK} /> : kind === 'bad' ? <Svg d={CROSS} /> : kind === 'rev' ? <Svg d={DOT} size={14} sw={7} /> : null}</span>
              <div className="bgv-hmain"><b>{s.label}</b><small>{words}</small></div>
              {s.files.map((f) => (
                <React.Fragment key={f.id}>
                  <button type="button" className="bgv-fchip" title="Open file" onClick={() => view(f.path)}>{f.name}</button>
                  {reviewing && f.status !== 'verified' && <button type="button" className="bgv-hb ok" disabled={busy} onClick={() => review(f.id, 'verified')}>{f.status === 'rejected' ? 'Verify instead' : 'Verify'}</button>}
                  {reviewing && f.status !== 'rejected' && rejecting !== f.id && <button type="button" className="bgv-hb no" disabled={busy} onClick={() => reject(f.id)}>Reject</button>}
                </React.Fragment>
              ))}
              {openFile && (
                <div className="bgv-reveal">
                  <input placeholder="Reason to reject" aria-label="Reason to reject" autoFocus value={notes[openFile.id] || ''} onChange={(e) => setNotes({ ...notes, [openFile.id]: e.target.value })} />
                  <button type="button" className="bgv-hb no solid" disabled={busy} onClick={() => reject(openFile.id)}>Reject</button>
                  <button type="button" className="bgv-hb gh" onClick={() => setRejecting(null)}>Cancel</button>
                </div>
              )}
              {s.files.filter((f) => f.status === 'rejected' && f.note).map((f) => <div key={`n-${f.id}`} className="bgv-seen">The candidate sees: {f.note}</div>)}
            </div>
          );
        })}
      </div>
      {reviewing && (
        <div className="bgv-dock">
          <textarea rows={2} placeholder="Note for the candidate (Send back) or the reason (Fail)" value={returnNote} onChange={(e) => setReturnNote(e.target.value)} />
          <div className="bgv-dock-row">
            <span className="why">{blockers.length > 0 ? `To pass: ${blockers.join(' ')}` : 'Everything is verified. You can pass this check.'}</span>
            <button type="button" className="bgv-hb sec big" disabled={busy} onClick={sendBack}>Send back</button>
            <button type="button" className="bgv-hb no big" disabled={busy} onClick={() => decide('failed')}>Fail</button>
            <button type="button" className="bgv-hb ok big" disabled={busy || blockers.length > 0} onClick={() => decide('passed')} data-testid="bgv-pass">Pass BGV</button>
          </div>
        </div>
      )}
      {isAdmin && open && blockers.length > 0 && (
        <div className="bgv-dock" data-testid="bgv-override">
          {!overriding
            ? <button type="button" className="bgv-link" onClick={() => setOverriding(true)}>Admin: override and pass anyway</button>
            : (
              <>
                <textarea rows={2} placeholder={`Why you're overriding (at least ${OVERRIDE_REASON_MIN} characters)`} value={returnNote} onChange={(e) => setReturnNote(e.target.value)} />
                <div className="bgv-dock-row">
                  <button type="button" className="bgv-hb no big" disabled={busy || returnNote.trim().length < OVERRIDE_REASON_MIN} onClick={override}>Confirm override &amp; pass</button>
                  <button type="button" className="bgv-hb gh" onClick={() => setOverriding(false)}>Cancel</button>
                </div>
              </>
            )}
        </div>
      )}
      <div className="bgv-facts" style={{ marginTop: 10 }}>
        <button type="button" className="bgv-link" onClick={() => setShowLog(!showLog)} data-testid="bgv-log-toggle">{showLog ? 'Hide activity log' : 'Show activity log'}</button>
        {showLog && (
          <ul className="bgv-people" data-testid="bgv-log">
            {log.length === 0 && <li>No activity yet.</li>}
            {log.map((e, i) => <li key={i}>{(e.at?.toDate?.() || new Date()).toLocaleString('en-IN')} — {e.by}: {e.action}{e.note ? ` (${e.note})` : ''}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}
