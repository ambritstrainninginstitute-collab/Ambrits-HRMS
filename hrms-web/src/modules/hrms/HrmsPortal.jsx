import React, { lazy } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
// Loaded on their route; App's Suspense (the HRMS loading screen) covers the wait.
const HrmsAdminPortal = lazy(() => import('./HrmsAdminPortal'));
const HrmsEmployeePortal = lazy(() => import('./HrmsEmployeePortal'));
// These stylesheets still load with this gateway, in this order, as before the portals were split off: the
// "No modules assigned" screen uses the portal's buttons, and HR Letters' dialogs use FormEditor's .hrms-job-form-modal.
import './components/recruitment/FormEditor.css';
import './HrmsPortal.css';
import { HrmsConfigProvider } from './config/HrmsConfig';
import { EmployeeProvider } from './context/EmployeeContext';
import PushOptIn from './components/common/PushOptIn';
import { accessFor, seesStaff, ROLE_RESTRICTED } from './config/accessControl';
import { logClientError } from '../../services/errorLog';

class HrmsErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('[HRMS ErrorBoundary] Uncaught render error:', error, info);
    logClientError(error, 'boundary');
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px 20px', maxWidth: '600px', margin: '40px auto', textAlign: 'center', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', border: '1px solid #fee2e2' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚠️</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#dc2626', margin: '0 0 8px' }}>HRMS Module Encountered an Issue</h2>
          <p style={{ fontSize: '14px', color: '#6b7280', margin: '0 0 20px' }}>
            {this.state.error?.message || 'An unexpected rendering error occurred in this view.'}
          </p>
          <button
            type="button"
            style={{ padding: '8px 20px', background: '#1f2937', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' }}
            onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
          >
            Reload HRMS
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * HrmsPortal — Gateway router for Ambrits HRMS.
 * SECURITY: Requires authenticated user. Unauthenticated → /login redirect.
 * Admin check: profile.role === 'admin' OR known admin emails. Never !user.
 */
export default function HrmsPortal() {
  const location = useLocation();
  const { user, profile, loading, logout } = useAuth();

  React.useEffect(() => {
    const prev = document.title;
    document.title = 'Ambrits HRMS';
    return () => { document.title = prev; };
  }, []);

  // ── Auth Gate: Block unauthenticated access to entire /hrms/* ──
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F6F5F1' }}>
        <span className="spinner spinner-dark" style={{ width: 28, height: 28 }} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // ── FIXED: Removed `!user` — only authenticated admin emails/roles get admin ──
  const isAdmin =
    profile?.role === 'admin' ||
    user.email === 'ambritstraininghub@gmail.com' ||
    user.email === 'ambritstrainninginstitute@gmail.com';

  const path = location.pathname.toLowerCase();

  const isEmpPortal =
    path.startsWith('/hrms/portal') ||
    path.startsWith('/hrms/ess') ||
    path === '/hrms/employee' ||
    path.startsWith('/hrms/employee/');

  // Restricted admin (e.g. the hiring manager): the admin portal, but only the modules its login was given.
  const access = isAdmin ? null : accessFor(profile);
  if (access) {
    if (access.size === 0) {
      return (
        <div style={{ padding: '60px 20px', textAlign: 'center', fontFamily: 'Poppins, sans-serif' }}>
          <h2 style={{ margin: '0 0 8px' }}>No modules assigned</h2>
          <p style={{ color: '#6b7280', margin: '0 0 20px' }}>Ask the owner to give this login access.</p>
          <button type="button" className="hrms-btn-sm btn-undo" onClick={() => logout().catch(() => {})}>Sign out</button>
        </div>
      );
    }
    // Staff given sections (employee, team lead) still have their own portal; a separate login has none.
    const hasOwnPortal = profile?.role !== ROLE_RESTRICTED;
    const ownPortal = hasOwnPortal && isEmpPortal;
    // key: the portal's screens load their data once, for the sections held at mount, so a toggle has to reload them.
    return (
      <HrmsErrorBoundary>
        <EmployeeProvider watchUsers={!ownPortal && seesStaff(access)}>
          <HrmsConfigProvider>{ownPortal ? <HrmsEmployeePortal /> : <HrmsAdminPortal key={[...access].sort().join()} access={access} ownPortalLink={hasOwnPortal} />}</HrmsConfigProvider>
        </EmployeeProvider>
        <PushOptIn uid={user.uid} />
      </HrmsErrorBoundary>
    );
  }

  // ── HARD SECURITY GATE: Non-admins can NEVER view Admin Portal ──
  if (!isAdmin) {
    if (!isEmpPortal) {
      return <Navigate to="/hrms/portal/ess" replace />;
    }
    return (
      <HrmsErrorBoundary>
        <EmployeeProvider>
          <HrmsConfigProvider>
            <HrmsEmployeePortal />
          </HrmsConfigProvider>
        </EmployeeProvider>
        <PushOptIn uid={user.uid} />
      </HrmsErrorBoundary>
    );
  }

  // Admin routing
  let content;
  if (isEmpPortal) {
    content = <HrmsEmployeePortal />;
  } else {
    content = <HrmsAdminPortal />;
  }

  return (
    <HrmsErrorBoundary>
      <EmployeeProvider watchUsers>
        <HrmsConfigProvider>{content}</HrmsConfigProvider>
      </EmployeeProvider>
      <PushOptIn uid={user.uid} />
    </HrmsErrorBoundary>
  );
}
