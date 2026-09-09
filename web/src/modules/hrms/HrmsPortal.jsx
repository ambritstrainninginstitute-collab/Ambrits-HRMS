import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import HrmsAdminPortal from './HrmsAdminPortal';
import HrmsEmployeePortal from './HrmsEmployeePortal';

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
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px 20px', maxWidth: '600px', margin: '40px auto', textAlign: 'center', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', border: '1px solid #fee2e2' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚠️</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#dc2626', margin: '0 0 8px' }}>HRMS Module Encountered an Issue</h2>
          <p style={{ fontSize: '14px', color: '#64748b', margin: '0 0 20px' }}>
            {this.state.error?.message || 'An unexpected rendering error occurred in this view.'}
          </p>
          <button
            type="button"
            style={{ padding: '8px 20px', background: '#1e293b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' }}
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
 * Cleanly isolates Admin Management (/hrms/admin) from Employee Self-Service (/hrms/portal).
 */
export default function HrmsPortal() {
  const location = useLocation();
  const { user, profile } = useAuth();

  const isAdmin =
    profile?.role === 'admin' ||
    user?.email === 'ambritstraininghub@gmail.com' ||
    user?.email === 'ambritstrainninginstitute@gmail.com';

  const path = location.pathname.toLowerCase();

  let content;
  // Explicit route matches
  if (path.startsWith('/hrms/portal')) {
    content = <HrmsEmployeePortal />;
  } else if (path.startsWith('/hrms/admin')) {
    content = isAdmin ? <HrmsAdminPortal /> : <HrmsEmployeePortal />;
  } else if (isAdmin) {
    content = <HrmsAdminPortal />;
  } else {
    content = <HrmsEmployeePortal />;
  }

  return <HrmsErrorBoundary>{content}</HrmsErrorBoundary>;
}
