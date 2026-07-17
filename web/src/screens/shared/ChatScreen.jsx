import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import { firestore } from '../../config/firebase';
import { toast } from '../../components/Toast';
import { format, isToday, isYesterday } from 'date-fns';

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

export default function ChatScreen() {
  const { conversationId } = useParams();
  const { profile }        = useAuth();
  const navigate           = useNavigate();
  const isAdmin            = profile?.role === 'admin';
  
  const isGroup = new URLSearchParams(window.location.search).get('group') === 'true';

  const [messages,        setMessages]        = useState([]);
  const [text,            setText]            = useState('');
  const [sending,         setSending]         = useState(false);
  
  // Metadata states
  const [recipient,       setRecipient]       = useState(null);
  const [groupData,       setGroupData]       = useState(null);

  // Edit / Delete states
  const [editingMsgId,    setEditingMsgId]    = useState(null);
  const [showOptionsId,   setShowOptionsId]   = useState(null);

  // Media upload states
  const [uploading,       setUploading]       = useState(false);
  const fileInputRef = useRef(null);

  // Voice recording states
  const [recording,       setRecording]       = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const bottomRef = useRef(null);

  // Load Metadata (recipient profile or group details)
  useEffect(() => {
    const loadMetadata = async () => {
      if (isGroup) {
        try {
          const groupSnap = await getDoc(doc(firestore, 'announcementGroups', conversationId));
          if (groupSnap.exists()) {
            setGroupData(groupSnap.data());
          }
        } catch (err) {
          console.error('Error fetching group metadata:', err);
        }
      } else {
        try {
          const uids = conversationId.split('_');
          const otherUid = uids.find((id) => id !== profile?.id);
          if (otherUid) {
            const userSnap = await getDoc(doc(firestore, 'users', otherUid));
            if (userSnap.exists()) {
              setRecipient({ id: otherUid, ...userSnap.data() });
            }
          }
        } catch (err) {
          console.error('Error fetching recipient metadata:', err);
        }
      }
    };
    if (conversationId && profile?.id) {
      loadMetadata();
    }
  }, [conversationId, isGroup, profile?.id]);

  // Subscribe to messages & mark read
  useEffect(() => {
    if (!conversationId) return;

    let unsub;
    if (isGroup) {
      unsub = ChatService.subscribeToAnnouncementMessages(conversationId, (msgs) => {
        setMessages(msgs);
        if (profile?.id) {
          ChatService.markGroupAsRead(conversationId, profile.id);
        }
      });
    } else {
      unsub = ChatService.subscribeToDirectMessages(conversationId, (msgs) => {
        setMessages(msgs);
        if (profile?.id) {
          ChatService.markDirectAsRead(conversationId, profile.id);
        }
      });
    }

    return unsub;
  }, [conversationId, isGroup, profile?.id]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const messagesWithDividers = useMemo(() => withDividers(messages), [messages]);

  const headerTitle = isGroup ? (groupData?.name || 'Announcements') : (recipient?.name || 'Chat');
  const headerSub = isGroup ? 'Broadcast Group' : (recipient?.role === 'admin' ? 'Administrator' : 'Employee');

  const canSend = isGroup ? isAdmin : true;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !canSend) return;
    setSending(true);
    const msg = text.trim();

    try {
      if (editingMsgId) {
        if (isGroup) {
          await ChatService.editAnnouncementMessage(conversationId, editingMsgId, msg);
        } else {
          await ChatService.editDirectMessage(conversationId, editingMsgId, msg);
        }
        setEditingMsgId(null);
      } else {
        if (isGroup) {
          await ChatService.sendAnnouncement({
            groupId: conversationId,
            groupName: groupData?.name || 'Announcements',
            senderId: profile.id,
            type: 'text',
            content: msg,
            members: groupData?.members || [],
          });
        } else {
          await ChatService.sendDirectMessage({
            chatId: conversationId,
            senderId: profile.id,
            senderName: profile.name,
            senderRole: profile.role,
            type: 'text',
            content: msg,
            recipientId: recipient?.id,
            recipientName: recipient?.name,
          });
        }
      }
      setText('');
    } catch (err) {
      toast.error(editingMsgId ? 'Failed to update message.' : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleEdit = (msg) => {
    setEditingMsgId(msg.id);
    setText(msg.content);
    setShowOptionsId(null);
  };

  const handleDelete = async (msgId) => {
    if (!window.confirm('Delete this message for everyone?')) return;
    try {
      if (isGroup) {
        await ChatService.deleteAnnouncementMessage(conversationId, msgId);
      } else {
        await ChatService.deleteDirectMessage(conversationId, msgId);
      }
      toast.success('Message deleted.');
    } catch (err) {
      toast.error('Failed to delete message.');
    } finally {
      setShowOptionsId(null);
    }
  };

  // Upload handling
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileType = file.type;
    let type = 'pdf';
    if (fileType.startsWith('image/')) {
      type = 'image';
    }

    setUploading(true);
    try {
      const msgId = push(dbRef(database)).key; // dummy key for unique path
      const storagePath = isGroup 
        ? `chats/announcements/${conversationId}/${msgId}/${file.name}`
        : `chats/direct/${conversationId}/${msgId}/${file.name}`;
      
      const downloadURL = await ChatService.uploadMedia(file, storagePath);

      if (isGroup) {
        await ChatService.sendAnnouncement({
          groupId: conversationId,
          groupName: groupData?.name || 'Announcements',
          senderId: profile.id,
          type,
          content: file.name,
          mediaURL: downloadURL,
          members: groupData?.members || [],
        });
      } else {
        await ChatService.sendDirectMessage({
          chatId: conversationId,
          senderId: profile.id,
          senderName: profile.name,
          senderRole: profile.role,
          type,
          content: file.name,
          mediaURL: downloadURL,
          recipientId: recipient?.id,
          recipientName: recipient?.name,
        });
      }
      toast.success('Media sent.');
    } catch (err) {
      toast.error('Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setUploading(true);
        try {
          const msgId = push(dbRef(database)).key;
          const storagePath = isGroup
            ? `chats/announcements/${conversationId}/${msgId}/voice.webm`
            : `chats/direct/${conversationId}/${msgId}/voice.webm`;

          const downloadURL = await ChatService.uploadMedia(audioBlob, storagePath);

          if (isGroup) {
            await ChatService.sendAnnouncement({
              groupId: conversationId,
              groupName: groupData?.name || 'Announcements',
              senderId: profile.id,
              type: 'voice',
              content: 'Voice Note',
              mediaURL: downloadURL,
              members: groupData?.members || [],
            });
          } else {
            await ChatService.sendDirectMessage({
              chatId: conversationId,
              senderId: profile.id,
              senderName: profile.name,
              senderRole: profile.role,
              type: 'voice',
              content: 'Voice Note',
              mediaURL: downloadURL,
              recipientId: recipient?.id,
              recipientName: recipient?.name,
            });
          }
        } catch (err) {
          toast.error('Voice upload failed.');
        } finally {
          setUploading(false);
        }
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setRecording(true);
    } catch (err) {
      toast.error('Could not access microphone.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  return (
    <div className="page" style={{ background: 'var(--primary)', display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 24, cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>‹</button>
        {isGroup ? (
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
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{headerSub}</div>
        </div>
      </div>

      <div className="page-scroll" style={{ 
        flex: 1,
        background: '#f4f7f6', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        padding: '24px 16px',
        paddingBottom: 90,
      }}>
        {messagesWithDividers.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>{isGroup ? '📢' : '💬'}</div>
            <div style={{ fontSize: 14 }}>
              {isGroup ? (isAdmin ? 'Send an announcement to all members.' : 'No announcements yet.') : 'No messages yet.'}
            </div>
          </div>
        )}

        {messagesWithDividers.map((item) => {
          if (item.isDivider) {
            return (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', background: '#fff', padding: '3px 10px', borderRadius: 99, border: '1px solid var(--border)' }}>
                  {item.label}
                </div>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>
            );
          }

          const isMine = item.senderId === profile?.id;
          const ts = item.timestamp ? format(new Date(item.timestamp), 'h:mm a') : '';

          return (
            <div
              key={item.id}
              onMouseEnter={() => isAdmin && isMine && setShowOptionsId(item.id)}
              onMouseLeave={() => setShowOptionsId(null)}
              style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 12, position: 'relative' }}
            >
              <div style={{ maxWidth: '75%', position: 'relative' }}>
                {/* Message Bubble */}
                <div style={{
                  background: item.deleted ? '#e5e7eb' : (isMine ? 'var(--primary)' : '#fff'),
                  color: item.deleted ? '#9ca3af' : (isMine ? '#fff' : 'var(--text)'),
                  borderRadius: isMine ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                  padding: '12px 16px',
                  fontSize: 14,
                  border: isMine ? 'none' : '1px solid var(--border)',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
                  fontStyle: item.deleted ? 'italic' : 'normal',
                }}>
                  {item.deleted ? (
                    'This message was deleted'
                  ) : (
                    <>
                      {/* Media Render */}
                      {item.type === 'image' && item.mediaURL && (
                        <div style={{ marginBottom: 6 }}>
                          <img src={item.mediaURL} alt="attachment" style={{ maxWidth: '100%', borderRadius: 12, maxHeight: 200, cursor: 'pointer' }} onClick={() => window.open(item.mediaURL)} />
                        </div>
                      )}
                      {item.type === 'pdf' && item.mediaURL && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(0,0,0,0.05)', padding: '8px 12px', borderRadius: 10, marginBottom: 6, cursor: 'pointer' }} onClick={() => window.open(item.mediaURL)}>
                          <span style={{ fontSize: 24 }}>📄</span>
                          <div style={{ fontSize: 13, textDecoration: 'underline', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.content || 'PDF Document'}
                          </div>
                        </div>
                      )}
                      {item.type === 'voice' && item.mediaURL && (
                        <div style={{ marginBottom: 6 }}>
                          <audio src={item.mediaURL} controls style={{ width: '100%', outline: 'none' }} />
                        </div>
                      )}
                      <div>{item.type === 'text' ? item.content : item.content && <span style={{ fontSize: 12, opacity: 0.8 }}>{item.content}</span>}</div>
                    </>
                  )}
                </div>

                {/* Timestamp */}
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, textAlign: isMine ? 'right' : 'left', padding: '0 4px', display: 'flex', gap: 6, justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
                  <span>{ts} {item.edited && !item.deleted && '· edited'}</span>
                </div>

                {/* Edit/Delete Options Popup (Admin only) */}
                {isAdmin && isMine && showOptionsId === item.id && !item.deleted && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    [isMine ? 'left' : 'right']: -80,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    background: '#fff',
                    padding: 4,
                    borderRadius: 8,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    border: '1px solid var(--border)',
                    zIndex: 10,
                  }}>
                    {item.type === 'text' && (
                      <button onClick={() => handleEdit(item)} style={s.optBtn}>Edit</button>
                    )}
                    <button onClick={() => handleDelete(item.id)} style={{ ...s.optBtn, color: '#DC2626' }}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      {canSend ? (
        <form onSubmit={handleSend} style={s.inputBar}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*,application/pdf"
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={handleUploadClick}
            disabled={uploading}
            style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', padding: '0 4px' }}
          >
            📎
          </button>
          
          {recording ? (
            <button
              type="button"
              onClick={stopRecording}
              style={{ background: '#DC2626', color: '#fff', border: 'none', width: 36, height: 36, borderRadius: '50%', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              ⏹️
            </button>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              disabled={uploading}
              style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', padding: '0 4px' }}
            >
              🎤
            </button>
          )}

          {editingMsgId && (
            <button
              type="button"
              onClick={() => { setEditingMsgId(null); setText(''); }}
              style={{ background: '#F3F4F6', border: 'none', color: '#4B5563', padding: '0 12px', borderRadius: 12, fontWeight: 600, fontSize: 12 }}
            >
              Cancel
            </button>
          )}

          <input
            className="input"
            style={{ flex: 1, marginBottom: 0, borderRadius: 20 }}
            placeholder={editingMsgId ? 'Edit message…' : (isGroup ? 'Write an announcement…' : 'Type a message…')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            disabled={uploading}
          />
          <button type="submit" className="btn btn-primary"
            disabled={(!text.trim() && !uploading) || sending}
            style={{ borderRadius: '50%', width: 42, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', background: editingMsgId ? '#059669' : 'var(--primary)' }}>
            {sending || uploading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : (editingMsgId ? '✓' : '➤')}
          </button>
        </form>
      ) : (
        <div style={{ ...s.inputBar, justifyContent: 'center', background: '#F3F4F6', color: '#9CA3AF', fontSize: 13, fontWeight: 600 }}>
          📢 Read-only · Announcements only
        </div>
      )}
    </div>
  );
}

const s = {
  inputBar: {
    display: 'flex', gap: 10,
    padding: '12px 16px',
    background: '#fff',
    borderTop: '1px solid var(--border)',
    position: 'fixed', bottom: 0, left: 0, right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  optBtn: {
    background: 'none', border: 'none', padding: '6px 12px', fontSize: 12, fontWeight: 600,
    color: 'var(--text)', cursor: 'pointer', textAlign: 'left', borderRadius: 4,
    transition: 'background 0.2s',
  },
};
