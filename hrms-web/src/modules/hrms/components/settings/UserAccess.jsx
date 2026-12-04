import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { collection, getDocs, updateDoc, deleteDoc, doc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { useAuth } from '../../../../context/AuthContext';
import { toast } from '../../../../components/Toast';
import { MODULES, PRESETS, ROLE_RESTRICTED } from '../../config/accessControl';
import { setPayrollPassword } from '../../services/atsPasswordClient';
import { useEmployees } from '../../context/EmployeeContext';
import { isInactiveEmployee } from '../../services/hrmsAccountUtils';

const EMPTY = { name: '', email: '', password: '', preset: 'manager' };
const isSuper = (u) => u.role === 'admin' || u.role === 'Admin' || u.canManageAttendance === true;

const Switch = ({ on, label, testid, onChange }) => (
  <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
    <input type="checkbox" role="switch" data-testid={testid} checked={on} onChange={onChange} style={{ width: 34, height: 18, accentColor: '#0a4ca3' }} />
    {label}
  </label>
);

// Super admin only (the portal does not render it for anyone else). One switch per sidebar section, on any login: a separate
// manager or admin login, or an existing employee who keeps their own portal. Rules enforce the same list.
export default function UserAccess() {
  const { adminCreateUser } = useAuth();
  const { employees } = useEmployees();
  // Logins of current staff, and of people who have left (or were removed): leavers never show here.
  const [currentIds, goneIds] = useMemo(() => {
    const ids = (e) => [e.id, e.authUid, e.attendanceUid].filter(Boolean);
    return [new Set(employees.filter((e) => !isInactiveEmployee(e)).flatMap(ids)), new Set(employees.filter(isInactiveEmployee).flatMap(ids))];
  }, [employees]);
  const [users, setUsers] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState('');
  const [pw, setPw] = useState('');

  const load = useCallback(async () => {
    try {
      const snap = await getDocs(collection(firestore, 'users'));
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) { toast.error('Could not load logins', e?.message || 'Try again.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!f.name.trim() || !f.email.trim() || f.password.length < 8) { toast.error('Check the form', 'Name, email and a password of 8+ characters are needed.'); return; }
    setBusy(true);
    try {
      await adminCreateUser({ name: f.name, email: f.email, password: f.password, role: ROLE_RESTRICTED, moduleAccess: PRESETS[f.preset].modules, jobTitle: PRESETS[f.preset].label });
      toast.success('Login created', `${f.name} can sign in at hrms.ambrits.com.`);
      setF(EMPTY);
      await load();
    } catch (err) { toast.error('Not created', err?.message || 'Try again.'); } finally { setBusy(false); }
  };

  // arrayUnion/arrayRemove: two quick switches can never overwrite each other.
  const toggle = async (u, key, on) => {
    const had = u.moduleAccess || [];
    setUsers((p) => p.map((x) => (x.id === u.id ? { ...x, moduleAccess: on ? [...new Set([...(x.moduleAccess || []), key])] : (x.moduleAccess || []).filter((k) => k !== key) } : x)));
    try {
      await updateDoc(doc(firestore, 'users', u.id), { moduleAccess: on ? arrayUnion(key) : arrayRemove(key) });
    } catch (err) {
      setUsers((p) => p.map((x) => (x.id === u.id ? { ...x, moduleAccess: had } : x)));
      toast.error('Not saved', err?.message || 'Try again.');
    }
  };
  // Clears the list instead of deleting the login: the sign-in account would survive a delete and its email could never be added again.
  const removeAll = async (u) => {
    if (!window.confirm(`Remove all of ${u.name}'s section access?`)) return;
    try { await updateDoc(doc(firestore, 'users', u.id), { moduleAccess: [] }); await load(); } catch (err) { toast.error('Not saved', err?.message || 'Try again.'); }
  };

  // Only for a manager/admin login made here, never an employee's record.
  // ponytail: removes the login record, so they are signed out and cannot get back in. The sign-in account itself stays in
  // Firebase Auth, so the same email cannot be created again from here; a server function (auth().deleteUser) lifts that.
  const removeLogin = async (u) => {
    if (!window.confirm(`Delete ${u.name}'s login (${u.email})? They will no longer be able to sign in, and this email cannot be used for a new login yet. This cannot be undone.`)) return;
    try { await deleteDoc(doc(firestore, 'users', u.id)); toast.success('Login deleted', `${u.name} can no longer sign in.`); await load(); }
    catch (err) { toast.error('Not deleted', err?.message || 'Try again.'); }
  };

  const savePw = async (e) => {
    e.preventDefault();
    try { await setPayrollPassword(pw); setPw(''); toast.success('Payroll password set', 'Mark Paid and Undo now ask for it.'); }
    catch (err) { toast.error('Not set', err?.message || 'Try again.'); }
  };

  const withAccess = users.filter((u) => !isSuper(u) && !goneIds.has(u.id) && (u.role === ROLE_RESTRICTED || (u.moduleAccess || []).length > 0));
  const others = users.filter((u) => !isSuper(u) && !withAccess.includes(u) && currentIds.has(u.id)); // only current staff can be picked
  const pickedUser = others.find((u) => u.id === pick);
  const row = (u) => (
    <details key={u.id} open={u.id === pick} data-testid={`access-${u.id}`} className="hrms-access-row">
      <summary>
        <span className="hrms-access-name">{u.name}</span>
        <span className="hrms-access-tag">{u.role === ROLE_RESTRICTED ? (u.jobTitle || 'Manager') : 'Employee'}</span>
        <span className="hrms-cell-muted hrms-access-meta">{u.email} · {(u.moduleAccess || []).length} section(s)</span>
      </summary>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))', gap: 8, padding: '8px 0' }}>
        {MODULES.map((m) => (
          <Switch key={m.key} testid={`toggle-${m.key}`} label={m.label} on={(u.moduleAccess || []).includes(m.key)} onChange={(e) => toggle(u, m.key, e.target.checked)} />
        ))}
      </div>
      <div className="hrms-access-actions">
        <button type="button" className="hrms-btn-sm btn-print" onClick={() => removeAll(u)}>Remove all access</button>
        {u.role === ROLE_RESTRICTED && <button type="button" className="hrms-btn-sm hrms-access-delete" data-testid={`delete-login-${u.id}`} onClick={() => removeLogin(u)}>Delete login</button>}
      </div>
    </details>
  );

  return (
    <div className="hrms-card hrms-access" data-testid="user-access" style={{ marginTop: 16 }}>
      <h3 style={{ margin: '0 0 4px' }}>User access</h3>
      <p className="hrms-cell-muted" style={{ margin: '0 0 14px', fontSize: 12.5 }}>You are the super admin and see everything. For anyone else, switch on the sidebar sections they should see.</p>

      <form onSubmit={create} className="hrms-access-form">
        <strong className="hrms-access-form-title">New manager or admin login</strong>
        <label>Full name
          <input className="hrms-cell-input" placeholder="e.g. Sana Khan" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </label>
        <label>Login email
          <input className="hrms-cell-input" type="email" placeholder="name@ambrits.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </label>
        <label>Password
          <input className="hrms-cell-input" type="text" autoComplete="new-password" placeholder="8+ characters" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </label>
        <label>Login type
          <select className="hrms-cell-input" value={f.preset} onChange={(e) => setF({ ...f, preset: e.target.value })}>
            {Object.entries(PRESETS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
          </select>
        </label>
        <button type="submit" className="hrms-btn-sm btn-pay" disabled={busy}>{busy ? 'Creating…' : 'Create login'}</button>
      </form>

      <label className="hrms-access-pick">Or give an existing employee a section
        <select className="hrms-cell-input" data-testid="access-pick" value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Choose employee</option>
          {others.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      {pickedUser && row(pickedUser)}
      {withAccess.map(row)}

      <form onSubmit={savePw} className="hrms-access-pw">
        <strong style={{ fontSize: 13 }}>Payroll password</strong>
        <input className="hrms-cell-input" data-testid="payroll-password-new" type="password" autoComplete="new-password" placeholder="New password (asked on Mark Paid and Undo)" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button type="submit" className="hrms-btn-sm btn-pay" disabled={pw.length < 8}>Set</button>
      </form>
    </div>
  );
}
