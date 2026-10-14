import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  Modal,
  Pressable,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activeChatConvId } from '../../utils/navigationState';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../utils/constants';
import { database, firestore } from '../../config/firebase';
import ChatService from '../../services/ChatService';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

// ── Helpers ───────────────────────────────────────────────────────────

const getInitials = name =>
  (name || '?')
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const formatMsgTime = timestamp => {
  if (!timestamp) return '';
  try {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
};

const formatDateDivider = timestamp => {
  if (!timestamp) return '';
  try {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  } catch { return ''; }
};

/** Returns true if two timestamps fall on different calendar days */
const isDifferentDay = (ts1, ts2) => {
  if (!ts1 || !ts2) return true;
  return new Date(ts1).toDateString() !== new Date(ts2).toDateString();
};

// ── Avatar colour (matches ConversationsScreen) ───────────────────────
const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#0284C7'];
const avatarBg = name => AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

// ── Read receipt ticks ────────────────────────────────────────────────
const Ticks = ({ status }) => {
  // status: 'sent' | 'delivered' | 'read'
  const isRead      = status === 'read';
  const isDelivered = status === 'delivered' || isRead;
  const tickColor   = isRead ? '#34B7F1' : 'rgba(255,255,255,0.6)';

  return (
    <View style={styles.ticksWrap}>
      {isDelivered ? (
        <>
          <Text style={[styles.tick, { color: tickColor }]}>✔</Text>
          <Text style={[styles.tick, styles.tickOverlap, { color: tickColor }]}>✔</Text>
        </>
      ) : (
        <Text style={[styles.tick, { color: 'rgba(255,255,255,0.6)' }]}>✔</Text>
      )}
    </View>
  );
};

// ── Message bubble ────────────────────────────────────────────────────

const MessageBubble = ({ item, isMine, showSenderName, status, onLongPress, onPress, seenCount = 0, showSeenCount = false }) => {
  const Row = (onLongPress || onPress) ? TouchableOpacity : View;
  return (
  <Row
    style={[styles.msgRow, isMine ? styles.msgRowMine : styles.msgRowTheirs]}
    onPress={onPress}
    onLongPress={onLongPress}
    activeOpacity={onLongPress ? 0.75 : 1}
    delayLongPress={400}
  >
    {!isMine && (
      <View style={[styles.msgAvatar, { backgroundColor: avatarBg(item.senderName) }]}>
        <Text style={styles.msgAvatarText}>{getInitials(item.senderName)}</Text>
      </View>
    )}

    <View style={styles.bubbleWrap}>
      {/* Bubble tail */}
      {isMine
        ? <View style={styles.tailRight} />
        : <View style={styles.tailLeft} />}

      <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
        {showSenderName && !isMine && (
          <Text style={styles.senderName}>{item.senderName}</Text>
        )}
          <Text style={[styles.bubbleText, isMine ? styles.bubbleTextMine : styles.bubbleTextTheirs, item.deleted && { fontStyle: 'italic', opacity: 0.8 }]}>
            {item.text}
          </Text>
          <View style={styles.bubbleMeta}>
            <Text style={[styles.msgTime, isMine ? styles.msgTimeMine : styles.msgTimeTheirs]}>
              {formatMsgTime(item.timestamp)}
              {item.edited && !item.deleted && ' · edited'}
            </Text>
            {isMine && !item.deleted && <Ticks status={status} />}
          </View>
          {showSeenCount && isMine && !item.deleted && (
            <Text style={styles.seenCountText}>Seen by {seenCount}</Text>
          )}
      </View>
    </View>
  </Row>
  );
};

// ── Message Info Modal (admin broadcast only) ─────────────────────────

const MessageInfoModal = ({ visible, conversationId, messageId, allMessages, employees, onClose }) => {
  const seedMessage = useMemo(
    () => allMessages.find(m => m.id === messageId),
    [allMessages, messageId]
  );

  const [liveMessage, setLiveMessage] = useState(null);
  useEffect(() => {
    if (!visible || !conversationId || !messageId) return;
    const ref = database().ref(`/chats/${conversationId}/messages/${messageId}`);
    const handler = (snap) => setLiveMessage(snap.val());
    ref.on('value', handler);
    return () => ref.off('value', handler);
  }, [visible, conversationId, messageId]);

  const message = liveMessage ? { id: messageId, ...liveMessage } : seedMessage;
  if (!message) return null;

  const readByUids = new Set(
    Object.keys(message.readBy || {}).filter(uid => uid !== message.senderId),
  );
  const readCount = readByUids.size;
  const totalCount = employees.length;
  const seenEmployees = employees.filter(emp => readByUids.has(emp.id));
  const notSeenEmployees = employees.filter(emp => !readByUids.has(emp.id));

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={miStyles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={miStyles.sheet}>
          <View style={miStyles.handle} />
          <Text style={miStyles.title}>Message Info</Text>

          <View style={miStyles.msgPreview}>
            <Text style={miStyles.msgPreviewText} numberOfLines={3}>{message.text}</Text>
          </View>

          <View style={miStyles.statsRow}>
            <View style={miStyles.statItem}>
              <Text style={[miStyles.statNum, { color: '#22C55E' }]}>{readCount}</Text>
              <Text style={miStyles.statLabel}>Read</Text>
            </View>
            <View style={miStyles.statDivider} />
            <View style={miStyles.statItem}>
              <Text style={[miStyles.statNum, { color: '#94A3B8' }]}>{totalCount - readCount}</Text>
              <Text style={miStyles.statLabel}>Not Read</Text>
            </View>
            <View style={miStyles.statDivider} />
            <View style={miStyles.statItem}>
              <Text style={[miStyles.statNum, { color: '#6366F1' }]}>{totalCount}</Text>
              <Text style={miStyles.statLabel}>Total</Text>
            </View>
          </View>

          <ScrollView style={miStyles.list} showsVerticalScrollIndicator contentContainerStyle={{ paddingBottom: 8 }}>
            {employees.length === 0 ? (
              <Text style={miStyles.emptyHint}>No employees found</Text>
            ) : (
              <>
                <Text style={miStyles.sectionHdr}>Seen ({seenEmployees.length})</Text>
                {seenEmployees.map((emp) => (
                  <View key={`seen_${emp.id}`} style={miStyles.empRow}>
                    <View style={[miStyles.empAvatar, { backgroundColor: avatarBg(emp.name) }]}>
                      <Text style={miStyles.empAvatarText}>{getInitials(emp.name)}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={miStyles.empName}>{emp.name}</Text>
                      <Text style={miStyles.statusRead}>Read at: {formatReadAt(message.readBy?.[emp.id])}</Text>
                    </View>
                  </View>
                ))}

                <Text style={miStyles.sectionHdr}>Not Seen ({notSeenEmployees.length})</Text>
                {notSeenEmployees.map((emp) => (
                  <View key={`not_seen_${emp.id}`} style={miStyles.empRow}>
                    <View style={[miStyles.empAvatar, { backgroundColor: avatarBg(emp.name) }]}>
                      <Text style={miStyles.empAvatarText}>{getInitials(emp.name)}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={miStyles.empName}>{emp.name}</Text>
                      <Text style={miStyles.statusUnread}>? Not yet read</Text>
                    </View>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const formatReadAt = (value) => {
  if (!value) return '';
  if (value === true) return 'Read';
  try {
    const date = new Date(typeof value === 'number' ? value : Number(value));
    if (Number.isNaN(date.getTime())) return 'Read';
    
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return timeStr;
    }
    const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${timeStr} (${dateStr})`;
  } catch {
    return 'Read';
  }
};

// ?? Date divider ??????????????????????????????????????????????????????????????
const DateDivider = ({ timestamp }) => (
  <View style={styles.dividerRow}>
    <View style={styles.dividerPill}>
      <Text style={styles.dividerText}>{formatDateDivider(timestamp)}</Text>
    </View>
  </View>
);

// ── Main Screen ───────────────────────────────────────────────────────

export default function ChatScreen() {
  const insets     = useSafeAreaInsets();
  const navigation = useNavigation();
  const route      = useRoute();
  const routeParams = route.params ?? {};
  const { conversationId, otherName, otherRole, otherJobTitle, otherUserId, otherUserData, isBroadcast, isReadOnly } = routeParams;
  const { user, profile, isAdmin } = useAuth();

  const [messages, setMessages]     = useState([]);
  const [inputText, setInputText]   = useState('');
  const [sending, setSending]       = useState(false);
  const [loading, setLoading]       = useState(true);
  const [selectedMsgId, setSelectedMsgId] = useState(null);
  const [showMsgInfo, setShowMsgInfo] = useState(false);
  const [infoEmployees, setInfoEmployees] = useState([]);
  const [editingMsg, setEditingMsg] = useState(null);
  const employeesCacheRef = useRef(null);

  const flatListRef = useRef(null);

  // Lazy-load employees for Message Info (broadcast admin only)
  const fetchEmployeesForInfo = useCallback(async () => {
    if (employeesCacheRef.current) return employeesCacheRef.current;
    try {
      const { firestore } = require('../../config/firebase');
      const snap = await firestore().collection('users').where('role', '==', 'employee').get();
      const emps = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      employeesCacheRef.current = emps;
      return emps;
    } catch { return []; }
  }, []);

  // ── Subscribe to messages via Realtime Database ──────────────────────

  useEffect(() => {
    if (!conversationId) return;
    const unsub = ChatService.listenMessages(conversationId, msgs => {
      setMessages(msgs);
      setLoading(false);

      if (msgs.length > 0) {
        if (!isBroadcast) {
          // Mark as delivered so the sender sees delivery ticks
          ChatService.markDelivered(conversationId, user.uid).catch(() => {});
        }
        // Mark as read if this screen is currently active (direct or broadcast)
        if (activeChatConvId.current === conversationId) {
          ChatService.markRead(conversationId, user.uid).catch(() => {});
        }
      }
    });
    return unsub;
  }, [conversationId, user.uid, isBroadcast]);

  // ── Mark read + suppress notifications when screen is focused ────────

  useFocusEffect(
    useCallback(() => {
      if (!conversationId) return undefined;
      // Tell the global notification hook we're viewing this conversation
      activeChatConvId.current = conversationId;

      // Mark as read for both direct and broadcast conversations
      ChatService.markRead(conversationId, user.uid).catch(console.error);

      return () => {
        // Clear when navigating away so notifications resume
        activeChatConvId.current = null;
      };
    }, [conversationId, user.uid]),
  );

  // ── Send handler ──────────────────────────────────────────────────────

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text || sending) return;
    if (!conversationId) return;

    setInputText('');
    setSending(true);
    try {
      if (editingMsg) {
        await ChatService.editMessage(conversationId, editingMsg.id, text);
        setEditingMsg(null);
      } else if (isBroadcast) {
        if (conversationId === 'broadcast') {
          // Main broadcast channel
          await ChatService.sendBroadcastMessage(
            user.uid, profile?.name || 'Admin', profile?.role || 'admin', text,
          );
        } else {
          // Custom announcement group
          await ChatService.sendGroupMessage(
            conversationId, user.uid, profile?.name || 'Admin', profile?.role || 'admin', text,
          );
        }
      } else {
        const participants = conversationId.split('_');
        await ChatService.sendMessage(
          conversationId, user.uid, profile?.name || 'Admin', profile?.role || 'admin', text, participants,
        );
      }
    } catch (e) {
      console.error('[ChatScreen] handleSend:', e);
    } finally {
      setSending(false);
    }
  }, [inputText, sending, conversationId, user.uid, profile, isBroadcast, editingMsg]);

  // ── Render message rows with date dividers ────────────────────────────

  const renderItem = useCallback(({ item, index }) => {
    // NOTE: FlatList is inverted, so index 0 = newest. Reverse index for prev-msg lookup.
    const actualIndex = messages.length - 1 - index;
    const isMine      = item.senderId === user.uid;
    const prevMsg     = actualIndex > 0 ? messages[actualIndex - 1] : null;
    const showDivider = isDifferentDay(item.timestamp, prevMsg?.timestamp);
    const showSender  = isBroadcast && !isMine &&
      (!prevMsg || prevMsg.senderId !== item.senderId);

    // Calculate message status (sent/delivered/read)
    let status = 'sent';
    if (isMine && item.readBy) {
      if (isBroadcast) {
        // For broadcast, 'read' means at least one other person saw it
        const readByOthers = Object.keys(item.readBy).some(uid => uid !== user.uid);
        if (readByOthers) status = 'read';
      } else {
        const readByOther = Object.keys(item.readBy).some(uid => uid !== user.uid);
        if (readByOther) {
          status = 'read';
        } else if (item.deliveredTo) {
          const deliveredToOther = Object.keys(item.deliveredTo).some(uid => uid !== user.uid);
          if (deliveredToOther) status = 'delivered';
        }
      }
    }

    const openMessageInfo = async () => {
      const emps = await fetchEmployeesForInfo();
      setInfoEmployees(emps);
      setSelectedMsgId(item.id);
      setShowMsgInfo(true);
    };

    const canManage = !item.deleted && (isMine || isAdmin);
    const handleLongPress = canManage
      ? () => {
          Alert.alert(
            'Message Options',
            'Select an action',
            [
              isMine ? { text: 'Edit', onPress: () => {
                const now = new Date();
                const sentTime = new Date(item.timestamp);
                const diffMins = (now - sentTime) / 60000;
                if (diffMins > 10) {
                  Alert.alert('Error', 'Messages can only be edited within the first 10 minutes.');
                  return;
                }
                setEditingMsg(item);
                setInputText(item.text);
              }} : null,
              { text: 'Delete', style: 'destructive', onPress: () => {
                Alert.alert('Delete', 'Delete this message for everyone?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => ChatService.deleteMessage(conversationId, item.id) }
                ]);
              }},
              (isBroadcast && isMine && isAdmin) ? { text: 'Message Info', onPress: () => openMessageInfo(item) } : null,
              { text: 'Cancel', style: 'cancel' }
            ].filter(Boolean)
          );
        }
      : undefined;

    const handlePress = (isAdmin && isBroadcast && isMine && !item.deleted)
      ? openMessageInfo
      : undefined;

    const seenCount = isBroadcast
      ? Object.keys(item.readBy || {}).filter(uid => uid !== user.uid).length
      : 0;

    return (
      <View>
        {showDivider && <DateDivider timestamp={item.timestamp} />}
        <MessageBubble
          item={item}
          isMine={isMine}
          showSenderName={showSender}
          status={status}
          seenCount={seenCount}
          showSeenCount={isAdmin && isBroadcast}
          onPress={handlePress}
          onLongPress={handleLongPress}
        />
      </View>
    );
  }, [user.uid, isAdmin, isBroadcast, messages, fetchEmployeesForInfo]);

  const reversedMessages = useMemo(() => [...messages].reverse(), [messages]);

  const canSend = !isReadOnly && inputText.trim().length > 0 && !sending;

  // ── UI ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
      {/* Message Info Modal */}
      <MessageInfoModal
        visible={showMsgInfo}
        conversationId={conversationId}
        messageId={selectedMsgId}
        allMessages={messages}
        employees={infoEmployees}
        onClose={() => { setShowMsgInfo(false); setSelectedMsgId(null); }}
      />
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} activeOpacity={0.7}>
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>

        {/* Avatar + info — tappable to open profile (non-broadcast only) */}
        <TouchableOpacity
          style={styles.headerCenter}
          activeOpacity={isAdmin && !isBroadcast && otherUserId ? 0.7 : 1}
          onPress={() => {
            if (isAdmin && !isBroadcast && otherUserId) {
              navigation.navigate('EmployeeDetail', {
                employeeId:   otherUserId,
                employeeName: otherName,
                employeeData: otherUserData,
              });
            }
          }}
        >
          <View style={styles.headerAvatarWrap}>
            <View style={[
              styles.headerAvatar,
              { backgroundColor: isBroadcast ? COLORS.secondary + '20' : COLORS.primary + '15' },
            ]}>
              <Text style={[
                styles.headerAvatarText,
                { color: isBroadcast ? COLORS.secondary : COLORS.primary }
              ]}>
                {isBroadcast ? '📢' : getInitials(otherName)}
              </Text>
            </View>
            {!isBroadcast && <View style={styles.onlineDot} />}
          </View>

          <View style={styles.headerInfo}>
            <Text style={styles.headerName} numberOfLines={1}>{otherName}</Text>
            <Text style={styles.headerSub}>
              {isBroadcast
                ? (isAdmin ? 'Broadcast channel · Admin only' : 'Read-only announcements')
                : (otherJobTitle || (otherRole
                    ? otherRole.charAt(0).toUpperCase() + otherRole.slice(1)
                    : 'Direct message'))}
            </Text>
          </View>
        </TouchableOpacity>

        {isAdmin && isBroadcast && conversationId !== 'broadcast' && conversationId !== 'broadcast_announcements' && (
          <TouchableOpacity
            style={{ padding: 12, marginRight: 8 }}
            onPress={() => {
              Alert.alert('Delete Group', 'Are you sure you want to delete this announcement group for everyone?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete Group',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await firestore().collection('conversations').doc(conversationId).delete();
                      await database().ref(`/chats/${conversationId}`).remove();
                      navigation.goBack();
                    } catch (e) {
                      console.error(e);
                      Alert.alert('Error', getSafeErrorMessage(e));
                    }
                  }
                }
              ]);
            }}
          >
            <Text style={{ fontSize: 20 }}>🗑️</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Messages + Input ── */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={reversedMessages}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            inverted
            contentContainerStyle={[
              styles.msgList,
              messages.length === 0 && styles.msgListEmpty,
            ]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={null}
          />
        )}

        {/* ── Input bar ── */}
        {!isReadOnly ? (
          <View style={[styles.inputBar, editingMsg && { backgroundColor: '#F0FDF4' }]}>
            {editingMsg && (
              <TouchableOpacity 
                style={styles.cancelEditBtn} 
                onPress={() => { setEditingMsg(null); setInputText(''); }}
              >
                <Text style={styles.cancelEditTxt}>✕</Text>
              </TouchableOpacity>
            )}
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder={editingMsg ? 'Edit message…' : (isBroadcast ? 'Write an announcement…' : 'Type a message…')}
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={2000}
              returnKeyType="default"
            />
            <TouchableOpacity
              style={[styles.sendBtn, canSend ? styles.sendBtnActive : styles.sendBtnOff, editingMsg && { backgroundColor: '#16A34A' }]}
              onPress={handleSend}
              disabled={!canSend}
              activeOpacity={0.8}
            >
              {sending
                ? <ActivityIndicator size="small" color="#fff" />
                : <Text style={styles.sendIcon}>{editingMsg ? '✓' : '➤'}</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.readOnlyBar}>
            <Text style={styles.readOnlyText}>
              📢  This is a read-only announcements channel
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Message Info Modal styles ─────────────────────────────────────────

const miStyles = StyleSheet.create({
  overlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    elevation: 20,
    // Bound the sheet so the inner FlatList has a finite area to scroll in;
    // without this the list grows to fit its content and the user can't reach
    // entries beyond the visible window.
    maxHeight: '85%',
  },
  handle:   { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E2E8F0', alignSelf: 'center', marginBottom: 16 },
  title:    { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 12 },
  msgPreview: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  msgPreviewText: { fontSize: 14, color: '#334155', lineHeight: 20 },
  statsRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 16, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12 },
  statItem:   { flex: 1, alignItems: 'center' },
  statNum:    { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  statLabel:  { fontSize: 11, color: '#64748B', fontWeight: '600' },
  statDivider:{ width: 1, height: 36, backgroundColor: '#E2E8F0', marginHorizontal: 4 },
  // flexShrink so the FlatList shares vertical space with the preview/stats
  // and stops at the sheet's maxHeight, becoming scrollable when needed.
  list:       { flexShrink: 1 },
  empRow:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  empAvatar:  { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
  empAvatarText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empName:    { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  sectionHdr: { fontSize: 12, fontWeight: '800', color: '#334155', marginTop: 10, marginBottom: 6, textTransform: 'uppercase' },
  statusRead:   { fontSize: 12, color: '#22C55E', fontWeight: '600', marginTop: 1 },
  statusUnread: { fontSize: 12, color: '#94A3B8', marginTop: 1 },
  emptyHint:  { textAlign: 'center', color: '#94A3B8', paddingVertical: 20 },
});

// ── Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#DFE8F0' },
  flex:         { flex: 1 },
  centered:     { flex: 1, justifyContent: 'center', alignItems: 'center' },
  msgListEmpty: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  backArrow: {
    fontSize: 28,
    color: COLORS.primary,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    marginLeft: -3,
  },
  headerCenter:     { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: 4 },
  headerAvatarWrap: { position: 'relative' },
  headerAvatar:     { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  headerAvatarText: { fontWeight: '800', fontSize: 13 },
  onlineDot:        { position: 'absolute', bottom: -1, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.success, borderWidth: 2, borderColor: '#fff' },
  headerInfo:       { flex: 1 },
  headerName:       { fontSize: 16, fontWeight: '800', color: COLORS.text },
  headerSub:        { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },

  // Messages list
  msgList:      { paddingHorizontal: 10, paddingVertical: 14, paddingBottom: 10 },

  // Date divider — pill style
  dividerRow:  { alignItems: 'center', marginVertical: 10 },
  dividerPill: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
    elevation: 1,
  },
  dividerText: { fontSize: 11, fontWeight: '600', color: '#555', letterSpacing: 0.3 },

  // Message row
  msgRow:       { flexDirection: 'row', marginBottom: 3, alignItems: 'flex-end' },
  msgRowMine:   { justifyContent: 'flex-end' },
  msgRowTheirs: { justifyContent: 'flex-start' },

  // Bubble container (holds tail + bubble together)
  bubbleWrap: { maxWidth: '80%', position: 'relative' },

  // Tails
  tailRight: {
    position: 'absolute',
    bottom: 0,
    right: -6,
    width: 0,
    height: 0,
    borderStyle: 'solid',
    borderLeftWidth: 10,
    borderBottomWidth: 10,
    borderLeftColor: COLORS.primary,
    borderBottomColor: 'transparent',
  },
  tailLeft: {
    position: 'absolute',
    bottom: 0,
    left: -6,
    width: 0,
    height: 0,
    borderStyle: 'solid',
    borderRightWidth: 10,
    borderBottomWidth: 10,
    borderRightColor: '#fff',
    borderBottomColor: 'transparent',
  },

  // Mini avatar
  msgAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
    marginBottom: 4,
    flexShrink: 0,
  },
  msgAvatarText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  // Bubble
  bubble: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  bubbleMine: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 2,
  },
  bubbleTheirs: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 2,
  },
  senderName:       { fontSize: 11, fontWeight: '700', color: COLORS.secondary, marginBottom: 3 },
  bubbleText:       { fontSize: 15, lineHeight: 20 },
  bubbleTextMine:   { color: '#fff' },
  bubbleTextTheirs: { color: '#1a1a1a' },

  // Bubble meta (time + ticks)
  bubbleMeta:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 3, gap: 3 },
  msgTime:       { fontSize: 10 },
  msgTimeMine:   { color: 'rgba(255,255,255,0.7)' },
  msgTimeTheirs: { color: '#999' },
  seenCountText: { fontSize: 10, color: '#C7D2FE', marginTop: 2, alignSelf: 'flex-end' },

  // Ticks
  ticksWrap:   { flexDirection: 'row', alignItems: 'center', width: 18, marginLeft: 2 },
  tick:        { fontSize: 11, fontWeight: '900' },
  tickOverlap: { marginLeft: -7 },

  // Input bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#E8EDF2',
    paddingHorizontal: 10,
    paddingVertical: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    fontSize: 15,
    color: COLORS.text,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    marginRight: 8,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  sendBtnActive: { backgroundColor: COLORS.primary },
  sendBtnOff:    { backgroundColor: '#B0BAC4' },
  sendIcon:      { color: '#fff', fontSize: 18, marginLeft: 2 },

  cancelEditBtn: { padding: 8, marginRight: 4 },
  cancelEditTxt: { fontSize: 16, color: '#DC2626', fontWeight: '800' },

  // Read-only bar
  readOnlyBar: {
    backgroundColor: COLORS.secondary + '18',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.secondary + '30',
    alignItems: 'center',
  },
  readOnlyText: { fontSize: 13, color: COLORS.secondary, fontWeight: '600' },
});
