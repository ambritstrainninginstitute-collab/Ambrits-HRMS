import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import ChatService from '../../services/ChatService';
import { firestore } from '../../config/firebase';
import { toast } from '../../components/Toast';
import EmployeeHeader from '../../components/EmployeeHeader';
import './ConversationsScreen.css';

const getMillis = (ts) => {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (ts instanceof Date) return ts.getTime();
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const getInitials = name => (name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#0284C7'];
const avatarColor = name => AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

const formatTime = timestamp => {
  if (!timestamp) return '';
  try {
    let date;
    if (timestamp?.toDate && typeof timestamp.toDate === 'function') date = timestamp.toDate();
    else if (timestamp?.seconds !== undefined) date = new Date(timestamp.seconds * 1000);
    else date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const diffDays = Math.floor((now - date) / 86400000);
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch { return ''; }
};

export default function ConversationsScreen() {
  const navigate = useNavigate();
  const { user, profile, isAdmin } = useAuth();

  const [employees, setEmployees] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [broadcastConv, setBroadcastConv] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [broadcastUnread, setBroadcastUnread] = useState(0);
  const [groups, setGroups] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedTargetRole, setSelectedTargetRole] = useState('all');
  const [customDept, setCustomDept] = useState('');
  const [departments, setDepartments] = useState([]);
  const [deptLoading, setDeptLoading] = useState(false);

  useEffect(() => {
    const subs = [];
    subs.push(ChatService.subscribeBroadcast(setBroadcastConv));
    ChatService.ensureBroadcast().catch(console.error);
    if (!isAdmin && user?.uid) {
      subs.push(ChatService.subscribeBroadcastUnread(user.uid, count => setBroadcastUnread(count || 0)));
    }
    const userRole = isAdmin ? 'admin' : (profile?.role || 'employee');
    const userDept = isAdmin ? null : (profile?.department || null);
    subs.push(ChatService.subscribeGroups(userRole, userDept, grps => setGroups(grps.filter(g => g.type === 'group'))));
    if (isAdmin) {
      subs.push(onSnapshot(query(collection(firestore, 'users'), where('role', '==', 'employee')), snap => setEmployees(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => setEmployees([])));
    } else {
      ChatService.getAdminProfile().then(ap => { if (ap) setAdminProfile(ap); }).catch(() => {});
      if (user?.uid) subs.push(ChatService.subscribeConversations(user.uid, convs => { setConversations(convs); setLoading(false); }));
    }
    const timer = setTimeout(() => setLoading(false), 3000);
    return () => { clearTimeout(timer); subs.forEach(u => u && u()); };
  }, [user?.uid, isAdmin, profile]);

  useEffect(() => {
    if (!isAdmin || employees.length === 0 || !user?.uid) return;
    const convIds = employees.map(emp => ChatService.getConversationId(user.uid, emp.id));
    return ChatService.subscribeConversationsByIds(convIds, convs => { setConversations(convs); setLoading(false); });
  }, [isAdmin, employees, user?.uid]);

  const convMap = useMemo(() => {
    const m = {};
    conversations.forEach(c => { m[c.id] = c; });
    return m;
  }, [conversations]);

  const adminItems = useMemo(() => {
    if (!isAdmin) return [];
    const q = searchQuery.trim().toLowerCase();
    return employees.map(emp => {
      const convId = ChatService.getConversationId(user.uid, emp.id);
      return { emp, conv: convMap[convId] || null, convId };
    }).filter(({ emp, conv }) => {
      if (!q) return true;
      return (emp.name?.toLowerCase()?.includes(q)) || (conv?.lastMessage?.toLowerCase()?.includes(q));
    }).sort((a, b) => getMillis(b.conv?.lastMessageTime) - getMillis(a.conv?.lastMessageTime));
  }, [employees, convMap, user.uid, isAdmin, searchQuery]);

  const employeeItems = useMemo(() => {
    if (isAdmin) return [];
    const q = searchQuery.trim().toLowerCase();
    const targetAdmin = adminProfile || {
      id: 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2',
      name: 'Ambrits Admin',
      role: 'admin',
      email: 'ambritstrainninginstitute@gmail.com',
    };

    const convId = ChatService.getConversationId(user?.uid, targetAdmin.id);
    const existingConv = convMap[convId] || conversations.find(c => c.type === 'direct' && c.participants?.includes(targetAdmin.id)) || null;

    if (q && !targetAdmin.name.toLowerCase().includes(q) && !(existingConv?.lastMessage?.toLowerCase()?.includes(q))) {
      return [];
    }

    return [{ conv: existingConv, other: targetAdmin }];
  }, [conversations, adminProfile, user?.uid, isAdmin, searchQuery, convMap]);


  const openCreateGroup = useCallback(async () => {
    setShowCreateGroup(true);
    setDeptLoading(true);
    try {
      const deptSnap = await getDocs(collection(firestore, 'departments'));
      const deptNames = deptSnap.docs.map(d => d.data().name).sort();
      const empSnap = await getDocs(query(collection(firestore, 'users'), where('role', '!=', 'admin')));
      const empList = empSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const deptMap = {};
      deptNames.forEach(name => { deptMap[name] = { name, count: 0, employees: [] }; });
      empList.forEach(emp => { const dept = (emp.department || '').trim(); if (dept && deptMap[dept]) { deptMap[dept].count++; deptMap[dept].employees.push(emp); } });
      setDepartments(Object.values(deptMap));
    } catch (e) { console.error(e); }
    finally { setDeptLoading(false); }
  }, []);

  const handleCreateGroup = useCallback(async () => {
    const name = newGroupName.trim();
    if (!name) return;
    try {
      let allowedRoles = ['employee', 'counselor', 'trainer', 'marketer'];
      let allowedDepartments = null;
      if (selectedTargetRole === 'custom_dept') {
        if (!customDept) { toast.error('Select a department.'); return; }
        allowedDepartments = [customDept];
      } else if (selectedTargetRole !== 'all') {
        allowedRoles = [selectedTargetRole];
      }
      const groupId = await ChatService.createGroup(name, allowedRoles, user.uid, allowedDepartments);
      setShowCreateGroup(false); setNewGroupName(''); setCustomDept(''); setSelectedTargetRole('all');
      navigate(`/chat/${groupId}`);
    } catch { toast.error('Failed to create group'); }
  }, [newGroupName, selectedTargetRole, customDept, user.uid, navigate]);

  const openBroadcast = () => navigate('/chat/broadcast');

  const openDirectChat = (targetProfile) => {
    const convId = ChatService.getConversationId(user.uid, targetProfile.id);
    navigate(`/chat/${convId}`, { state: { recipient: targetProfile } });
    ChatService.ensureConversation(
      { id: user.uid, name: profile?.name || 'User', role: profile?.role || 'employee', employeeId: profile?.employeeId || null },
      { id: targetProfile.id, name: targetProfile.name || 'Ambrits Admin', role: targetProfile.role || 'admin', employeeId: targetProfile.employeeId || null }
    ).catch(console.error);
  };


  return (
    <div className="android-messages-screen" data-testid="conversations-screen">
      {!isAdmin && <EmployeeHeader />}

      {/* Header */}
      <div className="messages-page-header">
        <h1 className="messages-title">Messages</h1>
        <p className="messages-subtitle">Your conversations</p>
        {isAdmin && (
          <button className="messages-group-btn" data-testid="create-group-btn" onClick={openCreateGroup}>📢 Group</button>
        )}
      </div>

      <div className="messages-content">
        {/* Search */}
        <div className="messages-search-wrap">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="#94A3B8"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
          <input className="messages-search" data-testid="conversations-search-input" placeholder="Search messages..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>

        {/* PINNED Section */}
        <div className="messages-section-label">PINNED</div>
        <div className="messages-conv-item pinned" data-testid="announcements-card" onClick={openBroadcast}>
          <div className="conv-avatar broadcast">📢</div>
          <div className="conv-info">
            <div className="conv-name">Announcements</div>
            <div className="conv-preview">{broadcastConv?.lastMessage || (isAdmin ? 'Broadcast to all' : 'Read-only announcements')}</div>
          </div>
          <div className="conv-meta">
            {broadcastConv?.lastMessageTime && <span className="conv-time">{formatTime(broadcastConv.lastMessageTime)}</span>}
            {broadcastUnread > 0 && <span className="conv-badge">{broadcastUnread > 99 ? '99+' : broadcastUnread}</span>}
          </div>
        </div>

        {/* Groups */}
        {groups.map(g => (
          <div key={g.id} className="messages-conv-item group" data-testid={`group-item-${g.id}`} onClick={() => navigate(`/chat/${g.id}`)}>
            <div className="conv-avatar group-avatar">👥</div>
            <div className="conv-info">
              <div className="conv-name">{g.name}</div>
              <div className="conv-preview">{g.lastMessage || 'Group created'}</div>
            </div>
            <div className="conv-meta">
              {isAdmin && (
                <button className="conv-delete" data-testid={`delete-group-btn-${g.id}`} onClick={(e) => { e.stopPropagation(); if (window.confirm("Delete group?")) ChatService.deleteGroup(g.id); }}>🗑️</button>
              )}
            </div>
          </div>
        ))}

        {/* DIRECT MESSAGES */}
        <div className="messages-section-label">DIRECT MESSAGES</div>
        {isAdmin ? (
          adminItems.length === 0 ? (
            <div className="messages-empty">No active chats</div>
          ) : (
            adminItems.map(({ emp, conv }) => {
              const unread = conv?.unreadCount?.[user?.uid] || 0;
              return (
                <div key={emp.id} className="messages-conv-item" data-testid={`direct-chat-item-${emp.id}`} onClick={() => openDirectChat(emp)}>
                  <div className="conv-avatar" style={{ background: avatarColor(emp.name) }}>{getInitials(emp.name)}</div>
                  <div className="conv-info">
                    <div className="conv-name" style={{ fontWeight: unread > 0 ? 900 : 800 }}>{emp.name}</div>
                    <div className="conv-preview" style={{ fontWeight: unread > 0 ? 700 : 400, color: unread > 0 ? '#0E0E10' : '#7A7A82' }}>
                      {conv?.lastMessage || 'Start a conversation'}
                    </div>
                  </div>
                  <div className="conv-meta">
                    {conv?.lastMessageTime && <span className="conv-time" style={{ color: unread > 0 ? '#25D366' : '#94A3B8', fontWeight: unread > 0 ? 800 : 600 }}>{formatTime(conv.lastMessageTime)}</span>}
                    {unread > 0 && <span className="conv-badge" data-testid={`unread-badge-${emp.id}`}>{unread > 99 ? '99+' : unread}</span>}
                  </div>
                </div>
              );
            })
          )
        ) : (
          employeeItems.length === 0 ? (
            <div className="messages-empty">No admins available</div>
          ) : (
            employeeItems.map(({ conv, other }) => {
              const unread = conv?.unreadCount?.[user?.uid] || 0;
              return (
                <div key={other.id} className="messages-conv-item" data-testid={`direct-chat-item-${other.id}`} onClick={() => openDirectChat(other)}>
                  <div className="conv-avatar" style={{ background: avatarColor(other.name) }}>{getInitials(other.name)}</div>
                  <div className="conv-info">
                    <div className="conv-name" style={{ fontWeight: unread > 0 ? 900 : 800 }}>{other.name}</div>
                    {other.role && <span className="conv-role-badge">{other.role === 'admin' ? 'Admin' : other.role}</span>}
                    <div className="conv-preview" style={{ fontWeight: unread > 0 ? 700 : 400, color: unread > 0 ? '#0E0E10' : '#7A7A82' }}>
                      {conv?.lastMessage || 'Start a conversation'}
                    </div>
                  </div>
                  <div className="conv-meta">
                    {conv?.lastMessageTime && <span className="conv-time" style={{ color: unread > 0 ? '#25D366' : '#94A3B8', fontWeight: unread > 0 ? 800 : 600 }}>{formatTime(conv.lastMessageTime)}</span>}
                    {unread > 0 && <span className="conv-badge" data-testid={`unread-badge-${other.id}`}>{unread > 99 ? '99+' : unread}</span>}
                  </div>
                </div>
              );
            })
          )
        )}



        {/* FAB for admin */}
        {isAdmin && (
          <button className="messages-fab" data-testid="new-chat-fab-btn" onClick={() => setShowNewChat(true)}>+</button>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="modal-overlay" data-testid="new-chat-overlay" style={{ alignItems: 'center' }} onClick={() => setShowNewChat(false)}>
          <div className="modal-sheet" data-testid="new-chat-modal" onClick={e => e.stopPropagation()} style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 16px 0' }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>New Chat</h3>
              <button className="btn-cancel" data-testid="new-chat-cancel-btn" onClick={() => setShowNewChat(false)} style={{ padding: '4px 12px', fontSize: 12 }}>Close</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 16px 16px' }}>
              {employees.map(emp => (
                <div key={emp.id} data-testid="employee-item" onClick={() => { openDirectChat(emp); setShowNewChat(false); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderBottom: '1px solid #F4F3EF', cursor: 'pointer' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: avatarColor(emp.name), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800 }}>{getInitials(emp.name)}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{emp.name}</div>
                    <div style={{ fontSize: 11, color: '#7A7A82' }}>{emp.department || 'No department'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Group Create Modal */}
      {showCreateGroup && (
        <div className="modal-overlay" data-testid="create-group-overlay" style={{ alignItems: 'center' }} onClick={() => setShowCreateGroup(false)}>
          <div className="modal-sheet" data-testid="create-group-modal" onClick={e => e.stopPropagation()}>
            <div style={{ padding: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Create Group</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="profile-input-group">
                  <label>Group Name</label>
                  <input type="text" data-testid="group-name-input" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="e.g. Sales Team" />
                </div>
                <div className="profile-input-group">
                  <label>Target Segment</label>
                  <select data-testid="group-segment-select" value={selectedTargetRole} onChange={e => { setSelectedTargetRole(e.target.value); setCustomDept(''); }}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: 10, border: '1.5px solid #E8E6E1', fontSize: 14, fontWeight: 600 }}>
                    <option value="all">All Employees</option>
                    <option value="custom_dept">Specific Department</option>
                  </select>
                </div>
                {selectedTargetRole === 'custom_dept' && (
                  <div className="profile-input-group">
                    <label>Department</label>
                    {deptLoading ? <div style={{ fontSize: 12, color: '#7A7A82' }}>Loading...</div>
                    : departments.length === 0 ? <div style={{ fontSize: 12, color: '#DC2626' }}>No departments found.</div>
                    : (
                      <select data-testid="group-department-select" value={customDept} onChange={e => setCustomDept(e.target.value)}
                        style={{ width: '100%', padding: '11px 14px', borderRadius: 10, border: '1.5px solid #E8E6E1', fontSize: 14, fontWeight: 600 }}>
                        <option value="">— Select —</option>
                        {departments.map(d => <option key={d.name} value={d.name}>{d.name} ({d.count})</option>)}
                      </select>
                    )}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <button className="btn-cancel" data-testid="create-group-cancel-btn" style={{ flex: 1 }} onClick={() => setShowCreateGroup(false)}>Cancel</button>
                  <button className="btn-submit" data-testid="create-group-submit-btn" style={{ flex: 1 }}
                    disabled={!newGroupName.trim() || (selectedTargetRole === 'custom_dept' && !customDept)}
                    onClick={handleCreateGroup}>Create</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
