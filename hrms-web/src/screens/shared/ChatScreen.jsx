import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import { firestore } from '../../config/firebase';
import { toast } from '../../components/Toast';
import './ChatScreen.css';



const formatMsgTime = timestamp => {
  if (!timestamp) return '';
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch { return ''; }
};

const formatReadTime = timestamp => {
  if (!timestamp) return '';
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch { return ''; }
};

// ── Read Receipt Badge ──────────────────────────────────────────────────────
function ReadReceiptBadge({ msg, totalEmployees, employeeProfiles }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipRef = useRef(null);

  const readBy = msg.readBy || {};
  const readers = Object.entries(readBy).filter(([uid]) => {
    const emp = employeeProfiles[uid];
    return emp && emp.role !== 'admin';
  });
  const readCount = readers.length;
  const unreadCount = totalEmployees - readCount;

  useEffect(() => {
    const handleClick = (e) => {
      if (tooltipRef.current && !tooltipRef.current.contains(e.target)) {
        setShowTooltip(false);
      }
    };
    if (showTooltip) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showTooltip]);

  return (
    <div ref={tooltipRef} data-testid="read-receipt" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span
        onClick={() => setShowTooltip(v => !v)}
        style={{
          fontSize: 10,
          color: readCount > 0 ? '#059669' : '#9CA3AF',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 3,
          userSelect: 'none',
        }}
        title="Click to see read receipts"
      >
        <span style={{ fontSize: 12 }}>👁</span>
        <span style={{ fontWeight: 700 }}>{readCount}/{totalEmployees}</span>
      </span>

      {showTooltip && (
        <div style={{
          position: 'absolute',
          bottom: '100%',
          right: 0,
          marginBottom: 8,
          background: '#1E293B',
          color: '#fff',
          borderRadius: 10,
          padding: '10px 12px',
          minWidth: 200,
          maxWidth: 280,
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          zIndex: 1000,
          fontSize: 11,
        }}>
          <div style={{ fontWeight: 800, marginBottom: 8, color: '#93C5FD', fontSize: 11 }}>
            Read Receipts
          </div>

          {readers.length > 0 && (
            <>
              <div style={{ color: '#86EFAC', fontWeight: 700, marginBottom: 4, fontSize: 10 }}>
                ✓ Read ({readCount})
              </div>
              {readers.map(([uid, ts]) => (
                <div key={uid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                  <span style={{ color: '#E2E8F0' }}>
                    {employeeProfiles[uid]?.name || uid}
                  </span>
                  <span style={{ color: '#94A3B8', fontSize: 10, marginLeft: 8 }}>
                    {formatReadTime(ts)}
                  </span>
                </div>
              ))}
            </>
          )}

          {unreadCount > 0 && (
            <>
              <div style={{ color: '#FCA5A5', fontWeight: 700, marginTop: readers.length > 0 ? 8 : 0, marginBottom: 4, fontSize: 10 }}>
                ✗ Not read ({unreadCount})
              </div>
              {Object.values(employeeProfiles)
                .filter(emp => emp.role !== 'admin' && !readBy[emp.uid])
                .map(emp => (
                  <div key={emp.uid} style={{ color: '#94A3B8', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                    {emp.name}
                  </div>
                ))
              }
            </>
          )}

          {readCount === 0 && unreadCount === 0 && (
            <div style={{ color: '#94A3B8' }}>No employees yet</div>
          )}

          {/* Tooltip arrow */}
          <div style={{
            position: 'absolute',
            bottom: -6,
            right: 12,
            width: 12,
            height: 12,
            background: '#1E293B',
            transform: 'rotate(45deg)',
          }} />
        </div>
      )}
    </div>
  );
}

// ── Main ChatScreen ─────────────────────────────────────────────────────────
export default function ChatScreen() {
  const { conversationId } = useParams();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isAdmin = profile?.role === 'admin';
  const isBroadcast = conversationId === 'broadcast';

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [recipient, setRecipient] = useState(null);
  const [groupData, setGroupData] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);

  // Read receipt state — admin view of broadcast only
  const [employeeProfiles, setEmployeeProfiles] = useState({});
  const [totalEmployees, setTotalEmployees] = useState(0);

  const bottomRef = useRef(null);
  const markedReadRef = useRef(new Set());

  // Load all employee profiles for read receipt tooltip (admin + broadcast only)
  useEffect(() => {
    if (!isAdmin || !isBroadcast) return;
    getDocs(query(collection(firestore, 'users'), where('role', '!=', 'admin')))
      .then(snap => {
        const profiles = {};
        snap.forEach(d => { profiles[d.id] = { uid: d.id, ...d.data() }; });
        setEmployeeProfiles(profiles);
        setTotalEmployees(snap.size);
      })
      .catch(console.error);
  }, [isAdmin, isBroadcast]);

  const location = useLocation();

  // Load conversation metadata
  useEffect(() => {
    const loadMetadata = async () => {
      setLoading(true);
      if (isBroadcast) {
        setGroupData({ name: 'Announcements' });
        setLoading(false);
      } else if (conversationId.includes('_')) {
        const uids = conversationId.split('_');
        const otherUid = uids.find(id => id !== profile?.id);
        if (location.state?.recipient) {
          setRecipient(location.state.recipient);
        } else if (!isAdmin || otherUid === 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2') {
          setRecipient(ChatService.getAdminProfileSync());
        } else if (otherUid) {
          try {
            const userSnap = await getDoc(doc(firestore, 'users', otherUid));
            if (userSnap.exists()) {
              setRecipient({ id: otherUid, ...userSnap.data() });
            } else {
              setRecipient({ id: otherUid, name: 'User', role: 'employee' });
            }
          } catch (err) {
            console.warn('[ChatScreen] user doc fetch fallback:', err.message);
            setRecipient({ id: otherUid, name: 'User', role: 'employee' });
          }
        }
        setLoading(false);
      } else {
        try {
          const groupSnap = await getDoc(doc(firestore, 'conversations', conversationId));
          if (groupSnap.exists()) setGroupData(groupSnap.data());
        } catch (err) { console.error(err); }
        setLoading(false);
      }
    };
    if (conversationId && profile?.id) loadMetadata();
  }, [conversationId, isBroadcast, profile, isAdmin, location.state]);

  // Subscribe to messages + mark as read
  useEffect(() => {
    if (!conversationId) return;
    const unsub = ChatService.listenMessages(conversationId, msgs => {
      setMessages(msgs);

      // Firestore conversation-level unread clear
      if (profile?.id) {
        ChatService.markAsRead(conversationId, profile.id).catch(console.error);
      }

      // Employees: mark each broadcast message as individually read in RTDB
      if (!isAdmin && isBroadcast && profile?.id) {
        msgs.forEach(msg => {
          if (!markedReadRef.current.has(msg.id) && !msg.readBy?.[profile.id]) {
            markedReadRef.current.add(msg.id);
            ChatService.markMessageRead(conversationId, msg.id, profile.id);
          }
        });
      }
    });
    return unsub;
  }, [conversationId, profile, isAdmin, isBroadcast]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const otherName = isBroadcast
    ? 'Announcements'
    : (recipient ? recipient.name : (groupData ? groupData.name : (!isAdmin ? 'Ambrits Admin' : 'Chat')));

  const otherRole = recipient ? recipient.role : (!isAdmin ? 'admin' : null);
  const isReadOnly = isBroadcast && !isAdmin;

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || sending || !profile?.id) return;
    setSending(true);
    try {
      if (editingMsg) {
        await ChatService.editMessage(conversationId, editingMsg.id, trimmed);
        setEditingMsg(null);
      } else {
        const activeRecipient = recipient || (!isAdmin ? ChatService.getAdminProfileSync() : null);
        // For direct chats, ensure conversation doc exists before sending
        if (activeRecipient && conversationId.includes('_')) {
          await ChatService.ensureConversation(
            { id: profile.id, name: profile.name || 'User', role: profile.role || 'employee', employeeId: profile.employeeId || null },
            { id: activeRecipient.id, name: activeRecipient.name || 'Ambrits Admin', role: activeRecipient.role || 'admin', employeeId: activeRecipient.employeeId || null }
          );
        }
        const participants = activeRecipient ? [profile.id, activeRecipient.id] : [];
        await ChatService.sendMessage(
          conversationId,
          profile.id,
          profile.name || 'User',
          profile.role || 'employee',
          trimmed,
          participants
        );
      }
      setInputText('');
    } catch (err) {
      console.error('[ChatScreen] sendMessage error:', err);
      toast.error('Failed to send message.');
    } finally {
      setSending(false);
    }
  };



  const handleEdit = (msg) => {
    setEditingMsg(msg);
    setInputText(msg.text);
  };

  const handleDelete = async (msgId) => {
    if (!window.confirm('Delete message?')) return;
    try {
      await ChatService.deleteMessage(conversationId, msgId);
      toast.success('Message deleted.');
    } catch (err) {
      toast.error('Failed to delete.');
    }
  };

  return (
    <div className="chat-screen-container" data-testid="chat-screen">
      {/* ── Header ── */}
      <div className="chat-header">
        <button className="chat-back-btn" data-testid="chat-back-btn" onClick={() => navigate(-1)}>
          ‹
        </button>
        <div className={`chat-header-avatar ${isBroadcast ? 'broadcast' : ''}`}>
          {isBroadcast ? '📢' : (otherName.charAt(0).toUpperCase())}
        </div>
        <div className="chat-header-info">
          <div className="chat-header-name" data-testid="chat-header-title">{otherName}</div>
          <div className="chat-header-subtitle" data-testid="chat-header-subtitle">
            {isBroadcast
              ? (isAdmin ? `Broadcast Channel · ${totalEmployees} employees` : 'Read-only announcements')
              : (otherRole === 'admin' ? 'Administrator' : 'Employee')}
            {!isBroadcast && <span className="chat-online-dot" title="Active" />}
          </div>
        </div>
      </div>

      {/* ── Messages List ── */}
      <div className="chat-messages-area" data-testid="message-list">
        {loading ? (
          <div className="chat-loading">
            Loading messages...
            <div className="chat-loading-dots"><span /><span /><span /></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="chat-empty-icon">{isBroadcast ? '📢' : '💬'}</div>
            <div className="chat-empty-text">No messages yet</div>
            <div className="chat-empty-hint">{isBroadcast ? 'Announcements will appear here' : 'Start the conversation!'}</div>
          </div>
        ) : (
          messages.map(msg => {
            const isMine = msg.senderId === profile?.id;
            return (
              <div
                key={msg.id}
                data-testid="chat-message-item"
                className={`chat-msg-row ${isMine ? 'mine' : 'theirs'}`}
              >
                <div className="chat-msg-bubble-wrap">
                  <div
                    data-testid="chat-message-text"
                    className={`chat-msg-bubble ${msg.deleted ? 'deleted' : ''}`}
                  >
                    {!isMine && !isBroadcast && msg.senderName && (
                      <div className="chat-msg-sender">{msg.senderName}</div>
                    )}
                    {msg.text}
                  </div>

                  {/* Meta (Timestamp + Read receipts + Actions) */}
                  <div className="chat-msg-meta">
                    <span className="chat-msg-time">
                      {formatMsgTime(msg.timestamp)}
                    </span>

                    {isAdmin && isMine && !msg.deleted && totalEmployees > 0 && (
                      <ReadReceiptBadge
                        msg={msg}
                        totalEmployees={totalEmployees}
                        employeeProfiles={employeeProfiles}
                      />
                    )}

                    {isMine && !msg.deleted && (
                      <button
                        className="chat-msg-action edit"
                        data-testid="edit-message-btn"
                        onClick={() => handleEdit(msg)}
                      >
                        Edit
                      </button>
                    )}
                    {isMine && !msg.deleted && (
                      <button
                        className="chat-msg-action delete"
                        data-testid="delete-message-btn"
                        onClick={() => handleDelete(msg.id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── Input Area ── */}
      {!isReadOnly ? (
        <div className="chat-input-area">
          {editingMsg && (
            <div className="chat-edit-indicator" style={{ position: 'absolute', bottom: '100%', left: 14, right: 14 }}>
              <span>✏️ Editing message</span>
              <button className="chat-edit-cancel" onClick={() => { setEditingMsg(null); setInputText(''); }}>Cancel</button>
            </div>
          )}
          <form onSubmit={handleSend} style={{ display: 'flex', gap: 10, width: '100%', alignItems: 'center' }}>
            <input
              className="chat-input-field"
              data-testid="chat-message-input"
              placeholder={editingMsg ? 'Edit message...' : 'Type a message...'}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
            />
            <button
              type="submit"
              className="chat-send-btn"
              data-testid="send-message-btn"
              disabled={!inputText.trim() || sending}
            >
              <svg viewBox="0 0 24 24">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </form>
        </div>
      ) : (
        <div className="chat-readonly-banner" data-testid="readonly-banner">
          📢 Read-only channel — Only administrators can send announcements
        </div>
      )}
    </div>
  );
}



