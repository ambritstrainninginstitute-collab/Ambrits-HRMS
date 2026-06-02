import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import AttendanceService from '../../services/AttendanceService';
import { firestore } from '../../config/firebase';
import { toast } from '../../components/Toast';
import { format, isToday, isYesterday } from 'date-fns';

const BROADCAST_ID = 'broadcast';

function fmtDateDivider(ts) {
  if (!ts) return null;
  const d = new Date(ts);
  if (isToday(d))     return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEEE, d MMM yyyy');
}

function withDividers(messages) {
  const result = [];
  let lastDateKey = null;
  messages.forEach((msg) => {
    const ts = msg.timestamp;
    if (!ts) { result.push(msg); return; }
    const d   = new Date(ts);
    const key = format(d, 'yyyy-MM-dd');
    if (key !== lastDateKey) {
      lastDateKey = key;
      result.push({ id: `div_${key}`, isDivider: true, label: fmtDateDivider(ts) });
    }
    result.push(msg);
  });
  return result;
}

/** Count how many users have seen a broadcast message (lastSeenAt.readAt >= message timestamp). */
function getReadCount(messageTimestamp, lastSeenAt) {
  if (!lastSeenAt || !messageTimestamp) return 0;
  return Object.values(lastSeenAt).filter(({ readAt }) => {
    if (!readAt) return false;
    const readAtMs = readAt?.toDate ? readAt.toDate().getTime() : (readAt?.seconds * 1000);
    return readAtMs >= messageTimestamp;
  }).length;
}

/** Get list of users who have read a broadcast message. */
function getReadByList(messageTimestamp, lastSeenAt) {
  if (!lastSeenAt || !messageTimestamp) return [];
  return Object.entries(lastSeenAt)
    .filter(([, { readAt }]) => {
      if (!readAt) return false;
      const readAtMs = readAt?.toDate ? readAt.toDate().getTime() : (readAt?.seconds * 1000);
      return readAtMs >= messageTimestamp;
    })
    .map(([uid, { name, readAt }]) => ({
      uid,
      name,
      readAtMs: readAt?.toDate ? readAt.toDate().getTime() : (readAt?.seconds * 1000),
    }))
    .sort((a, b) => a.readAtMs - b.readAtMs);
}

