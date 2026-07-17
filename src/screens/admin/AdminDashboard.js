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

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  TouchableOpacity, Alert, RefreshControl,
  ActivityIndicator, Platform, Animated, ScrollView, AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

import Svg, { Circle, Defs, RadialGradient, Stop, G, Path } from 'react-native-svg';
import { subDays, format } from 'date-fns';

import { useAuth } from '../../context/AuthContext';
import BLEService from '../../services/BLEService';
import AttendanceService from '../../services/AttendanceService';
import NotificationService from '../../services/NotificationService';
import LeaveService from '../../services/LeaveService';
import SettingsService from '../../services/SettingsService';
import { firestore, database } from '../../config/firebase';
import { ATTENDANCE_STATUS, ROLES, COLLECTIONS, COLORS } from '../../utils/constants';
import { formatTime, getTodayKey, workStatusLabel, formatDate } from '../../utils/helpers';
import { getSafeErrorMessage } from '../../utils/errorHelpers';
import Screen from '../../ui/components/Screen';
import AppHeader from '../../ui/components/AppHeader';

// ── Design palette (dashboard-only — independent of global COLORS) ─────────
const D = {
  bg: '#F6F5F1', bgAlt: '#EFEDE6', card: '#FFFFFF',
  ink: '#0E0E10', ink2: '#3A3A40', ink3: '#7A7A82',
  line: '#E2DFD7', cardLine: '#ECEAE3',
  green: '#2BA974',  greenSoft: '#E5F2EC',
  orange: '#E8763B', orangeSoft: '#FAEBDD',
  blue: '#2463EB',   blueSoft: '#E6EBF8',
  violet: '#6845CC', violetSoft: '#EAE5F5',
  gray: '#A1A1AA',   graySoft: '#F4F4F5',
  red: '#DC2626',    redSoft: '#FEE2E2',
  teal: '#14b8a6',   tealSoft: '#ccfbf1'
};

