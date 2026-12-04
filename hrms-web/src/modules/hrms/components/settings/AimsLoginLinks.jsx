import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, doc, writeBatch, deleteDoc, updateDoc, deleteField } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { toast } from '../../../../components/Toast';
import { logAudit } from '../../services/HrmsFirestoreAdapter';
import { useEmployees } from '../../context/EmployeeContext';
import { isInactiveEmployee } from '../../services/hrmsAccountUtils';

const norm = (e) => String(e || '').toLowerCase().trim();
// The logins the server lets in from AIMS (functions-alerts/aimsSso.js): an ordinary employee with no admin sections.
const openable = (u) => u.role === 'employee' && u.canManageAttendance !== true && !(u.moduleAccess || []).length;
const unlinkPatch = { aimsUid: deleteField(), aimsEmail: deleteField() };

// Super admin only. A trainer who clicks HR Management in AIMS and is not linked yet (a new hire), or whose AIMS email
// changed, arrives here as a request (written by the server). The admin checks it is the right person and approves once;
// from then on AIMS opens HRMS signed in as that login.
export default function AimsLoginLinks() {
  const [allLogins, setLogins] = useState([]);
  const { employees } = useEmployees();
  // People who have left are never offered or listed (the server refuses them from AIMS anyway).
  const logins = useMemo(() => {
    const gone = new Set(employees.filter(isInactiveEmployee).flatMap((e) => [e.id, e.authUid, e.attendanceUid]).filter(Boolean));
    return allLogins.filter((u) => !gone.has(u.id));
  }, [allLogins, employees]);
  const [requests, setRequests] = useState([]);
  const [pick, setPick] = useState({}); // aimsUid -> HRMS login id chosen for it

  const load = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([getDocs(collection(firestore, 'users')), getDocs(collection(firestore, 'aims_link_requests'))]);
      setLogins(u.docs.map((d) => ({ id: d.id, ...d.data() })).filter(openable).sort((a, b) => String(a.name).localeCompare(String(b.name))));
      setRequests(r.docs.map((d) => d.data()).sort((a, b) => String(b.at).localeCompare(String(a.at))));
    } catch (e) { toast.error('Could not load AIMS links', e?.message || 'Try again.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // A login linked to ANOTHER AIMS account is never offered (unlink it first), so one misclick cannot move a working link.
  const choices = (r) => logins.filter((u) => !u.aimsUid || u.aimsUid === r.aimsUid);
  // Preselected only when exactly one of them has the same email: a hint, the admin still decides.
  const suggested = (r) => { const m = choices(r).filter((u) => norm(u.email) && norm(u.email) === norm(r.email)); return m.length === 1 ? m[0].id : ''; };
  const chosen = (r) => pick[r.aimsUid] ?? suggested(r);

  const approve = async (r) => {
    const login = logins.find((u) => u.id === chosen(r));
    if (!login) { toast.error('Pick the HRMS login', `Which HRMS login is ${r.name || r.email}?`); return; }
    try {
      const b = writeBatch(firestore);
      logins.filter((u) => u.aimsUid === r.aimsUid && u.id !== login.id).forEach((u) => b.update(doc(firestore, 'users', u.id), unlinkPatch));
      b.update(doc(firestore, 'users', login.id), { aimsUid: r.aimsUid, aimsEmail: norm(r.email) });
      b.delete(doc(firestore, 'aims_link_requests', r.aimsUid));
      await b.commit();
      logAudit('AIMS_LOGIN_LINKED', null, 'users', login.id, { aimsUid: r.aimsUid, aimsEmail: norm(r.email) });
      toast.success('Approved', `${login.name} can now open HRMS from AIMS.`);
      load();
    } catch (e) { toast.error('Not saved', e?.message || 'Try again.'); }
  };

  const dismiss = async (r) => {
    try { await deleteDoc(doc(firestore, 'aims_link_requests', r.aimsUid)); load(); }
    catch (e) { toast.error('Not removed', e?.message || 'Try again.'); }
  };

  const unlink = async (u) => {
    if (!window.confirm(`Unlink ${u.name}? They will sign in with email and password until approved again.`)) return;
    try {
      await updateDoc(doc(firestore, 'users', u.id), unlinkPatch);
      logAudit('AIMS_LOGIN_UNLINKED', null, 'users', u.id, { aimsUid: u.aimsUid });
      load();
    } catch (e) { toast.error('Not saved', e?.message || 'Try again.'); }
  };

  const linked = logins.filter((u) => u.aimsUid);
  return (
    <div className="hrms-card hrms-access" data-testid="aims-links" style={{ marginTop: 16 }}>
      <h3 style={{ margin: '0 0 4px' }}>AIMS one-click login</h3>
      <p className="hrms-cell-muted" style={{ margin: '0 0 14px', fontSize: 12.5 }}>
        A trainer who clicks HR Management in AIMS and is not linked yet appears here. Check it is the right person, pick their HRMS login and approve. After that, AIMS opens HRMS already signed in.
      </p>

      <strong style={{ fontSize: 13 }}>Waiting for approval ({requests.length})</strong>
      {!requests.length && <p className="hrms-cell-muted" style={{ fontSize: 12.5 }}>Nobody is waiting.</p>}
      {requests.map((r) => (
        <div key={r.aimsUid} className="hrms-access-pick" data-testid={`aims-request-${r.aimsUid}`}>
          <span>{r.name || 'AIMS trainer'} <span className="hrms-cell-muted">· {r.email || 'no email'} · asked {String(r.at || '').slice(0, 10)}</span></span>
          <select className="hrms-cell-input" value={chosen(r)} onChange={(e) => setPick({ ...pick, [r.aimsUid]: e.target.value })}>
            <option value="">Choose their HRMS login</option>
            {choices(r).map((u) => <option key={u.id} value={u.id}>{u.name} · {u.employeeId || 'no ID'} · {u.email || 'no email'}</option>)}
          </select>
          <div className="hrms-access-actions">
            <button type="button" className="hrms-btn-sm btn-pay" onClick={() => approve(r)}>Approve</button>
            <button type="button" className="hrms-btn-sm btn-undo" onClick={() => dismiss(r)}>Not this person, remove</button>
          </div>
        </div>
      ))}

      <strong style={{ fontSize: 13, display: 'block', marginTop: 14 }}>Linked ({linked.length})</strong>
      {linked.map((u) => (
        <div key={u.id} className="hrms-access-pick">
          <span>{u.name} <span className="hrms-cell-muted">· AIMS {u.aimsEmail || u.aimsUid}</span></span>
          <button type="button" className="hrms-btn-sm btn-undo" onClick={() => unlink(u)}>Unlink</button>
        </div>
      ))}
    </div>
  );
}
