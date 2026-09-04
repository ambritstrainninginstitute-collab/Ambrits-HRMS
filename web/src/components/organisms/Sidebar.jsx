import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './Sidebar.css';

const SVG_ICONS = {
  Dashboard: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z"/></svg>,
  Employees: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V21h14v-4.5C15 14.17 10.33 13 8 13Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V21h6v-4.5c0-2.33-4.67-3.5-7-3.5Z"/></svg>,
  Reports: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h2v8H3v-8Zm4-6h2v14H7V7Zm4 3h2v11h-2V10Zm4-8h2v19h-2V2Zm4 12h2v7h-2v-7Z"/></svg>,
  Notifications: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1l-2-2Z"/></svg>,
  Conversations: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16v12H5.17L4 17.17V4Zm2 4h12v2H6V8Zm0 4h8v2H6v-2Z"/></svg>,
  Settings: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.02 7.02 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 1h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 7.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.83 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.39.32.6.22l2.39-.96c.51.4 1.05.71 1.63.94l.36 2.54c.04.24.25.42.49.42h3.8c.24 0 .45-.18.49-.42l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.22.09.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z"/></svg>,
  Home: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8h5Z"/></svg>,
  History: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M13 3a9 9 0 1 0 8.95 10h-2.02A7 7 0 1 1 13 5v3l4-4-4-4v3Zm-1 5h2v6h-6v-2h4V8Z"/></svg>,
  Requests: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>,
  Profile: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>,
  Logout: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>,
};

const ADMIN_ITEMS = [
  { path: '/admin/dashboard', icon: SVG_ICONS.Dashboard, label: 'Dashboard' },
  { path: '/admin/employees', icon: SVG_ICONS.Employees, label: 'Employees' },
  { path: '/admin/leave-requests', icon: SVG_ICONS.Requests, label: 'Leave Requests' },
  { path: '/admin/reports', icon: SVG_ICONS.Reports, label: 'Reports' },
  { path: '/admin/announcements', icon: SVG_ICONS.Conversations, label: 'Announcements' },
  { path: '/admin/alerts', icon: SVG_ICONS.Notifications, label: 'Alerts' },
  { path: '/admin/settings', icon: SVG_ICONS.Settings, label: 'Settings' }
];

const EMPLOYEE_ITEMS = [
  { path: '/employee/dashboard', icon: SVG_ICONS.Home, label: 'Dashboard' },
  { path: '/employee/history', icon: SVG_ICONS.History, label: 'Attendance History' },
  { path: '/employee/leave-requests', icon: SVG_ICONS.Requests, label: 'Leave Requests' },
  { path: '/employee/announcements', icon: SVG_ICONS.Conversations, label: 'Announcements' },
  { path: '/employee/profile', icon: SVG_ICONS.Profile, label: 'Profile' }
];

const Sidebar = ({ role = 'employee', user, onLogout, isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const items = role === 'admin' ? ADMIN_ITEMS : EMPLOYEE_ITEMS;

  const handleNavigation = (path) => {
    navigate(path);
    if (onClose) onClose();
  };

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose}></div>}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo-wrapper">
            <img src="/logo.jpeg" alt="Ambrits Logo" className="sidebar-logo-img" />
          </div>
          <span className="sidebar-brand">Ambrits Attendance</span>
        </div>
        
        <nav className="sidebar-nav">
          <ul>
            {items.map((item) => (
              <li key={item.path}>
                <button
                  className={`sidebar-nav-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
                  onClick={() => handleNavigation(item.path)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.name || 'Admin'}</div>
              <div className="user-role-badge">{role}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={() => { if (window.confirm('Are you sure you want to sign out?')) onLogout(); }}>
            {SVG_ICONS.Logout} Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
