import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ToastContainer from './components/Toast';
import BottomNav from './components/BottomNav';
import InstallPrompt from './components/InstallPrompt';

// Screens
import LoginScreen         from './screens/auth/LoginScreen';
import EmployeeDashboard   from './screens/employee/EmployeeDashboard';
import HistoryScreen       from './screens/employee/HistoryScreen';
import LeaveScreen         from './screens/employee/LeaveScreen';
import AdminDashboard      from './screens/admin/AdminDashboard';
import EmployeeManagement  from './screens/admin/EmployeeManagementScreen';
import RequestsScreen      from './screens/admin/RequestsScreen';
import ConversationsScreen from './screens/shared/ConversationsScreen';
import ChatScreen          from './screens/shared/ChatScreen';
import ProfileScreen       from './screens/shared/ProfileScreen';

function AppRoutes() {
  const { user, profile, loading } = useAuth();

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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
        <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#fff', fontWeight: 800 }}>A</div>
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

  return (
    <>
      <Routes>
        {/* Employee routes */}
        {!isAdmin && (
          <>
            <Route path="/dashboard"     element={<EmployeeDashboard />} />
            <Route path="/history"       element={<HistoryScreen />} />
            <Route path="/leave"         element={<LeaveScreen />} />
          </>
        )}

        {/* Admin routes */}
        {isAdmin && (
          <>
            <Route path="/admin"     element={<AdminDashboard />} />
            <Route path="/employees" element={<EmployeeManagement />} />
            <Route path="/requests"  element={<RequestsScreen />} />
          </>
        )}

        {/* Shared */}
        <Route path="/conversations" element={<ConversationsScreen />} />
        <Route path="/chat/:conversationId" element={<ChatScreen />} />
        <Route path="/profile"       element={<ProfileScreen />} />

        {/* Default redirects */}
        <Route path="/" element={<Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />} />
        <Route path="*" element={<Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />} />
      </Routes>

      {/* Bottom nav — hidden inside chat screen (it has its own header/back) */}
      {!window.location.pathname.startsWith('/chat/') && <BottomNav />}
      <InstallPrompt />
    </>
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

// Wrapper so BottomNav can use the router context
function AppRoutesWrapper() {
  return <AppRoutes />;
}
