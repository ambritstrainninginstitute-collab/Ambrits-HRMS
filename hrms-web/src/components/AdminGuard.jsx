import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * AdminGuard
 *
 * Wraps admin-only routes. Redirects non-admins to /dashboard.
 * Usage in App.jsx:
 *   <Route path="/admin" element={<AdminGuard><AdminDashboard /></AdminGuard>} />
 */
export default function AdminGuard({ children }) {
  const { profile, loading } = useAuth();

  if (loading) return null; // Auth still resolving — render nothing (spinner handled by parent)

  const isAdmin = profile?.role === 'admin' || profile?.canManageAttendance === true;

  if (!isAdmin) {
    // Non-admin attempting to access admin route — hard redirect
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
