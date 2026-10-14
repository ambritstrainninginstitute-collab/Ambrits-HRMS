import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BranchProvider } from './context/BranchContext';
import ToastContainer from './components/Toast';
import BottomNav from './components/BottomNav';
import ErrorBoundary from './components/ErrorBoundary';

// Auth
import LoginScreen from './screens/auth/LoginScreen';

// Admin Pages
import AdminDashboard from './screens/admin/AdminDashboard';
import EmployeeManagement from './screens/admin/EmployeeManagementScreen';
import RequestsScreen from './screens/admin/RequestsScreen';
import ReportsScreen from './screens/admin/ReportsScreen';
import AdminSettingsScreen from './screens/admin/AdminSettingsScreen';
import EmployeeDetailScreen from './screens/admin/EmployeeDetailScreen';

// Employee Pages
import EmployeeDashboard from './screens/employee/EmployeeDashboard';
import HistoryScreen from './screens/employee/HistoryScreen';
import LeaveScreen from './screens/employee/LeaveScreen';
import NotificationsScreen from './screens/employee/NotificationsScreen';

// Shared
import ConversationsScreen from './screens/shared/ConversationsScreen';
import ChatScreen from './screens/shared/ChatScreen';
import ProfileScreen from './screens/shared/ProfileScreen';

// New HRMS Modular Portal (Isolated)
import HrmsPortal from './modules/hrms/HrmsPortal';
import ApplyPage from './modules/hrms/components/recruitment/ApplyPage';

function LoadingScreen() {
  const isHrms = window.location.pathname.startsWith('/hrms') || window.location.hostname.startsWith('hrms.');
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', flexDirection: 'column', gap: 16,
      background: isHrms ? '#FFFFFF' : '#F6F5F1', // the HRMS logo has a white background, so no visible box
    }}>
      {isHrms
        ? <img src="/ambrits_hrms_logo_tight.png" alt="Ambrits HRMS, built on integrity" style={{ width: 'min(260px, 70vw)', height: 'auto' }} />
        : <>
            <img src="/logo.jpeg" alt="Ambrits" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 16 }} />
            <div style={{ fontSize: 18, fontWeight: 800, color: '#0E0E10', letterSpacing: -0.3 }}>Ambrits Attendance</div>
          </>}
      <span className="spinner spinner-dark" style={{ width: 28, height: 28 }} />
    </div>
  );
}

function AppRoutes() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const handler = (e) => {
      if (e.data?.type === 'NAVIGATE' && e.data.url) {
        window.location.href = e.data.url;
      }
    };
    navigator.serviceWorker?.addEventListener('message', handler);
    return () => navigator.serviceWorker?.removeEventListener('message', handler);
  }, []);

  // ── Public careers apply page — no auth, no app chrome, embeddable in an
  // iframe on the client's own website. Must come before the loading/auth
  // gates below: a signed-out applicant never reaches AuthProvider's user. ──
  if (location.pathname.startsWith('/apply/')) {
    return (
      <Routes>
        <Route path="/apply/:jobId" element={<ApplyPage />} />
      </Routes>
    );
  }

  if (loading) return <LoadingScreen />;

  // ── Isolated HRMS Enterprise Portal Gateway ──
  if (location.pathname.startsWith('/hrms')) {
    return <HrmsPortal />;
  }

  // hrms.ambrits.com root → HRMS, not the legacy attendance login/dashboard.
  // Attendance's own domain is untouched — only the hrms subdomain redirects.
  if (location.pathname === '/' && window.location.hostname.startsWith('hrms.')) {
    return <Navigate to="/hrms" replace />;
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<LoginScreen />} />
      </Routes>
    );
  }

  // Logged in on the hrms subdomain but somewhere outside /hrms (e.g. just
  // finished the login screen, which always lands at a non-/hrms path) →
  // send back into HRMS. Any other domain (attendance's own) is untouched.
  if (window.location.hostname.startsWith('hrms.') && !location.pathname.startsWith('/hrms')) {
    return <Navigate to="/hrms" replace />;
  }

  const isAdmin = profile?.role === 'admin' || user.email === 'ambritstraininghub@gmail.com' || user.email === 'ambritstrainninginstitute@gmail.com';
  const inChat = location.pathname.startsWith('/chat/');

  return (
    <div className="app-shell">

      {/* Sidebar/BottomNav */}
      {!inChat && <BottomNav />}

      <div className={`app-main-content ${inChat ? 'no-nav' : ''}`}>
        <Routes>
          {/* Admin Routes */}
          {isAdmin && (
            <>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/employees" element={<EmployeeManagement />} />
              <Route path="/employee-detail" element={<EmployeeDetailScreen />} />
              <Route path="/requests" element={<RequestsScreen />} />
              <Route path="/reports" element={<ReportsScreen />} />
              <Route path="/settings" element={<AdminSettingsScreen />} />
              <Route path="/conversations" element={<ConversationsScreen />} />
              <Route path="/chat/:conversationId" element={<ChatScreen />} />
              <Route path="/profile" element={<ProfileScreen />} />
            </>
          )}

          {/* Employee Routes */}
          {!isAdmin && (
            <>
              <Route path="/dashboard" element={<EmployeeDashboard />} />
              <Route path="/history" element={<HistoryScreen />} />
              <Route path="/reports" element={<ReportsScreen />} />
              <Route path="/leave" element={<LeaveScreen />} />
              <Route path="/notifications" element={<NotificationsScreen />} />
              <Route path="/conversations" element={<ConversationsScreen />} />
              <Route path="/chat/:conversationId" element={<ChatScreen />} />
              <Route path="/profile" element={<ProfileScreen />} />
            </>
          )}

          {/* Default Redirects */}
          <Route path="/" element={<Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />} />
          <Route path="*" element={<Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <BranchProvider>
            <ToastContainer />
            <AppRoutes />
          </BranchProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
