import React, { useEffect, useState } from 'react';
import { collection, getDocs, updateDoc, doc, deleteField } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { toast } from '../../../../components/Toast';
import { getAimsStaffUsers } from '../../services/AimsAdapter';

const norm = (e) => String(e || '').toLowerCase().trim();

// Super admin only. Which HRMS login a trainer lands in when they click "HR Management" in AIMS (users/{uid}.aimsUid,
// read by functions-alerts/aimsSso.js). Only the owner can set it (firestore.rules). Same-email pairs are offered, never saved
// on their own: the owner confirms each one.
export default function AimsLoginLinks() {
  const [logins, setLogins] = useState([]);
  const [trainers, setTrainers] = useState([]);

  useEffect(() => {
    getDocs(collection(firestore, 'users'))
      .then((s) => setLogins(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((u) => u.role === 'employee').sort((a, b) => String(a.name).localeCompare(String(b.name)))))
      .catch((e) => toast.error('Could not load logins', e?.message || 'Try again.'));
    getAimsStaffUsers().then((t) => setTrainers(t.filter((x) => norm(x.role) === 'trainer')));
  }, []);

  const save = async (u, aimsUid) => {
    try {
      await updateDoc(doc(firestore, 'users', u.id), { aimsUid: aimsUid || deleteField() });
      setLogins((p) => p.map((x) => (x.id === u.id ? { ...x, aimsUid: aimsUid || undefined } : x)));
    } catch (e) { toast.error('Not saved', e?.message || 'Try again.'); }
  };

  const used = new Set(logins.map((u) => u.aimsUid).filter(Boolean));
  const suggest = (u) => !u.aimsUid && trainers.find((t) => norm(t.email) && norm(t.email) === norm(u.email) && !used.has(t.id));
  const suggested = logins.filter(suggest);
  const linkAllSuggested = async () => { for (const u of suggested) await save(u, suggest(u).id); toast.success('Linked', `${suggested.length} trainer(s) can now open HRMS from AIMS.`); };

  return (
    <div className="hrms-card hrms-access" data-testid="aims-links" style={{ marginTop: 16 }}>
      <h3 style={{ margin: '0 0 4px' }}>AIMS one-click login</h3>
      <p className="hrms-cell-muted" style={{ margin: '0 0 14px', fontSize: 12.5 }}>
        Pick the AIMS trainer for each HRMS login. A linked trainer who clicks HR Management in AIMS opens HRMS already signed in, as that login.
      </p>
      {!trainers.length && <p className="hrms-cell-muted" style={{ fontSize: 12.5 }}>No AIMS trainers found (AIMS unreachable, or none have the trainer role).</p>}
      {suggested.length > 0 && (
        <button type="button" className="hrms-btn-sm btn-pay" style={{ marginBottom: 10 }} onClick={linkAllSuggested}>
          Link {suggested.length} with the same email in both apps
        </button>
      )}
      {logins.map((u) => {
        const s = suggest(u);
        return (
          <label key={u.id} className="hrms-access-pick" data-testid={`aims-link-${u.id}`}>
            <span>{u.name} <span className="hrms-cell-muted">· {u.email}{u.aimsUid ? ' · Linked' : s ? ` · same email as ${s.name}` : ''}</span></span>
            <select className="hrms-cell-input" value={u.aimsUid || ''} onChange={(e) => save(u, e.target.value)}>
              <option value="">Not linked</option>
              {trainers.map((t) => (
                <option key={t.id} value={t.id} disabled={used.has(t.id) && t.id !== u.aimsUid}>{t.name} ({t.email})</option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}
