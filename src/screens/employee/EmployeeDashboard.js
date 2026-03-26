/**
 * EmployeeDashboard
 *
 * - Shows today's check-in status
 * - Starts background BLE scanning automatically when mounted
 * - Auto-marks attendance when the admin beacon is detected
 * - Proximity indicator (signal strength bar)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Alert,
  TouchableOpacity, ActivityIndicator, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

import { useAuth } from '../../context/AuthContext';
import BLEService from '../../services/BLEService';
import AttendanceService from '../../services/AttendanceService';
import NotificationService from '../../services/NotificationService';
import { COLORS } from '../../utils/constants';
import { formatTime, getTodayKey, formatDate } from '../../utils/helpers';

const EmployeeDashboard = () => {
  const insets = useSafeAreaInsets();
  const { profile, logout } = useAuth();

  const [todayRecord, setTodayRecord]     = useState(null);     // attendance record for today
  const [scanning, setScanning]           = useState(false);
  const [lastRssi, setLastRssi]           = useState(null);
  const [permGranted, setPermGranted]     = useState(false);
  const [initLoading, setInitLoading]     = useState(true);

  const markingRef = useRef(false); // prevents double-marking
  const todayRecordRef = useRef(null); // ref kept in sync to avoid stale closure in handleBeaconDetected

  const updateTodayRecord = (record) => {
    todayRecordRef.current = record;
    setTodayRecord(record);
  };

  // ── Init: FCM + real-time today record ─────────────────────────────
  useEffect(() => {
    if (!profile?.id) {
      setInitLoading(false);
      return;
    }

    NotificationService.init(profile.id);

    const unsub = AttendanceService.subscribeTodayRecord(profile.id, (record) => {
      updateTodayRecord(record);
      setInitLoading(false);
    });
    return () => unsub();
  }, [profile?.id]);

  // ── Cleanup on unmount ───────────────────────────────────────────────
  useEffect(() => {
    return () => { BLEService.stopScanning(); };
  }, []);

  const requestBLEPermissions = async () => {
    const perms = Platform.OS === 'android'
      ? [
          PERMISSIONS.ANDROID.BLUETOOTH_SCAN,
          PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
          PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
          PERMISSIONS.ANDROID.POST_NOTIFICATIONS,
        ]
      : [
          PERMISSIONS.IOS.BLUETOOTH_PERIPHERAL,
          PERMISSIONS.IOS.LOCATION_ALWAYS,
        ];

    for (const perm of perms) {
      if (!perm) continue;
      try {
        const status = await check(perm);
        if (status === RESULTS.UNAVAILABLE) continue; // API not supported on this Android version — skip
        if (status !== RESULTS.GRANTED) {
          const result = await request(perm);
          // POST_NOTIFICATIONS and unavailable perms are optional — don't block on them
          if (result !== RESULTS.GRANTED && result !== RESULTS.UNAVAILABLE &&
              perm !== PERMISSIONS.ANDROID.POST_NOTIFICATIONS) {
            return false;
          }
        }
      } catch (_) {}
    }
    return true;
  };

  const startScan = async () => {
    try {
      const granted = await requestBLEPermissions();
      setPermGranted(granted);
      if (!granted) {
        Alert.alert('Permission required', 'Bluetooth and Location permissions are needed to scan for the office beacon.');
        return;
      }
      setScanning(true);
      await BLEService.startScanning(handleBeaconDetected);
    } catch (err) {
      setScanning(false);
      Alert.alert('Scan error', err.message || 'Could not start scanning. Make sure Bluetooth is on.');
      console.error('[Dashboard] Scan error:', err);
    }
  };

  const stopScan = async () => {
    await BLEService.stopScanning();
    setScanning(false);
  };

  // ── Called by BLEService when admin beacon is in range ──────────────
  const handleBeaconDetected = async (deviceId, rssi) => {
    setLastRssi(rssi);

    // Already checked in today — nothing to do
    if (todayRecordRef.current || markingRef.current) return;

    markingRef.current = true;
    try {
      const result = await AttendanceService.markCheckIn(
        profile.id,
        profile.name,
        deviceId,
        rssi,
      );

      if (!result.alreadyCheckedIn) {
        Alert.alert('Checked in!', `Welcome ${profile.name}. Attendance marked at ${formatTime(new Date())}`);
      }
    } catch (err) {
      console.error('[Dashboard] Mark attendance error:', err);
    } finally {
      markingRef.current = false;
    }
  };

  // ── RSSI → signal bars (0–4) ────────────────────────────────────────
  const signalBars = lastRssi === null ? 0
    : lastRssi >= -55 ? 4
    : lastRssi >= -65 ? 3
    : lastRssi >= -75 ? 2
    : 1;

  // ── UI ──────────────────────────────────────────────────────────────
  if (initLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const checkedIn = !!todayRecord;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {profile?.name?.split(' ')[0]} 👋</Text>
          <Text style={styles.dateText}>{formatDate(getTodayKey())}</Text>
        </View>
        <TouchableOpacity onPress={() => Alert.alert('Sign out', 'Are you sure?', [
          { text: 'Cancel' },
          { text: 'Sign Out', style: 'destructive', onPress: logout },
        ])}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Status Card */}
      <View style={[styles.statusCard, { borderColor: checkedIn ? COLORS.success : COLORS.border }]}>
        <View style={[styles.statusIcon, { backgroundColor: checkedIn ? COLORS.success + '20' : COLORS.error + '15' }]}>
          <Text style={{ fontSize: 32 }}>{checkedIn ? '✅' : '⏳'}</Text>
        </View>
        <Text style={styles.statusTitle}>
          {checkedIn ? 'You\'re Checked In!' : 'Not Checked In Yet'}
        </Text>
        {checkedIn ? (
          <>
            <Text style={styles.checkInTime}>
              Check-in time: <Text style={{ color: COLORS.success, fontWeight: '700' }}>
                {formatTime(todayRecord.checkInTime)}
              </Text>
            </Text>
            <View style={[styles.statusBadge, {
              backgroundColor:
                todayRecord.status === 'present' ? COLORS.success + '20' : COLORS.warning + '20',
            }]}>
              <Text style={[styles.statusBadgeTxt, {
                color: todayRecord.status === 'present' ? COLORS.success : COLORS.warning,
              }]}>
                {todayRecord.status?.toUpperCase()}
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.statusHint}>
            Move closer to the office beacon to automatically check in.
          </Text>
        )}
      </View>

      {/* BLE Scan Status */}
      <View style={styles.scanCard}>
        <View style={styles.scanLeft}>
          <View style={[styles.scanDot, { backgroundColor: scanning ? COLORS.success : COLORS.textSecondary }]} />
          <View>
            <Text style={styles.scanTitle}>
              {scanning ? 'Scanning for beacon…' : 'Scanner inactive'}
            </Text>
            {lastRssi !== null && (
              <Text style={styles.permWarn}>{lastRssi} dBm signal</Text>
            )}
          </View>
        </View>

        {/* Signal bars */}
        {lastRssi !== null && (
          <View style={styles.signalBars}>
            {[1, 2, 3, 4].map(i => (
              <View
                key={i}
                style={[styles.bar, { height: 8 + i * 5, backgroundColor: i <= signalBars ? COLORS.primary : COLORS.border }]}
              />
            ))}
          </View>
        )}
      </View>

      {/* Start / Stop scanning button */}
      <TouchableOpacity
        style={[styles.retryBtn, { backgroundColor: scanning ? COLORS.error : COLORS.primary }]}
        onPress={scanning ? stopScan : startScan}
      >
        <Text style={styles.retryTxt}>{scanning ? 'Stop Scanning' : 'Start Scanning'}</Text>
      </TouchableOpacity>

      {/* Employee info */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Your Details</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Name</Text>
          <Text style={styles.infoVal}>{profile?.name}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Employee ID</Text>
          <Text style={styles.infoVal}>{profile?.employeeId}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoVal}>{profile?.email}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16,
  },
  greeting: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  dateText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  logoutText: { fontSize: 14, color: COLORS.error, fontWeight: '600' },

  statusCard: {
    margin: 20, marginBottom: 12,
    backgroundColor: COLORS.card, borderRadius: 20,
    padding: 24, alignItems: 'center',
    borderWidth: 2,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  statusIcon: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  statusTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  checkInTime: { fontSize: 14, color: COLORS.textSecondary },
  statusBadge: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5, marginTop: 10 },
  statusBadgeTxt: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  statusHint: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18 },

  scanCard: {
    marginHorizontal: 20, marginBottom: 12,
    backgroundColor: COLORS.card, borderRadius: 16, padding: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  scanLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  scanDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  scanTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  permWarn: { fontSize: 11, color: COLORS.warning, marginTop: 2 },
  signalBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 5, borderRadius: 2 },
  rssiText: { fontSize: 10, color: COLORS.textSecondary, marginLeft: 6 },

  retryBtn: {
    marginHorizontal: 20, marginBottom: 12,
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 13, alignItems: 'center',
  },
  retryTxt: { color: COLORS.white, fontSize: 14, fontWeight: '700' },

  infoCard: {
    marginHorizontal: 20,
    backgroundColor: COLORS.card, borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  infoTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  infoLabel: { fontSize: 13, color: COLORS.textSecondary },
  infoVal: { fontSize: 13, fontWeight: '600', color: COLORS.text },
});

export default EmployeeDashboard;
