import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import HrmsAdminPortal from './HrmsAdminPortal';
import HrmsEmployeePortal from './HrmsEmployeePortal';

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

  // Explicit route matches
  if (path.startsWith('/hrms/portal')) {
    return <HrmsEmployeePortal />;
  }

  if (path.startsWith('/hrms/admin')) {
    return <HrmsAdminPortal />;
  }

  // Root /hrms gateway: Smart redirect based on authenticated persona
  if (isAdmin) {
    return <HrmsAdminPortal />;
  }

  return <HrmsEmployeePortal />;
}
