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

import { firestore } from '../../config/firebase';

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
  const [systemNotifs, setSystemNotifs] = useState([]);

  // System Notifications (shift reminders, late arrival notices, daily summaries)
  useEffect(() => {
    if (!user?.uid) { setSystemNotifs([]); return; }
    const unsub = firestore()
      .collection('notifications')
      .where('userId', '==', user.uid)
      .limit(60)
      .onSnapshot((snap) => {
        const items = (snap?.docs ?? []).map(d => {
          const data = d.data();
          return {
            id: `notif:${d.id}`,
            type: data.type || 'system',
            title: data.title || 'Notification',
            subtitle: data.body || '',
            time: toMillis(data.createdAt),
            meta: data,
          };
        });
        setSystemNotifs(items);
        setLoading(false);
      }, (err) => {
        console.warn('[NotificationsScreen] notifs error:', err);
      });
    return () => unsub();
  }, [user?.uid]);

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
    const dateStr = typeof v.date === 'string' ? v.date : formatDate(v.date);
    return {
      id: 'missed-checkout:last',
      type: 'missed_checkout',
      title: ok ? 'Missed Checkout Approved' : 'Missed Checkout Corrected',
      subtitle: v.adminRemark ? `Admin: ${v.adminRemark}` : null,
      time: toMillis(v.verifiedAt),
      meta: { ...v, date: dateStr },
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
    all.push(...systemNotifs);
    all.push(...leaveItems);
    all.push(...announcementItems);
    all.sort((a, b) => (b.time || 0) - (a.time || 0));
    return all;
  }, [missedCheckoutItem, systemNotifs, leaveItems, announcementItems]);

  const renderItem = ({ item }) => {
    const isLate = item.type === 'late_arrival';
    const isShift = item.type === 'shift_reminder';
    const isSummary = item.type === 'daily_summary';

    let badgeColor = COLORS.primary;
    let badgeBg = '#EFF6FF';
    let icon = '🔔';

    if (isLate) {
      badgeColor = '#D97706';
      badgeBg = '#FEF3C7';
      icon = '⏰';
    } else if (isShift) {
      badgeColor = '#059669';
      badgeBg = '#DCFCE7';
      icon = '🔔';
    } else if (isSummary) {
      badgeColor = '#2563EB';
      badgeBg = '#DBEAFE';
      icon = '🏁';
    } else if (item.type === 'leave') {
      badgeColor = item.title.includes('Approved') ? '#059669' : '#DC2626';
      badgeBg = item.title.includes('Approved') ? '#DCFCE7' : '#FEE2E2';
      icon = item.title.includes('Approved') ? '✅' : '❌';
    } else if (item.type === 'announcement') {
      badgeColor = '#7C3AED';
      badgeBg = '#F3E8FF';
      icon = '📢';
    }

    const titleTxt = typeof item.title === 'string' ? item.title : (item.title ? String(item.title) : 'Notification');
    const subtitleTxt = typeof item.subtitle === 'string' ? item.subtitle : (item.subtitle ? String(item.subtitle) : '');
    const dateVal = item?.meta?.date || item?.meta?.createdAt || item.time;
    const timeTxt = dateVal ? formatDateLong(dateVal) : '';

    return (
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
              <Text style={{ fontSize: 14 }}>{icon}</Text>
            </View>
            <Text style={styles.cardTitle}>{titleTxt}</Text>
          </View>
          {!!timeTxt && <Text style={styles.cardTime}>{timeTxt}</Text>}
        </View>
        {!!subtitleTxt && <Text style={styles.cardSub} numberOfLines={3}>{subtitleTxt}</Text>}
        {item.type === 'announcement' && (
          <Text style={styles.cardHint}>Tap to open announcements</Text>
        )}
      </TouchableOpacity>
    );
  };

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
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, flex: 1 },
  cardTime: { fontSize: 12, color: COLORS.textSecondary },
  cardSub: { marginTop: 8, fontSize: 13, color: COLORS.text, opacity: 0.9 },
  cardHint: { marginTop: 10, fontSize: 12, fontWeight: '700', color: COLORS.primary },
});

