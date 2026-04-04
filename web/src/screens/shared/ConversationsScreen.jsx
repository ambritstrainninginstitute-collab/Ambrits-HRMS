import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, where, query } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import { firestore } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { toast } from '../../components/Toast';

export default function ConversationsScreen() {
  const { profile } = useAuth();
  const navigate    = useNavigate();
  const [convs,     setConvs]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [users,     setUsers]     = useState([]);
  const [showNew,   setShowNew]   = useState(false);
  const [creating,  setCreating]  = useState(false);

  useEffect(() => {
    if (!profile?.id) return;
    const unsub = ChatService.subscribeToConversations(profile.id, (data) => {
      setConvs(data);
      setLoading(false);
    });
    return unsub;
  }, [profile?.id]);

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
    } catch (err) {
      toast.error('Failed to open chat.');
    } finally {
      setCreating(false);
      setShowNew(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Messages</h1>
        <button className="btn btn-primary" onClick={loadUsers} style={{ padding: '8px 16px', fontSize: 14 }}>
          + New
        </button>
      </div>

      <div className="page-scroll">
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
        ) : convs.length === 0 ? (
          <div className="empty-state">
            <div className="icon">💬</div>
            <div className="title">No conversations yet</div>
            <div className="sub">Start a conversation with a teammate.</div>
          </div>
        ) : (
          convs.map((conv) => {
            const otherId   = conv.participantIds?.find((id) => id !== profile?.id);
            const otherName = conv.participantNames?.[otherId] || 'Unknown';
            const initials  = otherName.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
            return (
              <div key={conv.id} className="list-row" onClick={() => navigate(`/chat/${conv.id}`)}>
                <div className="avatar">{initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700 }}>{otherName}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {conv.lastMessage || 'No messages yet'}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* New conversation modal */}
      {showNew && (
        <div className="modal-overlay" onClick={() => setShowNew(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 16 }}>New Message</h3>
            {users.map((u) => (
              <div key={u.id} className="list-row" style={{ borderRadius: 10, marginBottom: 4, border: '1px solid var(--border)' }} onClick={() => startConversation(u)}>
                <div className="avatar">{(u.name || '?')[0].toUpperCase()}</div>
                <div>
                  <div style={{ fontWeight: 600 }}>{u.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.role} · {u.department || ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
