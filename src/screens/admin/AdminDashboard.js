/**
 * AdminDashboardScreen — Mobile Admin Live Operations Dashboard
 * Features:
 *   - Real-time today's attendance feed & live status
 *   - Dynamic Custom Shift Schedule & Weekend / Off-day recognition
 *   - Interactive Segmented Progress Bar & Attendance Rate Ring Card
 *   - Drill-down Popup Breakdown Modals for Active, Late, Left, Leave, Off Day
 *   - Auto-Checkout Alert Banner with 1-Tap CCTV Time Adjustment Modal
 *   - 7-Day Pulse Weekly Attendance Bar Chart
 *   - Fast, lightweight memoized rendering with 0 touch latency
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, FlatList, StyleSheet, Modal,
  TouchableOpacity, Alert, RefreshControl,
  ActivityIndicator, ScrollView, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { subDays, format } from 'date-fns';

import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import LeaveService from '../../services/LeaveService';
import SettingsService from '../../services/SettingsService';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, COLORS } from '../../utils/constants';
import { formatTime, getTodayKey, workStatusLabel, getInitials, formatDateWithDay } from '../../utils/helpers';
import EditAttendanceTimeModal from '../../components/admin/EditAttendanceTimeModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const D = {
  bg: '#F8FAFC', card: '#FFFFFF',
  ink: '#0F172A', ink2: '#334155', ink3: '#64748B',
  line: '#E2E8F0',
  green: '#16A34A', greenSoft: '#ECFDF5',
  orange: '#D97706', orangeSoft: '#FFFBEB',
  blue: '#2563EB', blueSoft: '#EFF6FF',
  violet: '#7C3AED', violetSoft: '#F5F3FF',
  gray: '#94A3B8', graySoft: '#F1F5F9',
  red: '#DC2626', redSoft: '#FEF2F2',
  teal: '#0D9488', tealSoft: '#F0FDFA',
  purple: '#8B5CF6', purpleSoft: '#F3E8FF',
};

const toneFor = (record) => {
  if (record.isOffDay) return { color: D.purple, soft: D.purpleSoft, label: 'OFF / WEEKEND' };
  if (record.workStatus === 'on_leave' || record.status === 'leave') return { color: D.gray, soft: D.graySoft, label: 'LEAVE' };
  if (record.checkOutTime) return { color: D.red, soft: D.redSoft, label: 'LEFT' };
  if (record.workStatus === 'on_break' || record.workStatus === 'break') return { color: D.blue, soft: D.blueSoft, label: 'BREAK' };
  if (record.workStatus === 'client_visit') return { color: D.violet, soft: D.violetSoft, label: 'FIELD' };
  if (record.workStatus === 'overtime') return { color: D.red, soft: D.redSoft, label: 'OT' };
  if (record.isWFH) return { color: D.teal, soft: D.tealSoft, label: 'WFH' };
  if ((record.status || '').toLowerCase() === 'late') return { color: D.orange, soft: D.orangeSoft, label: 'LATE' };
  return { color: D.green, soft: D.greenSoft, label: 'WORKING' };
};

const FILTER_OPTIONS = [
  { key: 'all',          label: 'All' },
  { key: 'working',      label: 'Working' },
  { key: 'wfh',          label: 'WFH' },
  { key: 'on_break',     label: 'On Break' },
  { key: 'client_visit', label: 'Client Visit' },
  { key: 'on_leave',     label: 'On Leave' },
  { key: 'left',         label: 'Left' },
  { key: 'off',          label: 'Off / Weekend' },
];

function toDate(v) {
  if (!v) return null;
  if (typeof v === 'number') return new Date(v);
  if (v?.toDate) return v.toDate();
  if (typeof v === 'string') {
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function fmtMins(mins) {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, profile } = useAuth();

  const [employees, setEmployees]       = useState({});
  const [records, setRecords]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [weeklyTrend, setWeeklyTrend]   = useState(() => {
    return [6, 5, 4, 3, 2, 1, 0].map(i => {
      const d = subDays(new Date(), i);
      return { label: format(d, 'EEE'), value: 0, dateKey: format(d, 'yyyy-MM-dd') };
    });
  });
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);

  // Modals state
  const [breakdownModal, setBreakdownModal] = useState(null);
  const [editingRecordInfo, setEditingRecordInfo] = useState(null);

  // Load employee profiles (one-time fetch on mount instead of permanent onSnapshot)
  const loadEmployees = useCallback(async () => {
    try {
      const snap = await firestore().collection(COLLECTIONS.USERS).get();
      if (snap) {
        const map = {};
        snap.docs.forEach((d) => {
          const data = { id: d.id, ...d.data() };
          map[d.id] = data;
          if (data.employeeId) map[data.employeeId] = data;
          if (data.hikvisionId) map[String(data.hikvisionId)] = data;
        });
        setEmployees(map);
      }
    } catch (err) {
      console.warn('Failed to fetch employees list', err);
    }
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);


  // Today attendance subscription
  const fetchTodayData = useCallback(() => {
    const dateKey = getTodayKey();
    return AttendanceService.subscribeToDate(dateKey, (data) => {
      setRecords(data || []);
      setLoading(false);
      setRefreshing(false);
    });
  }, []);

  useEffect(() => {
    const unsub = fetchTodayData();
    return () => unsub && unsub();
  }, [fetchTodayData]);

  // Unread alerts subscription
  useEffect(() => {
    const unsub = LeaveService.subscribeUnreadAlertsCount((count) => {
      setUnreadAlertsCount(count || 0);
    });
    return () => unsub && unsub();
  }, []);

  const rangeMapRef = useRef({});

  // Weekly Trend: fetch past 6 days once on mount
  useEffect(() => {
    let isMounted = true;
    const fetchPast = async () => {
      try {
        const days = [6, 5, 4, 3, 2, 1].map(i => format(subDays(new Date(), i), 'yyyy-MM-dd'));
        const rangeMap = await AttendanceService.getRecordsForDateRange(days[0], days[days.length - 1]) || {};
        if (isMounted) {
          rangeMapRef.current = rangeMap;
          const todayKey = getTodayKey();
          const trend = [6, 5, 4, 3, 2, 1, 0].map(i => {
            const d = subDays(new Date(), i);
            const dateKey = format(d, 'yyyy-MM-dd');
            const isToday = dateKey === todayKey;
            const recs = isToday ? records : (rangeMap[dateKey] || []);
            const count = recs.filter(r => (r.status || '').toLowerCase() !== 'absent' && (r.checkInTime || r.checkInTimeMs)).length;
            return { label: format(d, 'EEE'), value: count, dateKey };
          });
          setWeeklyTrend(trend);
        }
      } catch (err) {
        console.warn('Failed to fetch weekly trend', err);
      }
    };
    fetchPast();
    return () => { isMounted = false; };
  }, []);

  // Update today's slice of weekly trend in real-time with 0ms delay
  useEffect(() => {
    const todayKey = getTodayKey();
    const trend = [6, 5, 4, 3, 2, 1, 0].map(i => {
      const d = subDays(new Date(), i);
      const dateKey = format(d, 'yyyy-MM-dd');
      const isToday = dateKey === todayKey;
      const recs = isToday ? records : (rangeMapRef.current[dateKey] || []);
      const count = recs.filter(r => (r.status || '').toLowerCase() !== 'absent' && (r.checkInTime || r.checkInTimeMs)).length;
      return { label: format(d, 'EEE'), value: count, dateKey };
    });
    setWeeklyTrend(trend);
  }, [records]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTodayData();
  }, [fetchTodayData]);

  // Non-admin unique employees list
  const allStaff = useMemo(() => {
    const seen = new Set();
    const list = [];
    Object.values(employees).forEach(emp => {
      if (emp && emp.id && !seen.has(emp.id)) {
        seen.add(emp.id);
        if (emp.role !== 'admin' && emp.name !== 'Seed Admin') {
          list.push(emp);
        }
      }
    });
    return list;
  }, [employees]);

  // Scheduled vs Off employees for today
  const { scheduledStaff, offStaff } = useMemo(() => {
    const today = new Date();
    const sched = [];
    const off = [];
    allStaff.forEach(emp => {
      if (SettingsService.isEmployeeWorkingOnDate(emp, today)) {
        sched.push(emp);
      } else {
        off.push(emp);
      }
    });
    return { scheduledStaff: sched, offStaff: off };
  }, [allStaff]);

  // Helper late evaluation against shift start
  const getRecordLateDetails = useCallback((rec) => {
    if (!rec || !rec.checkInTime) return { isLate: false, lateMins: 0, shiftBounds: '09:00 - 18:00' };

    const inD = toDate(rec.checkInTime);
    if (!inD) return { isLate: false, lateMins: 0, shiftBounds: '09:00 - 18:00' };

    const emp = employees[rec.userId] || employees[rec.employeeId] || employees[String(rec.hikvisionId)] || {};
    const effective = SettingsService.getSettingsForUser(emp, inD);

    const startH = effective.startHour ?? 9;
    const startM = effective.startMinute ?? 0;
    const endH = effective.endHour ?? 18;
    const endM = effective.endMinute ?? 0;
    const graceM = effective.lateGraceMinutes ?? 15;

    const shiftStartMins = startH * 60 + startM;
    const checkInMins = inD.getHours() * 60 + inD.getMinutes();
    const diff = checkInMins - shiftStartMins;
    const isLate = (diff > graceM) || (rec.status || '').toLowerCase() === 'late';
    const lateMins = isLate ? Math.max(1, diff) : 0;

    const pad = (n) => String(n).padStart(2, '0');
    const shiftBounds = `${pad(startH)}:${pad(startM)} - ${pad(endH)}:${pad(endM)}`;

    return { isLate, lateMins, shiftBounds };
  }, [employees]);

  // Metrics computation
  const isCheckedOut = (r) => !!r.checkOutTime || !!r.checkOutTimeMs;
  const isLeave = (r) => (r.status || '').toLowerCase() === 'leave' || r.workStatus === 'on_leave';

  const workingRecs = useMemo(() => records.filter(r => !isCheckedOut(r) && !isLeave(r) && r.workStatus !== 'on_break' && r.workStatus !== 'break' && r.workStatus !== 'offline'), [records]);
  const breakRecs   = useMemo(() => records.filter(r => !isCheckedOut(r) && (r.workStatus === 'on_break' || r.workStatus === 'break')), [records]);
  const fieldRecs   = useMemo(() => records.filter(r => !isCheckedOut(r) && r.workStatus === 'client_visit'), [records]);
  const lateRecs    = useMemo(() => records.filter(r => {
    const { isLate } = getRecordLateDetails(r);
    return !isCheckedOut(r) && isLate && !isLeave(r);
  }), [records, getRecordLateDetails]);
  const leftRecs    = useMemo(() => records.filter(r => isCheckedOut(r) && !isLeave(r)), [records]);
  const leaveRecs   = useMemo(() => records.filter(r => isLeave(r)), [records]);

  const presentCount = workingRecs.length + breakRecs.length + fieldRecs.length;
  const lateCount    = lateRecs.length;
  const totalLeft    = leftRecs.length;
  const leaveCount   = leaveRecs.length;
  const totalCheckedIn = presentCount + lateCount;

  const { totalStaffCount, totalScheduledToday, pendingCount, attendanceRate } = useMemo(() => {
    const staffCount = (allStaff && allStaff.length) || (scheduledStaff && scheduledStaff.length) || 6;
    const schedToday = (scheduledStaff && scheduledStaff.length) || staffCount;
    const pending = Math.max(0, schedToday - (totalCheckedIn + totalLeft) - leaveCount);
    const rate = schedToday > 0 ? Math.round((totalCheckedIn / schedToday) * 100) : 100;
    return { totalStaffCount: staffCount, totalScheduledToday: schedToday, pendingCount: pending, attendanceRate: rate };
  }, [allStaff, scheduledStaff, totalCheckedIn, totalLeft, leaveCount]);

  // Auto-checked out records needing CCTV verification
  const autoCheckedOutRecords = useMemo(() => {
    return records.filter(r => r.autoCheckedOut || (r.checkOutTime && r.autoCloseReason === 'midnight_auto_checkout'));
  }, [records]);

  // Open Popup Breakdown Modal
  const openPopupModal = useCallback((type) => {
    let items = [];
    let title = '';

    if (type === 'active') {
      title = '🟢 Currently Active Employees';
      items = [...workingRecs, ...breakRecs, ...fieldRecs].map(r => ({
        empName: r.employeeName || 'Employee',
        employeeId: r.employeeId,
        checkInTime: r.checkInTime,
        checkOutTime: r.checkOutTime,
        status: r.workStatus || 'working',
        lateMins: 0,
      }));
    } else if (type === 'late') {
      title = '⏰ Today Late Arrivals';
      items = records.filter(r => getRecordLateDetails(r).isLate).map(r => {
        const { lateMins, shiftBounds } = getRecordLateDetails(r);
        return {
          empName: r.employeeName || 'Employee',
          employeeId: r.employeeId,
          checkInTime: r.checkInTime,
          checkOutTime: r.checkOutTime,
          status: 'late',
          lateMins,
          shiftBounds,
        };
      });
    } else if (type === 'left') {
      title = '🚪 Left Office Today';
      items = leftRecs.map(r => ({
        empName: r.employeeName || 'Employee',
        employeeId: r.employeeId,
        checkInTime: r.checkInTime,
        checkOutTime: r.checkOutTime,
        status: 'left',
        lateMins: 0,
      }));
    } else if (type === 'leave') {
      title = '🏖️ On Approved Leave';
      items = leaveRecs.map(r => ({
        empName: r.employeeName || 'Employee',
        employeeId: r.employeeId,
        checkInTime: null,
        checkOutTime: null,
        status: 'on_leave',
        lateMins: 0,
      }));
    } else if (type === 'off_day') {
      title = `🏖️ Off-Day / Weekend (${offStaff.length})`;
      items = offStaff.map(emp => ({
        empName: emp.name || 'Employee',
        employeeId: emp.employeeId || emp.id,
        checkInTime: null,
        checkOutTime: null,
        status: 'Weekend / Off',
        lateMins: 0,
        shiftBounds: emp.workSchedule?.useCustomSchedule ? 'Custom Schedule (Sat & Sun Off)' : 'Standard Weekend Off',
      }));
    } else if (type === 'all_today') {
      title = `📊 Today's Workforce Status (${totalCheckedIn}/${totalScheduledToday} Scheduled)`;
      items = records.map(r => {
        const { isLate, lateMins, shiftBounds } = getRecordLateDetails(r);
        return {
          empName: r.employeeName || 'Employee',
          employeeId: r.employeeId,
          checkInTime: r.checkInTime,
          checkOutTime: r.checkOutTime,
          status: isLate ? 'late' : (r.workStatus || 'present'),
          lateMins,
          shiftBounds,
        };
      });
      offStaff.forEach(emp => {
        items.push({
          empName: emp.name || 'Employee',
          employeeId: emp.employeeId || emp.id,
          checkInTime: null,
          checkOutTime: null,
          status: 'Weekend / Off',
          lateMins: 0,
          shiftBounds: emp.workSchedule?.useCustomSchedule ? 'Custom Schedule (Sat & Sun Off)' : 'Standard Weekend Off',
        });
      });
    } else if (type === 'absent') {
      title = '❌ Today Absences (Scheduled but Not Checked In)';
      const checkedInEmpIds = new Set(records.map(r => r.employeeId || r.userId));
      const absentEmployees = scheduledStaff.filter(emp => !checkedInEmpIds.has(emp.id) && !checkedInEmpIds.has(emp.employeeId));
      items = absentEmployees.map(emp => ({
        empName: emp.name || 'Employee',
        employeeId: emp.employeeId || emp.id,
        checkInTime: null,
        checkOutTime: null,
        status: 'absent',
        lateMins: 0,
        shiftBounds: 'Shift scheduled today',
      }));
    }

    setBreakdownModal({ type, title, items });
  }, [workingRecs, breakRecs, fieldRecs, records, leftRecs, leaveRecs, offStaff, scheduledStaff, totalCheckedIn, totalScheduledToday, getRecordLateDetails]);

  // Filtered feed
  const filteredRecords = useMemo(() => {
    if (activeFilter === 'off') {
      const checkedInEmpIds = new Set(records.map(r => r.userId || r.employeeId));
      return offStaff
        .filter(emp => !checkedInEmpIds.has(emp.id) && !checkedInEmpIds.has(emp.employeeId))
        .map(emp => ({
          id: `off_${emp.id}`,
          employeeId: emp.employeeId || emp.id,
          employeeName: emp.name,
          userId: emp.id,
          isOffDay: true,
          workStatus: 'offline',
          checkInTime: null,
          checkOutTime: null,
        }));
    }

    return records.filter((r) => {
      if (activeFilter === 'all')          return true;
      if (activeFilter === 'working')      return !isCheckedOut(r) && (r.workStatus === 'working' || !r.workStatus);
      if (activeFilter === 'wfh')          return !isCheckedOut(r) && r.isWFH;
      if (activeFilter === 'on_break')     return !isCheckedOut(r) && (r.workStatus === 'on_break' || r.workStatus === 'break');
      if (activeFilter === 'client_visit') return !isCheckedOut(r) && r.workStatus === 'client_visit';
      if (activeFilter === 'on_leave')     return r.workStatus === 'on_leave' || (r.status || '').toLowerCase() === 'leave';
      if (activeFilter === 'left')         return isCheckedOut(r);
      return true;
    });
  }, [records, activeFilter, offStaff]);

  const headerDate = format(new Date(), 'EEEE · dd-MM-yyyy');

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTop}>Ambrits</Text>
          <Text style={styles.brandBottom}>Attendance</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.7}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="#004AAD">
              <Path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1l-2-2Z"/>
            </Svg>
            {unreadAlertsCount > 0 && (
              <View style={styles.badgeWrap}>
                <Text style={styles.badgeTxt}>{unreadAlertsCount > 99 ? '99+' : unreadAlertsCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <Text style={styles.dateBadge}>{headerDate}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Auto-Checkout Warning Notice Banner ── */}
        {autoCheckedOutRecords.length > 0 && (
          <TouchableOpacity
            style={styles.autoCheckoutBanner}
            onPress={() => {
              const target = autoCheckedOutRecords[0];
              setEditingRecordInfo({ record: target, dateKey: getTodayKey() });
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.bannerIcon}>⚠️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>
                {autoCheckedOutRecords.length} Employee(s) Auto-Closed at 11:59 PM
              </Text>
              <Text style={styles.bannerSub}>
                Employee forgot to check out. Tap here to verify CCTV and correct departure time.
              </Text>
            </View>
            <Text style={styles.bannerAction}>Correct →</Text>
          </TouchableOpacity>
        )}

        {/* ── Section 1: Hero Biometric Hardware Summary Card ── */}
        <TouchableOpacity
          style={styles.heroCard}
          onPress={() => openPopupModal('all_today')}
          activeOpacity={0.9}
        >
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroLabel}>HIKVISION BIOMETRIC HARDWARE</Text>
              <View style={styles.heroNumRow}>
                <Text style={styles.heroNum}>{presentCount}</Text>
                <Text style={styles.heroDen}>/{totalStaffCount}</Text>
              </View>
              <Text style={styles.heroSub}>
                checked in · <Text style={{ color: '#16A34A', fontWeight: '800' }}>{attendanceRate}% of scheduled team active</Text>
                {offStaff.length > 0 ? ` (${offStaff.length} off/weekend)` : ''}
              </Text>
            </View>
          </View>

          {/* Segmented Progress Track */}
          <View style={styles.segTrack}>
            <View style={{ flex: presentCount || 1, backgroundColor: D.green }} />
            <View style={{ flex: lateCount || 0, backgroundColor: D.orange }} />
            <View style={{ flex: totalLeft || 0, backgroundColor: D.red }} />
            <View style={{ flex: leaveCount || 0, backgroundColor: D.gray }} />
            <View style={{ flex: pendingCount || 0, backgroundColor: '#E2E8F0' }} />
          </View>

          {/* Clickable Legend Pills (Opens Popup Cards!) */}
          <View style={styles.legendRow}>
            <TouchableOpacity onPress={() => openPopupModal('active')} style={styles.legendPill} activeOpacity={0.7}>
              <View style={[styles.legendDot, { backgroundColor: D.green }]} />
              <Text style={styles.legendTxt}>Active {presentCount}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => openPopupModal('late')} style={styles.legendPill} activeOpacity={0.7}>
              <View style={[styles.legendDot, { backgroundColor: D.orange }]} />
              <Text style={styles.legendTxt}>Late {lateCount}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => openPopupModal('left')} style={styles.legendPill} activeOpacity={0.7}>
              <View style={[styles.legendDot, { backgroundColor: D.red }]} />
              <Text style={styles.legendTxt}>Left {totalLeft}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => openPopupModal('leave')} style={styles.legendPill} activeOpacity={0.7}>
              <View style={[styles.legendDot, { backgroundColor: D.gray }]} />
              <Text style={styles.legendTxt}>Leave {leaveCount}</Text>
            </TouchableOpacity>
            {offStaff.length > 0 && (
              <TouchableOpacity onPress={() => openPopupModal('off_day')} style={styles.legendPill} activeOpacity={0.7}>
                <View style={[styles.legendDot, { backgroundColor: D.purple }]} />
                <Text style={styles.legendTxt}>Off {offStaff.length}</Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>

        {/* ── Section 2: Attendance Rate Ring Card ── */}
        <TouchableOpacity
          style={styles.ringCard}
          onPress={() => openPopupModal('all_today')}
          activeOpacity={0.85}
        >
          <View style={styles.ringLeft}>
            <View style={styles.ringCircle}>
              <Text style={styles.ringPct}>{attendanceRate}%</Text>
              <Text style={styles.ringSubLbl}>ACTIVE</Text>
            </View>
          </View>
          <View style={styles.ringRight}>
            <Text style={styles.ringKicker}>TODAY'S STATUS</Text>
            <View style={styles.ringNumRow}>
              <Text style={styles.ringBigNum}>{presentCount}</Text>
              <Text style={styles.ringSmallDen}>/{totalStaffCount} Scheduled</Text>
            </View>
            <Text style={styles.ringDesc}>
              {presentCount} active right now · {lateCount} late · {offStaff.length} off/weekend
            </Text>
          </View>
        </TouchableOpacity>

        {/* ── Section 3: 7-Day Pulse Trend Card ── */}
        <View style={styles.pulseCard}>
          <View style={styles.pulseHeader}>
            <Text style={styles.pulseTitle}>7-Day Pulse</Text>
            <Text style={styles.pulseSub}>Weekly team check-ins</Text>
          </View>
          <View style={styles.pulseBarsRow}>
            {weeklyTrend.map((t) => {
              const pulseMax = Math.max(1, ...weeklyTrend.map(d => d.value));
              const heightPct = Math.min(100, Math.max(10, (t.value / pulseMax) * 100));
              const isToday = t.dateKey === getTodayKey();

              return (
                <View key={t.dateKey} style={styles.pulseCol}>
                  <Text style={styles.pulseValTxt}>{t.value}</Text>
                  <View style={[styles.pulseTrack, isToday && styles.pulseToday]}>
                    <View style={[styles.pulseFill, { height: `${heightPct}%` }]} />
                  </View>
                  <Text style={[styles.pulseLbl, isToday && styles.pulseLblToday]}>{t.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* ── Section 4: Filter Chips ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          {FILTER_OPTIONS.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, activeFilter === f.key && styles.filterChipActive]}
              onPress={() => setActiveFilter(f.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterChipTxt, activeFilter === f.key && styles.filterChipTxtActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Section 5: Employee Attendance Feed ── */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#004AAD" />
            <Text style={styles.loadingTxt}>Loading live attendance...</Text>
          </View>
        ) : filteredRecords.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTxt}>No attendance records for today matching this filter.</Text>
          </View>
        ) : (
          filteredRecords.map((item) => {
            const tone = toneFor(item);
            const stillIn = !isCheckedOut(item) && !item.isOffDay;
            const lateInfo = item.isOffDay ? { isLate: false, lateMins: 0 } : getRecordLateDetails(item);
            const inDate = toDate(item.checkInTime || item.checkInTimeMs);
            const outDate = toDate(item.checkOutTime || item.checkOutTimeMs);

            return (
              <TouchableOpacity
                key={item.id || item.employeeId}
                style={styles.feedCard}
                onPress={() => {
                  const empData = employees[item.userId] || employees[item.employeeId] || { name: item.employeeName, employeeId: item.employeeId };
                  navigation.navigate('EmployeeDetail', {
                    employeeId: item.employeeId || item.userId,
                    employeeName: item.employeeName,
                    employeeData: empData,
                  });
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.feedLeftBar, { backgroundColor: tone.color }]} />
                <View style={styles.feedBody}>
                  <View style={styles.feedTopRow}>
                    <View style={styles.feedNameRow}>
                      <View style={[styles.feedDot, { backgroundColor: tone.color }]} />
                      <Text style={styles.feedName}>{item.employeeName || 'Employee'}</Text>
                      <Text style={styles.feedId}>ID: {item.employeeId || '—'}</Text>
                    </View>
                    <View style={[styles.feedTag, { backgroundColor: tone.soft }]}>
                      <Text style={[styles.feedTagTxt, { color: tone.color }]}>
                        {lateInfo.isLate ? `LATE (+${fmtMins(lateInfo.lateMins)})` : tone.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.feedTimesRow}>
                    <View style={styles.timeCol}>
                      <Text style={styles.timeLbl}>IN</Text>
                      <Text style={[styles.timeVal, { color: D.green }]}>
                        {inDate ? format(inDate, 'hh:mm a') : '--:--'}
                      </Text>
                    </View>
                    <View style={styles.timeDivider} />
                    <View style={styles.timeCol}>
                      <Text style={styles.timeLbl}>OUT</Text>
                      <Text style={[styles.timeVal, { color: D.ink }]}>
                        {item.isOffDay ? 'Off Day' : (stillIn ? 'Still in' : (outDate ? format(outDate, 'hh:mm a') : '--:--'))}
                      </Text>
                    </View>
                    <View style={styles.timeDivider} />
                    <View style={styles.timeCol}>
                      <Text style={styles.timeLbl}>DURATION</Text>
                      <Text style={[styles.timeVal, { color: D.blue }]}>
                        {item.isOffDay ? 'Weekend / Off' : (stillIn ? 'Working' : (inDate && outDate ? fmtMins(Math.floor((outDate - inDate)/60000)) : '--'))}
                      </Text>
                    </View>
                  </View>

                  {/* Auto Checked Out CCTV Quick Action */}
                  {item.autoCheckedOut && (
                    <TouchableOpacity
                      style={styles.adjustBtn}
                      onPress={() => setEditingRecordInfo({ record: item, dateKey: getTodayKey() })}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.adjustBtnTxt}>✏️ Adjust Auto-Closed Time</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* ── Popup Breakdown Modal ── */}
      {breakdownModal && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setBreakdownModal(null)}>
          <View style={styles.modalOverlay}>
            <View style={styles.breakdownCard}>
              <View style={styles.breakdownHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.breakdownTitle}>{breakdownModal.title}</Text>
                  <Text style={styles.breakdownDateSub}>📅 {formatDateWithDay(new Date())}</Text>
                </View>
                <TouchableOpacity onPress={() => setBreakdownModal(null)} style={styles.breakdownCloseBtn} activeOpacity={0.7}>
                  <Text style={styles.breakdownCloseTxt}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 420, padding: 16 }}>
                {breakdownModal.items.length === 0 ? (
                  <Text style={styles.noItemsTxt}>No records in this category today.</Text>
                ) : (
                  breakdownModal.items.map((it, idx) => {
                    const cIn = it.checkInTime ? formatTime(it.checkInTime) : '—';
                    const cOut = it.checkOutTime ? formatTime(it.checkOutTime) : (it.status === 'Weekend / Off' ? 'Off Day' : 'Still Active');

                    return (
                      <View key={idx} style={styles.breakdownItem}>
                        <View style={styles.bItemTop}>
                          <Text style={styles.bItemName}>{it.empName} (ID: {it.employeeId})</Text>
                          <View style={[
                            styles.bItemBadge,
                            it.status === 'Weekend / Off' && { backgroundColor: D.purpleSoft },
                            it.status === 'absent' && { backgroundColor: D.redSoft }
                          ]}>
                            <Text style={[
                              styles.bItemBadgeTxt,
                              it.status === 'Weekend / Off' && { color: D.purple },
                              it.status === 'absent' && { color: D.red }
                            ]}>
                              {it.status === 'Weekend / Off' ? '🏖️ WEEKEND / OFF' : (it.lateMins > 0 ? `${fmtMins(it.lateMins)} late` : (it.status || 'Active').toUpperCase())}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.bItemTimes}>
                          {it.status !== 'Weekend / Off' && (
                            <>
                              <Text style={styles.bTimeTxt}>In: <Text style={{ color: D.green, fontWeight: '800' }}>{cIn}</Text></Text>
                              <Text style={styles.bTimeTxt}>Out: <Text style={{ color: D.ink, fontWeight: '800' }}>{cOut}</Text></Text>
                            </>
                          )}
                          {it.shiftBounds && <Text style={styles.bTimeTxt}>{it.status === 'Weekend / Off' ? 'Schedule: ' : 'Shift: '}{it.shiftBounds}</Text>}
                        </View>
                        <Text style={styles.bItemDateTxt}>📅 Date: {formatDateWithDay(it.date || new Date())}</Text>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* ── Edit Attendance Time Modal ── */}
      {editingRecordInfo && (
        <EditAttendanceTimeModal
          record={editingRecordInfo.record}
          dateKey={editingRecordInfo.dateKey}
          onClose={() => setEditingRecordInfo(null)}
          onSuccess={() => fetchTodayData()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  brandTop: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  brandBottom: {
    fontSize: 18,
    fontWeight: '800',
    color: '#004AAD',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  badgeWrap: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingHorizontal: 4,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeTxt: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '800',
  },
  dateBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  autoCheckoutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  bannerIcon: {
    fontSize: 22,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  bannerSub: {
    fontSize: 11,
    color: '#B45309',
    marginTop: 2,
  },
  bannerAction: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B45309',
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
  },
  heroNumRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  heroNum: {
    fontSize: 32,
    fontWeight: '800',
    color: '#004AAD',
  },
  heroDen: {
    fontSize: 18,
    fontWeight: '700',
    color: '#94A3B8',
    marginLeft: 2,
  },
  heroSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  segTrack: {
    height: 10,
    borderRadius: 5,
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    marginBottom: 12,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 6,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  ringCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  ringLeft: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EFF6FF',
    borderWidth: 3,
    borderColor: '#004AAD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringPct: {
    fontSize: 16,
    fontWeight: '900',
    color: '#004AAD',
  },
  ringSubLbl: {
    fontSize: 7,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  ringRight: {
    flex: 1,
  },
  ringKicker: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
  },
  ringNumRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  ringBigNum: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  ringSmallDen: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginLeft: 4,
  },
  ringDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  pulseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  pulseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pulseTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  pulseSub: {
    fontSize: 11,
    color: '#64748B',
  },
  pulseBarsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 90,
  },
  pulseCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  pulseValTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 4,
  },
  pulseTrack: {
    width: 14,
    height: 50,
    backgroundColor: '#F1F5F9',
    borderRadius: 7,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  pulseToday: {
    backgroundColor: '#E0E7FF',
  },
  pulseFill: {
    width: '100%',
    backgroundColor: '#004AAD',
    borderRadius: 7,
  },
  pulseLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    marginTop: 6,
  },
  pulseLblToday: {
    color: '#004AAD',
    fontWeight: '900',
  },
  filterScroll: {
    marginBottom: 14,
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#004AAD',
    borderColor: '#004AAD',
  },
  filterChipTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  filterChipTxtActive: {
    color: '#FFFFFF',
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingTxt: {
    fontSize: 13,
    color: '#64748B',
  },
  emptyWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  emptyTxt: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  feedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  feedLeftBar: {
    width: 5,
  },
  feedBody: {
    flex: 1,
    padding: 12,
  },
  feedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  feedNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  feedName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  feedId: {
    fontSize: 11,
    color: '#94A3B8',
  },
  feedTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  feedTagTxt: {
    fontSize: 10,
    fontWeight: '800',
  },
  feedTimesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  timeCol: {
    flex: 1,
    alignItems: 'center',
  },
  timeLbl: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    marginBottom: 2,
  },
  timeVal: {
    fontSize: 12,
    fontWeight: '800',
  },
  timeDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#E2E8F0',
  },
  adjustBtn: {
    marginTop: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  adjustBtnTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  breakdownCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  breakdownDateSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#004AAD',
    marginTop: 3,
  },
  breakdownCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  breakdownCloseTxt: {
    fontSize: 14,
    fontWeight: '800',
    color: '#475569',
  },
  noItemsTxt: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 20,
  },
  breakdownItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  bItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  bItemName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  bItemBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  bItemBadgeTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0369A1',
  },
  bItemTimes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  bTimeTxt: {
    fontSize: 11,
    color: '#64748B',
  },
  bItemDateTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginTop: 6,
  },
});
