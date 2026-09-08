import React, { useMemo, useState } from 'react';
import {
  initialDepartments,
  initialTeams,
  initialDesignations,
  initialLocations,
  initialEmployees,
} from '../../mockData';
import OrgChart from './OrgChart';
import HrmsIcon from '../common/HrmsIcon';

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
export default function OrganizationManagement({ employees = initialEmployees }) {
  const staff = useMemo(() => (employees && employees.length > 0 ? employees : initialEmployees), [employees]);
  const [section, setSection] = useState('chart');

  const deptHeadcounts = useMemo(
    () => countBy(staff.filter((emp) => emp.status !== 'Relieved'), 'department'),
    [staff],
  );

  const teamHeadcounts = useMemo(() => {
    const map = {};
    initialTeams.forEach((team) => {
      map[team.id] = team.members.length;
    });
    return map;
  }, []);

  return (
    <div className="org-page">
      {/* Module KPI strip */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Departments</span>
          <span className="hrms-kpi-val">{initialDepartments.length}</span>
          <span className="hrms-kpi-sub">IELTS · PTE · Admissions · IT</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Teams</span>
          <span className="hrms-kpi-val">{initialTeams.length}</span>
          <span className="hrms-kpi-sub">Cross-functional pods</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Designations</span>
          <span className="hrms-kpi-val">{initialDesignations.length}</span>
          <span className="hrms-kpi-sub">Graded G2 → G5</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Locations</span>
          <span className="hrms-kpi-val">{initialLocations.length}</span>
          <span className="hrms-kpi-sub">1 head office · 1 branch · 1 facility</span>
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
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Head</th>
                <th>Reports To</th>
                <th>Headcount</th>
                <th>Cost Center</th>
                <th>Annual Budget</th>
              </tr>
            </thead>
            <tbody>
              {initialDepartments.map((dep) => {
                const head = staff.find((emp) => emp.employeeId === dep.head);
                return (
                  <tr key={dep.id}>
                    <td>
                      <strong>{dep.name}</strong>
                      <br />
                      <small className="org-sub-text">Since {dep.established}</small>
                    </td>
                    <td>{head ? head.name : '—'}</td>
                    <td>
                      <span className="hrms-dept-pill">{dep.parent || 'Company (CEO)'}</span>
                    </td>
                    <td>{deptHeadcounts[dep.name] ?? 0}</td>
                    <td><code>{dep.costCenter}</code></td>
                    <td><strong>{dep.budget}</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Teams ── */}
      {section === 'teams' && (
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Department</th>
                <th>Team Lead</th>
                <th>Members</th>
              </tr>
            </thead>
            <tbody>
              {initialTeams.map((team) => {
                const lead = staff.find((emp) => emp.employeeId === team.lead);
                return (
                  <tr key={team.id}>
                    <td><strong>{team.name}</strong></td>
                    <td><span className="hrms-dept-pill">{team.department}</span></td>
                    <td>{lead ? lead.name : '—'}</td>
                    <td>
                      <span className="hrms-hrdash-chip">
                        {teamHeadcounts[team.id]} member{teamHeadcounts[team.id] === 1 ? '' : 's'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Designations & Job Titles ── */}
      {section === 'designations' && (
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Department</th>
                <th>Grade</th>
                <th>Level</th>
                <th>Salary Band (₹)</th>
              </tr>
            </thead>
            <tbody>
              {initialDesignations.map((des) => (
                <tr key={des.id}>
                  <td><strong>{des.title}</strong></td>
                  <td><span className="hrms-dept-pill">{des.department}</span></td>
                  <td>{des.grade}</td>
                  <td>
                    <span className="org-level-badge">{des.level || des.grade?.split(' ')?.[0] || des.grade}</span>
                  </td>
                  <td>{des.band || (des.minSalary ? `₹${Number(des.minSalary).toLocaleString('en-IN')} – ₹${Number(des.maxSalary).toLocaleString('en-IN')}` : '—')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Locations & Branches ── */}
      {section === 'locations' && (
        <div className="org-locations-grid">
          {initialLocations.map((loc) => (
            <div key={loc.id} className="hrms-card org-location-card">
              <div className="org-location-head">
                <span className="org-location-icon">
                  <HrmsIcon name="mapPin" size={16} />
                </span>
                <div>
                  <h4 className="hrms-card-title">{loc.name}</h4>
                  <span className="org-location-type">{loc.type}</span>
                </div>
              </div>
              <p className="org-location-address">{loc.address}</p>
              <div className="org-location-meta">
                <span>
                  <HrmsIcon name="user" size={12} /> Branch Manager: <strong>{loc.manager}</strong>
                </span>
                <span>
                  <HrmsIcon name="users" size={12} /> Headcount: <strong>{loc.headcount}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
