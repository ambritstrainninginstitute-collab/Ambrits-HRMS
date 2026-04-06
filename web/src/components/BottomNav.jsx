import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LeaveService from '../services/LeaveService';
import ChatService from '../services/ChatService';

const EMPLOYEE_TABS = [
  { path: '/dashboard',     icon: '🏠', label: 'Home' },
  { path: '/history',       icon: '📅', label: 'History' },
  { path: '/leave',         icon: '🌴', label: 'Leave' },
  { path: '/conversations', icon: '💬', label: 'Chat', chatBadge: true },
  { path: '/profile',       icon: '👤', label: 'Profile' },
];

const ADMIN_TABS = [
  { path: '/admin',         icon: '📊', label: 'Dashboard' },
  { path: '/employees',     icon: '👥', label: 'Team' },
  { path: '/reports',       icon: '📈', label: 'Reports' },
  { path: '/requests',      icon: '📋', label: 'Requests', badge: true },
  { path: '/conversations', icon: '💬', label: 'Chat', chatBadge: true },
  { path: '/profile',       icon: '👤', label: 'Profile' },
];

export default function BottomNav() {
  const { profile } = useAuth();
  const location    = useLocation();
  const navigate    = useNavigate();
  const [badge,     setBadge]     = useState(0);
  const [chatBadge, setChatBadge] = useState(0);

  // Subscribe to request badge for admin
  useEffect(() => {
    if (profile?.role !== 'admin') return;
    let pending = 0, unread = 0;
    const update = () => setBadge(pending + unread);
    const u1 = LeaveService.subscribePendingCount((n) => { pending = n; update(); });
    const u2 = LeaveService.subscribeUnreadAlertsCount((n) => { unread = n; update(); });
    return () => { u1(); u2(); };
  }, [profile?.role]);

  // Subscribe to unread chat count
  useEffect(() => {
    if (!profile?.id) return;
    return ChatService.subscribeTotalUnreadCount(profile.id, setChatBadge);
  }, [profile?.id]);

  const tabs = profile?.role === 'admin' ? ADMIN_TABS : EMPLOYEE_TABS;

  return (
    <nav style={styles.nav}>
      {tabs.map((tab) => {
        const active = location.pathname === tab.path ||
          (tab.path !== '/' && location.pathname.startsWith(tab.path));
        return (
          <button key={tab.path} onClick={() => navigate(tab.path)}
            style={{ ...styles.tab, ...(active ? styles.tabActive : {}) }}>
            <div style={{ position: 'relative', display: 'inline-flex' }}>
              <span style={styles.icon}>{tab.icon}</span>
              {tab.badge && badge > 0 && (
                <span style={styles.badge}>{badge > 9 ? '9+' : badge}</span>
              )}
              {tab.chatBadge && chatBadge > 0 && (
                <span style={styles.badge}>{chatBadge > 9 ? '9+' : chatBadge}</span>
              )}
            </div>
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
    padding: '6px 2px',
    WebkitTapHighlightColor: 'transparent',
    minWidth: 0,
  },
  tabActive: {},
  icon:  { fontSize: '20px', lineHeight: 1 },
  label: { fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' },
  labelActive: { color: 'var(--primary)' },
  badge: {
    position: 'absolute', top: -4, right: -6,
    background: '#DC2626', color: '#fff',
    borderRadius: '50%', width: 14, height: 14,
    fontSize: 8, fontWeight: 800,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: '1.5px solid var(--surface)',
  },
};