export default function ChatScreen() {
  const { conversationId } = useParams();
  const { profile }        = useAuth();
  const navigate           = useNavigate();
  const isAdmin            = profile?.role === 'admin';
  const isBroadcast        = conversationId === BROADCAST_ID;

  const [messages,        setMessages]        = useState([]);
  const [text,            setText]            = useState('');
  const [sending,         setSending]         = useState(false);
  const [convData,        setConvData]        = useState(null);
  const [broadcastData,   setBroadcastData]   = useState(null);
  const [readReceiptsMsg, setReadReceiptsMsg] = useState(null); // message to show receipts for

  // Edit message state
  const [editingMsgId,    setEditingMsgId]    = useState(null);
  const [showOptionsId,   setShowOptionsId]   = useState(null);
  const [otherStatus,     setOtherStatus]     = useState(null);

  const bottomRef = useRef(null);

  // Load conversation metadata (direct chats)
  useEffect(() => {
    if (isBroadcast) return;
    getDoc(doc(firestore, 'conversations', conversationId)).then((snap) => {
      if (snap.exists()) setConvData({ id: snap.id, ...snap.data() });
    }).catch(() => {});
  }, [conversationId, isBroadcast]);

  // Subscribe to other user's status
  useEffect(() => {
    if (isBroadcast || !convData) return;
    const otherId = (convData.participants || convData.participantIds)?.find((id) => id !== profile?.id);
    if (!otherId) return;

    return AttendanceService.subscribeToTodayAll((recs) => {
      const rec = recs.find((r) => (r.userId || r.employeeId) === otherId);
      setOtherStatus(rec);
    });
  }, [convData, isBroadcast, profile?.id]);

  // Subscribe to broadcast doc for lastSeenAt data
  useEffect(() => {
    if (!isBroadcast) return;
    return ChatService.subscribeToBroadcastChannel((bc) => setBroadcastData(bc));
  }, [isBroadcast]);

  // Subscribe to messages — also clears unread count whenever new messages arrive
  useEffect(() => {
    const unsub = ChatService.subscribeToMessages(conversationId, (msgs) => {
      setMessages(msgs);
      // Reset unread badge in real-time while user is in the conversation
      if (profile?.id) {
        ChatService.markDelivered(conversationId, profile.id);
        if (!isBroadcast) {
          ChatService.markAsRead(conversationId, profile.id);
        }
      }
    });
    return unsub;
  }, [conversationId, isBroadcast, profile?.id]);

  // Mark broadcast as seen when employee opens it
  useEffect(() => {
    if (!isBroadcast || !profile?.id) return;
    ChatService.markBroadcastSeen(profile.id, profile.name || 'Unknown');
  }, [isBroadcast, profile?.id, profile?.name]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const messagesWithDividers = useMemo(() => withDividers(messages), [messages]);

  // Determine header title
  let headerTitle = 'Chat';
  let headerSub   = '';
  if (isBroadcast) {
    headerTitle = 'Announcements';
    headerSub   = isAdmin ? 'Broadcast channel · Admin only' : 'Read-only announcements';
  } else if (convData) {
    const otherId = (convData.participants || convData.participantIds)?.find((id) => id !== profile?.id);
    headerTitle   = convData.participantNames?.[otherId] || 'Chat';
    
    if (otherStatus) {
      if (otherStatus.workStatus === 'on_break') headerSub = 'On Break';
      else if (otherStatus.workStatus === 'client_visit') headerSub = 'Client Visit';
      else if (otherStatus.workStatus === 'on_leave') headerSub = 'On Leave';
      else if (otherStatus.workStatus === 'overtime') headerSub = 'Overtime';
      else if (!otherStatus.checkOutTime) headerSub = 'Online';
      else headerSub = 'Offline';
    } else {
      headerSub = 'Offline';
    }
  }

  const canSend = isBroadcast ? isAdmin : true;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !canSend) return;
    setSending(true);
    const msg = text.trim();

    try {
      if (editingMsgId) {
        await ChatService.editMessage(conversationId, editingMsgId, msg);
        setEditingMsgId(null);
      } else {
        await ChatService.sendMessage(conversationId, profile.id, profile.name, msg);
      }
      setText('');
    } catch {
      toast.error(editingMsgId ? 'Failed to update message.' : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleEdit = (msg) => {
    setEditingMsgId(msg.id);
    setText(msg.text);
    setShowOptionsId(null);
  };

  const handleDelete = async (msgId) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await ChatService.deleteMessage(conversationId, msgId);
      toast.success('Message deleted.');
    } catch {
      toast.error('Failed to delete message.');
    } finally {
      setShowOptionsId(null);
    }
  };

  const lastSeenAt = broadcastData?.lastSeenAt || {};

  return (
    <div className="page" style={{ background: 'var(--primary)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 24, cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>‹</button>
        {isBroadcast ? (
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
            📢
          </div>
        ) : (
          <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800 }}>
            {headerTitle.charAt(0).toUpperCase()}
          </div>
        )}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: -0.3 }}>{headerTitle}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{headerSub || 'Direct Messaging'}</div>
        </div>
      </div>

      <div className="page-scroll" style={{ 
        flex: 1,
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative'
      }}>

      {/* Messages */}
      <div style={s.messages}>
        {messagesWithDividers.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>{isBroadcast ? '📢' : '💬'}</div>
            <div style={{ fontSize: 14 }}>
              {isBroadcast ? (isAdmin ? 'Send an announcement to all employees.' : 'No announcements yet.') : 'No messages yet. Say hello!'}
            </div>
          </div>
        )}

        {messagesWithDividers.map((item) => {
          if (item.isDivider) {
            return (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', background: 'var(--bg)', padding: '3px 10px', borderRadius: 99, border: '1px solid var(--border)' }}>
                  {item.label}
                </div>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>
            );
          }

          const isMine    = item.senderId === profile?.id;
          const ts        = item.timestamp ? format(new Date(item.timestamp), 'h:mm a') : '';
          const readCount = isBroadcast && isAdmin && isMine
            ? getReadCount(item.timestamp, lastSeenAt)
            : 0;

          return (
            <div
              key={item.id}
              onMouseEnter={() => isAdmin && isMine && setShowOptionsId(item.id)}
              onMouseLeave={() => setShowOptionsId(null)}
              style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 8, position: 'relative' }}
            >
              <div style={{ maxWidth: '72%', position: 'relative' }}>
                {!isMine && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2, marginLeft: 4 }}>
                    {item.senderName}
                  </div>
                )}
                <div style={{
                  background: item.deleted ? 'var(--bg)' : (isMine ? 'var(--primary)' : 'var(--surface)'),
                  color:      item.deleted ? 'var(--text-muted)' : (isMine ? '#fff' : 'var(--text)'),
                  borderRadius: isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  padding: '10px 14px',
                  fontSize: 14,
                  border: isMine ? 'none' : '1px solid var(--border)',
                  boxShadow: 'var(--shadow-sm)',
                  fontStyle: item.deleted ? 'italic' : 'normal',
                }}>
                  {item.text}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, textAlign: isMine ? 'right' : 'left', marginLeft: 4, marginRight: 4, display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', alignItems: 'center', gap: 6 }}>
                  <span>{ts} {item.edited && !item.deleted && '· (edited)'}</span>
                  {/* Read receipt indicator for admin's broadcast messages */}
                  {isBroadcast && isAdmin && isMine && !item.deleted && (
                    <button
                      onClick={() => setReadReceiptsMsg(item)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: readCount > 0 ? '#2563EB' : 'var(--text-muted)', fontSize: 10, fontWeight: 700, padding: '0 2px', display: 'flex', alignItems: 'center', gap: 2 }}>
                      👁 {readCount}
                    </button>
                  )}
                </div>

                {/* Admin options menu */}
                {isAdmin && isMine && showOptionsId === item.id && !item.deleted && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    [isMine ? 'left' : 'right']: -80,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    background: 'var(--surface)',
                    padding: 4,
                    borderRadius: 8,
                    boxShadow: 'var(--shadow-md)',
                    border: '1px solid var(--border)',
                    zIndex: 10,
                  }}>
                    <button onClick={() => handleEdit(item)} style={s.optBtn}>Edit</button>
                    <button onClick={() => handleDelete(item.id)} style={{ ...s.optBtn, color: '#DC2626' }}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      {canSend ? (
        <form onSubmit={handleSend} style={s.inputBar}>
          {editingMsgId && (
            <button
              type="button"
              onClick={() => { setEditingMsgId(null); setText(''); }}
              style={{ background: 'var(--error-light)', border: 'none', color: 'var(--error)', padding: '0 12px', borderRadius: 12, fontWeight: 600, fontSize: 12 }}>
              Cancel
            </button>
          )}
          <input
            className="input"
            style={{ flex: 1, marginBottom: 0 }}
            placeholder={editingMsgId ? 'Edit message…' : (isBroadcast ? 'Write an announcement…' : 'Type a message…')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn btn-primary"
            disabled={!text.trim() || sending}
            style={{ borderRadius: 12, padding: '12px 16px', background: editingMsgId ? '#059669' : 'var(--primary)' }}>
            {sending ? <span className="spinner" style={{ width: 16, height: 16 }} /> : (editingMsgId ? 'Save' : '➤')}
          </button>
        </form>
      ) : (
        <div style={{ ...s.inputBar, justifyContent: 'center', background: 'var(--bg)', color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>
          📢 Read-only · Admin announcements only
        </div>
      )}

      {/* Read receipts modal */}
      {readReceiptsMsg && (
        <ReadReceiptsModal
          message={readReceiptsMsg}
          lastSeenAt={lastSeenAt}
          onClose={() => setReadReceiptsMsg(null)}
        />
      )}
      </div>
    </div>
  );
}

function ReadReceiptsModal({ message, lastSeenAt, onClose }) {
  const readers = getReadByList(message.timestamp, lastSeenAt);
  const ts      = message.timestamp ? format(new Date(message.timestamp), 'h:mm a') : '';

  return (
    <div className="modal-overlay modal-center" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17 }}>Message Info</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Sent at {ts}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: 'var(--text-muted)', lineHeight: 1 }}>✕</button>
        </div>

        {/* Message preview */}
        <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '10px 14px', fontSize: 14, color: 'var(--text)', marginBottom: 16, border: '1px solid var(--border)' }}>
          {message.text}
        </div>

        {/* Read by section */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>👁 Read by</span>
          <span style={{ background: '#2563EB', color: '#fff', borderRadius: 99, fontSize: 11, fontWeight: 800, padding: '2px 8px' }}>{readers.length}</span>
        </div>

        <div style={{ overflowY: 'auto', flex: 1 }}>
          {readers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 13 }}>
              No one has read this message yet.
            </div>
          ) : (
            readers.map(({ uid, name, readAtMs }) => {
              const initials = (name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
              const colors   = ['#004AAD','#7ED957','#059669','#D97706','#DC2626','#0284C7','#DB2777','#65A30D'];
              const bg       = colors[(name?.charCodeAt(0) || 0) % colors.length];
              const readTime = readAtMs ? format(new Date(readAtMs), 'dd MMM \'at\' h:mm a') : '';
              return (
                <div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: bg, color: '#fff', fontSize: 13, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {initials}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{readTime}</div>
                  </div>
                  <div style={{ fontSize: 14, color: '#2563EB' }}>✓✓</div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

const s = {
  header: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '14px 16px',
    background: 'var(--surface)',
    borderBottom: '1px solid var(--border)',
    position: 'sticky', top: 0, zIndex: 100,
  },
  backBtn: {
    background: 'none', border: 'none', fontSize: 28,
    cursor: 'pointer', color: 'var(--primary)', lineHeight: 1, padding: '0 4px',
  },
  messages: {
    flex: 1, overflowY: 'auto',
    padding: '16px', background: 'var(--bg)',
    WebkitOverflowScrolling: 'touch', paddingBottom: 80,
  },
  inputBar: {
    display: 'flex', gap: 8,
    padding: '12px 16px',
    background: 'var(--surface)',
    borderTop: '1px solid var(--border)',
    position: 'fixed', bottom: 0, left: 0, right: 0,
    paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
    zIndex: 100,
  },
  optBtn: {
    background: 'none', border: 'none', padding: '6px 12px', fontSize: 12, fontWeight: 600,
    color: 'var(--text)', cursor: 'pointer', textAlign: 'left', borderRadius: 4,
    transition: 'background 0.2s',
  },
};