// Inline Bluetooth glyph — the classic stylized "B" rune.
const BeaconIcon = ({ color = '#fff', size = 30 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6.5 8 L17.5 16 L12 20 L12 4 L17.5 8 L6.5 16"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

// Map an attendance record to a design tone (color + soft bg).
const toneFor = (record) => {
  if (record.workStatus === 'on_break')     return { color: D.blue,   soft: D.blueSoft,   label: 'BREAK' };
  if (record.workStatus === 'client_visit') return { color: D.violet, soft: D.violetSoft, label: 'FIELD' };
  if (record.workStatus === 'on_leave')     return { color: D.gray,   soft: D.graySoft,   label: 'LEAVE' };
  if (record.workStatus === 'overtime')     return { color: D.red,    soft: D.redSoft,    label: 'OT' };
  if (record.isWFH)                         return { color: D.teal,   soft: D.tealSoft,   label: 'WFH' };
  if (record.status === ATTENDANCE_STATUS.LATE) return { color: D.orange, soft: D.orangeSoft, label: 'LATE' };
  return { color: D.green, soft: D.greenSoft, label: 'WORKING' };
};

// Module-level guard — runs the absent check at most once per calendar day
// per app session (resets to null on app restart).
let absentCheckDateKey = null;

const FILTER_OPTIONS = [
  { key: 'all',          label: 'All' },
  { key: 'working',      label: 'Working' },
  { key: 'wfh',          label: 'WFH' },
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
  const [approvedLeaves, setApprovedLeaves] = useState([]);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [loading, setLoading]           = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [employeeMap, setEmployeeMap]   = useState({});
  const [refreshing, setRefreshing]     = useState(false);
  const [requestBadge, setRequestBadge] = useState(0);
  const [weeklyTrend, setWeeklyTrend]   = useState([]);

  const handleResolveMismatch = (record) => {
    Alert.alert('Resolve Mismatch', `Authorize device ${record.checkInDeviceId?.slice(0, 8)} for ${record.employeeName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Resolve', onPress: () => AttendanceService.resolveDeviceMismatch(record, getTodayKey()).catch(err => {
        console.error(err);
        Alert.alert('Error', getSafeErrorMessage(err));
      }) }
    ]);
  };

  // Beacon ripple animations — two concentric rings, second offset by 700ms.
  // Each ring drives both scale (0.6 → 2.2) and opacity (0.7 → 0) over 1.4s.
  const ripple1Scale   = useRef(new Animated.Value(0.6)).current;
  const ripple1Opacity = useRef(new Animated.Value(0)).current;
  const ripple2Scale   = useRef(new Animated.Value(0.6)).current;
  const ripple2Opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!beaconOn) {
      ripple1Scale.setValue(0.6); ripple1Opacity.setValue(0);
      ripple2Scale.setValue(0.6); ripple2Opacity.setValue(0);
      return;
    }
    const makeRipple = (scale, opacity, delay) => Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(scale,   { toValue: 2.2, duration: 1400, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.7, duration: 0,    useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0,   duration: 1400, useNativeDriver: true }),
          ]),
        ]),
        Animated.timing(scale, { toValue: 0.6, duration: 0, useNativeDriver: true }),
      ])
    );
    const a = makeRipple(ripple1Scale, ripple1Opacity, 0);
    const b = makeRipple(ripple2Scale, ripple2Opacity, 700);
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [beaconOn]);

  // Bar-rise animation for the 7-day pulse — animates each bar's fill height
  // from 0 → 1, staggered by index.
  const barAnims = useRef(Array.from({ length: 7 }, () => new Animated.Value(0))).current;
  useEffect(() => {
    if (!weeklyTrend.length) return;
    const animations = weeklyTrend.map((_, i) =>
      Animated.timing(barAnims[i], {
        toValue: 1,
        duration: 600,
        delay: i * 50,
        useNativeDriver: false, // animating height
      })
    );
    Animated.parallel(animations).start();
  }, [weeklyTrend.length]); // eslint-disable-line react-hooks/exhaustive-deps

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
    firestore().collection('users').where('role', 'in', ['employee', 'counselor', 'trainer', 'marketer']).get()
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
          firestore().collection('users').where('role', 'in', ['employee', 'counselor', 'trainer', 'marketer']).get(),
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
    const runMigration = async () => {
      try {
        const snap = await firestore().collection(COLLECTIONS.USERS).get();
        
        // 1. Employee ID migration
        const nonAmbUsers = snap.docs.filter(doc => {
          const data = doc.data();
          return data.role !== 'admin' && (!data.employeeId || !data.employeeId.startsWith('AMB-'));
        });

        if (nonAmbUsers.length > 0) {
          console.log(`[Migration] Found ${nonAmbUsers.length} users needing AMB IDs`);
          const counterRef = firestore().collection('config').doc('employeeCounter');
          for (const userDoc of nonAmbUsers) {
            await firestore().runTransaction(async (tx) => {
              const counterDoc = await tx.get(counterRef);
              const current = counterDoc.exists ? (counterDoc.data().count ?? 0) : 0;
              const next = current + 1;
              tx.set(counterRef, { count: next }, { merge: true });
              const newId = `AMB-${String(next).padStart(3, '0')}`;
              tx.update(userDoc.ref, { employeeId: newId });
              console.log(`[Migration] Migrated ${userDoc.data().name} to ID ${newId}`);
            });
          }
        }

        // 2. Department migration (New list: Admin, Trainer, Counselor, Overseas Dept)
        const validDepts = ['Admin', 'Trainer', 'Counselor', 'Overseas Dept'];
        const batch = firestore().batch();
        let needsDeptUpdate = false;
        
        snap.docs.forEach(doc => {
          const data = doc.data();
          if (data.role === 'admin') {
            if (data.department !== 'Admin') {
              batch.update(doc.ref, { department: 'Admin' });
              needsDeptUpdate = true;
              console.log(`[Migration] Reassigning admin ${data.name} department to Admin`);
            }
          } else {
            const currentDept = data.department;
            if (!validDepts.includes(currentDept)) {
              const randomDept = validDepts[Math.floor(Math.random() * validDepts.length)];
              batch.update(doc.ref, { department: randomDept });
              needsDeptUpdate = true;
              console.log(`[Migration] Reassigning ${data.name} department: ${currentDept || 'None'} -> ${randomDept}`);
            }
          }
        });

        if (needsDeptUpdate) {
          await batch.commit();
          console.log('[Migration] Departments updated successfully.');
        }
      } catch (err) {
        console.error('[Migration] Migration error:', err);
      }
    };
    runMigration();
  }, []);

  useEffect(() => {
    // Use 'in' instead of '!=' for cross-version reliability.
    // Covers employee, counselor, trainer, marketer roles.
    const unsub = firestore()
      .collection(COLLECTIONS.USERS)
      .where('role', 'in', ['employee', 'counselor', 'trainer', 'marketer'])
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

  useEffect(() => {
    const unsub = firestore()
      .collection('leaveRequests')
      .where('status', '==', 'approved')
      .onSnapshot(
        snap => {
          setApprovedLeaves(snap ? snap.docs.map(d => ({ id: d.id, ...d.data() })) : []);
          setLoading(false);
        },
        err => {
          console.warn('[AdminDashboard] failed to subscribe to approved leaves:', err);
          setLoading(false);
        }
      );
    return () => unsub();
  }, []);

  const todayKey = getTodayKey();

  const combinedRecords = useMemo(() => {
    // Filter out records of admin users using employeeMap
    const list = records.filter(r => {
      const profile = employeeMap[r.employeeId];
      return !profile || profile.role !== 'admin';
    });
    const checkedInEmployeeIds = new Set(list.map(r => r.employeeId));

    approvedLeaves.forEach(leave => {
      const sDate = leave.startDate || leave.date;
      const eDate = leave.endDate || sDate;
      if (sDate && eDate && sDate <= todayKey && eDate >= todayKey) {
        if (!checkedInEmployeeIds.has(leave.employeeId)) {
          const profile = employeeMap[leave.employeeId];
          if (!profile || profile.role !== 'admin') {
            list.push({
              id: `virtual_leave_${leave.id}_${leave.employeeId}`,
              employeeId: leave.employeeId,
              employeeName: leave.employeeName,
              workStatus: 'on_leave',
              status: 'present',
              checkInTime: null,
              checkOutTime: null,
              isVirtual: true,
              startDate: sDate,
              endDate: eDate,
              leaveType: leave.type || 'Casual',
            });
          }
        }
      }
    });

    return list;
  }, [records, approvedLeaves, todayKey, employeeMap]);

  // ── Filter records ───────────────────────────────────────────────────
  const filteredRecords = activeFilter === 'all' ? combinedRecords : combinedRecords.filter(r => {
    if (activeFilter === 'on_leave') return r.workStatus === 'on_leave' || r.status === 'Leave';
    if (activeFilter === 'left') return !!r.checkOutTime && r.workStatus !== 'on_leave';
    if (activeFilter === 'wfh') return r.isWFH;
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
          PERMISSIONS.IOS.BLUETOOTH,
          PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
        ];

    for (const perm of perms) {
      if (!perm) {
        console.error('[AdminDashboard] Missing permission constant on iOS');
        return false;
      }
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
    const isLeave   = item.workStatus === 'on_leave';
    const isLate    = item.status === ATTENDANCE_STATUS.LATE && !isLeave;
    const tone      = toneFor(item);
    const duration  = isLeave ? '--:--' : AttendanceService.getDuration(item.checkInTime, item.checkOutTime);
    const stillIn   = !item.checkOutTime;
    const employeeProfile = employeeMap[item.employeeId] ?? {};
    const displayName = item.employeeName ?? employeeProfile.name ?? item.employeeId ?? '—';
    const empCode   = employeeProfile.employeeId ?? item.employeeId ?? '—';
    const wStatus   = item.workStatus ?? null;

    return (
      <TouchableOpacity
        style={styles.recordCard}
        onPress={() => navigation.navigate('EmployeeDetail', {
          employeeId:   item.employeeId,
          employeeName: displayName,
          employeeData: employeeProfile,
        })}
        activeOpacity={0.8}
      >
        <View style={[styles.recordLeftBar, { backgroundColor: tone.color }]} />
        <View style={styles.recordBody}>
          <View style={styles.recordTopRow}>
            <View style={styles.recordNameRow}>
              <View style={[styles.recordDot, { backgroundColor: tone.color }]} />
              <Text style={styles.recordName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.recordIdInline}>ID: {empCode}</Text>
            </View>
            <View style={styles.recordTagRow}>
              {wStatus && (
                <View style={[styles.tagPill, { backgroundColor: tone.soft }]}>
                  <Text style={[styles.tagPillTxt, { color: tone.color }]}>
                    {workStatusLabel(wStatus).toUpperCase()}
                  </Text>
                </View>
              )}
              {isLate && (
                <View style={[styles.tagPill, { backgroundColor: D.orangeSoft }]}>
                  <Text style={[styles.tagPillTxt, { color: D.orange }]}>LATE</Text>
                </View>
              )}
              {item.deviceMismatch === true && (
                <>
                  <View style={[styles.tagPill, { backgroundColor: '#FEE2E2', borderColor: '#EF4444', borderWidth: 0.5 }]}>
                    <Text style={[styles.tagPillTxt, { color: '#DC2626', fontWeight: '700' }]}>⚠️ DEVICE MISMATCH</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.tagPill, { backgroundColor: '#10B981', borderColor: '#059669', borderWidth: 0.5, marginLeft: 6 }]}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleResolveMismatch(item);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.tagPillTxt, { color: '#FFF', fontWeight: '800' }]}>RESOLVE</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>

          <View style={styles.recordTimesRow}>
            <View style={styles.recordTimeItem}>
              <Text style={styles.recordTimeLbl}>{isLeave ? 'LEAVE FROM' : 'IN'}</Text>
              <Text style={[styles.recordTimeVal, { color: isLeave ? D.ink2 : D.green }]}>
                {isLeave ? formatDate(item.startDate) : formatTime(item.checkInTime)}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.recordTimeItem}>
              <Text style={styles.recordTimeLbl}>{isLeave ? 'LEAVE TO' : 'OUT'}</Text>
              <Text style={[styles.recordTimeVal, { color: D.ink }]}>
                {isLeave ? formatDate(item.endDate) : (stillIn ? 'Still in' : formatTime(item.checkOutTime))}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.recordTimeItem}>
              <Text style={styles.recordTimeLbl}>{isLeave ? 'TYPE' : 'DURATION'}</Text>
              <Text style={[styles.recordTimeVal, { color: D.blue }]} numberOfLines={1}>
                {isLeave ? item.leaveType : (duration ?? '—')}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ── Aggregates ───────────────────────────────────────────────────────
  const workingCount  = combinedRecords.filter(r =>
    !r.checkOutTime &&
    r.status !== ATTENDANCE_STATUS.LATE &&
    r.workStatus !== 'on_break' &&
    r.workStatus !== 'break' &&
    r.workStatus !== 'client_visit' &&
    r.workStatus !== 'on_leave' &&
    r.workStatus !== 'offline'
  ).length;
  const wfhCount = combinedRecords.filter(r => !r.checkOutTime && r.isWFH).length;
  const breakCount    = combinedRecords.filter(r => !r.checkOutTime && (r.workStatus === 'on_break' || r.workStatus === 'break')).length;
  const fieldCount    = combinedRecords.filter(r => !r.checkOutTime && r.workStatus === 'client_visit').length;
  
  const presentCount   = workingCount + breakCount + fieldCount;
  const lateCount      = combinedRecords.filter(r => !r.checkOutTime && r.status === ATTENDANCE_STATUS.LATE && r.workStatus !== 'on_leave' && r.workStatus !== 'offline').length;
  const leaveCount     = combinedRecords.filter(r => r.status === 'leave' || r.status === 'Leave' || r.workStatus === 'on_leave').length;
  const totalLeft      = combinedRecords.filter(r => !!r.checkOutTime && r.workStatus !== 'on_leave').length;
  
  const totalCheckedIn = presentCount + lateCount;
  const pendingCount   = Math.max(0, totalEmployees - (totalCheckedIn + totalLeft) - leaveCount);
  const attendanceRate = totalEmployees > 0 ? Math.round(totalCheckedIn / totalEmployees * 100) : 0;

  const absentCount   = pendingCount;
  const spectrum = [
    { key: 'working', count: workingCount, color: D.green,  label: 'Working' },
    { key: 'wfh',     count: wfhCount,     color: D.teal,   label: 'WFH'     },
    { key: 'field',   count: fieldCount,   color: D.violet, label: 'Field'   },
    { key: 'break',   count: breakCount,   color: D.blue,   label: 'Break'   },
    { key: 'late',    count: lateCount,    color: D.orange, label: 'Late'    },
    { key: 'leave',   count: leaveCount,   color: D.gray,   label: 'Leave'   },
    { key: 'absent',  count: absentCount,  color: D.red,    label: 'Absent'  },
  ];

  // Yesterday's total (for "vs yesterday" delta) — second-to-last entry in weeklyTrend.
  const yesterdayTotal = weeklyTrend.length >= 2 ? weeklyTrend[weeklyTrend.length - 2].value : 0;
  const deltaPct = yesterdayTotal > 0
    ? Math.round(((totalCheckedIn - yesterdayTotal) / yesterdayTotal) * 100)
    : null;

  // 7-day pulse — average attendance %
  const avgPct = weeklyTrend.length && totalEmployees > 0
    ? Math.round(
        weeklyTrend.reduce((sum, d) => sum + d.value, 0) /
        (weeklyTrend.length * totalEmployees) * 100,
      )
    : 0;
  const pulseMax = Math.max(1, ...weeklyTrend.map(d => d.value));

  // Beacon hero — concentric SVG geometry. The decorative SVG sits behind the
  // hero content at 0.5 opacity, sized 380×380 (square so circles aren't
  // squashed). It's positioned absolute and clipped by the card's overflow.
  const HERO_SIZE = 380;

  // Today's status — ring math (84×84, r=36, track + fill via dasharray)
  const RING_R = 36;
  const RING_C = 2 * Math.PI * RING_R;
  const ringFill = RING_C * (attendanceRate / 100);

  // Header date in the format "Tuesday · 28 Apr 2026"
  const headerDate = format(new Date(), 'EEEE · dd MMM yyyy');

  const seedTestLoop = async () => {
    try {
      Alert.alert('Seeding...', 'Initializing test data for all 26 employees.');
      
      const adminSnap = await firestore().collection(COLLECTIONS.USERS).where('role', '==', 'admin').limit(1).get();
      if (adminSnap.empty) {
        Alert.alert('Error', 'No admin account found to bind messages to.');
        return;
      }
      const adminUser = adminSnap.docs[0].data();
      const adminId = adminSnap.docs[0].id;

      const snap = await firestore().collection(COLLECTIONS.USERS).get();
      const staff = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(u => u.role !== 'admin');

      if (staff.length === 0) {
        Alert.alert('Error', 'No staff members found to seed.');
        return;
      }

      const dateKey = getTodayKey();
      const todayISO = new Date().toISOString();

      // Clear today's check-ins and leaves first to avoid overlaps
      const todayRecordsSnap = await firestore()
        .collection(COLLECTIONS.ATTENDANCE)
        .doc(dateKey)
        .collection('records')
        .get();
      
      const attBatch = firestore().batch();
      todayRecordsSnap.docs.forEach(doc => attBatch.delete(doc.ref));
      await attBatch.commit();

      const leavesSnap = await firestore()
        .collection('leaveRequests')
        .where('startDate', '==', dateKey)
        .get();
      const leaveBatch = firestore().batch();
      leavesSnap.docs.forEach(doc => leaveBatch.delete(doc.ref));
      await leaveBatch.commit();

      // Clear today's adminAlerts to avoid duplicates
      const alertsSnap = await firestore()
        .collection('adminAlerts')
        .where('date', '==', dateKey)
        .get();
      const alertBatch = firestore().batch();
      alertsSnap.docs.forEach(doc => alertBatch.delete(doc.ref));
      await alertBatch.commit();

      // Fetch office settings
      const officeSettingsDoc = await firestore().collection('config').doc('officeSettings').get();
      const officeSettings = officeSettingsDoc.exists ? officeSettingsDoc.data() : {
        startHour: 9,
        startMinute: 0,
        lateGraceMinutes: 15
      };

      // Distribute staff into states
      for (let i = 0; i < staff.length; i++) {
        const emp = staff[i];
        const stateIndex = i % 7; 
        
        // Ensure WFH access is turned on for WFH group (stateIndex === 3)
        if (stateIndex === 3) {
          await firestore().collection(COLLECTIONS.USERS).doc(emp.id).update({
            allowWFH: true
          });
          emp.allowWFH = true;
        }

        const sched = emp.workSchedule || {};
        const startHour = sched.useCustomSchedule ? (sched.startHour ?? officeSettings.startHour) : officeSettings.startHour;
        const startMinute = sched.useCustomSchedule ? (sched.startMinute ?? officeSettings.startMinute) : officeSettings.startMinute;
        const grace = sched.useCustomSchedule ? (sched.lateGraceMinutes ?? officeSettings.lateGraceMinutes) : officeSettings.lateGraceMinutes;
        
        const now = new Date();
        const checkInTimeMins = now.getHours() * 60 + now.getMinutes();
        const lateThreshold = startHour * 60 + startMinute + grace;
        const status = checkInTimeMins > lateThreshold ? 'late' : 'present';

        if (stateIndex === 0) {
          // 0. Working Normal (Office Check-in)
          await firestore()
            .collection(COLLECTIONS.ATTENDANCE)
            .doc(dateKey)
            .collection('records')
            .add({
              employeeId: emp.id,
              employeeName: emp.name,
              checkInTime: firestore.FieldValue.serverTimestamp(),
              checkOutTime: null,
              beaconDeviceId: 'office_beacon_01',
              rssi: -65,
              status: status,
              workStatus: 'working',
              date: dateKey,
              wfh: false,
              sessions: [{ checkInTime: todayISO, checkOutTime: null }],
              statusHistory: [{ status: 'working', timestamp: todayISO }]
            });
        }
        else if (stateIndex === 1) {
          // 1. Working but on break
          await firestore()
            .collection(COLLECTIONS.ATTENDANCE)
            .doc(dateKey)
            .collection('records')
            .add({
              employeeId: emp.id,
              employeeName: emp.name,
              checkInTime: firestore.FieldValue.serverTimestamp(),
              checkOutTime: null,
              beaconDeviceId: 'office_beacon_01',
              rssi: -65,
              status: status,
              workStatus: 'on_break',
              date: dateKey,
              wfh: false,
              sessions: [{ checkInTime: todayISO, checkOutTime: null }],
              statusHistory: [
                { status: 'working', timestamp: todayISO },
                { status: 'on_break', timestamp: todayISO }
              ]
            });
        }
        else if (stateIndex === 2) {
          // 2. Client Visit
          await firestore()
            .collection(COLLECTIONS.ATTENDANCE)
            .doc(dateKey)
            .collection('records')
            .add({
              employeeId: emp.id,
              employeeName: emp.name,
              checkInTime: firestore.FieldValue.serverTimestamp(),
              checkOutTime: null,
              beaconDeviceId: 'office_beacon_01',
              rssi: -65,
              status: status,
              workStatus: 'client_visit',
              date: dateKey,
              wfh: false,
              sessions: [{ checkInTime: todayISO, checkOutTime: null }],
              statusHistory: [
                { status: 'working', timestamp: todayISO },
                { status: 'client_visit', timestamp: todayISO }
              ]
            });
        }
        else if (stateIndex === 3) {
          // 3. Working From Home (WFH)
          await firestore()
            .collection(COLLECTIONS.ATTENDANCE)
            .doc(dateKey)
            .collection('records')
            .add({
              employeeId: emp.id,
              employeeName: emp.name,
              checkInTime: firestore.FieldValue.serverTimestamp(),
              checkOutTime: null,
              beaconDeviceId: 'wfh_manual',
              rssi: 0,
              status: status,
              workStatus: 'working',
              date: dateKey,
              wfh: true,
              sessions: [{ checkInTime: todayISO, checkOutTime: null }],
              statusHistory: [{ status: 'working', timestamp: todayISO }]
            });
        }
        else if (stateIndex === 4) {
          // 4. Accepted leave approved today
          await firestore().collection('leaveRequests').add({
            employeeId: emp.id,
            employeeName: emp.name,
            startDate: dateKey,
            endDate: dateKey,
            reason: 'Vacation leave approved',
            status: 'approved',
            type: 'casual',
            durationType: 'full_day',
            createdAt: firestore.FieldValue.serverTimestamp()
          });
        }
        else if (stateIndex === 5) {
          // 5. Requested leave pending today
          const lrRef = await firestore().collection('leaveRequests').add({
            employeeId: emp.id,
            employeeName: emp.name,
            startDate: dateKey,
            endDate: dateKey,
            reason: 'Sick leave requested',
            status: 'pending',
            type: 'sick',
            durationType: 'full_day',
            createdAt: firestore.FieldValue.serverTimestamp()
          });

          // Create matching admin alert to show in Notifications/Alerts panel
          await firestore().collection('adminAlerts').add({
            type: 'leave_request',
            employeeId: emp.id,
            employeeName: emp.name,
            date: dateKey,
            message: `${emp.name} requested full day leave on ${dateKey}`,
            leaveRequestId: lrRef.id,
            read: false,
            createdAt: firestore.FieldValue.serverTimestamp()
          });
        }


      }

      Alert.alert('Success', 'Seeded all 26 employees into a dynamic test loop!');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    }
  };

  return (
    <Screen>
      <AppHeader
        titleTop="Ambrits"
        titleBottom="Attendance"
        badgeCount={requestBadge}
        onPressBell={() => navigation.navigate('Notifications')}
        onPressProfile={() => navigation.navigate('Profile')}
      />
      <View style={styles.body}>
        <FlatList
        data={filteredRecords}
        keyExtractor={item => item.id ?? Math.random().toString()}
        renderItem={renderRecord}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={D.green} />
        }
        ListHeaderComponent={
          <>
            <TouchableOpacity
              onPress={seedTestLoop}
              style={{
                backgroundColor: COLORS.primary || '#0D9488',
                marginHorizontal: 16,
                marginTop: 12,
                marginBottom: 4,
                paddingVertical: 10,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                elevation: 2,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2,
                shadowRadius: 1.41,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 13 }}>🛠️ SEED DYNAMIC TEST LOOP</Text>
            </TouchableOpacity>
            {/* ─── Section 1: Beacon hero ─────────────────────────── */}
            <View style={styles.heroCard}>
              {/* Decorative concentric circles + radial gradient */}
              <View pointerEvents="none" style={styles.heroSvgWrap}>
                <Svg width={HERO_SIZE} height={HERO_SIZE} viewBox="0 0 380 380">
                  <Defs>
                    <RadialGradient id="heroGrad" cx="50%" cy="50%" r="50%">
                      <Stop offset="0%"   stopColor={D.green} stopOpacity="0.18" />
                      <Stop offset="100%" stopColor={D.green} stopOpacity="0" />
                    </RadialGradient>
                  </Defs>
                  <G>
                    <Circle cx="190" cy="190" r="180" stroke={D.line} strokeWidth="1" fill="url(#heroGrad)" />
                    <Circle cx="190" cy="190" r="130" stroke={D.line} strokeWidth="1" fill="none" />
                    <Circle cx="190" cy="190" r="80"  stroke={D.line} strokeWidth="1" fill="none" />
                  </G>
                </Svg>
              </View>

              <View style={styles.heroRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroLabel}>ATTENDANCE BEACON</Text>
                  <View style={styles.heroNumRow}>
                    <Text style={styles.heroNum}>{totalCheckedIn}</Text>
                    <Text style={styles.heroNumDen}>/{totalEmployees || 0}</Text>
                  </View>
                  <Text style={styles.heroSub}>
                    checked in · <Text style={styles.heroSubPct}>{attendanceRate}% of team active</Text>
                  </Text>
                </View>

                {/* Beacon button + ripples */}
                <View style={{ alignItems: 'center' }}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={beaconLoading}
                    onPress={() => toggleBeacon(!beaconOn)}
                    style={styles.beaconBtnWrap}
                  >
                    <Animated.View style={[styles.beaconRipple, {
                      backgroundColor: beaconOn ? D.green : 'transparent',
                      opacity: ripple1Opacity,
                      transform: [{ scale: ripple1Scale }],
                    }]} />
                    <Animated.View style={[styles.beaconRipple, {
                      backgroundColor: beaconOn ? D.green : 'transparent',
                      opacity: ripple2Opacity,
                      transform: [{ scale: ripple2Scale }],
                    }]} />
                    <View style={[styles.beaconBtn, { backgroundColor: beaconOn ? D.green : D.bgAlt }]}>
                      {beaconLoading
                        ? <ActivityIndicator color={beaconOn ? '#fff' : D.ink} />
                        : <BeaconIcon color={beaconOn ? '#fff' : D.ink2} size={30} />
                      }
                    </View>
                  </TouchableOpacity>
                  {beaconOn && (
                    <View style={styles.bluetoothOnSign}>
                      <Text style={styles.bluetoothOnSignTxt}>● BLUETOOTH ON</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Segmented progress */}
              <View style={styles.segTrack}>
                {totalEmployees > 0 && (
                  <>
                    <View style={{ flex: presentCount, backgroundColor: D.green }} />
                    <View style={{ flex: lateCount,    backgroundColor: D.orange }} />
                    <View style={{ flex: totalLeft,    backgroundColor: D.red }} />
                    <View style={{ flex: leaveCount,   backgroundColor: D.gray }} />
                    <View style={{ flex: pendingCount, backgroundColor: D.bgAlt }} />
                  </>
                )}
              </View>

              <View style={styles.segLegendRow}>
                <View style={styles.segLegendItem}>
                  <View style={[styles.segDot, { backgroundColor: D.green }]} />
                  <Text style={styles.segLegendTxt}>Active {presentCount}</Text>
                </View>
                <View style={styles.segLegendItem}>
                  <View style={[styles.segDot, { backgroundColor: D.orange }]} />
                  <Text style={styles.segLegendTxt}>Late {lateCount}</Text>
                </View>
                <View style={styles.segLegendItem}>
                  <View style={[styles.segDot, { backgroundColor: D.red }]} />
                  <Text style={styles.segLegendTxt}>Left {totalLeft}</Text>
                </View>
                <View style={styles.segLegendItem}>
                  <View style={[styles.segDot, { backgroundColor: D.gray }]} />
                  <Text style={styles.segLegendTxt}>Leave {leaveCount}</Text>
                </View>
                <View style={styles.segLegendItem}>
                  <View style={[styles.segDot, { backgroundColor: D.ink3 }]} />
                  <Text style={styles.segLegendTxt}>Pending {pendingCount}</Text>
                </View>
              </View>
            </View>

            {/* ─── Section 2: Today's status ─────────────────────── */}
            <View style={styles.card}>
              <View style={styles.statusRow}>
                {/* 84x84 ring */}
                <View style={styles.ringWrap}>
                  <Svg width={84} height={84} viewBox="0 0 84 84" style={{ transform: [{ rotate: '-90deg' }] }}>
                    <Circle cx="42" cy="42" r={RING_R} stroke={D.bgAlt} strokeWidth="8" fill="none" />
                    <Circle
                      cx="42" cy="42" r={RING_R}
                      stroke={D.green} strokeWidth="8" fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${ringFill} ${RING_C}`}
                    />
                  </Svg>
                  <View style={styles.ringInner} pointerEvents="none">
                    <Text style={styles.ringPct}>{attendanceRate}%</Text>
                    <Text style={styles.ringSubLbl}>ACTIVE</Text>
                  </View>
                </View>

                <View style={{ flex: 1, marginLeft: 16 }}>
                  <Text style={styles.kicker}>TODAY'S STATUS</Text>
                  <View style={styles.statusNumRow}>
                    <Text style={styles.statusNum}>{totalCheckedIn}</Text>
                    <Text style={styles.statusNumDen}>/{totalEmployees || 0}</Text>
                    {deltaPct !== null && (
                      <Text style={[styles.statusDelta, { color: deltaPct >= 0 ? D.green : D.red }]}>
                        {deltaPct >= 0 ? '↑' : '↓'}{Math.abs(deltaPct)}%
                      </Text>
                    )}
                  </View>
                  <Text style={styles.statusVs}>vs yesterday at this hour</Text>
                </View>
              </View>

              {/* Spectrum bar */}
              <View style={styles.spectrumRow}>
                {spectrum.map((s, i) => (
                  <View
                    key={s.key}
                    style={{
                      flex: Math.max(s.count, 0.001),
                      backgroundColor: s.count > 0 ? s.color : D.bgAlt,
                      marginLeft: i === 0 ? 0 : 2,
                      borderRadius: 2,
                      height: 8,
                    }}
                  />
                ))}
              </View>

              {/* Legend chips */}
              <View style={styles.legendWrap}>
                {spectrum.map(s => (
                  <View key={s.key} style={styles.legendChip}>
                    <View style={[styles.legendSquare, { backgroundColor: s.color }]} />
                    <Text style={styles.legendChipTxt}>{s.label} {s.count}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ─── Section 3: 7-day pulse ────────────────────────── */}
            <View style={styles.card}>
              <View style={styles.pulseHeadRow}>
                <View>
                  <Text style={styles.cardTitle}>7-day pulse</Text>
                  <Text style={styles.cardSub}>Avg. attendance {avgPct}%</Text>
                </View>
                <View style={styles.pulseLegendRow}>
                  <View style={[styles.legendSquare, { backgroundColor: D.green }]} />
                  <Text style={styles.legendChipTxt}>present</Text>
                  <View style={[styles.legendSquare, { backgroundColor: D.orange, marginLeft: 10 }]} />
                  <Text style={styles.legendChipTxt}>late</Text>
                </View>
              </View>

              <View style={styles.pulseBarsRow}>
                {weeklyTrend.map((d, i) => {
                  const ratio   = d.value / pulseMax;
                  const isToday = d.dateKey === todayKey;
                  const lateRatio = d.value > 0 ? d.late / d.value : 0;
                  return (
                    <View key={d.dateKey} style={styles.pulseCol}>
                      <View style={[styles.pulseTrack, isToday && styles.pulseTrackToday]}>
                        <Animated.View
                          style={{
                            position: 'absolute',
                            left: 0, right: 0, bottom: 0,
                            height: barAnims[i].interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0%', `${ratio * 100}%`],
                            }),
                            backgroundColor: D.green,
                            opacity: 0.85,
                            borderTopLeftRadius: 4,
                            borderTopRightRadius: 4,
                          }}
                        >
                          {lateRatio > 0 && (
                            <View
                              style={{
                                position: 'absolute',
                                top: 0, left: 0, right: 0,
                                height: `${Math.min(lateRatio * 100, 100)}%`,
                                backgroundColor: D.orange,
                                borderTopLeftRadius: 4,
                                borderTopRightRadius: 4,
                              }}
                            />
                          )}
                        </Animated.View>
                      </View>
                      <Text style={[styles.pulseLbl, isToday && styles.pulseLblToday]}>{d.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* ─── Section 4: Filters ────────────────────────────── */}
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
              <Text style={styles.sectionSub}>
                {filteredRecords.length} record{filteredRecords.length !== 1 ? 's' : ''}
              </Text>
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
    </Screen>
  );
};

// Tabular numerals for crisp aligned figures throughout the dashboard.
const TAB_NUMS = { fontVariant: ['tabular-nums'] };

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: D.bg },
  body: {
    flex: 1,
    backgroundColor: D.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -18,
    overflow: 'hidden',
  },

  // ── Header ─────────────────────────────────────────────────────────
  header: {
    backgroundColor: D.bg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerProfileBtn: { alignItems: 'center' },
  headerAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: D.blueSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  headerAvatarText: { fontSize: 13, fontWeight: '700', color: D.blue },
  greeting:  { fontSize: 16, fontWeight: '700', color: D.ink },
  dateText:  { fontSize: 12, color: D.ink3, marginTop: 2 },
  bellBtn:   { padding: 6, position: 'relative' },
  bellIcon:  { fontSize: 22 },
  bellBadge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: D.red,
    borderRadius: 10, minWidth: 22, height: 18,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 5,
  },
  bellBadgeTxt: { fontSize: 10, fontWeight: '800', color: '#fff', ...TAB_NUMS },

  listContent: { paddingBottom: 40 },

  // ── Generic card ───────────────────────────────────────────────────
  card: {
    marginHorizontal: 14,
    marginBottom: 12,
    backgroundColor: D.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: D.cardLine,
    padding: 16,
    overflow: 'hidden',
  },
  cardTitle: { fontSize: 13, fontWeight: '700', color: D.ink },
  cardSub:   { fontSize: 11, color: D.ink3, marginTop: 2 },
  kicker:    { fontSize: 9, fontWeight: '700', color: D.ink3, letterSpacing: 0.6, textTransform: 'uppercase' },

  // ── Section 1: Beacon hero ────────────────────────────────────────
  heroCard: {
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 12,
    backgroundColor: D.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: D.cardLine,
    paddingHorizontal: 16,
    paddingVertical: 16,
    overflow: 'hidden',
  },
  heroSvgWrap: {
    position: 'absolute',
    top: -90, right: -120,
    opacity: 0.5,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroLabel: { fontSize: 9, fontWeight: '700', color: D.ink3, letterSpacing: 0.6, textTransform: 'uppercase' },
  heroNumRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 },
  heroNum: { fontSize: 56, fontWeight: '800', color: D.ink, letterSpacing: -2, lineHeight: 60, ...TAB_NUMS },
  heroNumDen: { fontSize: 32, fontWeight: '700', color: D.ink3, letterSpacing: -1, marginLeft: 2, marginBottom: 6, ...TAB_NUMS },
  heroSub: { fontSize: 12, color: D.ink3, marginTop: 4 },
  heroSubPct: { color: D.green, fontWeight: '700' },

  beaconBtnWrap: {
    width: 64, height: 64,
    alignItems: 'center', justifyContent: 'center',
  },
  beaconRipple: {
    position: 'absolute',
    width: 64, height: 64, borderRadius: 32,
  },
  beaconBtn: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center',
  },

  segTrack: {
    flexDirection: 'row',
    height: 6, marginTop: 14,
    backgroundColor: D.bgAlt,
    borderRadius: 3,
    overflow: 'hidden',
  },
  segLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  segLegendItem: { flexDirection: 'row', alignItems: 'center' },
  segDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  segLegendTxt: { fontSize: 11, color: D.ink2, ...TAB_NUMS },

  // ── Section 2: Today's status ─────────────────────────────────────
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  ringWrap: {
    width: 84, height: 84,
    alignItems: 'center', justifyContent: 'center',
  },
  ringInner: {
    position: 'absolute',
    width: 84, height: 84,
    alignItems: 'center', justifyContent: 'center',
  },
  ringPct: { fontSize: 22, fontWeight: '700', color: D.ink, ...TAB_NUMS },
  ringSubLbl: { fontSize: 9, fontWeight: '700', color: D.ink3, letterSpacing: 0.6, marginTop: 1 },

  statusNumRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 4 },
  statusNum:    { fontSize: 26, fontWeight: '800', color: D.ink, letterSpacing: -1, lineHeight: 30, ...TAB_NUMS },
  statusNumDen: { fontSize: 16, fontWeight: '700', color: D.ink3, marginLeft: 2, marginBottom: 2, ...TAB_NUMS },
  statusDelta:  { fontSize: 12, fontWeight: '700', marginLeft: 8, marginBottom: 4, ...TAB_NUMS },
  statusVs:     { fontSize: 11, color: D.ink3, marginTop: 2 },

  spectrumRow: { flexDirection: 'row', height: 8, marginTop: 14 },

  legendWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 4,
  },
  legendSquare: { width: 8, height: 8, borderRadius: 2, marginRight: 5 },
  legendChipTxt: { fontSize: 11, color: D.ink2, ...TAB_NUMS },

  // ── Section 3: 7-day pulse ────────────────────────────────────────
  pulseHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  pulseLegendRow: { flexDirection: 'row', alignItems: 'center' },
  pulseBarsRow: { flexDirection: 'row', alignItems: 'flex-end', height: 110 },
  pulseCol: { flex: 1, marginHorizontal: 4, alignItems: 'center' },
  pulseTrack: {
    width: '100%',
    height: 90,
    backgroundColor: D.greenSoft,
    borderRadius: 6,
    overflow: 'hidden',
  },
  pulseTrackToday: {
    borderWidth: 1.5,
    borderColor: D.green,
  },
  pulseLbl: { fontSize: 10, color: D.ink3, marginTop: 6 },
  pulseLblToday: { color: D.ink, fontWeight: '700' },

  // ── Filters ───────────────────────────────────────────────────────
  filterBar: { marginBottom: 4, flexGrow: 0, flexShrink: 0 },
  filterBarContent: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: D.card,
    borderWidth: 1,
    borderColor: D.line,
    marginRight: 8,
  },
  filterPillActive: {
    backgroundColor: D.blue,
    borderColor: D.blue,
  },
  filterPillTxt: { fontSize: 12, fontWeight: '600', color: D.ink2 },
  filterPillTxtActive: { color: '#fff' },

  // ── List ─────────────────────────────────────────────────────────
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginTop: 8,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: D.ink },
  sectionSub:   { fontSize: 11, color: D.ink3, ...TAB_NUMS },

  recordCard: {
    flexDirection: 'row',
    backgroundColor: D.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: D.cardLine,
    marginHorizontal: 14,
    marginBottom: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  recordLeftBar: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0,
    width: 4,
  },
  recordBody: { flex: 1, paddingVertical: 12, paddingHorizontal: 14, paddingLeft: 16 },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  recordNameRow: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  recordDot:  { width: 6, height: 6, borderRadius: 3, marginRight: 8 },
  recordName: { fontSize: 14, fontWeight: '700', color: D.ink, flexShrink: 1 },
  recordIdInline: {
    marginLeft: 8,
    fontSize: 10,
    color: D.ink3,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
    ...TAB_NUMS,
  },
  recordTagRow: { flexDirection: 'row' },
  tagPill: {
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 999,
    marginLeft: 4,
  },
  tagPillTxt: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },

  recordTimesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
    borderTopColor: D.line,
    borderStyle: 'dashed',
    paddingTop: 8,
  },
  recordTimeItem: { flex: 1, alignItems: 'flex-start', paddingHorizontal: 6 },
  timeDivider:    { width: 1, backgroundColor: D.line, alignSelf: 'stretch', marginHorizontal: 4 },
  recordTimeLbl:  { fontSize: 9, color: D.ink3, letterSpacing: 0.5, marginBottom: 4 },
  recordTimeVal:  { fontSize: 14, fontWeight: '700', ...TAB_NUMS },

  empty: { alignItems: 'center', paddingTop: 40, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 36, marginBottom: 10 },
  emptyText: { fontSize: 14, fontWeight: '700', color: D.ink2, textAlign: 'center' },
  emptyHint: { fontSize: 12, color: D.ink3, marginTop: 6, textAlign: 'center' },
  bluetoothOnSign: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: D.greenSoft,
    borderWidth: 1,
    borderColor: D.green,
  },
  bluetoothOnSignTxt: {
    fontSize: 9,
    fontWeight: '800',
    color: D.green,
    letterSpacing: 0.5,
  },
});

export default AdminDashboard;
