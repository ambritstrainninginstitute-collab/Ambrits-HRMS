import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EMPLOYEE_TABS = [
  { path: '/dashboard',     icon: '🏠', label: 'Home' },
  { path: '/history',       icon: '📅', label: 'History' },
  { path: '/leave',         icon: '🌴', label: 'Leave' },
  { path: '/conversations', icon: '💬', label: 'Chat' },
  { path: '/profile',       icon: '👤', label: 'Profile' },
];

const ADMIN_TABS = [
  { path: '/admin',         icon: '📊', label: 'Dashboard' },
  { path: '/employees',     icon: '👥', label: 'Team' },
  { path: '/requests',      icon: '📋', label: 'Requests' },
  { path: '/conversations', icon: '💬', label: 'Chat' },
  { path: '/profile',       icon: '👤', label: 'Profile' },
];

export default function BottomNav() {
  const { profile } = useAuth();
  const location    = useLocation();
  const navigate    = useNavigate();

  const tabs = profile?.role === 'admin' ? ADMIN_TABS : EMPLOYEE_TABS;

  return (
    <nav style={styles.nav}>
      {tabs.map((tab) => {
        const active = location.pathname.startsWith(tab.path);
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            style={{ ...styles.tab, ...(active ? styles.tabActive : {}) }}
          >
            <span style={styles.icon}>{tab.icon}</span>
            <span style={{ ...styles.label, ...(active ? styles.labelActive : {}) }}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

const styles = {
  nav: {
    position: 'fixed',
    bottom: 0, left: 0, right: 0,
    height: 'var(--bottom-nav-h)',
    background: 'var(--surface)',
    borderTop: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    zIndex: 200,
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  tab: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '6px 4px',
    WebkitTapHighlightColor: 'transparent',
  },
  tabActive: {},
  icon: { fontSize: '22px', lineHeight: 1 },
  label: { fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' },
  labelActive: { color: 'var(--primary)' },
};
