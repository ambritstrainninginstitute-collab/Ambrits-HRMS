import React, { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, updateDoc, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';
import { ref, getBlob } from 'firebase/storage';
import { firestore, storage, auth } from '../../../../config/firebase';
import { callHrMail } from '../../services/hrMailClient';
import { toast } from '../../../../components/Toast';
import { publicOrigin } from './applyChecks';
import { LINK_DAYS, slotStatuses, passBlockers } from './bgvRules';

// HR side of pre-offer background verification, shown in the candidate popup.
// Request -> candidate uploads through the secret link -> HR verifies/rejects each file -> Send back or Pass/Fail.
const linkOf = (token) => `${publicOrigin()}/bgv/${token}`;
const expiry = () => Timestamp.fromDate(new Date(Date.now() + LINK_DAYS * 864e5));
const by = () => auth.currentUser?.email || 'HR';
const LABEL = { requested: 'Documents requested', returned: 'Sent back to candidate', submitted: 'Submitted: review now', passed: 'Passed', failed: 'Failed' };

export default function BgvPanel({ candidate: c }) {
  const [bgv, setBgv] = useState(null);
  const [notes, setNotes] = useState({}); // file id -> reject reason being typed
  const [returnNote, setReturnNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState(undefined); // the secret link id, kept off the candidate card (hrms_bgv_index)

  useEffect(() => onSnapshot(doc(firestore, 'hrms_bgv_index', c.id), (s) => setToken(s.exists() ? s.data().token : null), () => setToken(null)), [c.id]);
  useEffect(() => {
    if (!token) { setBgv(null); return undefined; }
    return onSnapshot(doc(firestore, 'hrms_bgv', token), (s) => setBgv(s.exists() ? s.data() : null), () => setBgv(null));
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

  const request = act(async () => {
    const r = doc(collection(firestore, 'hrms_bgv'));
    const b = writeBatch(firestore);
    b.set(r, {
      candidateId: c.id, name: c.name || '', position: c.position || '',
      status: 'requested', isFresher: false, employers: [], files: {}, review: {},
      expiresAt: expiry(), createdAt: serverTimestamp(), createdBy: by(),
    });
    b.set(doc(firestore, 'hrms_bgv_index', c.id), { token: r.id });
    b.update(doc(firestore, 'hrms_candidates', c.id), { bgvStatus: 'requested' });
    await b.commit();
    await mail('Documents needed for your offer - Ambrits Training Hub',
      `Dear ${c.name},\n\nCongratulations on being selected. Before we issue your offer letter, please upload your verification documents here:\n${linkOf(r.id)}\n\nYou will need: Aadhaar, PAN, highest degree, and for each previous employer the offer/appointment letter, the experience/relieving letter, and your last ${6} months' payslips (a bank statement showing the salary credit is fine for a missing month).\n\nThe link is valid for ${LINK_DAYS} days.\n\nRegards,\nHR, Ambrits Training Hub`);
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
    setNotes({ ...notes, [id]: '' });
  });
  const sendBack = act(async () => {
    const note = returnNote.trim();
    if (note.length < 3) throw new Error('Write a short note for the candidate.');
    const rejected = slotStatuses(bgv).filter((s) => s.status === 'rejected')
      .map((s) => `- ${s.label}: ${s.files.filter((f) => f.status === 'rejected').map((f) => f.note).join('; ')}`);
    await setCaseAndCard({ status: 'returned', returnNote: note, expiresAt: expiry() }, 'returned');
    setReturnNote('');
    await mail('Please update your verification documents - Ambrits Training Hub',
      `Dear ${c.name},\n\nHR has reviewed your documents and needs a few changes.\n\nHR's note: ${note}\n${rejected.length ? `\nTo upload again:\n${rejected.join('\n')}\n` : ''}\nUse the same link (valid ${LINK_DAYS} more days):\n${linkOf(token)}\n\nRegards,\nHR, Ambrits Training Hub`);
  });
  const decide = act(async (result) => {
    const reason = result === 'failed' ? (returnNote.trim() || '') : '';
    if (result === 'failed' && reason.length < 3) throw new Error('Write the reason for failing in the note box.');
    if (result === 'passed' && passBlockers(bgv).length) throw new Error(passBlockers(bgv).join(' '));
    await setCaseAndCard({ status: result, decidedAt: serverTimestamp(), decidedBy: by(), ...(reason && { failReason: reason }) }, result);
    setReturnNote('');
    toast.success(result === 'passed' ? 'BGV passed' : 'BGV failed', result === 'passed' ? 'The offer letter is now unlocked.' : reason);
  });
  const resendLink = act(async () => {
    await setCase({ expiresAt: expiry() });
    await mail('Your document upload link - Ambrits Training Hub', `Dear ${c.name},\n\nHere is your link to upload your verification documents (valid ${LINK_DAYS} days):\n${linkOf(token)}\n\nRegards,\nHR, Ambrits Training Hub`);
  });
  const copy = () => navigator.clipboard?.writeText(linkOf(token)).then(() => toast.success('Link copied', 'Send it to the candidate.'));

  if (token === undefined) return <p className="hrms-cell-muted" data-testid="bgv-panel">Loading background verification…</p>;
  if (!token) {
    return (
      <div className="hrms-card" data-testid="bgv-panel" style={{ padding: 12, marginTop: 12 }}>
        <strong>Background verification</strong>
        <p className="hrms-cell-muted">Needed before the offer letter. The candidate gets a link to upload ID, degree, previous offer/relieving letters and 6 months' payslips.</p>
        <button type="button" className="hrms-btn-sm btn-pay" disabled={busy} onClick={request}>Request BGV documents</button>
      </div>
    );
  }
  if (!bgv) return <p className="hrms-cell-muted" data-testid="bgv-panel">Loading background verification…</p>;

  const slots = slotStatuses(bgv);
  const blockers = passBlockers(bgv);
  const open = ['requested', 'returned', 'submitted'].includes(bgv.status);
  return (
    <div className="hrms-card" data-testid="bgv-panel" style={{ padding: 12, marginTop: 12 }}>
      <div className="hrms-card-head-row">
        <strong>Background verification: {LABEL[bgv.status] || bgv.status}</strong>
        {open && <span className="hrms-job-actions">
          <button type="button" className="hrms-btn-sm btn-undo" onClick={copy}>Copy link</button>
          {bgv.status !== 'submitted' && <button type="button" className="hrms-btn-sm btn-undo" disabled={busy} onClick={resendLink}>Resend link</button>}
        </span>}
      </div>
      {bgv.failReason && <p className="hrms-cell-muted">Reason: {bgv.failReason}</p>}
      <p className="hrms-cell-muted">{bgv.isFresher ? 'Fresher (no previous job).' : `${(bgv.employers || []).length} previous employer(s).`} Consent {bgv.consentAt ? 'given' : 'not given yet'}.</p>
      {(bgv.employers || []).map((e) => (
        <p key={e.id} className="hrms-cell-muted">{e.company} · {e.designation || '—'} · {e.from} to {e.current ? 'now' : e.to} · HR: {e.hrName || '—'} {e.hrContact || ''}</p>
      ))}
      <table className="hrms-table" style={{ marginTop: 8 }}>
        <tbody>
          {slots.map((s) => (
            <tr key={s.key} data-testid={`bgv-row-${s.key}`}>
              <td>{s.label}<br /><span className="hrms-cell-muted">{s.status}</span></td>
              <td>
                {s.files.length === 0 && <span className="hrms-cell-muted">Not uploaded</span>}
                {s.files.map((f) => (
                  <div key={f.id} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                    <button type="button" className="hrms-btn-sm btn-print" onClick={() => view(f.path)}>{f.name}</button>
                    <span className={`hrms-badge ${f.status === 'verified' ? 'badge-paid' : 'badge-type-general'}`}>{f.status}</span>
                    {f.note && <span className="hrms-cell-muted">{f.note}</span>}
                    {bgv.status === 'submitted' && <>
                      {f.status !== 'verified' && <button type="button" className="hrms-btn-sm btn-pay" disabled={busy} onClick={() => review(f.id, 'verified')}>Verify</button>}
                      {f.status !== 'rejected' && <>
                        <input placeholder="Reason to reject" value={notes[f.id] || ''} onChange={(e) => setNotes({ ...notes, [f.id]: e.target.value })} style={{ width: 140 }} />
                        <button type="button" className="hrms-btn-sm btn-print" disabled={busy} onClick={() => review(f.id, 'rejected')}>Reject</button>
                      </>}
                    </>}
                  </div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {bgv.status === 'submitted' && (
        <div style={{ marginTop: 8 }}>
          <textarea rows={2} style={{ width: '100%' }} placeholder="Note to the candidate (for Send back) or reason (for Fail)" value={returnNote} onChange={(e) => setReturnNote(e.target.value)} />
          {blockers.length > 0 && <p className="hrms-cell-muted">To pass: {blockers.join(' ')}</p>}
          <div className="hrms-job-actions">
            <button type="button" className="hrms-btn-sm btn-undo" disabled={busy} onClick={sendBack}>Send back</button>
            <button type="button" className="hrms-btn-sm btn-print" disabled={busy} onClick={() => decide('failed')}>Fail</button>
            <button type="button" className="hrms-btn-sm btn-pay" disabled={busy || blockers.length > 0} onClick={() => decide('passed')} data-testid="bgv-pass">Pass BGV</button>
          </div>
        </div>
      )}
    </div>
  );
}
