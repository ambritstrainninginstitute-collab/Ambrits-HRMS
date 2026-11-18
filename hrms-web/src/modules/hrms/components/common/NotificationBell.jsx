import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HrmsIcon from './HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';

const ago = (ts) => {
  const ms = ts?.toMillis?.() ?? (ts ? new Date(ts).getTime() : 0);
  if (!ms) return '';
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

/**
 * Header bell. `recipientIds` = the ids this viewer receives for: a staff
 * member's ownIds(emp), or [HR_INBOX] for HR. Live via onSnapshot, so an
 * approval appears without a reload.
 */
export default function NotificationBell({ recipientIds = [] }) {
  const [all, setItems] = useState([]);
  const [gone, setGone] = useState(() => new Set()); // opened this session: hidden at once
  const items = all.filter((n) => !gone.has(n.id));
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const navigate = useNavigate();
  const key = recipientIds.join(',');

  useEffect(() => db.subscribeToNotifications(recipientIds, setItems), [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const unread = items.filter((n) => !n.read).length;

  const openItem = (n) => {
    setGone((g) => new Set(g).add(n.id)); // vanishes at once; the live list drops it when the delete lands
    db.dismissNotification(n.id).catch(() => setGone((g) => { const x = new Set(g); x.delete(n.id); return x; }));
    setOpen(false);
    if (/^\/(?![/\\])/.test(n.link || '')) navigate(n.link); // any staff member can notify HR: only follow in-app paths, never //host or /\host
  };

  return (
    <div className="hrms-bell" ref={boxRef}>
      <button
        type="button"
        className="hrms-bell-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        data-testid="notification-bell"
      >
        <HrmsIcon name="bell" size={18} />
        {unread > 0 && <span className="hrms-bell-count" data-testid="notification-count">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="hrms-bell-panel" role="menu">
          <div className="hrms-bell-head">Notifications</div>
          {items.length === 0 && <div className="hrms-kanban-empty">You're all caught up</div>}
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              role="menuitem"
              className={`hrms-bell-item ${n.read ? '' : 'unread'}`}
              onClick={() => openItem(n)}
              data-testid={`notification-${n.id}`}
            >
              <strong>{n.title}</strong>
              {n.body && <span>{n.body}</span>}
              <small>{ago(n.createdAt)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
