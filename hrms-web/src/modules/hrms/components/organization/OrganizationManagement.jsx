import React, { useMemo, useState, useEffect } from 'react';
import { initialDepartments, initialTeams, initialDesignations } from '../../mockData';
import OrgChart from './OrgChart';
import HrmsIcon from '../common/HrmsIcon';
import { useBranch, createBranch, updateBranch } from '../../../../context/BranchContext';
import { collection, onSnapshot, doc, setDoc, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { toast } from '../../../../components/Toast';

import { isInactiveEmployee } from '../../services/hrmsAccountUtils';
const SECTIONS = [
  { id: 'chart', label: 'Organization Chart', icon: 'sitemap' },
  { id: 'departments', label: 'Departments', icon: 'grid' },
  { id: 'teams', label: 'Teams', icon: 'users' },
  { id: 'designations', label: 'Designations & Job Titles', icon: 'layers' },
  { id: 'locations', label: 'Locations & Branches', icon: 'mapPin' },
];

const countBy = (list, key) =>
  list.reduce((acc, item) => {
    const value = item[key];
    if (value) acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});

/**
 * OrganizationManagement — defines the organization's structure:
 * departments, teams, designations, job titles, managers, locations,
 * branches and the reporting hierarchy. The Organization Chart is the
 * featured screen (CEO → Department Head → Manager → Employees).
 */
export default function OrganizationManagement({ employees = [] }) {
  const staff = useMemo(() => (employees && employees.length > 0 ? employees : []), [employees]);
  const [section, setSection] = useState('chart');
  const { branches } = useBranch();
  const [newBranch, setNewBranch] = useState({ name: '', city: '', address: '' });
  const [savingBranch, setSavingBranch] = useState(false);

  // Live Firestore state
  const [departments, setDepartments] = useState([]);
  const [teams, setTeams] = useState([]);
  const [designations, setDesignations] = useState([]);

  // Add form state
  const [newDept, setNewDept] = useState('');
  const [newTeam, setNewTeam] = useState({ name: '', department: '' });
  const [newDesig, setNewDesig] = useState({ title: '', department: '', grade: '' });

  // Seed + subscribe — departments
  useEffect(() => {
    // `alive` guards against the Firestore "INTERNAL ASSERTION FAILED:
    // Unexpected state" crash: seeding awaits a write inside the listener, and
    // if the user switches section mid-await the component unmounts and the
    // resolved write touches a torn-down listener. `seeded` keeps the one-shot
    // seed from firing again on every later empty snapshot.
    let alive = true;
    let seeded = false;
    const unsub = onSnapshot(collection(firestore, 'hrms_departments'), async snap => {
      if (!alive) return;
      // Render whatever the server has first, so a failed seed can never
      // leave the module stuck showing 0 (the snapshot is the source of truth).
      setDepartments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      if (snap.empty && !seeded) {
        seeded = true;
        try {
          await Promise.all(initialDepartments.map(d => setDoc(doc(firestore, 'hrms_departments', d.id), d)));
        } catch (err) {
          if (!alive) return;
          // Almost always missing/denied Firestore rules — say so, never fail silently.
          console.warn('[OrgMgmt] departments seed failed:', err.message);
          toast.error('Could not initialise departments — check Firestore permissions.');
        }
      }
    }, err => {
      if (!alive) return;
      console.warn('[OrgMgmt] departments:', err.message);
      toast.error('Could not load departments — check Firestore permissions.');
    });
    return () => { alive = false; unsub(); };
  }, []);

  // Seed + subscribe — teams
  useEffect(() => {
    // `alive` guards against the Firestore "INTERNAL ASSERTION FAILED:
    // Unexpected state" crash: seeding awaits a write inside the listener, and
    // if the user switches section mid-await the component unmounts and the
    // resolved write touches a torn-down listener. `seeded` keeps the one-shot
    // seed from firing again on every later empty snapshot.
    let alive = true;
    let seeded = false;
    const unsub = onSnapshot(collection(firestore, 'hrms_teams'), async snap => {
      if (!alive) return;
      // Render whatever the server has first, so a failed seed can never
      // leave the module stuck showing 0 (the snapshot is the source of truth).
      setTeams(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      if (snap.empty && !seeded) {
        seeded = true;
        try {
          await Promise.all(initialTeams.map(t => setDoc(doc(firestore, 'hrms_teams', t.id), t)));
        } catch (err) {
          if (!alive) return;
          // Almost always missing/denied Firestore rules — say so, never fail silently.
          console.warn('[OrgMgmt] teams seed failed:', err.message);
          toast.error('Could not initialise teams — check Firestore permissions.');
        }
      }
    }, err => {
      if (!alive) return;
      console.warn('[OrgMgmt] teams:', err.message);
      toast.error('Could not load teams — check Firestore permissions.');
    });
    return () => { alive = false; unsub(); };
  }, []);

  // Seed + subscribe — designations
  useEffect(() => {
    // `alive` guards against the Firestore "INTERNAL ASSERTION FAILED:
    // Unexpected state" crash: seeding awaits a write inside the listener, and
    // if the user switches section mid-await the component unmounts and the
    // resolved write touches a torn-down listener. `seeded` keeps the one-shot
    // seed from firing again on every later empty snapshot.
    let alive = true;
    let seeded = false;
    const unsub = onSnapshot(collection(firestore, 'hrms_designations'), async snap => {
      if (!alive) return;
      // Render whatever the server has first, so a failed seed can never
      // leave the module stuck showing 0 (the snapshot is the source of truth).
      setDesignations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      if (snap.empty && !seeded) {
        seeded = true;
        try {
          await Promise.all(initialDesignations.map(d => setDoc(doc(firestore, 'hrms_designations', d.id), d)));
        } catch (err) {
          if (!alive) return;
          // Almost always missing/denied Firestore rules — say so, never fail silently.
          console.warn('[OrgMgmt] designations seed failed:', err.message);
          toast.error('Could not initialise designations — check Firestore permissions.');
        }
      }
    }, err => {
      if (!alive) return;
      console.warn('[OrgMgmt] designations:', err.message);
      toast.error('Could not load designations — check Firestore permissions.');
    });
    return () => { alive = false; unsub(); };
  }, []);

  const deptHeadcounts = useMemo(() => {
    const counts = {};
    staff.filter((emp) => !isInactiveEmployee(emp)).forEach((emp) => {
      const key = emp.department || 'Unassigned';
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [staff]);

  const teamHeadcounts = useMemo(() => {
    const map = {};
    teams.forEach((team) => {
      map[team.id] = staff.filter(e => !isInactiveEmployee(e) && e.department === team.department).length;
    });
    return map;
  }, [staff, teams]);

  return (
    <div className="org-page">
      {/* Module KPI strip */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Departments</span>
          <span className="hrms-kpi-val">{departments.length}</span>
          <span className="hrms-kpi-sub">Academic · Counseling · Overseas · Operations</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Teams</span>
          <span className="hrms-kpi-val">{teams.length}</span>
          <span className="hrms-kpi-sub">Cross-functional pods</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Designations</span>
          <span className="hrms-kpi-val">{designations.length}</span>
          <span className="hrms-kpi-sub">Graded G2 → G5</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Locations</span>
          <span className="hrms-kpi-val">{branches.length || '—'}</span>
          <span className="hrms-kpi-sub">{branches.filter(b => b.status === 'active').length} active</span>
        </div>
      </div>

      {/* Section switcher */}
      <div className="org-section-tabs" role="tablist" aria-label="Organization sections">
        {SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            role="tab"
            aria-selected={section === sec.id}
            className={`org-section-tab ${section === sec.id ? 'active' : ''}`}
            onClick={() => setSection(sec.id)}
          >
            <HrmsIcon name={sec.icon} size={14} />
            <span>{sec.label}</span>
          </button>
        ))}
      </div>

      {/* ── FEATURED SCREEN: Organization Chart ── */}
      {section === 'chart' && (
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="sitemap" size={16} /> Reporting Hierarchy
          </h3>
          <p className="hrms-card-desc">
            CEO → Department Head → Manager → Employees. Click a node to select it; use the
            chevron to collapse or expand its branch.
          </p>
          <OrgChart employees={staff} />
        </div>
      )}

      {/* ── Departments ── */}
      {section === 'departments' && (
        <div>
          <div className="hrms-table-container">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Head</th>
                  <th>Headcount</th>
                  <th>Cost Center</th>
                  <th>Budget</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dep) => {
                  const head = staff.find(e => e.employeeId === dep.head || e.id === dep.head);
                  return (
                    <tr key={dep.id}>
                      <td><strong>{dep.name}</strong>{dep.established && <><br /><small className="org-sub-text">Since {dep.established}</small></>}</td>
                      <td>{head ? head.name : '—'}</td>
                      <td>{deptHeadcounts[dep.name] ?? 0}</td>
                      <td><code>{dep.costCenter || '—'}</code></td>
                      <td>{dep.budget || '—'}</td>
                      <td>
                        <button type="button" className="hrms-btn-sm btn-undo"
                          onClick={async () => { if (window.confirm(`Delete "${dep.name}"?`)) { await deleteDoc(doc(firestore, 'hrms_departments', dep.id)); toast.success('Deleted', dep.name); } }}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Add Department */}
          <div className="hrms-card" style={{ marginTop: '1rem', maxWidth: 480 }}>
            <h4 className="hrms-card-title" style={{ marginBottom: '0.75rem' }}>Add Department</h4>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="hrms-input" placeholder="Department name" value={newDept} onChange={e => setNewDept(e.target.value)} style={{ flex: 1 }} />
              <button type="button" className="hrms-btn hrms-btn-primary" disabled={!newDept.trim()}
                onClick={async () => {
                  const name = newDept.trim();
                  if (!name) return;
                  await addDoc(collection(firestore, 'hrms_departments'), { name, established: new Date().toISOString().slice(0,10), createdAt: serverTimestamp() });
                  setNewDept('');
                  toast.success('Department added', name);
                }}>Add</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Teams ── */}
      {section === 'teams' && (
        <div>
          <div className="hrms-table-container">
            <table className="hrms-table">
              <thead>
                <tr><th>Team</th><th>Department</th><th>Members</th><th></th></tr>
              </thead>
              <tbody>
                {teams.map((team) => (
                  <tr key={team.id}>
                    <td><strong>{team.name}</strong></td>
                    <td><span className="hrms-dept-pill">{team.department}</span></td>
                    <td><span className="hrms-hrdash-chip">{teamHeadcounts[team.id] ?? 0} members</span></td>
                    <td>
                      <button type="button" className="hrms-btn-sm btn-undo"
                        onClick={async () => { if (window.confirm(`Delete "${team.name}"?`)) { await deleteDoc(doc(firestore, 'hrms_teams', team.id)); toast.success('Deleted', team.name); } }}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="hrms-card" style={{ marginTop: '1rem', maxWidth: 480 }}>
            <h4 className="hrms-card-title" style={{ marginBottom: '0.75rem' }}>Add Team</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="hrms-input" placeholder="Team name" value={newTeam.name} onChange={e => setNewTeam(p => ({ ...p, name: e.target.value }))} />
              <select className="hrms-input" value={newTeam.department} onChange={e => setNewTeam(p => ({ ...p, department: e.target.value }))}>
                <option value="">— Select Department —</option>
                {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
              <button type="button" className="hrms-btn hrms-btn-primary" disabled={!newTeam.name.trim() || !newTeam.department}
                onClick={async () => {
                  await addDoc(collection(firestore, 'hrms_teams'), { ...newTeam, createdAt: serverTimestamp() });
                  setNewTeam({ name: '', department: '' });
                  toast.success('Team added', newTeam.name);
                }}>Add Team</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Designations & Job Titles ── */}
      {section === 'designations' && (
        <div>
          <div className="hrms-table-container">
            <table className="hrms-table">
              <thead>
                <tr><th>Job Title</th><th>Department</th><th>Grade</th><th>Salary Band</th><th></th></tr>
              </thead>
              <tbody>
                {designations.map((des) => (
                  <tr key={des.id}>
                    <td><strong>{des.title}</strong></td>
                    <td><span className="hrms-dept-pill">{des.department}</span></td>
                    <td>{des.grade}</td>
                    <td>{des.band || (des.minSalary ? `₹${Number(des.minSalary).toLocaleString('en-IN')} – ₹${Number(des.maxSalary).toLocaleString('en-IN')}` : '—')}</td>
                    <td>
                      <button type="button" className="hrms-btn-sm btn-undo"
                        onClick={async () => { if (window.confirm(`Delete "${des.title}"?`)) { await deleteDoc(doc(firestore, 'hrms_designations', des.id)); toast.success('Deleted', des.title); } }}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="hrms-card" style={{ marginTop: '1rem', maxWidth: 480 }}>
            <h4 className="hrms-card-title" style={{ marginBottom: '0.75rem' }}>Add Designation</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="hrms-input" placeholder="Job title" value={newDesig.title} onChange={e => setNewDesig(p => ({ ...p, title: e.target.value }))} />
              <select className="hrms-input" value={newDesig.department} onChange={e => setNewDesig(p => ({ ...p, department: e.target.value }))}>
                <option value="">— Select Department —</option>
                {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
              <input className="hrms-input" placeholder="Grade (e.g. L3 — Senior)" value={newDesig.grade} onChange={e => setNewDesig(p => ({ ...p, grade: e.target.value }))} />
              <button type="button" className="hrms-btn hrms-btn-primary" disabled={!newDesig.title.trim() || !newDesig.department}
                onClick={async () => {
                  await addDoc(collection(firestore, 'hrms_designations'), { ...newDesig, createdAt: serverTimestamp() });
                  setNewDesig({ title: '', department: '', grade: '' });
                  toast.success('Designation added', newDesig.title);
                }}>Add Designation</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Locations & Branches ── */}
      {section === 'locations' && (
        <div>
          <div className="org-locations-grid">
            {branches.length === 0 && (
              <p style={{ color: 'var(--text-muted)', padding: '1rem' }}>No branches yet. Add one below.</p>
            )}
            {branches.map((loc) => (
              <div key={loc.id} className="hrms-card org-location-card">
                <div className="org-location-head">
                  <span className="org-location-icon"><HrmsIcon name="mapPin" size={16} /></span>
                  <div>
                    <h4 className="hrms-card-title">{loc.name}</h4>
                    <span className="org-location-type">{loc.city || 'Campus'}</span>
                  </div>
                  {loc.status === 'active'
                    ? <span className="hrms-status-badge active">Active</span>
                    : <span className="hrms-status-badge inactive">Inactive</span>
                  }
                </div>
                <p className="org-location-address">{loc.address}</p>
                <div className="org-location-meta">
                  <span>
                    <HrmsIcon name="users" size={12} /> Employees:{' '}
                    <strong>{staff.filter(e => (e.branchId || 'main') === loc.id).length}</strong>
                  </span>
                  {loc.status === 'active' && !loc.isDefault && (
                    <button
                      className="hrms-btn hrms-btn-ghost"
                      style={{ fontSize: '0.75rem', padding: '2px 8px' }}
                      onClick={() => updateBranch(loc.id, { status: 'inactive' })}
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Add Branch Form */}
          <div className="hrms-card" style={{ marginTop: '1.5rem', maxWidth: 480 }}>
            <h4 className="hrms-card-title" style={{ marginBottom: '1rem' }}>Add New Branch</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                className="hrms-input"
                placeholder="Branch name (e.g. Dilsukhnagar Campus)"
                value={newBranch.name}
                onChange={e => setNewBranch(p => ({ ...p, name: e.target.value }))}
              />
              <input
                className="hrms-input"
                placeholder="City"
                value={newBranch.city}
                onChange={e => setNewBranch(p => ({ ...p, city: e.target.value }))}
              />
              <input
                className="hrms-input"
                placeholder="Full address"
                value={newBranch.address}
                onChange={e => setNewBranch(p => ({ ...p, address: e.target.value }))}
              />
              <button
                className="hrms-btn hrms-btn-primary"
                disabled={!newBranch.name.trim() || savingBranch}
                onClick={async () => {
                  if (!newBranch.name.trim()) return;
                  setSavingBranch(true);
                  try {
                    await createBranch(newBranch);
                    setNewBranch({ name: '', city: '', address: '' });
                  } finally {
                    setSavingBranch(false);
                  }
                }}
              >
                {savingBranch ? 'Saving…' : 'Create Branch'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
