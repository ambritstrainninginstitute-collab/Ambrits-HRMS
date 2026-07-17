import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  TextInput,
  Modal,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../utils/constants';
import { firestore } from '../../config/firebase';
import ChatService from '../../services/ChatService';

// ── Helpers ───────────────────────────────────────────────────────────

const getInitials = name =>
  (name || '?')
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#0284C7'];
const avatarColor = name =>
  AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

const roleLabel = role => {
  if (!role) return '';
  if (role === 'admin') return 'Admin';
  if (role === 'employee') return 'Employee';
  return role.charAt(0).toUpperCase() + role.slice(1);
};

const getMillis = (ts) => {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (ts instanceof Date) return ts.getTime();
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const formatTime = timestamp => {
  if (!timestamp) return '';
  try {
    let date;
    if (timestamp?.toDate && typeof timestamp.toDate === 'function') {
      date = timestamp.toDate();
    } else if (timestamp?.seconds !== undefined) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7)  return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch { return ''; }
};

// ── Avatar ────────────────────────────────────────────────────────────

const Avatar = ({ name, size = 50, bg, onPress }) => {
  const Wrap = onPress ? TouchableOpacity : View;
  return (
    <Wrap
      onPress={onPress}
      activeOpacity={0.75}
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg || avatarColor(name) }]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.34 }]}>{getInitials(name)}</Text>
    </Wrap>
  );
};

// ── Broadcast row ─────────────────────────────────────────────────────

