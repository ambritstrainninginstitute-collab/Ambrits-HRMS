import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LeaveService from '../../services/LeaveService';
import './TopBar.css';

const TopBar = ({ title, onMenuToggle }) => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    const unsub = LeaveService.subscribeUnreadAlerts(alerts => {
      setUnreadCount(alerts ? alerts.length : 0);
    });
    return () => unsub();
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="mobile-menu-btn" onClick={onMenuToggle}>
          ☰
        </button>
        <h1 className="topbar-title">{title}</h1>
      </div>
      
      <div className="topbar-right">
        <button 
          className="notification-btn"
          onClick={() => navigate(isAdmin ? '/requests' : '/notifications')}
          title="Notifications & Alerts"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1l-2-2Z"/>
          </svg>
          {unreadCount > 0 && (
            <span className="notification-badge">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};

export default TopBar;
