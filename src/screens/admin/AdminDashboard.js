/**
 * AdminDashboard
 *
 * - Toggle BLE beacon ON/OFF (starts/stops native BLE advertising)
 * - Real-time attendance list for today
 * - Summary stats (present / late / total employees)
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, Switch, FlatList, StyleSheet,
  TouchableOpacity, Alert, RefreshControl,
  ActivityIndicator, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

import { useAuth } from '../../context/AuthContext';
import BLEService from '../../services/BLEService';
import AttendanceService from '../../services/AttendanceService';
import NotificationService from '../../services/NotificationService';
import { COLORS, ATTENDANCE_STATUS } from '../../utils/constants';
import { formatTime, getTodayKey, formatDate } from '../../utils/helpers';

const AdminDashboard = () => {
  const insets = useSafeAreaInsets();
  const { profile, logout } = useAuth();

  const [beaconOn, setBeaconOn]       = useState(false);
  const [beaconLoading, setBeaconLoading] = useState(false);
  const [records, setRecords]         = useState([]);
  const [stats, setStats]             = useState({ total: 0, present: 0, late: 0 });
  const [refreshing, setRefreshing]   = useState(false);

  // ── Init FCM ────────────────────────────────────────────────────────
  useEffect(() => {
    if (profile?.id) NotificationService.init(profile.id);
  }, [profile?.id]);

  // ── Real-time attendance listener ────────────────────────────────────
  useEffect(() => {
    const dateKey = getTodayKey();
    const unsub = AttendanceService.subscribeToDate(dateKey, (data) => {
      setRecords(data);
      setStats({
        total: data.length,
        present: data.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length,
        late: data.filter(r => r.status === ATTENDANCE_STATUS.LATE).length,
      });
    });
    return () => unsub();
  }, []);

  // ── Request BLE + Location permissions ──────────────────────────────
  const requestPermissions = async () => {
    const perms = Platform.OS === 'android'
      ? [
          PERMISSIONS.ANDROID.BLUETOOTH_ADVERTISE,
          PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
          PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
        ]
      : [
          PERMISSIONS.IOS.BLUETOOTH_PERIPHERAL,
          PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
        ];

    for (const perm of perms) {
      if (!perm) continue;
      try {
        const status = await check(perm);
        if (status === RESULTS.UNAVAILABLE) continue; // API not supported on this Android version — skip
        if (status !== RESULTS.GRANTED) {
          const result = await request(perm);
          if (result !== RESULTS.GRANTED && result !== RESULTS.UNAVAILABLE) return false;
        }
      } catch (_) {}
    }
    return true;
  };

  // ── Toggle beacon ────────────────────────────────────────────────────
  const toggleBeacon = async (value) => {
    setBeaconLoading(true);
    try {
      if (value) {
        const granted = await requestPermissions();
        if (!granted) {
          Alert.alert(
            'Permission required',
            'Bluetooth and Location permissions are needed to broadcast the attendance beacon.',
          );
          return;
        }
        await BLEService.startAdvertising();
        setBeaconOn(true);
      } else {
        await BLEService.stopAdvertising();
        setBeaconOn(false);
      }
    } catch (err) {
      Alert.alert('Beacon error', err.message);
    } finally {
      setBeaconLoading(false);
    }
  };

  // Stop advertising when screen unmounts
  useEffect(() => () => { BLEService.stopAdvertising(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  // ── Render each attendance record ────────────────────────────────────
  const renderRecord = ({ item }) => {
    const dotColor =
      item.status === ATTENDANCE_STATUS.PRESENT ? COLORS.success
      : item.status === ATTENDANCE_STATUS.LATE   ? COLORS.warning
      : COLORS.error;

    return (
      <View style={styles.recordRow}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <View style={styles.recordInfo}>
          <Text style={styles.recordName}>{item.employeeName}</Text>
          <Text style={styles.recordId}>ID: {item.employeeId}</Text>
        </View>
        <View style={styles.recordRight}>
          <Text style={styles.recordTime}>{formatTime(item.checkInTime)}</Text>
          <View style={[styles.badge, { backgroundColor: dotColor + '22' }]}>
            <Text style={[styles.badgeText, { color: dotColor }]}>
              {item.status?.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  // ── UI ───────────────────────────────────────────────────────────────
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good day, {profile?.name?.split(' ')[0]} 👋</Text>
          <Text style={styles.dateText}>{formatDate(getTodayKey())}</Text>
        </View>
        <TouchableOpacity onPress={() => Alert.alert('Sign out', 'Are you sure?', [
          { text: 'Cancel' },
          { text: 'Sign Out', style: 'destructive', onPress: logout },
        ])}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Beacon Toggle Card */}
      <View style={styles.beaconCard}>
        <View style={styles.beaconLeft}>
          <View style={[styles.beaconIndicator, { backgroundColor: beaconOn ? COLORS.success : COLORS.error }]} />
          <View>
            <Text style={styles.beaconTitle}>Attendance Beacon</Text>
            <Text style={styles.beaconSub}>
              {beaconLoading ? 'Please wait…'
               : beaconOn ? 'Broadcasting — employees can check in'
               : 'Beacon is OFF'}
            </Text>
          </View>
        </View>
        {beaconLoading
          ? <ActivityIndicator color={COLORS.primary} />
          : <Switch
              value={beaconOn}
              onValueChange={toggleBeacon}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
        }
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        {[
          { label: 'Present', value: stats.present, color: COLORS.success },
          { label: 'Late',    value: stats.late,    color: COLORS.warning },
          { label: 'Total Today', value: stats.total, color: COLORS.primary },
        ].map((s) => (
          <View key={s.label} style={styles.statCard}>
            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Attendance List */}
      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>Today's Attendance</Text>
        <Text style={styles.sectionSub}>{records.length} records</Text>
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        renderItem={renderRecord}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No check-ins yet today.</Text>
            <Text style={styles.emptyHint}>Turn on the beacon to start recording attendance.</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16,
  },
  greeting: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  dateText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  logoutText: { fontSize: 14, color: COLORS.error, fontWeight: '600' },

  beaconCard: {
    marginHorizontal: 20, marginBottom: 16,
    backgroundColor: COLORS.card, borderRadius: 16, padding: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  beaconLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  beaconIndicator: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  beaconTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  beaconSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2, flexShrink: 1 },

  statsRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 16, gap: 10 },
  statCard: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 14,
    padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  statValue: { fontSize: 26, fontWeight: '800' },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4, fontWeight: '600' },

  listHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  sectionSub: { fontSize: 13, color: COLORS.textSecondary },
  listContent: { paddingHorizontal: 20, paddingBottom: 32 },

  recordRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 14,
    padding: 14, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  recordInfo: { flex: 1 },
  recordName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  recordId: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  recordRight: { alignItems: 'flex-end' },
  recordTime: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  badge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, marginTop: 4 },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary },
  emptyHint: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, textAlign: 'center' },
});

export default AdminDashboard;
