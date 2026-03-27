/**
 * EmployeeDashboard
 *
 * - Shows today's check-in/check-out status with live duration counter
 * - Starts background BLE scanning on demand
 * - Auto-marks attendance when the admin beacon is detected
 * - Work status system: working, on_break, on_leave, overtime, offline
 * - Manual check-out button
 * - Overtime auto-detection at 18:00
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, Alert, ScrollView,
  TouchableOpacity, ActivityIndicator, Platform, AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

import { useAuth } from '../../context/AuthContext';
import BLEService from '../../services/BLEService';
import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import NotificationService from '../../services/NotificationService';
import { COLORS, WORK_STATUS, OFFICE_HOURS } from '../../utils/constants';
import { formatTime, getTodayKey, formatDateLong, workStatusColor, workStatusLabel } from '../../utils/helpers';

const EmployeeDashboard = () => {
  const insets = useSafeAreaInsets();
  const { profile, logout } = useAuth();

  const [todayRecord, setTodayRecord]     = useState(null);
  // Initialise from BLEService — if app was closed and re-opened while scan
  // was running, the foreground service is still active and isScanning = true.
  const [scanning, setScanning]           = useState(BLEService.isScanning);
  const [lastRssi, setLastRssi]           = useState(null);
  const [beaconInRange, setBeaconInRange] = useState(false);
  const [initLoading, setInitLoading]     = useState(true);
  const [liveDuration, setLiveDuration] = useState(null);
  const [currentStatus, setCurrentStatus] = useState(null);

  const markingRef           = useRef(false);
  const todayRecordRef       = useRef(null);
  const durationTimer        = useRef(null);
  const overtimeScheduledRef = useRef(false);

  // Sync currentStatus from profile (real-time via AuthContext snapshot)
  useEffect(() => {
    if (profile?.currentStatus !== undefined) {
      setCurrentStatus(profile.currentStatus ?? null);
    }
  }, [profile?.currentStatus]);

  const updateTodayRecord = (record) => {
    todayRecordRef.current = record;
    setTodayRecord(record);
  };

  // ── Live duration ticker ────────────────────────────────────────────
  const startDurationTick = (record) => {
    if (durationTimer.current) clearInterval(durationTimer.current);
    if (!record?.checkInTime) return;

    const tick = () => {
      setLiveDuration(AttendanceService.getDuration(record.checkInTime, record.checkOutTime));
    };
    tick();

    // Only tick if not yet checked out
    if (!record.checkOutTime) {
      durationTimer.current = setInterval(tick, 60000);
    }
  };

  // ── Init: FCM + real-time today record ─────────────────────────────
  useEffect(() => {
    if (!profile?.id) {
      setInitLoading(false);
      return;
    }

    NotificationService.init(profile.id);

    // Auto-close any open records from previous days (handles forgotten checkouts)
    AttendanceService.closeOpenPreviousRecords(profile.id);

    const unsub = AttendanceService.subscribeTodayRecord(profile.id, (record) => {
      updateTodayRecord(record);
      startDurationTick(record);
      setInitLoading(false);
    });

    return () => {
      unsub();
      if (durationTimer.current) clearInterval(durationTimer.current);
    };
  }, [profile?.id]);

  // ── Overtime detection (fires ONCE) ────────────────────────────────
  // Overtime triggers at whichever is LATER:
  //   a) End of office hours (e.g. 18:00)
  //   b) Check-in time + minWorkHours (e.g. 11:00 AM + 8h = 19:00)
  // This ensures a late arrival still completes their minimum hours before
  // being marked overtime. After firing once, manual status changes are
  // never overwritten — employees can freely switch to Break / Working etc.
  useEffect(() => {
    if (!todayRecord?.checkInTime || todayRecord.checkOutTime) return;
    if (overtimeScheduledRef.current) return; // already scheduled for today

    const { endHour, endMinute, minWorkHours } = SettingsService.getSettings();
    const now          = new Date();
    const endOfOffice  = new Date(now);
    endOfOffice.setHours(endHour, endMinute, 0, 0);

    // Resolve Firestore Timestamp or ISO string to a JS Date
    const checkInDate  = todayRecord.checkInTime?.toDate
      ? todayRecord.checkInTime.toDate()
      : new Date(todayRecord.checkInTime);
    const afterMinHours = new Date(checkInDate.getTime() + minWorkHours * 60 * 60 * 1000);

    // Overtime fires at whichever threshold comes later
    const overtimeAt   = new Date(Math.max(endOfOffice.getTime(), afterMinHours.getTime()));

    // Safety: if overtime would fire after midnight (extreme late check-in), skip
    const midnight = new Date(now);
    midnight.setHours(23, 59, 59, 999);
    if (overtimeAt > midnight) return;

    overtimeScheduledRef.current = true;
    const msUntilOvertime = overtimeAt.getTime() - now.getTime();

    if (msUntilOvertime <= 0) {
      AttendanceService.updateWorkStatus(profile.id, WORK_STATUS.OVERTIME);
      return;
    }

    const t = setTimeout(() => {
      if (todayRecordRef.current && !todayRecordRef.current.checkOutTime) {
        AttendanceService.updateWorkStatus(profile.id, WORK_STATUS.OVERTIME);
      }
    }, msUntilOvertime);
    return () => clearTimeout(t);
  }, [todayRecord?.checkInTime]); // re-run only when check-in time changes (once per day)

  // ── Poll BLEService.isBeaconInRange() to keep beaconInRange state fresh ──
  // React state only updates on events (handleBeaconDetected / handleBeaconLost),
  // but handleBeaconLost waits 60 s. This poll updates state within ~3 s of
  // the admin turning off the beacon so status chips disable promptly.
  useEffect(() => {
    if (!scanning) return;
    const pollId = setInterval(() => {
      const live = BLEService.isBeaconInRange();
      setBeaconInRange(live);
    }, 1500);
    return () => clearInterval(pollId);
  }, [scanning]);

  // ── On mount: re-register callbacks if scanning was already running ──
  // The foreground service survives app close. When the user re-opens the app
  // the component mounts fresh but the scan loop is still running — we just
  // need to give BLEService fresh references to the new handler functions.
  useEffect(() => {
    if (BLEService.isScanning) {
      BLEService.updateCallbacks(handleBeaconDetected, handleBeaconLost);
      setBeaconInRange(BLEService.isBeaconInRange());
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── AppState: re-register callbacks whenever app comes to foreground ─
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && BLEService.isScanning) {
        BLEService.updateCallbacks(handleBeaconDetected, handleBeaconLost);
        setScanning(true);
        setBeaconInRange(BLEService.isBeaconInRange());
      }
    });
    return () => sub.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Cleanup on unmount ──────────────────────────────────────────────
  // Do NOT stop the scan here — the BLE foreground service continues running
  // in the background even after the React component unmounts (app closed).
  // The user must explicitly press "Stop Scanning" to end the session.
  useEffect(() => {
    return () => {
      if (durationTimer.current) clearInterval(durationTimer.current);
    };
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
        if (status === RESULTS.UNAVAILABLE) continue;
        if (status !== RESULTS.GRANTED) {
          const result = await request(perm);
          if (
            result !== RESULTS.GRANTED &&
            result !== RESULTS.UNAVAILABLE &&
            perm !== PERMISSIONS.ANDROID.POST_NOTIFICATIONS
          ) {
            return false;
          }
        }
      } catch (_) {}
    }
    return true;
  };

  // ── Called when beacon signal is lost for 30 s ──────────────────────
  const handleBeaconLost = async () => {
    setBeaconInRange(false);
    setLastRssi(null);
    if (!todayRecordRef.current) return;
    if (todayRecordRef.current.checkOutTime) return; // already checked out

    // Don't auto-checkout when on a client visit — employee intentionally left
    // the office and should check out manually from the client site.
    if (todayRecordRef.current.workStatus === WORK_STATUS.CLIENT_VISIT) {
      console.log('[Dashboard] Client visit — skipping auto-checkout on beacon loss');
      return;
    }

    console.log('[Dashboard] Beacon lost — triggering auto checkout');
    try {
      await AttendanceService.markCheckOut(profile?.id);
      Alert.alert('Checked Out', 'You have been automatically checked out because the beacon signal was lost.');
    } catch (err) {
      console.error('[Dashboard] Auto checkout error:', err);
    }
  };

  const startScan = async () => {
    try {
      const granted = await requestBLEPermissions();
      if (!granted) {
        Alert.alert('Permission required', 'Bluetooth and Location permissions are needed to scan for the office beacon.');
        return;
      }
      setScanning(true);
      await BLEService.startScanning(handleBeaconDetected, handleBeaconLost);
    } catch (err) {
      setScanning(false);
      Alert.alert('Scan error', err?.message || 'Could not start scanning. Make sure Bluetooth is on.');
      console.error('[Dashboard] Scan error:', err);
    }
  };

  const stopScan = async () => {
    await BLEService.stopScanning();
    setScanning(false);
    setLastRssi(null);
    setBeaconInRange(false);
  };

  // ── Called by BLEService when admin beacon is in range ──────────────
  const handleBeaconDetected = async (deviceId, rssi) => {
    setLastRssi(rssi);
    setBeaconInRange(true);

    const currentRecord = todayRecordRef.current;
    if (markingRef.current) return;
    // Single session per day — if any record exists (checked in OR checked out), skip
    if (currentRecord) return;

    markingRef.current = true;
    try {
      const result = await AttendanceService.markCheckIn(
        profile?.id,
        profile?.name,
        deviceId,
        rssi,
      );

      if (!result.alreadyCheckedIn) {
        Alert.alert(
          'Checked In!',
          `Welcome ${profile?.name?.split(' ')[0]}. Attendance marked at ${formatTime(new Date())}.`,
        );
      }
    } catch (err) {
      console.error('[Dashboard] Mark attendance error:', err);
    } finally {
      markingRef.current = false;
    }
  };

  // ── Status chip handlers ─────────────────────────────────────────────
  const handleStatusChange = async (newStatus) => {
    const liveBeacon = BLEService.isBeaconInRange();
    // Working / Break / Client Visit: must have beacon + active session
    if (newStatus === WORK_STATUS.WORKING      && (!liveBeacon || !todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.ON_BREAK     && (!liveBeacon || !todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.CLIENT_VISIT && (!liveBeacon || !todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.OVERTIME     && (!liveBeacon || !todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.ON_LEAVE     && todayRecord) return;

    setCurrentStatus(newStatus);
    try {
      await AttendanceService.updateWorkStatus(profile.id, newStatus);
    } catch (err) {
      console.error('[Dashboard] handleStatusChange error:', err);
    }
  };

  // ── Manual checkout ──────────────────────────────────────────────────
  const handleManualCheckout = async () => {
    const liveBeacon     = BLEService.isBeaconInRange();
    const onClientVisit  = currentStatus === WORK_STATUS.CLIENT_VISIT;

    // Client Visit exception: employee is off-site so beacon won't be detected —
    // allow them to check out remotely. All other statuses require beacon.
    if (!liveBeacon && !onClientVisit) {
      Alert.alert(
        'Beacon Required',
        'You must be within range of the office beacon to check out.\n\nIf you are visiting a client, set your status to "Client Visit" before leaving the office.',
      );
      return;
    }
    Alert.alert('Check Out', 'Are you sure you want to check out?', [
      { text: 'Cancel' },
      {
        text: 'Check Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await AttendanceService.markCheckOut(profile.id);
            await stopScan();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  };

  // ── RSSI → signal bars (0–4) ────────────────────────────────────────
  const signalBars = lastRssi === null ? 0
    : lastRssi >= -55 ? 4
    : lastRssi >= -65 ? 3
    : lastRssi >= -75 ? 2
    : 1;

  const proximityPct = lastRssi === null ? 0
    : Math.min(100, Math.max(0, Math.round(((lastRssi + 100) / 50) * 100)));

  // ── Derived state ───────────────────────────────────────────────────
  const checkedIn  = !!todayRecord;
  const checkedOut = !!todayRecord?.checkOutTime;

  const attendanceStatusLabel = checkedOut ? 'COMPLETED' : checkedIn ? todayRecord?.status?.toUpperCase() : 'NOT CHECKED IN';
  const cardBgColor = checkedOut ? COLORS.primaryLight
    : checkedIn
      ? (todayRecord?.status === 'present' ? COLORS.successLight : COLORS.warningLight)
      : COLORS.errorLight;
  const cardTxtColor = checkedOut ? COLORS.primary
    : checkedIn
      ? (todayRecord?.status === 'present' ? COLORS.success : COLORS.warning)
      : COLORS.error;
  const cardBorderColor = checkedOut ? COLORS.primary
    : checkedIn
      ? (todayRecord?.status === 'present' ? COLORS.success : COLORS.warning)
      : COLORS.border;

  // Status chips
  const inOffice = !!(beaconInRange && todayRecord && !checkedOut);
  const statusChips = [
    {
      key: WORK_STATUS.WORKING,
      label: 'Working',
      emoji: '🟢',
      enabled: inOffice,
      disabledHint: checkedOut ? 'Work day completed' : beaconInRange ? 'Check in first' : 'Beacon not detected',
    },
    {
      key: WORK_STATUS.ON_BREAK,
      label: 'On Break',
      emoji: '🟡',
      enabled: inOffice,
      disabledHint: checkedOut ? 'Work day completed' : beaconInRange ? 'Check in first' : 'Beacon not detected',
    },
    {
      key: WORK_STATUS.CLIENT_VISIT,
      label: 'Client Visit',
      emoji: '🔴',
      enabled: inOffice,
      disabledHint: checkedOut ? 'Work day completed' : beaconInRange ? 'Check in first' : 'Must be in office to start',
    },
    {
      key: WORK_STATUS.OVERTIME,
      label: 'Overtime',
      emoji: '🟣',
      enabled: inOffice,
      disabledHint: checkedOut ? 'Work day completed' : beaconInRange ? 'Check in first' : 'Beacon not detected',
    },
    {
      key: WORK_STATUS.ON_LEAVE,
      label: 'On Leave',
      emoji: '🔵',
      enabled: !todayRecord,
      disabledHint: 'Only when not checked in',
    },
  ];

  const activeStatusColor = workStatusColor(currentStatus);

  // ── Loading ──────────────────────────────────────────────────────────
  if (initLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>Hello, {profile?.name?.split(' ')[0] ?? 'there'}</Text>
          <Text style={styles.dateText}>{formatDateLong(getTodayKey())}</Text>
        </View>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => Alert.alert('Sign out', 'Are you sure?', [
            { text: 'Cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: logout },
          ])}
        >
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Status Card */}
        <View style={[styles.statusCard, { borderColor: cardBorderColor }]}>
          <View style={styles.statusCardHeader}>
            <View style={[styles.statusIconWrap, { backgroundColor: cardBgColor }]}>
              <Text style={styles.statusIcon}>{checkedOut ? '✓' : checkedIn ? '⏱' : '○'}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.statusTitle}>
                {checkedOut ? 'Work Day Complete' : checkedIn ? 'Checked In' : 'Not Checked In'}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: cardBgColor }]}>
                <Text style={[styles.statusBadgeTxt, { color: cardTxtColor }]}>
                  {attendanceStatusLabel}
                </Text>
              </View>
            </View>
            {currentStatus && (
              <View style={[styles.workStatusBadge, { backgroundColor: activeStatusColor + '20', borderColor: activeStatusColor }]}>
                <Text style={[styles.workStatusBadgeTxt, { color: activeStatusColor }]}>
                  {workStatusLabel(currentStatus)}
                </Text>
              </View>
            )}
          </View>

          {checkedIn ? (
            <View style={styles.statusDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Check-in</Text>
                <Text style={[styles.detailValue, { color: COLORS.success }]}>
                  {formatTime(todayRecord?.checkInTime)}
                </Text>
              </View>
              {checkedOut && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Check-out</Text>
                  <Text style={[styles.detailValue, { color: COLORS.primary }]}>
                    {formatTime(todayRecord?.checkOutTime)}
                  </Text>
                </View>
              )}
              {liveDuration && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{checkedOut ? 'Duration' : 'Time on-site'}</Text>
                  <Text style={[styles.detailValue, { color: COLORS.text }]}>{liveDuration}</Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.statusHint}>
              Move closer to the office beacon to automatically check in.
            </Text>
          )}
        </View>

        {/* Work Status Chips */}
        <View style={styles.statusChipsCard}>
          <Text style={styles.chipsTitle}>Work Status</Text>
          <View style={styles.chipsRow}>
            {statusChips.map((chip) => {
              const isActive = currentStatus === chip.key;
              const chipColor = workStatusColor(chip.key);
              return (
                <TouchableOpacity
                  key={chip.key}
                  style={[
                    styles.chip,
                    isActive && { backgroundColor: chipColor, borderColor: chipColor },
                    !chip.enabled && styles.chipDisabled,
                  ]}
                  onPress={() => {
                    if (!chip.enabled) {
                      Alert.alert('Unavailable', chip.disabledHint);
                      return;
                    }
                    handleStatusChange(chip.key);
                  }}
                  activeOpacity={chip.enabled ? 0.8 : 0.4}
                >
                  <Text style={styles.chipEmoji}>{chip.emoji}</Text>
                  <Text style={[
                    styles.chipLabel,
                    isActive && { color: COLORS.white },
                    !chip.enabled && { color: COLORS.textMuted },
                  ]}>
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* BLE Scan Card */}
        <View style={styles.scanCard}>
          <View style={styles.scanRow}>
            <View style={[styles.scanDot, { backgroundColor: scanning ? COLORS.success : COLORS.textMuted }]} />
            <Text style={styles.scanTitle}>
              {scanning ? 'Scanning for beacon' : 'Scanner inactive'}
            </Text>
          </View>

          {scanning && (
            <View style={styles.signalSection}>
              <View style={styles.signalBars}>
                {[1, 2, 3, 4].map(i => (
                  <View
                    key={i}
                    style={[
                      styles.bar,
                      {
                        height: 8 + i * 6,
                        backgroundColor: i <= signalBars ? COLORS.primary : COLORS.border,
                      },
                    ]}
                  />
                ))}
              </View>
              {lastRssi !== null ? (
                <View style={{ marginLeft: 12 }}>
                  <Text style={styles.rssiText}>{lastRssi} dBm</Text>
                  <Text style={styles.proximityText}>{proximityPct}% proximity</Text>
                </View>
              ) : (
                <Text style={styles.noSignalText}>No beacon detected yet</Text>
              )}
            </View>
          )}
        </View>

        {/* Start / Stop scanning button */}
        <TouchableOpacity
          style={[styles.primaryBtn, scanning && styles.dangerBtn]}
          onPress={scanning ? stopScan : startScan}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryBtnTxt}>
            {scanning ? '■  Stop Scanning' : '▶  Start Scanning'}
          </Text>
        </TouchableOpacity>

        {/* Manual Check-Out button — only shown when checked in and NOT checked out */}
        {checkedIn && !checkedOut && (
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={handleManualCheckout}
            activeOpacity={0.8}
          >
            <Text style={styles.checkoutBtnTxt}>⬆  Check Out</Text>
          </TouchableOpacity>
        )}

        {/* Employee info card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Your Profile</Text>
          {[
            { label: 'Name',        val: profile?.name },
            { label: 'Employee ID', val: profile?.employeeId },
            { label: 'Email',       val: profile?.email },
          ].map(({ label, val }) => (
            <View key={label} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{label}</Text>
              <Text style={styles.infoVal} numberOfLines={1}>{val ?? '—'}</Text>
            </View>
          ))}
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  greeting: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  dateText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  logoutBtn: {
    backgroundColor: COLORS.errorLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginLeft: 10,
  },
  logoutText: { fontSize: 13, color: COLORS.error, fontWeight: '600' },

  scrollContent: { paddingTop: 16, paddingBottom: 40 },

  statusCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  statusCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  statusIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusIcon: { fontSize: 26, fontWeight: '700', color: COLORS.text },
  statusTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  statusBadge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusBadgeTxt: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  workStatusBadge: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 6,
  },
  workStatusBadgeTxt: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },

  statusDetails: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 14 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: { fontSize: 13, color: COLORS.textSecondary },
  detailValue: { fontSize: 14, fontWeight: '700' },

  statusHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    paddingTop: 4,
  },

  // Work status chips
  statusChipsCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  chipsTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.4 },
  chipsRow: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    gap: 4,
  },
  chipDisabled: { opacity: 0.45 },
  chipEmoji: { fontSize: 13 },
  chipLabel: { fontSize: 12, fontWeight: '700', color: COLORS.text },

  scanCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  scanRow: { flexDirection: 'row', alignItems: 'center' },
  scanDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  scanTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },

  signalSection: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  signalBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  bar: { width: 6, borderRadius: 3 },
  rssiText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  proximityText: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  noSignalText: { fontSize: 13, color: COLORS.textMuted, marginLeft: 12 },

  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  dangerBtn: {
    backgroundColor: COLORS.error,
    shadowColor: COLORS.error,
  },
  primaryBtnTxt: { color: COLORS.white, fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },

  checkoutBtn: {
    backgroundColor: COLORS.warning,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: COLORS.warning,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  checkoutBtnTxt: { color: COLORS.white, fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },

  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  infoTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: { fontSize: 13, color: COLORS.textSecondary },
  infoVal: { fontSize: 13, fontWeight: '600', color: COLORS.text, maxWidth: '55%', textAlign: 'right' },
});

export default EmployeeDashboard;
