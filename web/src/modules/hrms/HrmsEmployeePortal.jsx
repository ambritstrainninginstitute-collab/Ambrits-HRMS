import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import EmployeeSelfService from './components/ess/EmployeeSelfService';
import HrmsIcon from './components/common/HrmsIcon';
import { initialEmployees } from './mockData';
import { db } from './services/HrmsDataAdapter';
import './HrmsPortal.css';

export default function HrmsEmployeePortal() {
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || user?.email === 'ambritstraininghub@gmail.com' || user?.email === 'ambritstrainninginstitute@gmail.com';

  // State for mobile navigation drawer
  const [navOpen, setNavOpen] = useState(false);
  const closeNav = () => setNavOpen(false);

  const [employees, setEmployees] = useState(initialEmployees);

  useEffect(() => {
    let active = true;
    db.getEmployees().then(liveEmps => {
      if (active && liveEmps && liveEmps.length > 0) {
        setEmployees(liveEmps);
      }
    }).catch(e => console.warn('[HrmsEmployeePortal] Live employees read:', e));
    return () => { active = false; };
  }, []);

  // Selected faculty member (defaults to logged in user or first active faculty)
  const currentFaculty = useMemo(() => {
    if (user?.email) {
      const match = employees.find(e => e.email?.toLowerCase() === user.email.toLowerCase());
      if (match) return match;
    }
    if (profile?.employeeId) {
      const match = employees.find(e => e.employeeId === profile.employeeId);
      if (match) return match;
    }
    return employees.find(e => e.status !== 'Relieved') || employees[0];
  }, [user, profile, employees]);

  return (
    <div className="hrms-container">
      {/* Mobile Bar */}
      <header className="hrms-mobile-bar">
        <button
          type="button"
          className="hrms-nav-toggle"
          onClick={() => setNavOpen(true)}
          aria-label="Open navigation"
        >
          <HrmsIcon name="menu" size={20} />
        </button>
        <span className="hrms-mobile-title">
          <span className="hrms-logo-box">AM</span>
          Ambrits Faculty Portal
        </span>
      </header>

      {/* Sidebar for Employee */}
      <aside className={`hrms-sidebar ${navOpen ? 'open' : ''}`}>
        <div className="hrms-brand">
          <div className="hrms-logo-box">AM</div>
          <div>
            <h2 className="hrms-brand-title">Faculty Portal</h2>
            <span className="hrms-brand-badge" style={{ background: '#10b981', color: '#fff' }}>Employee Self-Service</span>
          </div>
        </div>

        {/* Current Employee Profile Card in Sidebar */}
        <div style={{ padding: '16px 14px', margin: '12px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '13px' }}>
              {currentFaculty?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'FA'}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ color: '#f8fafc', fontWeight: 600, fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentFaculty?.name || 'Faculty Member'}
              </div>
              <div style={{ color: '#94a3b8', fontSize: '11px' }}>
                <code>{currentFaculty?.employeeId || 'AMB-001'}</code> • {currentFaculty?.role || currentFaculty?.designation || 'Academic Staff'}
              </div>
            </div>
          </div>
          <div style={{ marginTop: '10px', display: 'flex', gap: '6px', fontSize: '11px' }}>
            <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '2px 6px', borderRadius: '4px' }}>
              {currentFaculty?.status || 'Active'}
            </span>
            <span style={{ color: '#64748b' }}>•</span>
            <span style={{ color: '#94a3b8' }}>{currentFaculty?.department || 'Academic Faculty'}</span>
          </div>
        </div>

        <nav className="hrms-nav">
          <div className="hrms-nav-section">
            <div className="hrms-nav-label">My Workspace</div>
            <button className="hrms-nav-item active" onClick={closeNav}>
              <HrmsIcon name="user" size={16} />
              <span>Self-Service Dashboard</span>
            </button>
          </div>
        </nav>

        <div className="hrms-sidebar-footer">
          <div className="hrms-status-dot" style={{ background: '#10b981' }}></div>
          <span>Isolated Firestore: <strong>Connected</strong></span>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {navOpen && <div className="hrms-nav-overlay" onClick={closeNav} aria-hidden="true" />}

      {/* Main Content Area */}
      <main className="hrms-main">
        <header className="hrms-header">
          <div>
            <h1 className="hrms-page-title">Employee Self-Service (ESS)</h1>
            <p className="hrms-page-subtitle">Ambrits IELTS & PTE Training Institute • Personal Faculty Portal</p>
          </div>

          <div className="hrms-header-actions">
            {/* Switch to Admin link (available for admin accounts or demo mode) */}
            <a href="/hrms/admin" className="hrms-portal-switch-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#0f172a', color: '#f8fafc', border: '1px solid #334155', padding: '7px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
              <HrmsIcon name="shieldCheck" size={14} /> Switch to Admin Portal
            </a>
            <a href="/admin" className="hrms-back-btn">← Back to App</a>
          </div>
        </header>

        <div className="hrms-tab-content">
          <EmployeeSelfService currentEmployee={currentFaculty} employees={employees} />
        </div>
      </main>
    </div>
  );
}
