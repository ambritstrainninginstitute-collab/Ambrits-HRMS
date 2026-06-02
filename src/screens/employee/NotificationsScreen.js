/**
 * Employee NotificationsScreen
 *
 * Shows in-app notifications the employee expects to see:
 * - Admin actions: leave approved/rejected
 * - Admin actions: missed checkout verification approved/rejected
 * - Announcements: broadcast channel messages
 *
 * Note: This is an in-app feed (not system notification bar history).
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import LeaveService from '../../services/LeaveService';
import ChatService from '../../services/ChatService';
import { COLORS } from '../../utils/constants';
import { formatDateLong } from '../../utils/helpers';
import Screen from '../../ui/components/Screen';

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (ts?.toMillis) return ts.toMillis();
  if (ts?.seconds) return ts.seconds * 1000;
  return 0;
}

const TopBar = ({ title, onBack }) => (
  <View style={styles.topBar}>
    <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.8}>
      <Text style={styles.backTxt}>{'‹'}</Text>
    </TouchableOpacity>
    <Text style={styles.topTitle}>{title}</Text>
    <View style={{ width: 40 }} />
  </View>
);

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [leaveItems, setLeaveItems] = useState([]);
  const [broadcastMsgs, setBroadcastMsgs] = useState([]);

  // Leave approvals/rejections (history)
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!user?.uid) { setLeaveItems([]); setLoading(false); return; }
      try {
        const docs = await LeaveService.getEmployeeLeaveHistory(user.uid, 80);
        const resolved = docs
          .filter(r => r?.status === 'approved' || r?.status === 'rejected')
          .map(r => ({
            id: `leave:${r.id}`,
            type: 'leave',
            title: r.status === 'approved' ? 'Leave Approved' : 'Leave Rejected',
            subtitle: r.adminRemark ? `Admin: ${r.adminRemark}` : null,
            time: toMillis(r.resolvedAt) || toMillis(r.requestedAt),
            meta: r,
          }));
        resolved.sort((a, b) => (b.time || 0) - (a.time || 0));
        if (alive) setLeaveItems(resolved);
      } catch (e) {
        if (alive) setLeaveItems([]);
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, [user?.uid]);

  // Announcements (broadcast channel)
  useEffect(() => {
    if (!user?.uid) { setBroadcastMsgs([]); return; }
    const unsub = ChatService.listenMessages('broadcast', (msgs) => {
      const last = (msgs ?? []).slice(-30);
      setBroadcastMsgs(last);
    });
    return () => unsub && unsub();
  }, [user?.uid]);

  const missedCheckoutItem = useMemo(() => {
    const v = profile?.lastMissedCheckoutVerification;
    if (!v?.verifiedAt || !v?.date || !v?.action) return null;
    const ok = v.action === 'approve';
    return {
      id: 'missed-checkout:last',
      type: 'missed_checkout',
      title: ok ? 'Missed Checkout Approved' : 'Missed Checkout Corrected',
      subtitle: v.adminRemark ? `Admin: ${v.adminRemark}` : null,
      time: toMillis(v.verifiedAt),
      meta: v,
    };
  }, [profile?.lastMissedCheckoutVerification]);

  const announcementItems = useMemo(() => {
    const items = (broadcastMsgs ?? []).map(m => ({
      id: `broadcast:${m.id ?? m.timestamp ?? Math.random()}`,
      type: 'announcement',
      title: 'Announcement',
      subtitle: m.text || '',
      time: m.timestamp || 0,
      meta: m,
    }));
    items.sort((a, b) => (b.time || 0) - (a.time || 0));
    return items;
  }, [broadcastMsgs]);

  const feed = useMemo(() => {
    const all = [];
    if (missedCheckoutItem) all.push(missedCheckoutItem);
    all.push(...leaveItems);
    all.push(...announcementItems);
    all.sort((a, b) => (b.time || 0) - (a.time || 0));
    return all;
  }, [missedCheckoutItem, leaveItems, announcementItems]);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.85}
      style={styles.card}
      onPress={() => {
        if (item.type === 'announcement') {
          navigation.navigate('Chat', {
            conversationId: 'broadcast',
            otherName: 'Announcements',
            isBroadcast: true,
            isReadOnly: true,
          });
        }
      }}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardTime}>
          {item?.meta?.date ? formatDateLong(item.meta.date) : ''}
        </Text>
      </View>
      {!!item.subtitle && <Text style={styles.cardSub} numberOfLines={3}>{item.subtitle}</Text>}
      {item.type === 'announcement' && (
        <Text style={styles.cardHint}>Tap to open announcements</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <Screen>
      <View style={{ paddingTop: Math.max(10, insets.top + 8) }}>
        <TopBar title="Notifications" onBack={() => navigation.goBack()} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : feed.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>No notifications yet</Text>
          <Text style={styles.emptySub}>Announcements, leave updates, and admin actions appear here.</Text>
        </View>
      ) : (
        <FlatList
          data={feed}
          keyExtractor={(it) => it.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 14, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },
  backTxt: { fontSize: 26, marginTop: -2, color: COLORS.text },
  topTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, flex: 1 },
  cardTime: { fontSize: 12, color: COLORS.textSecondary },
  cardSub: { marginTop: 8, fontSize: 13, color: COLORS.text, opacity: 0.9 },
  cardHint: { marginTop: 10, fontSize: 12, fontWeight: '700', color: COLORS.primary },
});

