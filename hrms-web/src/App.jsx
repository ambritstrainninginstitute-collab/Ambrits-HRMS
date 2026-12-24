import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BranchProvider } from './context/BranchContext';
import ToastContainer from './components/Toast';
import BottomNav from './components/BottomNav';
import ErrorBoundary from './components/ErrorBoundary';

// Auth
import LoginScreen from './screens/auth/LoginScreen';
import AimsSsoScreen from './screens/auth/AimsSsoScreen'; // eager: it clears the one-time code from the address bar on load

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
import { isEmbedded } from './modules/hrms/embed';

// New HRMS Modular Portal (Isolated)
// A deploy removes the previous chunks, so an open tab's import can fail once: reload to get the new build.
const route = (load) => lazy(() => load().then(
  (m) => { sessionStorage.removeItem('chunkReload'); return m; },
  (err) => {
    if (sessionStorage.getItem('chunkReload')) throw err;
    sessionStorage.setItem('chunkReload', '1');
    window.location.reload();
    return new Promise(() => {});
  },
));
const HrmsPortal = route(() => import('./modules/hrms/HrmsPortal'));
const ApplyPage = route(() => import('./modules/hrms/components/recruitment/ApplyPage'));
const BgvUploadPage = route(() => import('./modules/hrms/components/recruitment/BgvUploadPage'));

function LoadingScreen() {
  const isHrms = window.location.pathname.startsWith('/hrms') || window.location.hostname.startsWith('hrms.');
  if (isEmbedded()) return ( // inside AIMS: just the circle, no logo
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#FFFFFF' }}>
      <span role="status" aria-label="Loading" className="spinner spinner-dark" style={{ width: 44, height: 44 }} />
    </div>
  );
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

  // ── One-click login from AIMS: signs in itself, so it comes before the loading/auth gates. ──
  if (location.pathname === '/hrms/sso') return <AimsSsoScreen />;

  // ── Public careers apply page — no auth, no app chrome, embeddable in an
  // iframe on the client's own website. Must come before the loading/auth
  // gates below: a signed-out applicant never reaches AuthProvider's user. ──
  if (location.pathname.startsWith('/apply/') || location.pathname.startsWith('/bgv/')) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/apply/:jobId" element={<ApplyPage />} />
          <Route path="/bgv/:token" element={<BgvUploadPage />} />
        </Routes>
      </Suspense>
    );
  }

  if (loading) return <LoadingScreen />;

  // ── Isolated HRMS Enterprise Portal Gateway ──
  if (location.pathname.startsWith('/hrms')) {
    return <Suspense fallback={<LoadingScreen />}><HrmsPortal /></Suspense>;
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<LoginScreen />} />
      </Routes>
    );
  }

  // Complete isolation: redirect all authenticated users directly to HRMS
  return <Navigate to="/hrms" replace />;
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
