import React from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import './EmployeeHeader.css';

const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#0284C7'];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

export default function EmployeeHeader({ title }) {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const firstName = (profile?.name || 'Employee').split(' ')[0];
  const initials = (profile?.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const bg = avatarColor(profile?.name || '');

  return (
    <div className="emp-greeting-bar" data-testid="employee-header">
      <div className="greeting-left" onClick={() => navigate('/profile')}>
        <div className="greeting-avatar" style={{ background: bg + '20', color: bg, borderColor: bg + '40' }}>
          {initials}
        </div>
        <div className="greeting-text">
          <div className="greeting-name greeting" data-testid="greeting-name">Hello, {firstName}</div>
          <div className="greeting-date current-date" data-testid="greeting-date">{format(new Date(), 'EEEE, dd MMM yyyy')}</div>
          <div className="digital-clock" data-testid="digital-clock" style={{ fontSize: 12, color: 'var(--text-muted, #7A7A82)', marginTop: 2 }}>{format(new Date(), 'hh:mm:ss a')}</div>
        </div>
      </div>
    </div>
  );
}
