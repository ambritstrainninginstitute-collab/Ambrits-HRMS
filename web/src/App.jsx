import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ToastContainer from './components/Toast';
import BottomNav from './components/BottomNav';
import InstallPrompt from './components/InstallPrompt';
import AdminGuard from './components/AdminGuard';

// Screens
import LoginScreen           from './screens/auth/LoginScreen';
import EmployeeDashboard     from './screens/employee/EmployeeDashboard';
import HistoryScreen         from './screens/employee/HistoryScreen';
import LeaveScreen           from './screens/employee/LeaveScreen';
import AdminDashboard        from './screens/admin/AdminDashboard';
import EmployeeManagement    from './screens/admin/EmployeeManagementScreen';
import RequestsScreen        from './screens/admin/RequestsScreen';
import ReportsScreen         from './screens/admin/ReportsScreen';
import AdminSettingsScreen   from './screens/admin/AdminSettingsScreen';
import EmployeeDetailScreen  from './screens/admin/EmployeeDetailScreen';
import ConversationsScreen   from './screens/shared/ConversationsScreen';
import ChatScreen            from './screens/shared/ChatScreen';
import ProfileScreen         from './screens/shared/ProfileScreen';

// Wrapper for EmployeeDetailScreen (gets employee from router state)
function EmployeeDetailWrapper() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const employee  = location.state?.employee;
  if (!employee) return <Navigate to="/employees" replace />;
  return <EmployeeDetailScreen employee={employee} onBack={() => navigate(-1)} />;
}

// Wrapper for AdminSettingsScreen
function AdminSettingsWrapper() {
  const navigate = useNavigate();
  return <AdminSettingsScreen onBack={() => navigate(-1)} />;
}

// Wrapper for ReportsScreen
function ReportsWrapper() {
  const navigate = useNavigate();
  return <ReportsScreen onBack={() => navigate(-1)} />;
}

function AppRoutes() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  // Listen for service worker navigation requests (from notification clicks)
  useEffect(() => {
    const handler = (e) => {
      if (e.data?.type === 'NAVIGATE' && e.data.url) {
        window.location.href = e.data.url;
      }
    };
    navigator.serviceWorker?.addEventListener('message', handler);
    return () => navigator.serviceWorker?.removeEventListener('message', handler);
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16, background: '#F8FAFC' }}>
        <img src="/logo.jpeg" alt="Ambrits" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 16 }} />
        <div style={{ fontSize: 16, fontWeight: 800, color: '#004AAD', letterSpacing: -0.3 }}>Ambrits Attendance</div>
        <span className="spinner spinner-dark" style={{ width: 28, height: 28 }} />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <Routes>
        <Route path="*" element={<LoginScreen />} />
      </Routes>
    );
  }

  const isAdmin = profile.role === 'admin';
  const inChat  = location.pathname.startsWith('/chat/');

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #F0F4FA 0%, #FFFFFF 100%)',
      position: 'relative'
    }}>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Routes>
        {/* Employee routes */}
        {!isAdmin && (
          <>
            <Route path="/dashboard"     element={<EmployeeDashboard />} />
            <Route path="/history"       element={<HistoryScreen />} />
            <Route path="/leave"         element={<LeaveScreen />} />
          </>
        )}

        {/* Admin routes — wrapped in AdminGuard for server-side-mirrored RBAC */}
        <Route path="/admin"           element={<AdminGuard><AdminDashboard /></AdminGuard>} />
        <Route path="/employees"       element={<AdminGuard><EmployeeManagement /></AdminGuard>} />
        <Route path="/requests"        element={<AdminGuard><RequestsScreen /></AdminGuard>} />
        <Route path="/reports"         element={<AdminGuard><ReportsWrapper /></AdminGuard>} />
        <Route path="/settings"        element={<AdminGuard><AdminSettingsWrapper /></AdminGuard>} />
        <Route path="/employee-detail" element={<AdminGuard><EmployeeDetailWrapper /></AdminGuard>} />

        {/* Shared */}
        <Route path="/conversations"          element={<ConversationsScreen />} />
        <Route path="/chat/:conversationId"   element={<ChatScreen />} />
        <Route path="/profile"               element={<ProfileScreen />} />

        {/* Default redirects */}
        <Route path="/"  element={<Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />} />
        <Route path="*"  element={<Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />} />
      </Routes>

      {/* Bottom nav — hidden inside chat screen */}
      {!inChat && <BottomNav />}
      <InstallPrompt />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastContainer />
        <AppRoutesWrapper />
      </AuthProvider>
    </BrowserRouter>
  );
}

function AppRoutesWrapper() {
  return <AppRoutes />;
}
