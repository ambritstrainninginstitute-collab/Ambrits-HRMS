import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EmployeeSelfService from './components/ess/EmployeeSelfService';
import EmployeeLeavePage from './components/leave/EmployeeLeavePage';
import TeamManagement from './components/team/TeamManagement';
import ExpenseModule from './components/expenses/ExpenseModule';
import PerformanceModule from './components/performance/PerformanceModule';
import HrmsIcon from './components/common/HrmsIcon';
import { useEmployees } from './context/EmployeeContext';
import NotificationBell from './components/common/NotificationBell';
import { ownIds } from './services/hrmsAccountUtils';
import useTableLabels from './hooks/useTableLabels';
import './HrmsPortal.css';

export default function HrmsEmployeePortal() {
  const { user, profile, logout } = useAuth();
  const handleSignOut = () => { logout().catch(() => {}); };
  useTableLabels();
  const isAdmin = profile?.role === 'admin' || user?.email === 'ambritstraininghub@gmail.com' || user?.email === 'ambritstrainninginstitute@gmail.com';

  // State for mobile navigation drawer
  const [navOpen, setNavOpen] = useState(false);
  const navigateEmp = useNavigate();
  const locationEmp = useLocation();

  // ── URL-driven tab: derive activeTab from /hrms/portal/{tab} or /hrms/ess/{tab} ──
  const EMP_VALID_TABS = new Set([
    'ess',
    'leaves',
    'apply_leave',
    'my_expenses',
    'team',
    'team_expenses',
    'team_performance',
  ]);
  const empPathSegments = locationEmp.pathname.replace(/^\/hrms\/(portal|employee|ess)\/?/, '').split('/');
  const empUrlTab = empPathSegments[0] || '';
  const rawActiveTab = EMP_VALID_TABS.has(empUrlTab) ? empUrlTab : 'ess';
  const isApplyLeaveTab = rawActiveTab === 'apply_leave' || rawActiveTab === 'leaves';
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);


  useEffect(() => {
    if (isApplyLeaveTab) {
      setIsLeaveModalOpen(true);
    }
  }, [isApplyLeaveTab]);

  const closeNav = () => setNavOpen(false);

  const { employees, loading: employeesLoading } = useEmployees();
  const [selectedPersonaId, setSelectedPersonaId] = useState('');

  // Selected faculty member (locked to logged in user for non-admins)
  const currentFaculty = useMemo(() => {
    if (isAdmin && selectedPersonaId) {
      const match = employees.find(e => (e.employeeId === selectedPersonaId || e.id === selectedPersonaId));
      if (match) return match;
    }
    if (user?.email) {
      const match = employees.find(e => e.email?.toLowerCase() === user.email.toLowerCase());
      if (match) return match;
    }
    if (profile?.employeeId) {
      const match = employees.find(e => e.employeeId === profile.employeeId);
      if (match) return match;
    }
    if (user?.uid) {
      const match = employees.find(e => e.id === user.uid || e.userId === user.uid || e.uid === user.uid);
      if (match) return match;
    }
    return employees.find(e => e.status !== 'Relieved') || employees[0];
  }, [user, profile, employees, selectedPersonaId, isAdmin]);

  // Strict manager validation: counselors are staff, NOT managers.
  const isManager = useMemo(() => {
    if (isAdmin) return true;
    if (profile?.role === 'manager' || profile?.role === 'lead') return true;
    const roleStr = String(currentFaculty?.role || currentFaculty?.designation || '').toLowerCase();
    if (roleStr.includes('lead') || roleStr.includes('manager') || roleStr.includes('director') || roleStr.includes('head')) {
      return true;
    }
    const myName = String(currentFaculty?.name || '').trim().toLowerCase();
    const myId = String(currentFaculty?.employeeId || currentFaculty?.id || '').trim().toLowerCase();
    if (!myName && !myId) return false;
    return employees.some(e => {
      if (e.id === currentFaculty?.id || e.employeeId === currentFaculty?.employeeId) return false;
      const mgrName = String(e.manager || e.manager?.name || '').trim().toLowerCase();
      const mgrId = String(e.managerId || e.reportingTo || '').trim().toLowerCase();
      return (mgrName && (mgrName === myName || mgrName.includes(myName))) || (mgrId && mgrId === myId);
    });
  }, [isAdmin, profile, currentFaculty, employees]);

  // If a non-manager tries to access manager-only tabs, lock back to 'ess'
  const isManagerTab = rawActiveTab === 'team' || rawActiveTab === 'team_expenses' || rawActiveTab === 'team_performance';
  const activeTab = (!isManager && isManagerTab) ? 'ess' : (isApplyLeaveTab ? 'leaves' : rawActiveTab);
  const setActiveTab = (key) => navigateEmp(`/hrms/portal/${key}`, { replace: false });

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
          <span className="hrms-logo-box" role="img" aria-label="Ambrits" />
          Ambrits Faculty Portal
        </span>
      </header>

      {/* Sidebar for Employee */}
      <aside className={`hrms-sidebar ${navOpen ? 'open' : ''}`}>
        <div className="hrms-brand">
          <div className="hrms-logo-box" role="img" aria-label="Ambrits" />
          <div>
            <h2 className="hrms-brand-title">Faculty Portal</h2>
            <span className="hrms-brand-badge" style={{ background: '#10b981', color: '#fff' }}>
              {isManager ? 'Manager & Faculty' : 'Employee Self-Service'}
            </span>
          </div>
        </div>

        {/* Current Employee Profile Card in Sidebar */}
        <div style={{ padding: '16px 14px', margin: '12px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#0a4ca3', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '13px' }}>
              {currentFaculty?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'FA'}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ color: '#f9fafb', fontWeight: 600, fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentFaculty?.name || 'Faculty Member'}
              </div>
              <div style={{ color: '#9ca3af', fontSize: '11px' }}>
                <code>{currentFaculty?.employeeId || 'AMB-001'}</code> • {currentFaculty?.role || currentFaculty?.designation || 'Academic Staff'}
              </div>
            </div>
          </div>
          <div style={{ marginTop: '10px', display: 'flex', gap: '6px', fontSize: '11px' }}>
            <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '2px 6px', borderRadius: '4px' }}>
              {currentFaculty?.status || 'Active'}
            </span>
            <span style={{ color: '#6b7280' }}>•</span>
            <span style={{ color: '#9ca3af' }}>{currentFaculty?.department || 'Academic Faculty'}</span>
          </div>
        </div>

        <nav className="hrms-nav">
          <div className="hrms-nav-section">
            <div className="hrms-nav-label">My Workspace</div>
            <button
              type="button"
              className={`hrms-nav-item ${activeTab === 'ess' && !isLeaveModalOpen ? 'active' : ''}`}
              onClick={() => { setActiveTab('ess'); setIsLeaveModalOpen(false); closeNav(); }}
            >
              <HrmsIcon name="user" size={16} />
              <span>Self-Service Dashboard</span>
            </button>
            <button
              type="button"
              className={`hrms-nav-item ${activeTab === 'leaves' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('leaves');
                setIsLeaveModalOpen(false);
                closeNav();
              }}
            >
              <HrmsIcon name="calendar" size={16} />
              <span>My Leaves &amp; Balances</span>
            </button>

            <button
              type="button"
              className={`hrms-nav-item ${activeTab === 'my_expenses' ? 'active' : ''}`}
              onClick={() => { setActiveTab('my_expenses'); setIsLeaveModalOpen(false); closeNav(); }}
            >
              <HrmsIcon name="creditCard" size={16} />
              <span>My Expense Claims</span>
            </button>
          </div>

          {isManager && (
            <div className="hrms-nav-section">
              <div className="hrms-nav-label">Manager & Team Controls</div>
              <button
                className={`hrms-nav-item ${activeTab === 'team' ? 'active' : ''}`}
                onClick={() => { setActiveTab('team'); closeNav(); }}
              >
                <HrmsIcon name="sitemap" size={16} />
                <span>Team & Attendance</span>
              </button>
              <button
                className={`hrms-nav-item ${activeTab === 'team_expenses' ? 'active' : ''}`}
                onClick={() => { setActiveTab('team_expenses'); closeNav(); }}
              >
                <HrmsIcon name="banknote" size={16} />
                <span>Expense Approvals</span>
              </button>
              <button
                className={`hrms-nav-item ${activeTab === 'team_performance' ? 'active' : ''}`}
                onClick={() => { setActiveTab('team_performance'); closeNav(); }}
              >
                <HrmsIcon name="star" size={16} />
                <span>Team Performance & OKRs</span>
              </button>
            </div>
          )}
        </nav>

        <div className="hrms-drawer-footer">
          <button type="button" className="hrms-drawer-signout" onClick={handleSignOut}>
            <HrmsIcon name="logout" size={16} /> Sign out
          </button>
        </div>
        <div className="hrms-sidebar-footer">
          <div className="hrms-status-dot" style={{ background: '#10b981' }}></div>
          <span>Role: <strong>{isManager ? 'Manager / Lead' : 'Employee'}</strong></span>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {navOpen && <div className="hrms-nav-overlay" onClick={closeNav} aria-hidden="true" />}

      {/* Phone bottom tab bar (CSS shows it on phones only) */}
      <nav className="hrms-bottom-nav" aria-label="Main navigation">
        {[
          { key: 'ess', icon: 'grid', label: 'Home' },
          { key: 'leaves', icon: 'calendar', label: 'Leaves' },
          { key: 'my_expenses', icon: 'creditCard', label: 'Expenses' },
          ...(isManager ? [{ key: 'team', icon: 'sitemap', label: 'Team' }] : []),
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            className={`hrms-bottom-item ${activeTab === item.key ? 'active' : ''}`}
            aria-current={activeTab === item.key ? 'page' : undefined}
            onClick={() => {
              setActiveTab(item.key);
              setIsLeaveModalOpen(false);
              closeNav();
            }}
          >
            <HrmsIcon name={item.icon} size={20} />
            <span>{item.label}</span>
          </button>
        ))}

        <button
          type="button"
          className={`hrms-bottom-item ${navOpen ? 'active' : ''}`}
          onClick={() => setNavOpen(true)}
          aria-label="Open all sections"
          aria-expanded={navOpen}
        >
          <HrmsIcon name="menu" size={20} />
          <span>More</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="hrms-main">
        <header className="hrms-header">
          <div>
            <h1 className="hrms-page-title">
              {activeTab === 'ess' && 'Employee Self-Service (ESS)'}
              {activeTab === 'leaves' && 'My Leave & Dynamic Balance Management'}
              {activeTab === 'my_expenses' && 'My Expense Claims'}
              {activeTab === 'team' && 'Manager Team View & Attendance'}
              {activeTab === 'team_expenses' && 'Team Expense Claims Review'}
              {activeTab === 'team_performance' && 'Team Performance & Appraisals'}
            </h1>
            <p className="hrms-page-subtitle">Ambrits Training Hub • Personal Faculty Portal</p>
          </div>

          <div className="hrms-header-actions">
            <NotificationBell recipientIds={ownIds(currentFaculty)} />
            {isAdmin && employees.length > 0 && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#6b7280' }}>
                <span style={{ fontWeight: 600 }}>Viewing Persona:</span>
                <select
                  value={currentFaculty?.employeeId || ''}
                  onChange={(e) => setSelectedPersonaId(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#fff', color: '#1f2937', fontWeight: 600 }}
                >
                  {employees.map((emp) => (
                    <option key={emp.employeeId || emp.id} value={emp.employeeId || emp.id}>
                      {emp.name} ({emp.employeeId}) — {emp.department}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Link to={isAdmin ? '/admin' : '/dashboard'} className="hrms-back-btn">← Back to App</Link>
            <button type="button" className="hrms-back-btn hrms-signout-btn" onClick={handleSignOut} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', cursor: 'pointer' }}>
              <HrmsIcon name="logout" size={14} /> Sign Out
            </button>
          </div>
        </header>

        <div className="hrms-tab-content">
          {activeTab === 'ess' && (
            <EmployeeSelfService
              currentEmployee={currentFaculty}
              employees={employees}
              isAdmin={isAdmin}
              loading={employeesLoading}
              isLeaveModalOpen={isLeaveModalOpen}
              onCloseLeaveModal={() => setIsLeaveModalOpen(false)}
              onNavigateToLeaves={() => setActiveTab('leaves')}
            />
          )}
          {activeTab === 'leaves' && (
            <EmployeeLeavePage
              currentEmployee={currentFaculty}
              employees={employees}
            />
          )}

          {activeTab === 'my_expenses' && (
            <ExpenseModule employees={employees} currentEmployee={currentFaculty} userRole="employee" />
          )}
          {activeTab === 'team' && isManager && (
            <TeamManagement
              employees={employees}
              currentEmployee={currentFaculty}
              userRole={isAdmin ? 'admin' : 'manager'}
            />
          )}
          {activeTab === 'team_expenses' && isManager && (
            <ExpenseModule employees={employees} currentEmployee={currentFaculty} userRole="manager" />
          )}
          {activeTab === 'team_performance' && isManager && (
            <PerformanceModule employees={employees} currentEmployee={currentFaculty} userRole="manager" />
          )}
        </div>
      </main>
    </div>
  );
}
