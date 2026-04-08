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
  Image,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activeChatConvId } from '../../navigation/AppNavigator';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../utils/constants';
import ChatService from '../../services/ChatService';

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

const MessageBubble = ({ item, isMine, showSenderName, status }) => (
  <View style={[styles.msgRow, isMine ? styles.msgRowMine : styles.msgRowTheirs]}>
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
        <Text style={[styles.bubbleText, isMine ? styles.bubbleTextMine : styles.bubbleTextTheirs]}>
          {item.text}
        </Text>
        <View style={styles.bubbleMeta}>
          <Text style={[styles.msgTime, isMine ? styles.msgTimeMine : styles.msgTimeTheirs]}>
            {formatMsgTime(item.timestamp)}
          </Text>
          {isMine && <Ticks status={status} />}
        </View>
      </View>
    </View>
  </View>
);

// ── Date divider ──────────────────────────────────────────────────────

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
  const { conversationId, otherName, otherRole, otherJobTitle, otherUserId, otherUserData, isBroadcast, isReadOnly } = route.params;
  const { user, profile, isAdmin } = useAuth();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending]     = useState(false);
  const [loading, setLoading]     = useState(true);

  const flatListRef = useRef(null);

  // ── Subscribe to messages via Realtime Database ──────────────────────

  useEffect(() => {
    const unsub = ChatService.listenMessages(conversationId, msgs => {
      setMessages(msgs);
      setLoading(false);

      if (!isBroadcast && msgs.length > 0) {
        // Mark as delivered so the sender sees delivery ticks
        ChatService.markDelivered(conversationId, user.uid).catch(() => {});
        // Also mark as read if this screen is currently active — clears the
        // badge for messages that arrive while the user is already in the chat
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
      // Tell the global notification hook we're viewing this conversation
      activeChatConvId.current = conversationId;

      if (!isBroadcast) {
        ChatService.markRead(conversationId, user.uid).catch(console.error);
      }

      return () => {
        // Clear when navigating away so notifications resume
        activeChatConvId.current = null;
      };
    }, [conversationId, user.uid, isBroadcast]),
  );

  // ── Send handler ──────────────────────────────────────────────────────

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text || sending) return;

    setInputText('');
    setSending(true);
    try {
      // participants array drives the unread-increment logic in ChatService
      const participants = isBroadcast ? [] : conversationId.split('_');

      await ChatService.sendMessage(
        conversationId,
        user.uid,
        profile.name,
        profile.role,
        text,
        participants,
      );
    } catch (e) {
      console.error('[ChatScreen] handleSend:', e);
    } finally {
      setSending(false);
    }
  }, [inputText, sending, conversationId, user.uid, profile, isBroadcast]);

  // ── Render message rows with date dividers ────────────────────────────

  const renderItem = useCallback(({ item, index }) => {
    const isMine       = item.senderId === user.uid;
    const prevMsg      = index > 0 ? messages[index - 1] : null;
    const showDivider  = isDifferentDay(item.timestamp, prevMsg?.timestamp);
    // Show sender name in broadcast channel when the sender changes
    const showSender   = isBroadcast && !isMine &&
      (!prevMsg || prevMsg.senderId !== item.senderId);

    // Calculate message status (sent/delivered/read)
    let status = 'sent';
    if (isMine && !isBroadcast && item.readBy) {
      const readByOther = Object.keys(item.readBy).some(uid => uid !== user.uid);
      if (readByOther) {
        status = 'read';
      } else if (item.deliveredTo) {
        const deliveredToOther = Object.keys(item.deliveredTo).some(uid => uid !== user.uid);
        if (deliveredToOther) status = 'delivered';
      }
    }

    return (
      <View>
        {showDivider && <DateDivider timestamp={item.timestamp} />}
        <MessageBubble
          item={item}
          isMine={isMine}
          showSenderName={showSender}
          status={status}
        />
      </View>
    );
  }, [user.uid, isBroadcast, messages]);

  const reversedMessages = useMemo(() => [...messages].reverse(), [messages]);

  const canSend = !isReadOnly && inputText.trim().length > 0 && !sending;

  // ── UI ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} activeOpacity={0.7}>
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>

        {/* Avatar + info — tappable to open profile (non-broadcast only) */}
        <TouchableOpacity
          style={styles.headerCenter}
          activeOpacity={!isBroadcast && otherUserId ? 0.7 : 1}
          onPress={() => {
            if (!isBroadcast && otherUserId) {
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
          <View style={styles.inputBar}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder={isBroadcast ? 'Write an announcement…' : 'Type a message…'}
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={2000}
              returnKeyType="default"
            />
            <TouchableOpacity
              style={[styles.sendBtn, canSend ? styles.sendBtnActive : styles.sendBtnOff]}
              onPress={handleSend}
              disabled={!canSend}
              activeOpacity={0.8}
            >
              {sending
                ? <ActivityIndicator size="small" color="#fff" />
                : <Text style={styles.sendIcon}>➤</Text>}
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

// ── Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#DFE8F0' },
  flex:      { flex: 1 },
  centered:  { flex: 1, justifyContent: 'center', alignItems: 'center' },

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
