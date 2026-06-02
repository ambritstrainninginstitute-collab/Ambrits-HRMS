import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LeaveService from '../services/LeaveService';
import ChatService from '../services/ChatService';

const Icon = ({ name, active }) => {
  const color = active ? '#FFFFFF' : 'rgba(255,255,255,0.6)';
  switch (name) {
    case 'dashboard': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect>
        <rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect>
      </svg>
    );
    case 'team': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
      </svg>
    );
    case 'history':
    case 'schedule': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line>
        <line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>
      </svg>
    );
    case 'reports': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line>
      </svg>
    );
    case 'requests': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
      </svg>
    );
    case 'leave': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>
      </svg>
    );
    case 'chat': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
    );
    case 'settings': return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
      </svg>
    );
    default: return null;
  }
};

const EMPLOYEE_TABS = [
  { path: '/dashboard',     icon: 'dashboard', label: 'Home' },
  { path: '/history',       icon: 'history',   label: 'History' },
  { path: '/leave',         icon: 'leave',     label: 'Leave' },
  { path: '/conversations', icon: 'chat',      label: 'Chat', chatBadge: true },
  { path: '/settings',      icon: 'settings',  label: 'Settings' },
];

const ADMIN_TABS = [
  { path: '/admin',         icon: 'dashboard', label: 'Dashboard' },
  { path: '/employees',     icon: 'team',      label: 'Team' },
  { path: '/reports',       icon: 'reports',   label: 'Reports' },
  { path: '/conversations', icon: 'chat',      label: 'Chat', chatBadge: true },
  { path: '/settings',      icon: 'settings',  label: 'Settings' },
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
            <div style={{ position: 'relative', display: 'inline-flex', marginBottom: 2 }}>
              <Icon name={tab.icon} active={active} />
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
    height: 72,
    background: '#004AAD',
    display: 'flex',
    alignItems: 'center',
    zIndex: 200,
    paddingBottom: 'env(safe-area-inset-bottom)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    boxShadow: '0 -4px 20px rgba(0,74,173,0.15)',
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
    padding: '8px 2px',
    WebkitTapHighlightColor: 'transparent',
    minWidth: 0,
  },
  tabActive: {
    opacity: 1,
  },
  icon:  { fontSize: '20px', lineHeight: 1 },
  label: { fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.6)', whiteSpace: 'nowrap' },
  labelActive: { color: '#FFFFFF' },
  badge: {
    position: 'absolute', top: -2, right: -4,
    background: '#FF3B30', color: '#fff',
    borderRadius: '50%', width: 15, height: 15,
    fontSize: 9, fontWeight: 800,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: '1.5px solid #004AAD',
  },
};