const BroadcastRow = ({ conv, onPress, isAdmin, unread }) => {
  const hasMessage = !!conv?.lastMessage;
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.65}>
      <View style={styles.broadcastAvatar}>
        <Text style={{ fontSize: 22 }}>📢</Text>
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={[styles.rowName, unread > 0 && styles.rowNameBold]} numberOfLines={1}>Announcements</Text>
          {conv?.lastMessageTime
            ? <Text style={[styles.rowTime, unread > 0 && styles.rowTimeBold]}>{formatTime(conv.lastMessageTime)}</Text>
            : null}
        </View>
        <View style={styles.rowBottom}>
          <Text style={[styles.rowPreview, unread > 0 && styles.rowPreviewBold, !hasMessage && styles.rowPreviewMuted]} numberOfLines={1}>
            {hasMessage
              ? conv.lastMessage
              : isAdmin ? 'Broadcast to all employees' : 'Read-only announcements'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {isAdmin && (
              <View style={styles.allBadge}>
                <Text style={styles.allBadgeText}>ALL</Text>
              </View>
            )}
            {unread > 0 && (
              <View style={[styles.unreadBadge, { marginLeft: 6 }]}>
                <Text style={styles.unreadText}>{unread > 99 ? '99+' : unread}</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── Conversation row ──────────────────────────────────────────────────
// Avatar and row body are separate touchables so nested-touch works on Android

const ConvRow = ({ name, role, preview, time, unread, onPress, onAvatarPress }) => (
  <View style={styles.row}>
    {/* Avatar — separate touchable so it doesn't conflict with row press */}
    <TouchableOpacity onPress={onAvatarPress} activeOpacity={0.75} style={styles.avatarWrap}>
      <View style={[styles.avatar, { width: 50, height: 50, borderRadius: 25, backgroundColor: avatarColor(name) }]}>
        <Text style={[styles.avatarText, { fontSize: 17 }]}>{getInitials(name)}</Text>
      </View>
    </TouchableOpacity>

    {/* Row body — tapping opens chat */}
    <TouchableOpacity style={styles.rowBody} onPress={onPress} activeOpacity={0.65}>
      <View style={styles.rowTop}>
        <Text style={[styles.rowName, unread > 0 && styles.rowNameBold]} numberOfLines={1}>{name}</Text>
        {time ? <Text style={[styles.rowTime, unread > 0 && styles.rowTimeBold]}>{formatTime(time)}</Text> : null}
      </View>
      <View style={styles.rowBottom}>
        <View style={{ flex: 1, marginRight: 8 }}>
          {role ? <Text style={styles.rowRole}>{role}</Text> : null}
          {preview ? (
            <Text style={[styles.rowPreview, unread > 0 && styles.rowPreviewBold]} numberOfLines={1}>
              {preview}
            </Text>
          ) : null}
        </View>
        {unread > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{unread > 99 ? '99+' : unread}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  </View>
);

// ── Section header ────────────────────────────────────────────────────

const SectionHeader = ({ label, count }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionLabel}>{label}</Text>
    {count != null && <Text style={styles.sectionCount}>{count}</Text>}
  </View>
);

// ── Separator ─────────────────────────────────────────────────────────

const Separator = () => <View style={styles.separator} />;

// ── New Chat Modal (admin only) ───────────────────────────────────────

const NewChatModal = ({ visible, employees, onSelect, onBroadcastPress, onCreateGroupPress, isAdmin, onClose }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(e => {
      const nameMatch = e.name?.toLowerCase()?.includes(q) ?? false;
      const idMatch = e.employeeId?.toLowerCase()?.includes(q) ?? false;
      return nameMatch || idMatch;
    });
  }, [employees, query]);

  const handleClose = () => { setQuery(''); onClose(); };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <Pressable style={styles.modalOverlay} onPress={handleClose}>
        <Pressable style={styles.modalSheet} onPress={() => {}}>
          <View style={styles.modalHandle} />

          <Text style={styles.modalTitle}>New Conversation</Text>
          <Text style={styles.modalSub}>Select who you want to chat with</Text>

          {/* Broadcast option pinned at top */}
          <TouchableOpacity
            style={styles.modalBroadcast}
            onPress={() => { handleClose(); onBroadcastPress(); }}
            activeOpacity={0.7}
          >
            <View style={styles.modalBroadcastAvatar}>
              <Text style={{ fontSize: 20 }}>📢</Text>
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.modalItemName}>Announcements</Text>
              <Text style={styles.modalItemSub}>Broadcast to all employees</Text>
            </View>
            <Text style={{ fontSize: 20, color: COLORS.textMuted }}>›</Text>
          </TouchableOpacity>

          {isAdmin && (
            <TouchableOpacity
              style={[styles.modalBroadcast, { marginTop: 2 }]}
              onPress={() => { handleClose(); onCreateGroupPress?.(); }}
              activeOpacity={0.7}
            >
              <View style={[styles.modalBroadcastAvatar, { backgroundColor: '#EDE9FE' }]}>
                <Text style={{ fontSize: 20 }}>📋</Text>
              </View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.modalItemName}>Create Announcement Group</Text>
                <Text style={styles.modalItemSub}>Target specific departments</Text>
              </View>
              <Text style={{ fontSize: 20, color: COLORS.textMuted }}>›</Text>
            </TouchableOpacity>
          )}

          <View style={styles.modalDivider} />

          <View style={styles.modalSearchWrap}>
            <Text style={{ fontSize: 15, color: COLORS.textMuted, marginRight: 8 }}>🔍</Text>
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Search by name or ID…"
              placeholderTextColor={COLORS.textMuted}
              value={query}
              onChangeText={setQuery}
              autoFocus
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={{ fontSize: 13, color: COLORS.textMuted }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            ItemSeparatorComponent={Separator}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.modalItem}
                onPress={() => { handleClose(); onSelect(item); }}
                activeOpacity={0.7}
              >
                <Avatar name={item.name} size={44} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text style={styles.modalItemName}>{item.name}</Text>
                  <Text style={styles.modalItemSub}>
                    {item.employeeId ? `ID: ${item.employeeId}` : 'Employee'}
                  </Text>
                </View>
                <Text style={{ fontSize: 20, color: COLORS.textMuted }}>›</Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                <Text style={{ fontSize: 38, marginBottom: 10 }}>👥</Text>
                <Text style={{ fontSize: 14, color: COLORS.textMuted }}>No employees found</Text>
              </View>
            }
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 360 }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────

