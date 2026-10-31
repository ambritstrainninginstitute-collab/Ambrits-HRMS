import React, { useEffect, useState, useCallback } from 'react';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { useAuth } from '../../../../context/AuthContext';
import { toast } from '../../../../components/Toast';
import { MODULES, PRESETS, RULES_READY, ROLE_RESTRICTED } from '../../config/accessControl';

const EMPTY = { name: '', email: '', password: '', preset: 'manager', modules: [...PRESETS.manager.modules] };

// Super admin only (the portal does not render it for a restricted login). Creates and edits logins that can open only some modules.
export default function UserAccess() {
  const { adminCreateUser } = useAuth();
  const [rows, setRows] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(firestore, 'users'), where('role', '==', ROLE_RESTRICTED)));
      setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) { toast.error('Could not load logins', e?.message || 'Try again.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const pickPreset = (preset) => setF((p) => ({ ...p, preset, modules: [...PRESETS[preset].modules] }));
  const toggle = (k) => setF((p) => ({ ...p, modules: p.modules.includes(k) ? p.modules.filter((x) => x !== k) : [...p.modules, k] }));

  const create = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!f.name.trim() || !f.email.trim() || f.password.length < 8) { toast.error('Check the form', 'Name, email and a password of 8+ characters are needed.'); return; }
    if (f.modules.length === 0) { toast.error('Pick a module', 'A login with no module cannot open anything.'); return; }
    setBusy(true);
    try {
      await adminCreateUser({ name: f.name, email: f.email, password: f.password, role: ROLE_RESTRICTED, moduleAccess: f.modules, jobTitle: PRESETS[f.preset].label });
      toast.success('Login created', `${f.name} can sign in at hrms.ambrits.com.`);
      setF(EMPTY);
      await load();
    } catch (err) { toast.error('Not created', err?.message || 'Try again.'); } finally { setBusy(false); }
  };

  const save = async (row, modules) => {
    try { await updateDoc(doc(firestore, 'users', row.id), { moduleAccess: modules }); await load(); toast.success('Saved', `${row.name}: access updated.`); }
    catch (err) { toast.error('Not saved', err?.message || 'Try again.'); }
  };
  // Clears the module list instead of deleting the login: the sign-in account would survive a delete and its email could never be
  // added again. With no modules the login only sees "No modules assigned"; tick modules again to give access back.
  const remove = async (row) => {
    if (!window.confirm(`Remove all of ${row.name}'s access? They will see "No modules assigned" until you tick modules again.`)) return;
    await save(row, []);
  };

  const Checks = ({ value, onToggle, name }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))', gap: 6 }}>
      {MODULES.map((m) => {
        const ready = RULES_READY.includes(m.key);
        return (
          <label key={m.key} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, opacity: ready ? 1 : 0.5 }} title={ready ? '' : 'Needs its access rules first (next phase)'}>
            <input type="checkbox" name={name} disabled={!ready} checked={value.includes(m.key)} onChange={() => onToggle(m.key)} />
            {m.label}{ready ? '' : ' (next phase)'}
          </label>
        );
      })}
    </div>
  );

  return (
    <div className="hrms-card" data-testid="user-access" style={{ marginTop: 16 }}>
      <h3 style={{ margin: '0 0 4px' }}>User access</h3>
      <p className="hrms-cell-muted" style={{ margin: '0 0 12px', fontSize: 12.5 }}>
        Super admin (you) sees everything. Add a manager or admin who can open only the modules you tick.
      </p>

      <form onSubmit={create} style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: 8 }}>
          <input className="hrms-cell-input" placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className="hrms-cell-input" type="email" placeholder="Login email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input className="hrms-cell-input" type="text" autoComplete="new-password" placeholder="Password (8+ characters)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <select className="hrms-cell-input" value={f.preset} onChange={(e) => pickPreset(e.target.value)} aria-label="Login type">
            {Object.entries(PRESETS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
          </select>
        </div>
        <Checks value={f.modules} onToggle={toggle} name="new-module" />
        <div><button type="submit" className="hrms-btn-sm btn-pay" disabled={busy}>{busy ? 'Creating…' : 'Create login'}</button></div>
      </form>

      {rows.length === 0 ? <p className="hrms-cell-muted">No manager or admin logins yet.</p> : rows.map((r) => (
        <details key={r.id} style={{ borderTop: '1px solid #e5e7eb', padding: '8px 0' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
            {r.name} <span className="hrms-cell-muted" style={{ fontWeight: 400 }}>· {r.email} · {(r.moduleAccess || []).length} module(s)</span>
          </summary>
          <div style={{ padding: '8px 0', display: 'grid', gap: 8 }}>
            <Checks name={`mod-${r.id}`} value={r.moduleAccess || []} onToggle={(k) => {
              const cur = r.moduleAccess || [];
              save(r, cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]);
            }} />
            <div><button type="button" className="hrms-btn-sm btn-undo" onClick={() => remove(r)}>Remove all access</button></div>
          </div>
        </details>
      ))}
    </div>
  );
}
