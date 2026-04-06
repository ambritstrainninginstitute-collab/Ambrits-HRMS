import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import { firestore } from '../../config/firebase';
import { toast } from '../../components/Toast';
import { format, isToday, isYesterday } from 'date-fns';

const BROADCAST_ID = 'broadcast';

function fmtDateDivider(ts) {
  if (!ts) return null;
  const d = new Date(ts);
  if (isToday(d))     return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEEE, d MMMM yyyy');
}

// Inject date dividers into messages array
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

export default function ChatScreen() {
  const { conversationId } = useParams();
  const { profile }        = useAuth();
  const navigate           = useNavigate();
  const isAdmin            = profile?.role === 'admin';
  const isBroadcast        = conversationId === BROADCAST_ID;

  const [messages,  setMessages]  = useState([]);
  const [text,      setText]      = useState('');
  const [sending,   setSending]   = useState(false);
  const [convData,  setConvData]  = useState(null);
  const bottomRef = useRef(null);

  // Load conversation metadata
  useEffect(() => {
    getDoc(doc(firestore, 'conversations', conversationId)).then((snap) => {
      if (snap.exists()) setConvData({ id: snap.id, ...snap.data() });
    }).catch(() => {});
  }, [conversationId]);

  // Subscribe to messages
  useEffect(() => {
    const unsub = ChatService.subscribeToMessages(conversationId, setMessages);
    return unsub;
  }, [conversationId]);

  // Mark conversation as read when opened
  useEffect(() => {
    if (!profile?.id || !conversationId || conversationId === BROADCAST_ID) return;
    ChatService.markAsRead(conversationId, profile.id);
  }, [conversationId, profile?.id]);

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
  }

  const canSend = isBroadcast ? isAdmin : true;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !canSend) return;
    setSending(true);
    const msg = text.trim();
    setText('');
    try {
      await ChatService.sendMessage(conversationId, profile.id, profile.name, msg);
    } catch {
      toast.error('Failed to send message.');
      setText(msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Header */}
      <div style={s.header}>
        <button onClick={() => navigate(-1)} style={s.backBtn}>‹</button>
        {isBroadcast && (
          <div style={{ width: 38, height: 38, borderRadius: 10, background: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
            📢
          </div>
        )}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{headerTitle}</div>
          {headerSub && <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{headerSub}</div>}
        </div>
      </div>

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

          const isMine = item.senderId === profile?.id;
          const ts     = item.timestamp ? format(new Date(item.timestamp), 'HH:mm') : '';

          return (
            <div key={item.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
              <div style={{ maxWidth: '72%' }}>
                {!isMine && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2, marginLeft: 4 }}>
                    {item.senderName}
                  </div>
                )}
                <div style={{
                  background: isMine ? 'var(--primary)' : 'var(--surface)',
                  color:      isMine ? '#fff' : 'var(--text)',
                  borderRadius: isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  padding: '10px 14px',
                  fontSize: 14,
                  border: isMine ? 'none' : '1px solid var(--border)',
                  boxShadow: 'var(--shadow-sm)',
                }}>
                  {item.text}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, textAlign: isMine ? 'right' : 'left', marginLeft: 4, marginRight: 4 }}>
                  {ts}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      {canSend ? (
        <form onSubmit={handleSend} style={s.inputBar}>
          <input
            className="input"
            style={{ flex: 1, marginBottom: 0 }}
            placeholder={isBroadcast ? 'Write an announcement…' : 'Type a message…'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn btn-primary"
            disabled={!text.trim() || sending}
            style={{ borderRadius: 12, padding: '12px 16px' }}>
            {sending ? <span className="spinner" style={{ width: 16, height: 16 }} /> : '➤'}
          </button>
        </form>
      ) : (
        <div style={{ ...s.inputBar, justifyContent: 'center', background: 'var(--bg)', color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>
          📢 Read-only · Admin announcements only
        </div>
      )}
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
  },
};