export default function ConversationsScreen() {
  const navigation = useNavigation();
  const { user, profile, isAdmin } = useAuth();

  const [employees, setEmployees]         = useState([]);
  const [conversations, setConversations] = useState([]);
  const [broadcastConv, setBroadcastConv] = useState(null);
  const [adminProfile, setAdminProfile]   = useState(null);
  const [loading, setLoading]             = useState(true);
  const [searchQuery, setSearchQuery]     = useState('');
  const [showNewChat, setShowNewChat]     = useState(false);
  const [broadcastUnread, setBroadcastUnread] = useState(0);
  const [groups, setGroups] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedTargetRole, setSelectedTargetRole] = useState('all');
  const [customDept, setCustomDept] = useState('');

  // ── Tab badge ─────────────────────────────────────────────────────────

  // Admin: derive unread total from conversations state (updated by subscribeConversationsByIds)
  // This is more reliable than array-contains query which misses docs without 'participants'.
  useEffect(() => {
    if (!isAdmin) return;
    const total = conversations.reduce(
      (sum, conv) => sum + (conv.unreadCount?.[user.uid] ?? 0), 0,
    );
    navigation.setOptions({ tabBarBadge: total > 0 ? total : undefined });
  }, [isAdmin, conversations, user.uid, navigation]);

  // Employee: Firestore subscription for unread tab badge
  const [refreshing, setRefreshing] = useState(false);

  const fetchConvs = useCallback(() => {
    if (!profile?.id) return;
    setRefreshing(true);
    // subscribeConversations is already real-time, but we call it here to "ping" it
    ChatService.subscribeConversations(profile.id, convs => {
      setConversations(convs);
      setRefreshing(false);
    });
  }, [profile?.id]);

  useEffect(() => {
    if (isAdmin) return;
    
    // Subscribe to direct, broadcast, and custom groups unread counts
    let directCount = 0;
    let broadcastCount = 0;
    let groupsCount = 0;

    const updateBadge = () => {
      const total = directCount + broadcastCount + groupsCount;
      navigation.setOptions({ tabBarBadge: total > 0 ? total : undefined });
    };

    const unsubDirect = ChatService.subscribeUnreadCount(user.uid, count => {
      directCount = count;
      updateBadge();
    });

    const unsubBroadcast = ChatService.subscribeBroadcastUnread(user.uid, count => {
      broadcastCount = count;
      setBroadcastUnread(count);
      updateBadge();
    });

    const userRole = profile?.role || 'employee';
    const userDept = profile?.department || null;
    const unsubGroups = ChatService.subscribeGroupsUnread(user.uid, userRole, userDept, count => {
      groupsCount = count;
      updateBadge();
    });

    return () => {
      unsubDirect();
      unsubBroadcast();
      unsubGroups();
    };
  }, [isAdmin, user.uid, profile, navigation]);

  // ── Broadcast + employees + employee-side conversations ───────────────
  useEffect(() => {
    const subs = [];

    subs.push(ChatService.subscribeBroadcast(setBroadcastConv));
    ChatService.ensureBroadcast().catch(console.error);

    // Subscribe to custom announcement groups
    const userRole = isAdmin ? 'admin' : (profile?.role || 'employee');
    const userDept = isAdmin ? null : (profile?.department || null);
    subs.push(ChatService.subscribeGroups(userRole, userDept, grps => {
      console.log('[ConvScreen] subscribeGroups fired, total:', grps.length, 'types:', grps.map(g => g.type));
      // Filter out the main broadcast (already shown separately)
      const customGroups = grps.filter(g => g.type === 'group');
      console.log('[ConvScreen] custom groups after filter:', customGroups.length, customGroups.map(g => g.name));
      setGroups(customGroups);
    }));

    if (isAdmin) {
      // Load employees list (conversations subscription handled in separate effect below)
      subs.push(
        firestore()
          .collection('users')
          .where('role', '==', 'employee')
          .onSnapshot(
            snap => setEmployees(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
            () => setEmployees([]),
          ),
      );
    } else {
      // Try fetching admin profile directly
      ChatService.getAdminProfile()
        .then(ap => { if (ap) setAdminProfile(ap); })
        .catch(() => {}); // fallback handled below via participantProfiles

      subs.push(
        ChatService.subscribeConversations(user.uid, convs => {
          setConversations(convs);
          setLoading(false);

          // Fallback: if getAdminProfile failed, extract admin from any conversation
          setAdminProfile(prev => {
            if (prev) return prev;
            for (const conv of convs) {
              const profiles = conv.participantProfiles || {};
              const adminEntry = Object.entries(profiles).find(
                ([, p]) => p?.role === 'admin',
              );
              if (adminEntry) {
                return { id: adminEntry[0], ...adminEntry[1] };
              }
            }
            return prev;
          });
        }),
      );
    }

    const timer = setTimeout(() => setLoading(false), 3000);
    return () => { clearTimeout(timer); subs.forEach(u => u && u()); };
  }, [user.uid, isAdmin]);

  // ── Admin conversations: subscribe by document ID ─────────────────────
  // Querying by known IDs avoids relying on the 'participants' array-contains
  // query, which misses documents where 'participants' was never written
  // (race condition: sendMessage created the doc before ensureConversation ran).
  // Re-subscribes automatically whenever the employees list changes.
  useEffect(() => {
    if (!isAdmin || employees.length === 0) return;
    const convIds = employees.map(emp => ChatService.getConversationId(user.uid, emp.id));
    return ChatService.subscribeConversationsByIds(convIds, convs => {
      setConversations(convs);
      setLoading(false);
    });
  }, [isAdmin, employees, user.uid]);

  // ── Admin: merge + search filter ─────────────────────────────────────

  const convMap = useMemo(() => {
    const m = {};
    conversations.forEach(c => { m[c.id] = c; });
    return m;
  }, [conversations]);

  const adminItems = useMemo(() => {
    if (!isAdmin) return [];
    const q = searchQuery.trim().toLowerCase();
    return employees
      .map(emp => {
        const convId = ChatService.getConversationId(user.uid, emp.id);
        const conv   = convMap[convId] || null;
        return { emp, conv, convId };
      })
      // Only show employees with an active conversation (has at least one message)
      .filter(({ emp, conv }) => {
        if (!conv?.lastMessage) return false; // hide if no messages yet
        if (!q) return true;
        const nameMatch = emp.name?.toLowerCase()?.includes(q) ?? false;
        const msgMatch = conv?.lastMessage?.toLowerCase()?.includes(q) ?? false;
        return nameMatch || msgMatch;
      })
      .sort((a, b) => {
        const aTime = getMillis(a.conv?.lastMessageTime);
        const bTime = getMillis(b.conv?.lastMessageTime);
        return bTime - aTime;
      });
  }, [employees, convMap, user.uid, isAdmin, searchQuery]);

  // ── Employee: all conversations (supports multiple admins) ───────────

  const employeeItems = useMemo(() => {
    if (isAdmin) return [];
    const q = searchQuery.trim().toLowerCase();
    const shownUids = new Set();
    const items = [];

    // Real conversations first (most recent first)
    [...conversations]
      .sort((a, b) => {
        const aT = getMillis(a.lastMessageTime);
        const bT = getMillis(b.lastMessageTime);
        return bT - aT;
      })
      .forEach(conv => {
        const profiles = conv.participantProfiles || {};
        const otherUid = Object.keys(profiles).find(uid => uid !== user.uid);
        if (!otherUid || shownUids.has(otherUid)) return;
        const other = { id: otherUid, ...profiles[otherUid] };
        const nameMatch = other.name?.toLowerCase()?.includes(q) ?? false;
        const msgMatch = conv.lastMessage?.toLowerCase()?.includes(q) ?? false;
        if (q && !nameMatch && !msgMatch) return;
        items.push({ conv, other });
        shownUids.add(otherUid);
      });

    // If admin profile known but no conversation yet — show entry so employee can initiate
    if (adminProfile && !shownUids.has(adminProfile.id)) {
      const adminNameMatch = adminProfile.name?.toLowerCase()?.includes(q) ?? false;
      if (!q || adminNameMatch) {
        items.push({ conv: null, other: adminProfile });
      }
    }

    return items;
  }, [conversations, adminProfile, user.uid, isAdmin, searchQuery]);

  const handleCreateGroup = useCallback(async () => {
    const name = newGroupName.trim();
    if (!name) return;
    try {
      let allowedRoles = ['employee', 'counselor', 'trainer', 'marketer'];
      let allowedDepartments = null;
      if (selectedTargetRole === 'custom_dept') {
        const dept = customDept.trim();
        if (!dept) {
          Alert.alert('Error', 'Please enter a department name.');
          return;
        }
        allowedDepartments = [dept];
      } else if (selectedTargetRole !== 'all') {
        allowedRoles = [selectedTargetRole];
      }
      
      const groupId = await ChatService.createGroup(name, allowedRoles, user.uid, allowedDepartments);
      setShowCreateGroup(false);
      setNewGroupName('');
      setCustomDept('');
      setSelectedTargetRole('all');
      navigation.navigate('Chat', {
        conversationId: groupId,
        otherName: name,
        isBroadcast: true,
        isReadOnly: false,
      });
    } catch (e) {
      console.warn(e);
    }
  }, [newGroupName, selectedTargetRole, customDept, user.uid, navigation]);

  const handleDeleteGroup = useCallback(async (groupId) => {
    try {
      await ChatService.deleteGroup(groupId);
    } catch (e) {
      console.warn('[ConversationsScreen] deleteGroup failed:', e);
      Alert.alert('Error', 'Failed to delete group.');
    }
  }, []);

  const openBroadcast = useCallback(() => {
    navigation.navigate('Chat', {
      conversationId: 'broadcast',
      otherName: 'Announcements',
      isBroadcast: true,
      isReadOnly: !isAdmin,
    });
  }, [navigation, isAdmin]);

  const openDirectChat = useCallback((targetProfile) => {
    if (!targetProfile || !targetProfile.id) {
      console.warn('[ConversationsScreen] Cannot open direct chat: target profile missing ID');
      return;
    }
    // Generate the ID locally and navigate immediately (no delay)
    const convId = ChatService.getConversationId(user.uid, targetProfile.id);

    navigation.navigate('Chat', {
      conversationId: convId,
      otherName:     targetProfile.name || 'Unknown',
      otherRole:     targetProfile.role || 'employee',
      otherJobTitle: targetProfile.jobTitle || null,
      otherUserId:   targetProfile.id,
      otherUserData: targetProfile,
      isBroadcast:   false,
      isReadOnly:    false,
    });

    // Make sure the conversation document exists in Firestore (silent background call)
    ChatService.ensureConversation(
      { id: user.uid, name: profile?.name || 'Admin', role: profile?.role || 'admin', employeeId: profile?.employeeId || null },
      { id: targetProfile.id, name: targetProfile.name || 'Unknown', role: targetProfile.role || 'employee', employeeId: targetProfile.employeeId || null },
    ).catch(e => console.warn('[ConversationsScreen] ensureConversation:', e));
  }, [user.uid, profile, navigation]);

  const openEmployeeProfile = useCallback((emp) => {
    if (!emp || !emp.id) {
      console.warn('[ConversationsScreen] Cannot open employee profile: target missing ID');
      return;
    }
    navigation.navigate('EmployeeDetail', {
      employeeId:   emp.id,
      employeeName: emp.name || 'Unknown',
      employeeData: emp,
    });
  }, [navigation]);

  // Filter groups by search
  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(g => g.name?.toLowerCase()?.includes(q));
  }, [groups, searchQuery]);

  // ── Render ────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Pinned broadcast header — shared between admin and employee FlatLists
  const ListHeader = (
    <View>
      <SectionHeader label="PINNED" />
      <BroadcastRow conv={broadcastConv} onPress={openBroadcast} isAdmin={isAdmin} unread={broadcastUnread} />

      {/* Custom announcement groups */}
      {filteredGroups.length > 0 && (
        <>
          <Separator />
          <SectionHeader label="ANNOUNCEMENT GROUPS" count={filteredGroups.length} />
          {filteredGroups.map(g => {
            const unread = g.unreadCount?.[user.uid] || 0;
            return (
              <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card }}>
                <TouchableOpacity
                  style={[styles.row, { flex: 1 }]}
                  onPress={() => navigation.navigate('Chat', {
                    conversationId: g.id,
                    otherName: g.name || 'Group',
                    isBroadcast: true,
                    isReadOnly: !isAdmin,
                  })}
                  activeOpacity={0.65}
                >
                  <View style={[styles.broadcastAvatar, { backgroundColor: '#EDE9FE' }]}>
                    <Text style={{ fontSize: 22 }}>📋</Text>
                  </View>
                  <View style={styles.rowBody}>
                    <View style={styles.rowTop}>
                      <Text style={[styles.rowName, unread > 0 && styles.rowNameBold]} numberOfLines={1}>{g.name}</Text>
                      {g.lastMessageTime ? <Text style={styles.rowTime}>{formatTime(g.lastMessageTime)}</Text> : null}
                    </View>
                    <View style={styles.rowBottom}>
                      <Text style={styles.rowSnippet} numberOfLines={1}>
                        {g.lastMessage || 'No messages yet'}
                      </Text>
                      {unread > 0 && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{unread}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
                {isAdmin && (
                  <TouchableOpacity
                    style={{ padding: 16, justifyContent: 'center', alignItems: 'center' }}
                    onPress={() => {
                      Alert.alert(
                        'Delete Group',
                        `Are you sure you want to delete the group "${g.name}"? This cannot be undone.`,
                        [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => handleDeleteGroup(g.id) }
                        ]
                      );
                    }}
                  >
                    <Text style={{ fontSize: 18, color: '#EF4444' }}>🗑️</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </>
      )}

      <Separator />
      <SectionHeader
        label={isAdmin ? 'EMPLOYEES' : 'DIRECT MESSAGES'}
        count={isAdmin ? adminItems.length : undefined}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.card} barStyle="dark-content" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Messages</Text>
          <Text style={styles.headerSub}>
            {isAdmin ? 'Chat with your team' : 'Your conversations'}
          </Text>
        </View>
      </View>

      {/* ── Search bar ── */}
      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder={isAdmin ? 'Search employees or messages…' : 'Search messages…'}
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── List ── */}
      {isAdmin ? (
        <FlatList
          data={adminItems}
          keyExtractor={item => item.convId}
          extraData={conversations}
          ListHeaderComponent={ListHeader}
          ItemSeparatorComponent={Separator}
          renderItem={({ item }) => (
            <ConvRow
              name={item.emp?.name || 'Unknown'}
              role={item.emp?.jobTitle || null}
              preview={item.conv?.lastMessage}
              time={item.conv?.lastMessageTime}
              unread={item.conv?.unreadCount?.[user.uid] ?? 0}
              onPress={() => openDirectChat(item.emp)}
              onAvatarPress={() => openEmployeeProfile(item.emp)}
            />
          )}
          ListEmptyComponent={
            searchQuery ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🔍</Text>
                <Text style={styles.emptyTitle}>No results</Text>
                <Text style={styles.emptySub}>Try a different name or message</Text>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>💬</Text>
                <Text style={styles.emptyTitle}>No conversations yet</Text>
                <Text style={styles.emptySub}>Tap + to start a chat with an employee</Text>
              </View>
            )
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      ) : (
        <FlatList
          data={employeeItems}
          keyExtractor={item => item.other.id}
          extraData={conversations}
          ListHeaderComponent={ListHeader}
          ItemSeparatorComponent={Separator}
          renderItem={({ item }) => (
            <ConvRow
              name={item.other?.name || 'Unknown'}
              role={item.other?.jobTitle || (item.other?.role === 'admin' ? 'Admin' : null)}
              preview={item.conv?.lastMessage}
              time={item.conv?.lastMessageTime}
              unread={item.conv?.unreadCount?.[user.uid] ?? 0}
              onPress={() => openDirectChat(item.other)}
              onAvatarPress={undefined}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyTitle}>No conversations yet</Text>
              <Text style={styles.emptySub}>Your admin will start a chat with you</Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}

      {/* ── FAB (admin only) ── */}
      {isAdmin && (
        <TouchableOpacity style={styles.fab} onPress={() => setShowNewChat(true)} activeOpacity={0.85}>
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>
      )}

      {/* ── New Chat Modal ── */}
      <NewChatModal
        visible={showNewChat}
        employees={employees}
        onSelect={openDirectChat}
        onBroadcastPress={openBroadcast}
        onCreateGroupPress={() => { setShowNewChat(false); setShowCreateGroup(true); }}
        isAdmin={isAdmin}
        onClose={() => setShowNewChat(false)}
      />

      {/* ── Create Group Modal ── */}
      <Modal visible={showCreateGroup} animationType="fade" transparent onRequestClose={() => setShowCreateGroup(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowCreateGroup(false)}>
          <Pressable style={[styles.modalSheet, { paddingBottom: 30 }]} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Create Announcement Group</Text>
            <Text style={styles.modalSub}>Name your group and select target audience</Text>
            <View style={[styles.modalSearchWrap, { marginTop: 16 }]}>
              <TextInput
                style={[styles.modalSearchInput, { flex: 1 }]}
                placeholder="e.g. Trainers, Counselors..."
                placeholderTextColor={COLORS.textMuted}
                value={newGroupName}
                onChangeText={setNewGroupName}
                autoFocus
              />
            </View>

            <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginTop: 16, marginBottom: 8 }}>Target Audience</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {[
                { key: 'all', label: 'All Staff' },
                { key: 'trainer', label: 'Trainers' },
                { key: 'counselor', label: 'Counselors' },
                { key: 'marketer', label: 'Overseas Dept' },
                { key: 'employee', label: 'Employees' },
                { key: 'custom_dept', label: 'Specific Dept' }
              ].map(opt => {
                const isActive = selectedTargetRole === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setSelectedTargetRole(opt.key)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: isActive ? COLORS.primary : COLORS.border,
                      borderWidth: 1,
                      borderColor: isActive ? COLORS.primary : 'transparent'
                    }}
                  >
                    <Text style={{ color: isActive ? '#fff' : COLORS.text, fontSize: 12, fontWeight: '600' }}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {selectedTargetRole === 'custom_dept' && (
              <View style={[styles.modalSearchWrap, { marginTop: 12 }]}>
                <TextInput
                  style={[styles.modalSearchInput, { flex: 1 }]}
                  placeholder="Enter department name (e.g. Sales, HR)..."
                  placeholderTextColor={COLORS.textMuted}
                  value={customDept}
                  onChangeText={setCustomDept}
                />
              </View>
            )}

            <View style={{ flexDirection: 'row', marginTop: 16, gap: 12 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F3F4F6', alignItems: 'center' }}
                onPress={() => { setShowCreateGroup(false); setNewGroupName(''); setCustomDept(''); setSelectedTargetRole('all'); }}
              >
                <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', opacity: newGroupName.trim() ? 1 : 0.5 }}
                onPress={handleCreateGroup}
                disabled={!newGroupName.trim()}
              >
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFF' }}>Create</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered:  { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  // Header
  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  headerTitle: { fontSize: 26, fontWeight: '800', color: COLORS.text, letterSpacing: -0.3 },
  headerSub:   { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },

  // Search bar
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 2,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
  },
  searchIcon:  { fontSize: 14, marginRight: 8, color: COLORS.textMuted },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text, paddingVertical: 0 },
  clearBtn:    { fontSize: 13, color: COLORS.textMuted, paddingLeft: 6 },

  listContent: { paddingBottom: 90 },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 6,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 1,
    flex: 1,
  },
  sectionCount: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },

  // Separator
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 78, // align with text (avatar width 50 + margin 12 + padding 16)
  },

  // Row (both broadcast and conv)
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  // Broadcast avatar
  broadcastAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.secondary + '22',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    flexShrink: 0,
    borderWidth: 2,
    borderColor: COLORS.secondary + '40',
  },

  // Row body
  rowBody:   { flex: 1, minWidth: 0 },
  rowTop:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowName:       { fontSize: 15, fontWeight: '600', color: COLORS.text, flex: 1, marginRight: 8 },
  rowNameBold:   { fontWeight: '800' },
  rowTime:       { fontSize: 11, color: COLORS.textMuted, flexShrink: 0 },
  rowTimeBold:   { color: COLORS.primary, fontWeight: '600' },
  rowRole:       { fontSize: 11, color: COLORS.primary, fontWeight: '600', marginBottom: 1 },
  rowPreview:    { fontSize: 13, color: COLORS.textSecondary },
  rowPreviewMuted: { color: COLORS.textMuted, fontStyle: 'italic' },
  rowPreviewBold:  { fontWeight: '600', color: COLORS.text },

  // Unread badge
  unreadBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  unreadText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  // Avatar
  avatarWrap: { marginRight: 12, flexShrink: 0 },
  avatar:     { justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontWeight: '700' },

  allBadge: {
    backgroundColor: COLORS.secondary,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginLeft: 6,
  },
  allBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },

  emptyState: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 40 },
  emptyIcon:  { fontSize: 44, marginBottom: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  emptySub:   { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },

  // FAB
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  fabIcon: { fontSize: 28, color: '#fff', lineHeight: 32 },

  // New Chat Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    elevation: 20,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 2 },
  modalSub:   { fontSize: 13, color: COLORS.textSecondary, marginBottom: 14 },

  modalBroadcast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    backgroundColor: COLORS.secondary + '10',
    borderRadius: 12,
    marginBottom: 4,
  },
  modalBroadcastAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.secondary + '25',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  modalSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  modalSearchInput: { flex: 1, fontSize: 14, color: COLORS.text, paddingVertical: 0 },

  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  modalItemName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  modalItemSub:  { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
