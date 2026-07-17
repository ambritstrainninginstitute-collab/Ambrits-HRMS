import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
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
    const d = new Date(ts);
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

  const [inboxItems,    setInboxItems]    = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [users,          setUsers]          = useState([]);
  const [showNew,        setShowNew]        = useState(false);
  const [creating,       setCreating]       = useState(false);
  const [searchUser,     setSearchUser]     = useState('');
  const [searchConv,     setSearchConv]     = useState('');
  const [attendance,     setAttendance]     = useState({});

  // Group creation/management state
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName]           = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [editingGroupId, setEditingGroupId]   = useState(null);
  const [groupSearch, setGroupSearch]         = useState('');

  // Subscribe to today's attendance for status dots
  useEffect(() => {
    return AttendanceService.subscribeToTodayAll((recs) => {
      const map = {};
      recs.forEach((r) => { map[r.userId || r.employeeId] = r; });
      setAttendance(map);
    });
  }, []);

  // Subscribe to user inbox (direct chats + announcement groups)
  useEffect(() => {
    if (!profile?.id) return;
    const unsub = ChatService.subscribeToInbox(profile.id, (data) => {
      setInboxItems(data);
      setLoading(false);
    });
    return unsub;
  }, [profile?.id]);

  const loadUsers = async () => {
    try {
      const snap = await getDocs(collection(firestore, COLLECTIONS.USERS));
      const allUsers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // Enforce constraint: Admin sees employees, Employee sees admins only.
      if (isAdmin) {
        setUsers(allUsers.filter((u) => u.id !== profile?.id && u.role !== 'admin'));
      } else {
        setUsers(allUsers.filter((u) => u.id !== profile?.id && u.role === 'admin'));
      }
      setShowNew(true);
    } catch (err) {
      toast.error('Failed to load users.');
    }
  };

  const startConversation = async (otherUser) => {
    setCreating(true);
    try {
      const chatId = ChatService.getChatId(profile.id, otherUser.id);
      // Initiate inbox entry for both
      await ChatService.sendDirectMessage({
        chatId,
        senderId: profile.id,
        senderName: profile.name,
        senderRole: profile.role,
        type: 'text',
        content: 'Conversation started',
        recipientId: otherUser.id,
        recipientName: otherUser.name,
      });
      navigate(`/chat/${chatId}`);
    } catch (err) {
      toast.error('Failed to open chat.');
    } finally {
      setCreating(false);
      setShowNew(false);
    }
  };

  const openGroupModal = async (group = null) => {
    setGroupSearch('');
    // Load users first to show list
    const snap = await getDocs(collection(firestore, COLLECTIONS.USERS));
    const allUsers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    // Only employees can be members of announcement groups
    setUsers(allUsers.filter((u) => u.id !== profile?.id && u.role !== 'admin'));

    if (group) {
      setEditingGroupId(group.id);
      setGroupName(group.groupName || '');
      // Load current members from Firestore
      const groupDoc = await getDoc(doc(firestore, 'announcementGroups', group.id));
      if (groupDoc.exists()) {
        setSelectedMembers(groupDoc.data().members || []);
      }
    } else {
      setEditingGroupId(null);
      setGroupName('');
      setSelectedMembers([]);
    }
    setShowGroupModal(true);
  };

  const handleSaveGroup = async () => {
    if (!groupName.trim()) {
      toast.error('Group name is required.');
      return;
    }
    if (selectedMembers.length === 0) {
      toast.error('Select at least one member.');
      return;
    }

    setCreating(true);
    try {
      if (editingGroupId) {
        await ChatService.updateAnnouncementGroup(editingGroupId, groupName.trim(), selectedMembers);
        toast.success('Group updated successfully.');
      } else {
        await ChatService.createAnnouncementGroup(groupName.trim(), profile.id, selectedMembers);
        toast.success('Group created successfully.');
      }
      setShowGroupModal(false);
    } catch (err) {
      toast.error('Failed to save group.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    if (!window.confirm('Are you sure you want to delete this announcement group?')) return;
    try {
      await ChatService.deleteAnnouncementGroup(groupId);
      toast.success('Group deleted.');
      setShowGroupModal(false);
    } catch (err) {
      toast.error('Failed to delete group.');
    }
  };

  const toggleMemberSelection = (uid) => {
    if (selectedMembers.includes(uid)) {
      setSelectedMembers(selectedMembers.filter((id) => id !== uid));
    } else {
      setSelectedMembers([...selectedMembers, uid]);
    }
  };

  const filteredUsers = users.filter((u) => {
    const s = searchUser.toLowerCase().trim();
    return !s || 
      u.name?.toLowerCase().includes(s) || 
      u.role?.toLowerCase().includes(s) || 
      u.department?.toLowerCase().includes(s);
  });

  const filteredGroupUsers = users.filter((u) => {
    const s = groupSearch.toLowerCase().trim();
    return !s || 
      u.name?.toLowerCase().includes(s) || 
      u.role?.toLowerCase().includes(s) || 
      u.department?.toLowerCase().includes(s);
  });

  // Filter conversations by search
  const filteredInbox = inboxItems.filter((item) => {
    if (!searchConv.trim()) return true;
    const name = item.isGroup ? item.groupName : item.otherUserName;
    return name?.toLowerCase().includes(searchConv.toLowerCase());
  });

  return (
    <div className="page" style={{ background: 'var(--primary)' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 600, letterSpacing: 0.5 }}>AMBRITS APP</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>Chat Hub</div>
        </div>
        {isAdmin && (
          <button
            onClick={() => openGroupModal()}
            style={{
              background: 'rgba(255,255,255,0.2)',
              color: '#fff',
              border: 'none',
              padding: '8px 14px',
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            📢 New Group
          </button>
        )}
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
            placeholder="🔍  Search chats & announcements..."
            value={searchConv}
            onChange={(e) => setSearchConv(e.target.value)}
          />
        </div>

        {/* List of items */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
        ) : filteredInbox.length === 0 ? (
          <div className="empty-state" style={{ paddingTop: 32 }}>
            <div className="icon">💬</div>
            <div className="title">{searchConv ? 'No matches' : 'No chats yet'}</div>
            <div className="sub">{searchConv ? 'Try a different search.' : 'Start communicating with your team.'}</div>
          </div>
        ) : (
          <div style={{ padding: '16px 16px 0' }}>
            {filteredInbox.map((item) => {
              if (item.isGroup) {
                return (
                  <GroupRow
                    key={item.id}
                    group={item}
                    isAdmin={isAdmin}
                    onClick={() => navigate(`/chat/${item.id}?group=true`)}
                    onEdit={() => openGroupModal(item)}
                  />
                );
              } else {
                return (
                  <ConvRow
                    key={item.id}
                    name={item.otherUserName || 'Unknown'}
                    lastMessage={item.lastMessage}
                    lastMessageTime={item.lastTimestamp}
                    unreadCount={item.unread || 0}
                    status={attendance[item.otherUserId]}
                    onClick={() => navigate(`/chat/${item.id}`)}
                  />
                );
              }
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
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>New Chat</h3>
            <input
              className="input"
              placeholder="Search people..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              style={{ marginBottom: 12 }}
            />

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

      {/* Group Creation/Edit Modal */}
      {showGroupModal && (
        <div className="modal-overlay modal-center" onClick={() => setShowGroupModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '80vh', overflowY: 'auto', width: '90%', maxWidth: 450 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>
              {editingGroupId ? 'Edit Group Settings' : 'Create Announcement Group'}
            </h3>
            
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>Group Name</label>
              <input
                className="input"
                placeholder="e.g. Sales Announcements"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                style={{ marginTop: 4 }}
              />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>Select Members (Employees Only)</label>
              <input
                className="input"
                placeholder="Search by name, role, or department..."
                value={groupSearch}
                onChange={(e) => setGroupSearch(e.target.value)}
                style={{ marginTop: 4, marginBottom: 8, height: 36, fontSize: 13 }}
              />
              <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 10, padding: 8 }}>
                {filteredGroupUsers.map((u) => (
                  <div key={u.id}
                    onClick={() => toggleMemberSelection(u.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, marginBottom: 4, cursor: 'pointer', background: selectedMembers.includes(u.id) ? '#EFF6FF' : 'transparent' }}>
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(u.id)}
                      onChange={() => {}}
                      style={{ pointerEvents: 'none' }}
                    />
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</span>
                    {u.department && (
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto', background: '#F3F4F6', padding: '2px 8px', borderRadius: 12 }}>
                        {u.department}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 20 }}>
              {editingGroupId && (
                <button
                  onClick={() => handleDeleteGroup(editingGroupId)}
                  style={{ background: '#DC2626', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                >
                  Delete Group
                </button>
              )}
              <div style={{ display: 'flex', gap: 10, marginLeft: 'auto' }}>
                <button
                  onClick={() => setShowGroupModal(false)}
                  style={{ background: '#E5E7EB', color: '#374151', border: 'none', padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveGroup}
                  disabled={creating}
                  style={{ background: 'var(--primary)', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                >
                  {creating ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function GroupRow({ group, isAdmin, onClick, onEdit }) {
  return (
    <div
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 16, background: '#EFF6FF', border: '1.5px solid #BFDBFE', marginBottom: 8, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}
      onClick={onClick}
    >
      <div style={{ width: 48, height: 48, borderRadius: 14, background: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
        🎙️
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 800, fontSize: 15, color: '#1E3A8A' }}>{group.groupName}</div>
          <span style={{ fontSize: 9, fontWeight: 800, color: '#2563EB', background: '#DBEAFE', padding: '2px 6px', borderRadius: 4 }}>GROUP</span>
        </div>
        <div style={{ fontSize: 13, color: group.unread > 0 ? '#1E3A8A' : 'var(--text-secondary)', fontWeight: group.unread > 0 ? 700 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
          {group.lastMessage || 'No announcements yet'}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }} onClick={(e) => e.stopPropagation()}>
        {group.lastTimestamp && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{fmtTime(group.lastTimestamp)}</div>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isAdmin && (
            <button
              onClick={onEdit}
              style={{ background: 'transparent', border: 'none', fontSize: 12, color: '#2563EB', cursor: 'pointer', padding: 2 }}
            >
              ⚙️
            </button>
          )}
          {group.unread > 0 && (
            <div style={{ background: '#2563EB', color: '#fff', borderRadius: 10, minWidth: 20, height: 20, fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
              {group.unread}
            </div>
          )}
        </div>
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
