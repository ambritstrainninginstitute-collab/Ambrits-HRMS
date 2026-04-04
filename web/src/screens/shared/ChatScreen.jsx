import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import { firestore } from '../../config/firebase';
import { toast } from '../../components/Toast';
import { format } from 'date-fns';

export default function ChatScreen() {
  const { conversationId } = useParams();
  const { profile }        = useAuth();
  const navigate           = useNavigate();
  const [messages, setMessages] = useState([]);
  const [text,     setText]     = useState('');
  const [sending,  setSending]  = useState(false);
  const [otherName,setOtherName] = useState('Chat');
  const bottomRef = useRef(null);

  useEffect(() => {
    // Get conversation to find other person's name
    getDoc(doc(firestore, 'conversations', conversationId)).then((snap) => {
      if (!snap.exists()) return;
      const data   = snap.data();
      const otherId = data.participantIds?.find((id) => id !== profile?.id);
      setOtherName(data.participantNames?.[otherId] || 'Chat');
    });
  }, [conversationId, profile?.id]);

  useEffect(() => {
    const unsub = ChatService.subscribeToMessages(conversationId, setMessages);
    return unsub;
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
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
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700 }}>{otherName}</div>
        </div>
      </div>

      {/* Messages */}
      <div style={s.messages}>
        {messages.map((msg) => {
          const isMine = msg.senderId === profile?.id;
          const ts = msg.timestamp ? format(new Date(msg.timestamp), 'HH:mm') : '';
          return (
            <div key={msg.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
              <div style={{ maxWidth: '72%' }}>
                {!isMine && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2, marginLeft: 4 }}>{msg.senderName}</div>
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
                  {msg.text}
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

      {/* Input */}
      <form onSubmit={handleSend} style={s.inputBar}>
        <input
          className="input"
          style={{ flex: 1, marginBottom: 0 }}
          placeholder="Type a message…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={!text.trim() || sending}
          style={{ borderRadius: 12, padding: '12px 16px' }}
        >
          {sending ? <span className="spinner" style={{ width: 16, height: 16 }} /> : '➤'}
        </button>
      </form>
    </div>
  );
}

const s = {
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '14px 16px',
    background: 'var(--surface)',
    borderBottom: '1px solid var(--border)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  backBtn: {
    background: 'none',
    border: 'none',
    fontSize: 28,
    cursor: 'pointer',
    color: 'var(--primary)',
    lineHeight: 1,
    padding: '0 4px',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    background: 'var(--bg)',
    WebkitOverflowScrolling: 'touch',
    paddingBottom: 80,
  },
  inputBar: {
    display: 'flex',
    gap: 8,
    padding: '12px 16px',
    background: 'var(--surface)',
    borderTop: '1px solid var(--border)',
    position: 'fixed',
    bottom: 0, left: 0, right: 0,
    paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
  },
};
