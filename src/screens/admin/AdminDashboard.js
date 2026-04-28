/**
 * AdminDashboard
 *
 * - Toggle BLE beacon ON/OFF with animated indicator
 * - Real-time attendance list for today with duration
 * - Summary stats row + attendance rate progress bar
 * - Work status filter bar
 * - Work status badge + real-time status dot per record
 * - Pull to refresh
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, Switch, FlatList, StyleSheet,
  TouchableOpacity, Alert, RefreshControl,
  ActivityIndicator, Platform, Animated, ScrollView, AppState, Dimensions
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

import { PieChart, LineChart } from 'react-native-gifted-charts';
import LinearGradient from 'react-native-linear-gradient';
import { subDays, format } from 'date-fns';

import { useAuth } from '../../context/AuthContext';
import BLEService from '../../services/BLEService';
import AttendanceService from '../../services/AttendanceService';
import NotificationService from '../../services/NotificationService';
import LeaveService from '../../services/LeaveService';
import SettingsService from '../../services/SettingsService';
import { firestore } from '../../config/firebase';
import { COLORS, ATTENDANCE_STATUS, ROLES, COLLECTIONS } from '../../utils/constants';
import { formatTime, getTodayKey, formatDateLong, workStatusColor, workStatusDot, workStatusLabel } from '../../utils/helpers';

// Module-level guard — runs the absent check at most once per calendar day
// per app session (resets to null on app restart).
let absentCheckDateKey = null;

const FILTER_OPTIONS = [
  { key: 'all',          label: 'All' },
  { key: 'working',      label: 'Working' },
  { key: 'on_break',     label: 'On Break' },
  { key: 'client_visit', label: 'Client Visit' },
  { key: 'on_leave',     label: 'On Leave' },
  { key: 'overtime',     label: 'Overtime' },
  { key: 'left',         label: 'Left' },
];

const AdminDashboard = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { profile, logout } = useAuth();

  const [beaconOn, setBeaconOn]         = useState(false);
  const [beaconLoading, setBeaconLoading] = useState(false);
  const [records, setRecords]     = useState([]);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [loading, setLoading]           = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [employeeMap, setEmployeeMap]   = useState({});
  const [refreshing, setRefreshing]     = useState(false);
  const [requestBadge, setRequestBadge] = useState(0);
  const [weeklyTrend, setWeeklyTrend]   = useState([]);

  // Pulse animation for beacon indicator
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (beaconOn) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.4, duration: 800, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1,   duration: 800, useNativeDriver: true }),
        ])
      );
      anim.start();
      return () => anim.stop();
    } else {
      pulse.setValue(1);
    }
  }, [beaconOn]);

  // ── Request badge + admin leave-request notification ─────────────────
  // subscribeAllRequests is used here (instead of subscribePendingCount) so we
  // can detect brand-new pending IDs and fire a notification for each one.
  // The first snapshot is silenced (prevPendingIds === null) to avoid replaying
  // old requests every time the admin opens the app.
  useEffect(() => {
    let unread = 0;
    const updateBadge = (pendingCount) => setRequestBadge(pendingCount + unread);

    let prevPendingIds = null; // null = first load, skip notifications
    const unsubRequests = LeaveService.subscribeAllRequests(data => {
      const pendingNow = (data ?? []).filter(r => r.status === 'pending');
      updateBadge(pendingNow.length);

      if (prevPendingIds !== null) {
        pendingNow.forEach(req => {
          if (!prevPendingIds.has(req.id)) {
            NotificationService.notifyAdminLeaveRequest(req.employeeName, req.date);
          }
        });
      }
      prevPendingIds = new Set(pendingNow.map(r => r.id));
    });

    const unsubAlerts = LeaveService.subscribeUnreadAlertsCount(n => { unread = n; updateBadge(prevPendingIds?.size ?? 0); });
    return () => { unsubRequests(); unsubAlerts(); };
  }, []);


  // ── Employee profile map (for navigation to EmployeeDetailScreen) ────
  useEffect(() => {
    firestore().collection('users').where('role', '==', ROLES.EMPLOYEE).get()
      .then(snap => {
        const map = {};
        snap.docs.forEach(d => { map[d.id] = { id: d.id, ...d.data() }; });
        setEmployeeMap(map);
      })
      .catch(() => {});
  }, []);

  // ── Weekly trend fetching ────────────────────────────────────────────
  useEffect(() => {
    const fetchWeeklyTrend = async () => {
      try {
        const trend = [];
        for (let i = 6; i >= 0; i--) {
          const d = subDays(new Date(), i);
          const dateKey = format(d, 'yyyy-MM-dd');
          const snap = await firestore().collection('attendance').doc(dateKey).collection('records').get();
          const recs = snap.docs.map(doc => doc.data());
          const present = recs.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length;
          const late = recs.filter(r => r.status === ATTENDANCE_STATUS.LATE).length;
          trend.push({ label: format(d, 'EEE'), value: present + late, present, late, dateKey });
        }
        setWeeklyTrend(trend);
      } catch (err) {
        console.warn('Failed to fetch weekly trend', err);
      }
    };
    fetchWeeklyTrend();
  }, []);

  // ── Absent / no-show check ───────────────────────────────────────────
  // Runs once per calendar day, 2 hours after office start.
  // Compares the full employee list against today's check-ins and creates
  // an admin alert for each employee who hasn't checked in yet.
  useEffect(() => {
    const runAbsentCheck = async () => {
      const dateKey = getTodayKey();
      if (absentCheckDateKey === dateKey) return; // already ran today

      const { startHour, startMinute } = SettingsService.getSettings();
      const now     = new Date();
      if (now.getDay() === 0) return; // Sunday is a holiday — no absent check
      const nowMins = now.getHours() * 60 + now.getMinutes();
      if (nowMins < startHour * 60 + startMinute + 120) return; // too early

      absentCheckDateKey = dateKey; // claim the slot (optimistic lock)
      try {
        const [usersSnap, recordsSnap] = await Promise.all([
          firestore().collection('users').where('role', '==', ROLES.EMPLOYEE).get(),
          firestore().collection('attendance').doc(dateKey).collection('records').get(),
        ]);

        const checkedInIds = new Set(recordsSnap.docs.map(d => d.data().employeeId));

        // Check each absent employee — skip if an alert already exists for today
        const existingSnap = await firestore()
          .collection('adminAlerts')
          .where('type', '==', 'absent')
          .where('date', '==', dateKey)
          .get();
        const alreadyAlerted = new Set(existingSnap.docs.map(d => d.data().employeeId));

        for (const userDoc of usersSnap.docs) {
          if (checkedInIds.has(userDoc.id))  continue; // checked in — fine
          if (alreadyAlerted.has(userDoc.id)) continue; // alert already sent

          await LeaveService.createAdminAlert({
            type:         'absent',
            employeeId:   userDoc.id,
            employeeName: userDoc.data().name ?? 'Unknown',
            date:         dateKey,
            message:      `${userDoc.data().name ?? 'Unknown'} has not checked in today`,
          });
        }
      } catch (err) {
        console.warn('[AdminDashboard] absent check error:', err);
        absentCheckDateKey = null; // reset so it retries next time
      }
    };
    runAbsentCheck();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Real-time attendance listener ────────────────────────────────────
  // Fires system-bar notifications on the admin device when:
  //   • a new employee checks in   (record appears for the first time)
  //   • an employee checks out     (checkOutTime changes null → set)
  //   • an employee goes on a      (workStatus changes to client_visit)
  //     client visit
  //
  // firstSnapshotRef guard: the very first snapshot after component mount
  // (including app reopen) contains ALL of today's existing records. Without
  // the guard every record would look "new" and re-fire check-in notifications
  // with the original timestamp — causing duplicate alerts on app reopen.
  const prevRecordMapRef  = useRef({}); // id → { checkedOut, workStatus }
  const firstSnapshotRef  = useRef(true);

  useEffect(() => {
    const unsub = firestore()
      .collection(COLLECTIONS.USERS)
      .where('role', '==', ROLES.EMPLOYEE)
      .onSnapshot(snap => {
        setTotalEmployees(snap?.size ?? 0);
      });
    return () => unsub();
  }, []);

  useEffect(() => {
    const dateKey = getTodayKey();
    const unsub = AttendanceService.subscribeToDate(dateKey, (data) => {
      setRecords(data ?? []);
      // Notification logic follows...

      if (firstSnapshotRef.current) {
        // First load — seed prevRecordMapRef with current state so subsequent
        // snapshots can correctly detect NEW changes (not re-fire old ones).
        (data ?? []).forEach(record => {
          prevRecordMapRef.current[record.id] = {
            checkedOut:  !!record.checkOutTime,
            workStatus:  record.workStatus ?? null,
          };
        });
        firstSnapshotRef.current = false;
        return; // do not fire any notifications on the initial load
      }

      // Subsequent snapshots — diff against prevRecordMapRef
      (data ?? []).forEach(record => {
        const prev = prevRecordMapRef.current[record.id];
        const checkInTime = record.checkInTime?.toDate
          ? record.checkInTime.toDate()
          : record.checkInTime ? new Date(record.checkInTime) : null;
        const timeStr = checkInTime ? formatTime(checkInTime) : '';

        if (!prev) {
          // Brand-new record — employee just checked in right now
          NotificationService.notifyAdminCheckIn(
            record.employeeName ?? 'Employee',
            timeStr,
            record.status === ATTENDANCE_STATUS.LATE,
          );
        } else if (!prev.checkedOut && record.checkOutTime) {
          // checkOutTime appeared — employee just checked out
          const outTime = record.checkOutTime?.toDate
            ? record.checkOutTime.toDate()
            : new Date(record.checkOutTime);
          NotificationService.notifyAdminCheckOut(
            record.employeeName ?? 'Employee',
            formatTime(outTime),
          );
        } else if (prev.workStatus !== 'client_visit' && record.workStatus === 'client_visit') {
          // workStatus just changed to client_visit
          NotificationService.notifyAdminClientVisit(record.employeeName ?? 'Employee');
        }

        prevRecordMapRef.current[record.id] = {
          checkedOut: !!record.checkOutTime,
          workStatus: record.workStatus ?? null,
        };
      });
    });
    return () => unsub();
  }, []);

  // ── Filter records ───────────────────────────────────────────────────
  const filteredRecords = activeFilter === 'all' ? records : records.filter(r => {
    if (activeFilter === 'left') return !!r.checkOutTime;
    return r.workStatus === activeFilter;
  });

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
        if (status === RESULTS.UNAVAILABLE) continue;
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
      Alert.alert('Beacon error', err?.message ?? 'Unknown error');
    } finally {
      setBeaconLoading(false);
    }
  };

  useEffect(() => () => { /* beacon service keeps running — don't stop on unmount */ }, []);

  // Sync beacon state when app comes back to foreground.
  // Admin may have stopped the beacon via the notification while the app was backgrounded.
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active') {
        const running = await BLEService.checkAdvertisingState();
        setBeaconOn(running);
      }
    });
    return () => sub.remove();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  // ── Render each attendance record ────────────────────────────────────
  const renderRecord = ({ item }) => {
    const isPresent = item.status === ATTENDANCE_STATUS.PRESENT;
    const isLate    = item.status === ATTENDANCE_STATUS.LATE;
    const dotColor  = isPresent ? COLORS.success : isLate ? COLORS.warning : COLORS.error;
    const bgColor   = isPresent ? COLORS.successLight : isLate ? COLORS.warningLight : COLORS.errorLight;
    const duration  = AttendanceService.getDuration(item.checkInTime, item.checkOutTime);
    const stillIn   = !item.checkOutTime;
    const wStatus   = item.workStatus ?? null;
    const wColor    = workStatusColor(wStatus);
    const wDot      = workStatusDot(wStatus);

    return (
      <TouchableOpacity
        style={styles.recordCard}
        onPress={() => navigation.navigate('EmployeeDetail', {
          employeeId:   item.employeeId,
          employeeName: item.employeeName,
          employeeData: employeeMap[item.employeeId] ?? {},
        })}
        activeOpacity={0.8}
      >
        <View style={[styles.recordLeftBar, { backgroundColor: dotColor }]} />
        <View style={styles.recordBody}>
          <View style={styles.recordTopRow}>
            <View style={styles.recordNameRow}>
              <Text style={styles.recordStatusDot}>{wDot}</Text>
              <Text style={styles.recordName}>{item.employeeName ?? '—'}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {wStatus && (
                <View style={[styles.badge, { backgroundColor: wColor + '20' }]}>
                  <Text style={[styles.badgeText, { color: wColor }]}>
                    {workStatusLabel(wStatus).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={[styles.badge, { backgroundColor: bgColor }]}>
                <Text style={[styles.badgeText, { color: dotColor }]}>
                  {item.status?.toUpperCase() ?? '—'}
                </Text>
              </View>
            </View>
          </View>
          <Text style={styles.recordId}>ID: {employeeMap[item.employeeId]?.employeeId ?? item.employeeId ?? '—'}</Text>
          <View style={styles.recordTimesRow}>
            <View style={styles.recordTimeItem}>
              <Text style={styles.recordTimeLbl}>In</Text>
              <Text style={[styles.recordTimeVal, { color: COLORS.success }]}>
                {formatTime(item.checkInTime)}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.recordTimeItem}>
              <Text style={styles.recordTimeLbl}>Out</Text>
              <Text style={styles.recordTimeVal}>
                {stillIn ? 'Still in' : formatTime(item.checkOutTime)}
              </Text>
            </View>
            {duration && (
              <>
                <View style={styles.timeDivider} />
                <View style={styles.recordTimeItem}>
                  <Text style={styles.recordTimeLbl}>Duration</Text>
                  <Text style={[styles.recordTimeVal, { color: COLORS.primary }]}>{duration}</Text>
                </View>
              </>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const totalCheckedIn = records.length;
  const attendanceRate = totalEmployees > 0 ? Math.round(totalCheckedIn / totalEmployees * 100) : 0;

  // Chart Data Preparation
  const workingCount = records.filter(r => r.workStatus === 'working' || (!r.workStatus && !r.checkOutTime)).length;
  const breakCount   = records.filter(r => r.workStatus === 'on_break').length;
  const clientCount  = records.filter(r => r.workStatus === 'client_visit').length;
  const leftCount    = records.filter(r => !!r.checkOutTime).length;

  const pieData = [
    { value: workingCount, color: COLORS.success, text: workingCount > 0 ? String(workingCount) : '' },
    { value: breakCount,   color: COLORS.warning, text: breakCount > 0 ? String(breakCount) : '' },
    { value: clientCount,  color: COLORS.primary, text: clientCount > 0 ? String(clientCount) : '' },
    { value: leftCount,    color: COLORS.textMuted, text: leftCount > 0 ? String(leftCount) : '' },
  ].filter(d => d.value > 0);

  const hasPieData = pieData.length > 0;

  const lineDataPresent = weeklyTrend.map(d => ({ value: d.present, label: d.label }));
  const lineDataLate    = weeklyTrend.map(d => ({ value: d.late, label: d.label }));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')} activeOpacity={0.8} style={styles.headerProfileBtn}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {(profile?.name ?? 'A').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
            </Text>
          </View>
          <Text style={styles.headerProfileLabel}>Profile</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.greeting}>Good day, {profile?.name?.split(' ')[0] ?? 'Admin'}</Text>
          <Text style={styles.dateText}>{formatDateLong(getTodayKey())}</Text>
        </View>
        <TouchableOpacity
          style={styles.bellBtn}
          onPress={() => navigation.navigate('Notifications')}
          activeOpacity={0.8}
        >
          <Text style={styles.bellIcon}>🔔</Text>
          {requestBadge > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeTxt}>{requestBadge > 99 ? '99+' : requestBadge}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredRecords}
        keyExtractor={item => item.id ?? Math.random().toString()}
        renderItem={renderRecord}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListHeaderComponent={
          <>
            {/* Beacon Toggle Card */}
            <View style={[styles.beaconCard, beaconOn && styles.beaconCardActive]}>
              <View style={styles.beaconLeft}>
                <View style={styles.beaconIconWrap}>
                  <Animated.View
                    style={[
                      styles.beaconPulse,
                      { transform: [{ scale: pulse }], backgroundColor: beaconOn ? COLORS.success + '40' : 'transparent' },
                    ]}
                  />
                  <View style={[styles.beaconDot, { backgroundColor: beaconOn ? COLORS.success : COLORS.textMuted }]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.beaconTitle}>Attendance Beacon</Text>
                  <Text style={styles.beaconSub}>
                    {beaconLoading ? 'Please wait…'
                      : beaconOn ? 'Broadcasting — employees can check in'
                      : 'Beacon is OFF — tap to activate'}
                  </Text>
                </View>
              </View>
              {beaconLoading
                ? <ActivityIndicator color={COLORS.primary} />
                : <Switch
                    value={beaconOn}
                    onValueChange={toggleBeacon}
                    trackColor={{ false: COLORS.border, true: COLORS.success }}
                    thumbColor={COLORS.white}
                  />
              }
            </View>

            {/* Stats Row */}
            <View style={styles.statsRow}>
              {[
                { label: 'Present', value: records.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length, color: COLORS.success, bg: COLORS.successLight, filter: 'present_today' },
                { label: 'Late',    value: records.filter(r => r.status === ATTENDANCE_STATUS.LATE).length,    color: COLORS.warning, bg: COLORS.warningLight, filter: 'late_today' },
                { label: 'Total',   value: totalEmployees,                                              color: COLORS.primary, bg: COLORS.primaryLight, filter: 'all' },
              ].map(s => (
                <TouchableOpacity
                  key={s.label}
                  style={[styles.statCard, { backgroundColor: s.bg }]}
                  onPress={() => navigation.navigate('Employees', { initialFilter: s.filter })}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                  <Text style={[styles.statLabel, { color: s.color }]}>{s.label}</Text>
                  <Text style={[styles.statTap, { color: s.color }]}>tap to view ›</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Attendance Rate Bar */}
            {totalEmployees > 0 && (
              <View style={styles.rateCard}>
                <View style={styles.rateHeader}>
                  <Text style={styles.rateTxt}>
                    {totalCheckedIn}/{totalEmployees} checked in today
                  </Text>
                  <Text style={[styles.ratePct, { color: attendanceRate >= 80 ? COLORS.success : COLORS.warning }]}>
                    {attendanceRate}%
                  </Text>
                </View>
                <View style={styles.rateTrack}>
                  <View style={[styles.rateFill, {
                    width: `${attendanceRate}%`,
                    backgroundColor: attendanceRate >= 80 ? COLORS.success : COLORS.warning,
                  }]} />
                </View>
              </View>
            )}

            {/* Visual Insights */}
            <View style={styles.chartsContainer}>
              {/* Today's Breakdown Pie Chart */}
              <View style={[styles.chartCard, { paddingVertical: 16 }]}>
                <Text style={styles.chartTitle}>Today's Status</Text>
                <View style={[styles.pieContainer, { justifyContent: 'center', gap: 32 }]}>
                  {hasPieData ? (
                    <PieChart
                      data={pieData}
                      donut
                      showGradient
                      sectionAutoFocus
                      focusOnPress
                      showText
                      textColor={COLORS.white}
                      radius={50}
                      innerRadius={32}
                      textSize={12}
                      innerCircleColor={COLORS.card}
                      centerLabelComponent={() => {
                        return (
                          <View style={{justifyContent: 'center', alignItems: 'center'}}>
                            <Text style={{fontSize: 26, fontWeight: '800', color: COLORS.text}}>{totalCheckedIn}</Text>
                            <Text style={{fontSize: 10, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5}}>Total</Text>
                          </View>
                        );
                      }}
                    />
                  ) : (
                    <View style={styles.emptyChart}>
                      <Text style={styles.emptyChartTxt}>No data yet</Text>
                    </View>
                  )}
                  
                  {/* Legend */}
                  <View style={styles.legendContainer}>
                    {[
                      {label: 'Working', color: COLORS.success, count: workingCount},
                      {label: 'Break', color: COLORS.warning, count: breakCount},
                      {label: 'Client', color: COLORS.primary, count: clientCount},
                      {label: 'Left', color: COLORS.textMuted, count: leftCount},
                    ].map((item, i) => item.count > 0 && (
                      <View key={i} style={styles.legendItem}>
                        <View style={[styles.legendDot, {backgroundColor: item.color}]} />
                        <Text style={styles.legendText}>{item.label}</Text>
                        <Text style={styles.legendCount}>{item.count}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* Weekly Trend Line Chart */}
              {weeklyTrend.length > 0 && (
                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>7-Day Trend</Text>
                  <Text style={styles.chartSub}>Present vs Late Arrivals</Text>
                  <View style={[styles.lineChartWrapper, { marginTop: 4 }]}>
                    <LineChart
                      areaChart
                      data={lineDataPresent}
                      data2={lineDataLate}
                      height={110}
                      width={Dimensions.get('window').width - 70}
                      spacing={(Dimensions.get('window').width - 100) / 6}
                      initialSpacing={20}
                      color1={COLORS.success}
                      color2={COLORS.warning}
                      textColor1={COLORS.success}
                      dataPointsHeight={8}
                      dataPointsWidth={8}
                      dataPointsColor1={COLORS.white}
                      dataPointsColor2={COLORS.white}
                      customDataPoint1={() => <View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.success, borderWidth: 2, borderColor: COLORS.white}} />}
                      customDataPoint2={() => <View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.warning, borderWidth: 2, borderColor: COLORS.white}} />}
                      textShiftY={-5}
                      textFontSize={10}
                      thickness={4}
                      startFillColor1={COLORS.success}
                      startFillColor2={COLORS.warning}
                      startOpacity1={0.3}
                      startOpacity2={0.3}
                      endFillColor1={COLORS.success}
                      endFillColor2={COLORS.warning}
                      endOpacity1={0.0}
                      endOpacity2={0.0}
                      hideRules
                      hideYAxisText
                      yAxisColor="transparent"
                      xAxisColor={COLORS.border}
                      curved
                      animateOnDataChange
                      animationDuration={1000}
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Filter Bar */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterBarContent}
              style={styles.filterBar}
            >
              {FILTER_OPTIONS.map(opt => {
                const isActive = activeFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.filterPill, isActive && styles.filterPillActive]}
                    onPress={() => setActiveFilter(opt.key)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.filterPillTxt, isActive && styles.filterPillTxtActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* List Header */}
            <View style={styles.listHeader}>
              <Text style={styles.sectionTitle}>Today's Attendance</Text>
              <Text style={styles.sectionSub}>{filteredRecords.length} record{filteredRecords.length !== 1 ? 's' : ''}</Text>
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyText}>
              {activeFilter === 'all' ? 'No check-ins yet today.' : `No records for "${FILTER_OPTIONS.find(o => o.key === activeFilter)?.label ?? activeFilter}" filter.`}
            </Text>
            <Text style={styles.emptyHint}>
              {activeFilter === 'all' ? 'Turn on the beacon to start recording attendance.' : 'Try a different filter.'}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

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
  headerProfileBtn: {
    alignItems: 'center',
    gap: 2,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: { fontSize: 15, fontWeight: '700', color: COLORS.white },
  headerProfileLabel: { fontSize: 10, color: COLORS.primary, fontWeight: '600' },
  greeting: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  dateText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  bellBtn: { padding: 6, position: 'relative' },
  bellIcon: { fontSize: 24 },
  bellBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: COLORS.error,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeTxt: { fontSize: 10, fontWeight: '700', color: COLORS.white },

  listContent: { paddingBottom: 32 },

  beaconCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  beaconCardActive: { borderColor: COLORS.success },
  beaconLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 },
  beaconIconWrap: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  beaconPulse: { position: 'absolute', width: 36, height: 36, borderRadius: 18 },
  beaconDot: { width: 14, height: 14, borderRadius: 7 },
  beaconTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  beaconSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3, flexShrink: 1 },

  statsRow: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 12, gap: 8 },
  statCard: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: { fontSize: 26, fontWeight: '800' },
  statLabel: { fontSize: 10, fontWeight: '700', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.3 },
  statTap: { fontSize: 9, fontWeight: '500', marginTop: 4, opacity: 0.6 },

  rateCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  rateHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  rateTxt: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  ratePct: { fontSize: 14, fontWeight: '800' },
  rateTrack: { height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden' },
  rateFill: { height: '100%', borderRadius: 4 },

  chartsContainer: { paddingHorizontal: 16, marginBottom: 12, gap: 12 },
  chartCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  chartTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  chartSub: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 16 },
  pieContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  emptyChart: { width: 120, height: 120, borderRadius: 60, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  emptyChartTxt: { fontSize: 12, color: COLORS.textMuted },
  legendContainer: { justifyContent: 'center', gap: 10, paddingLeft: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500', width: 50 },
  legendCount: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginLeft: 4 },
  lineChartWrapper: { marginLeft: -15, marginTop: 15 },

  filterBar: { marginBottom: 4, flexGrow: 0, flexShrink: 0 },
  filterBarContent: { paddingHorizontal: 16, paddingVertical: 8, gap: 8, flexDirection: 'row', alignItems: 'center' },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterPillTxt: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  filterPillTxtActive: { color: COLORS.white },

  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  sectionSub: { fontSize: 13, color: COLORS.textSecondary },

  recordCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  recordLeftBar: { width: 4 },
  recordBody: { flex: 1, padding: 14 },
  recordTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  recordNameRow: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  recordStatusDot: { fontSize: 12, marginRight: 6 },
  recordName: { fontSize: 15, fontWeight: '700', color: COLORS.text, flex: 1 },
  recordId: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 10 },

  badge: {
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },

  recordTimesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  recordTimeItem: { flex: 1, alignItems: 'center' },
  timeDivider: { width: 1, height: 28, backgroundColor: COLORS.border },
  recordTimeLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  recordTimeVal: { fontSize: 12, fontWeight: '700', color: COLORS.text },

  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '700', color: COLORS.textSecondary, textAlign: 'center' },
  emptyHint: { fontSize: 13, color: COLORS.textMuted, marginTop: 6, textAlign: 'center' },
});

export default AdminDashboard;
