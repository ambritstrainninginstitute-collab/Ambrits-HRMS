import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import AttendanceService from '../../services/AttendanceService';
import { firestore } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { toast } from '../../components/Toast';

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

function fmtTime(ts) {
  if (!ts) return '';
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts?.seconds ? ts.seconds * 1000 : ts);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000)  return 'now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();
    }
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}-${month}-${d.getFullYear()}`;
  } catch { return ''; }
}

export default function ConversationsScreen() {
  const { profile } = useAuth();
  const navigate    = useNavigate();
  const isAdmin     = profile?.role === 'admin';

  const [convs,          setConvs]          = useState([]);
  const [broadcastConv,  setBroadcastConv]  = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [users,          setUsers]          = useState([]);
  const [showNew,        setShowNew]        = useState(false);
  const [creating,       setCreating]       = useState(false);
  const [searchUser,     setSearchUser]     = useState('');
  const [searchConv,     setSearchConv]     = useState('');
  const [attendance,     setAttendance]     = useState({});

  // Subscribe to today's attendance for status dots
  useEffect(() => {
    return AttendanceService.subscribeToTodayAll((recs) => {
      const map = {};
      recs.forEach((r) => { map[r.userId || r.employeeId] = r; });
      setAttendance(map);
    });
  }, []);

  // Subscribe to conversations
  useEffect(() => {
    if (!profile?.id) return;
    const unsub = ChatService.subscribeToConversations(profile.id, (data) => {
      setConvs(data.filter((c) => c.id !== ChatService.getBroadcastChannelId()));
      setLoading(false);
    });
    return unsub;
  }, [profile?.id]);

  // Subscribe to broadcast channel
  useEffect(() => {
    const unsub = ChatService.subscribeToBroadcastChannel((bc) => setBroadcastConv(bc));
    return unsub;
  }, []);

  const loadUsers = async () => {
    const snap = await getDocs(collection(firestore, COLLECTIONS.USERS));
    setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((u) => u.id !== profile?.id));
    setShowNew(true);
  };

  const startConversation = async (otherUser) => {
    setCreating(true);
    try {
      const conv = await ChatService.getOrCreateConversation(
        profile.id, profile.name,
        otherUser.id, otherUser.name,
      );
      navigate(`/chat/${conv.id}`);
    } catch {
      toast.error('Failed to open chat.');
    } finally {
      setCreating(false);
      setShowNew(false);
    }
  };

  const openBroadcast = async () => {
    if (isAdmin && !broadcastConv) {
      // Create broadcast channel
      await ChatService.getOrCreateBroadcastChannel(profile.id, profile.name);
    }
    navigate(`/chat/${ChatService.getBroadcastChannelId()}`);
  };

  const filteredUsers = users.filter((u) => {
    const s = searchUser.toLowerCase();
    return !s || u.name?.toLowerCase().includes(s) || u.role?.toLowerCase().includes(s);
  });

  // Filter conversations by search
  const filteredConvs = convs.filter((conv) => {
    if (!searchConv.trim()) return true;
    const otherId   = (conv.participants || conv.participantIds)?.find((id) => id !== profile?.id);
    const otherName = conv.participantNames?.[otherId] || '';
    return otherName.toLowerCase().includes(searchConv.toLowerCase());
  });

  return (
    <div className="page" style={{ background: 'var(--primary)' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px' }}>
        <div>
          <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 600, letterSpacing: 0.5 }}>TEAM</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>Messages</div>
        </div>
      </div>

      <div className="page-scroll" style={{ 
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)',
        minHeight: 'calc(100vh - 100px)',
        position: 'relative',
        paddingBottom: 80
      }}>
        {/* Search */}
        <div style={{ padding: '20px 16px 0' }}>
          <input
            className="input"
            placeholder="🔍  Search messages..."
            value={searchConv}
            onChange={(e) => setSearchConv(e.target.value)}
          />
        </div>

        {/* Broadcast channel — pinned at top */}
        {(isAdmin || broadcastConv) && (
          <div style={{ padding: '12px 16px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <span style={{ fontSize: 14 }}>📌</span>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: 0.5 }}>PINNED</span>
            </div>
            <BroadcastRow
              conv={broadcastConv}
              isAdmin={isAdmin}
              userId={profile?.id}
              onClick={openBroadcast}
            />
          </div>
        )}

        {/* Direct Messages label */}
        <div style={{ padding: '16px 16px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>💬</span>
          <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: 0.5 }}>DIRECT MESSAGES</span>
        </div>

        {/* Direct conversations */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
        ) : filteredConvs.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: 32 }}>
            <div className="icon">💬</div>
            <div className="title">{searchConv ? 'No matches' : 'No direct messages'}</div>
            <div className="sub">{searchConv ? 'Try a different search.' : 'Start a conversation with a teammate.'}</div>
          </div>
        ) : (
          <div style={{ padding: '8px 16px 0' }}>
            {filteredConvs.map((conv) => {
              const otherId   = (conv.participants || conv.participantIds)?.find((id) => id !== profile?.id);
              const otherName = conv.participantNames?.[otherId] || 'Unknown';
              return (
                <ConvRow
                  key={conv.id}
                  name={otherName}
                  lastMessage={conv.lastMessage}
                  lastMessageTime={conv.lastMessageTime || conv.lastMessageAt}
                  unreadCount={conv.unreadCount?.[profile?.id] || 0}
                  status={attendance[otherId]}
                  onClick={() => navigate(`/chat/${conv.id}`)}
                />
              );
            })}
          </div>
        )}

        {/* Floating + New Chat button */}
        <button onClick={loadUsers}
          style={{
            position: 'fixed', bottom: 80, right: 20,
            width: 52, height: 52, borderRadius: '50%',
            background: 'var(--primary)', color: '#fff',
            border: 'none', fontSize: 26, fontWeight: 300,
            cursor: 'pointer', boxShadow: '0 4px 16px rgba(0,74,173,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 50
          }}>
          +
        </button>
      </div>

      {/* New conversation modal */}
      {showNew && (
        <div className="modal-overlay modal-center" onClick={() => setShowNew(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>New Message</h3>
            <input
              className="input"
              placeholder="Search people..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              style={{ marginBottom: 12 }}
            />

            {/* Broadcast option for admin */}
            {isAdmin && (
              <div
                onClick={() => { setShowNew(false); openBroadcast(); }}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, background: '#EFF6FF', marginBottom: 10, cursor: 'pointer' }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🎙️</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Announcements</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Broadcast to all employees</div>
                </div>
              </div>
            )}

            {filteredUsers.map((u) => {
              const initials = (u.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
              return (
                <div key={u.id}
                  onClick={() => !creating && startConversation(u)}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, marginBottom: 6, border: '1px solid var(--border)', cursor: 'pointer' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: avatarColor(u.name), color: '#fff', fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {initials}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.role === 'admin' ? 'Administrator' : 'Employee'} {u.department ? `· ${u.department}` : ''}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function BroadcastRow({ conv, isAdmin, userId, onClick }) {
  // Employees see an unread badge when there's a new announcement they haven't seen
  const hasUnread = !isAdmin && conv?.lastMessageTime && (
    !conv.lastSeenAt?.[userId] ||
    (() => {
      const lastMsgMs = conv.lastMessageTime?.toDate
        ? conv.lastMessageTime.toDate().getTime()
        : (conv.lastMessageTime?.seconds * 1000);
      const seenMs = conv.lastSeenAt[userId]?.readAt?.toDate
        ? conv.lastSeenAt[userId].readAt.toDate().getTime()
        : (conv.lastSeenAt[userId]?.readAt?.seconds * 1000);
      return lastMsgMs > seenMs;
    })()
  );

  return (
    <div onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, background: '#EFF6FF', border: `1.5px solid ${hasUnread ? '#2563EB' : '#BFDBFE'}`, marginBottom: 4, cursor: 'pointer' }}>
      <div style={{ width: 46, height: 46, borderRadius: 14, background: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
        🎙️
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: hasUnread ? 800 : 700, fontSize: 15 }}>Announcements</div>
        <div style={{ fontSize: 12, color: '#2563EB', fontWeight: 600 }}>
          {isAdmin ? 'Broadcast channel · Admin only' : 'Read-only announcements'}
        </div>
        {conv?.lastMessage && (
          <div style={{ fontSize: 13, color: hasUnread ? 'var(--text)' : 'var(--text-secondary)', fontWeight: hasUnread ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
            {conv.lastMessage}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
        {conv?.lastMessageTime && (
          <div style={{ fontSize: 11, color: hasUnread ? '#2563EB' : 'var(--text-muted)' }}>{fmtTime(conv.lastMessageTime)}</div>
        )}
        {hasUnread && (
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#2563EB' }} />
        )}
      </div>
    </div>
  );
}

function ConvRow({ name, lastMessage, lastMessageTime, unreadCount, status, onClick }) {
  const initials = (name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  const bg       = avatarColor(name);

  let statusCol = 'transparent';
  let statusText = '';
  if (status) {
    if (status.workStatus === 'on_break') { statusCol = '#D97706'; statusText = 'Break'; }
    else if (status.workStatus === 'client_visit') { statusCol = '#D9434F'; statusText = 'Client'; }
    else if (status.workStatus === 'on_leave') { statusCol = '#004AAD'; statusText = 'Leave'; }
    else if (status.workStatus === 'overtime') { statusCol = '#7ED957'; statusText = 'OT'; }
    else if (!status.checkOutTime) { statusCol = '#059669'; statusText = 'Online'; }
  }

  return (
    <div onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 16, background: '#fff', border: '1px solid var(--border)', marginBottom: 8, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
      <div style={{ position: 'relative' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: bg, color: '#fff', fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {initials}
        </div>
        {statusCol !== 'transparent' && (
          <div style={{ position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, borderRadius: '50%', background: statusCol, border: '2.5px solid #fff' }} />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{name}</div>
          {statusText && <span style={{ fontSize: 9, fontWeight: 800, color: statusCol }}>{statusText.toUpperCase()}</span>}
        </div>
        <div style={{ fontSize: 13, color: unreadCount > 0 ? 'var(--text)' : 'var(--text-muted)', fontWeight: unreadCount > 0 ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
          {lastMessage || 'No messages yet'}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
        {lastMessageTime && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{fmtTime(lastMessageTime)}</div>}
        {unreadCount > 0 && (
          <div style={{ background: 'var(--primary)', color: '#fff', borderRadius: 10, minWidth: 20, height: 20, fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </div>
        )}
      </div>
    </div>
  );
}
