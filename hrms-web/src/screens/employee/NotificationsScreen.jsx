import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LeaveService from '../../services/LeaveService';
import ChatService from '../../services/ChatService';
import { format } from 'date-fns';
import './NotificationsScreen.css';

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (ts?.toMillis) return ts.toMillis();
  if (ts?.seconds) return ts.seconds * 1000;
  return 0;
}

export default function NotificationsScreen() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [leaveItems, setLeaveItems] = useState([]);
  const [broadcastMsgs, setBroadcastMsgs] = useState([]);

  // Leave approvals/rejections (history)
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!user?.uid) { setLeaveItems([]); setLoading(false); return; }
      try {
        const docs = await LeaveService.getEmployeeLeaveHistory(user.uid, 80);
        const resolved = docs
          .filter(r => r?.status === 'approved' || r?.status === 'rejected')
          .map(r => ({
            id: `leave:${r.id}`,
            type: 'leave',
            title: r.status === 'approved' ? 'Leave Approved' : 'Leave Rejected',
            subtitle: r.adminRemark ? `Admin: ${r.adminRemark}` : null,
            time: toMillis(r.resolvedAt) || toMillis(r.requestedAt),
            meta: r,
          }));
        resolved.sort((a, b) => (b.time || 0) - (a.time || 0));
        if (alive) setLeaveItems(resolved);
      } catch (e) {
        if (alive) setLeaveItems([]);
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, [user?.uid]);

  // Announcements (broadcast channel)
  useEffect(() => {
    if (!user?.uid) { setBroadcastMsgs([]); return; }
    const unsub = ChatService.listenMessages('broadcast', (msgs) => {
      const last = (msgs ?? []).slice(-30);
      setBroadcastMsgs(last);
    });
    return () => unsub && unsub();
  }, [user?.uid]);

  const missedCheckoutItem = useMemo(() => {
    const v = profile?.lastMissedCheckoutVerification;
    if (!v?.verifiedAt || !v?.date || !v?.action) return null;
    const ok = v.action === 'approve';
    return {
      id: 'missed-checkout:last',
      type: 'missed_checkout',
      title: ok ? 'Missed Checkout Approved' : 'Missed Checkout Corrected',
      subtitle: v.adminRemark ? `Admin: ${v.adminRemark}` : null,
      time: toMillis(v.verifiedAt),
      meta: v,
    };
  }, [profile?.lastMissedCheckoutVerification]);

  const announcementItems = useMemo(() => {
    const items = (broadcastMsgs ?? []).map(m => ({
      id: `broadcast:${m.id ?? m.timestamp ?? Math.random()}`,
      type: 'announcement',
      title: 'Announcement',
      subtitle: m.text || '',
      time: m.timestamp || 0,
      meta: m,
    }));
    items.sort((a, b) => (b.time || 0) - (a.time || 0));
    return items;
  }, [broadcastMsgs]);

  const feed = useMemo(() => {
    const all = [];
    if (missedCheckoutItem) all.push(missedCheckoutItem);
    all.push(...leaveItems);
    all.push(...announcementItems);
    all.sort((a, b) => (b.time || 0) - (a.time || 0));
    return all;
  }, [missedCheckoutItem, leaveItems, announcementItems]);

  return (
    <div className="mobile-notifications-screen" data-testid="notifications-screen">
      {/* Header */}
      <div className="mobile-app-header" data-testid="notifications-header">
        <div>
          <div className="header-brand-top">My</div>
          <div className="header-brand-bottom">Notifications</div>
        </div>
        <div className="header-date-badge" data-testid="notifications-count">{feed.length} Alerts</div>
      </div>

      <div className="notifications-scroll-content" data-testid="notifications-list">
        {loading ? (
          <div data-testid="notifications-loading" style={{ padding: 40, textAlign: 'center', color: '#7A7A82' }}>Loading notifications...</div>
        ) : feed.length === 0 ? (
          <div data-testid="notifications-empty" style={{ padding: 40, textAlign: 'center', color: '#7A7A82' }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0E0E10', marginBottom: 6 }}>No notifications yet</div>
            <div style={{ fontSize: 13 }}>Announcements, leave updates, and admin actions appear here.</div>
          </div>
        ) : (
          feed.map(item => (
            <div
              key={item.id}
              className="notif-feed-card"
              data-testid={item.type === 'announcement' ? 'notification-card-announcement' : 'notification-card-standard'}
              onClick={() => {
                if (item.type === 'announcement') {
                  navigate('/chat/broadcast');
                }
              }}
            >
              <div className="notif-card-top" data-testid="notification-card-top">
                <div className="notif-card-title" data-testid="notification-card-title">{item.title}</div>
                <div className="notif-card-time" data-testid="notification-card-time">
                  {item?.meta?.date ? item.meta.date : (item.time ? (() => { try { return format(new Date(item.time), 'MMM d, hh:mm a'); } catch { return ''; } })() : '')}
                </div>
              </div>
              {!!item.subtitle && <div className="notif-card-sub" data-testid="notification-card-subtitle">{item.subtitle}</div>}
              {item.type === 'announcement' && (
                <div className="notif-card-hint" data-testid="notification-card-hint">Tap to open announcements &rarr;</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
