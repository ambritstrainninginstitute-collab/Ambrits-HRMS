/**
 * EmployeeDashboard
 *
 * - Shows today's check-in/check-out status with live duration counter
 * - Work status system: working, on_break, on_leave, offline
 * - Manual check-out button
 * - Overtime auto-detection: fires when office hours end AND min hours are met
 * - Shift-end warning + 1-hour deadline for employees who don't check out
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, Alert, ScrollView,
  TouchableOpacity, ActivityIndicator, Platform, AppState,
  Modal, TextInput, KeyboardAvoidingView, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import uuid from 'react-native-uuid';
import { firestore } from '../../config/firebase';
import { COLLECTIONS } from '../../utils/constants';

import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import LeaveService from '../../services/LeaveService';
import NotificationService from '../../services/NotificationService';
import SettingsService from '../../services/SettingsService';
import { COLORS, WORK_STATUS, OFFICE_HOURS } from '../../utils/constants';
import { formatTime, formatLateDuration, getTodayKey, formatDate, formatDateLong, workStatusColor, workStatusLabel } from '../../utils/helpers';
import Screen from '../../ui/components/Screen';
import AppHeader from '../../ui/components/AppHeader';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const EmployeeDashboard = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { profile, logout } = useAuth();

  const getOrCreateLocalDeviceId = async () => {
    let localId = await AsyncStorage.getItem('app_device_id');
    if (!localId) {
      localId = uuid.v4();
      await AsyncStorage.setItem('app_device_id', localId);
    }
    return localId;
  };

  useEffect(() => {
    const initDeviceAccess = async () => {
      if (profile && !profile.authorizedDeviceId) {
        try {
          const localId = await getOrCreateLocalDeviceId();
          await firestore().collection(COLLECTIONS.USERS).doc(profile.id).update({
            authorizedDeviceId: localId
          });
        } catch (err) {
          console.warn('[Dashboard] Error initializing device access:', err);
        }
      }
    };
    initDeviceAccess();
  }, [profile]);

  const [todayRecord, setTodayRecord]     = useState(null);
  const [initLoading, setInitLoading]     = useState(true);
  const [liveDuration, setLiveDuration] = useState(null);
  const [currentStatus, setCurrentStatus] = useState(null);
  const [breakCategory, setBreakCategory] = useState('🍱 Lunch');

  const [showLeaveModal,   setShowLeaveModal]   = useState(false);
  const [leaveReason,      setLeaveReason]      = useState('');
  const [leaveSubmitting,  setLeaveSubmitting]  = useState(false);
  const [todayLeaveRequest,setTodayLeaveRequest]= useState(null);
  const [leaveDurationType, setLeaveDurationType] = useState('full_day');
  const [halfDayPeriod,    setHalfDayPeriod]    = useState('AM');
  const [leaveStartDate,   setLeaveStartDate]   = useState(getTodayKey());
  const [leaveEndDate,     setLeaveEndDate]     = useState(getTodayKey());
  const [leaveType,        setLeaveType]        = useState('casual');

  const markingRef                = useRef(false);
  const todayRecordRef            = useRef(null);
  const durationTimer             = useRef(null);
  const profileRef                = useRef(null);       // stable ref to latest profile
  const prevLeaveStatusRef        = useRef(null);
  const leaveFirstLoadRef         = useRef(true);
  const missedRecordsRef          = useRef([]);         // mirror of missedRecords
  const missedCheckReadyRef       = useRef(false);      // true once getMissedCheckouts has resolved
  const lastVerifRef              = useRef(null);       // tracks last seen verifiedAt to avoid duplicate alerts
  const notified5MinRef           = useRef(false);
  const notified1MinRef           = useRef(false);
  const notifiedExceededRef       = useRef(false);

  // ── Missed checkout state ────────────────────────────────────────────
  const [missedRecords,      setMissedRecords]      = useState([]);
  const [missedIdx,          setMissedIdx]          = useState(0);
  const [missedReason,       setMissedReason]       = useState('');
  const [missedHour,         setMissedHour]         = useState(6);
  const [missedMinute,       setMissedMinute]       = useState(0);
  const [missedAmPm,         setMissedAmPm]         = useState('PM');
  const [submittingMissed,   setSubmittingMissed]   = useState(false);

  // Keep profileRef in sync so setTimeout callbacks always have the latest profile
  useEffect(() => { profileRef.current = profile; }, [profile]);

  // Sync currentStatus from profile (real-time via AuthContext snapshot)
  useEffect(() => {
    if (profile?.currentStatus !== undefined) {
      setCurrentStatus(profile.currentStatus ?? null);
    }
  }, [profile?.currentStatus]);

  // Notify employee when admin verifies a missed checkout
  useEffect(() => {
    const v = profile?.lastMissedCheckoutVerification;
    if (!v?.verifiedAt) return;
    // Initialise ref on first load — don't fire for pre-existing verifications
    if (lastVerifRef.current === null) { lastVerifRef.current = v.verifiedAt; return; }
    if (v.verifiedAt === lastVerifRef.current) return;
    lastVerifRef.current = v.verifiedAt;

    const approved = v.action === 'approve';
    Alert.alert(
      approved ? 'Checkout Verified' : 'Checkout Time Corrected',
      approved
        ? `Your claimed checkout time for ${v.date} has been approved.`
        : `Admin has corrected your checkout time for ${v.date}.${v.adminRemark ? `\n\nAdmin: "${v.adminRemark}"` : ''}`,
    );
    NotificationService.notifyMissedCheckoutVerified(v.action, v.date, v.adminRemark);
  }, [profile?.lastMissedCheckoutVerification?.verifiedAt]);

  const [breakMinutesUsed, setBreakMinutesUsed] = useState(0);

  const getAccumulatedBreakMinutes = () => {
    const history = todayRecordRef.current?.statusHistory || [];
    let totalMs = 0;
    let breakStart = null;
    
    history.forEach(h => {
      if (h.status === 'on_break') {
        breakStart = new Date(h.timestamp).getTime();
      } else if (breakStart && h.status !== 'on_break') {
        totalMs += (new Date(h.timestamp).getTime() - breakStart);
        breakStart = null;
      }
    });
    
    if (breakStart && currentStatus === WORK_STATUS.ON_BREAK) {
      totalMs += (Date.now() - breakStart);
    }
    
    return Math.round(totalMs / 60000);
  };

  useEffect(() => {
    if (currentStatus !== WORK_STATUS.ON_BREAK) {
      notified5MinRef.current = false;
      notified1MinRef.current = false;
      notifiedExceededRef.current = false;
      return;
    }

    const { maxBreakTimeMinutes: limit } = SettingsService.getSettingsForUser(profileRef.current);

    const checkAndNotify = (mins) => {
      if (mins >= limit && !notifiedExceededRef.current) {
        notifiedExceededRef.current = true;
        NotificationService.notifyBreakWarning(
          '🚨 Break Limit Exceeded',
          `You have exceeded your limit of ${limit} minutes today. Please return to work.`
        );
      } else if (limit > 1 && mins >= limit - 1 && mins < limit && !notified1MinRef.current) {
        notified1MinRef.current = true;
        NotificationService.notifyBreakWarning(
          '⚠️ 1 Minute Left',
          'Your break concludes in 1 minute. Please prepare to resume your shift.'
        );
      } else if (limit > 5 && mins >= limit - 5 && mins < limit - 1 && !notified5MinRef.current) {
        notified5MinRef.current = true;
        NotificationService.notifyBreakWarning(
          '⏱️ 5 Minutes Left',
          'You have 5 minutes left for your break to finish.'
        );
      }
    };

    const intervalId = setInterval(() => {
      const currentMins = getAccumulatedBreakMinutes();
      setBreakMinutesUsed(currentMins);
      checkAndNotify(currentMins);
    }, 10000);

    const initialMins = getAccumulatedBreakMinutes();
    setBreakMinutesUsed(initialMins);
    checkAndNotify(initialMins);

    return () => clearInterval(intervalId);
  }, [currentStatus]);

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

    // Fast-track initial loading to unblock UI immediately
    const timeout = setTimeout(() => {
      setInitLoading(false);
    }, 300);

    // Check for any previous-day records where employee didn't checkout.
    // Must resolve before auto-checkin is allowed (missedCheckReadyRef gates it).
    AttendanceService.getMissedCheckouts(profile.id).then(records => {
      missedRecordsRef.current = records || [];
      missedCheckReadyRef.current = true;
      if (records && records.length > 0) {
        setMissedRecords(records);
        setMissedIdx(0);
        setMissedReason('');
        setMissedHour(6);
        setMissedMinute(0);
        setMissedAmPm('PM');
      }
    }).catch(() => {
      missedCheckReadyRef.current = true;
    });

    const unsub = AttendanceService.subscribeTodayRecord(profile, (record) => {
      clearTimeout(timeout);
      setTodayRecord(record);
      todayRecordRef.current = record;
      startDurationTick(record);
      setInitLoading(false);
    });

    return () => {
      clearTimeout(timeout);
      unsub();
      if (durationTimer.current) clearInterval(durationTimer.current);
    };
  }, [profile]);

  // ── Shift start check-in reminder ───────────────────────────────────
  useEffect(() => {
    if (!profile || todayRecord || initLoading) return;
    const now = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[now.getDay()];
    const ws = profile.workSchedule;
    let isOff = now.getDay() === 0;
    let startH = 9;
    let startM = 0;
    let grace = ws?.lateGraceMinutes ?? 15;

    if (ws?.useCustomSchedule && ws?.weeklySchedule?.[dayName]) {
      const dSched = ws.weeklySchedule[dayName];
      isOff = !!dSched.isOff;
      startH = dSched.startHour ?? 9;
      startM = dSched.startMinute ?? 0;
    } else if (ws?.startHour !== undefined) {
      startH = ws.startHour;
      startM = ws.startMinute ?? 0;
    }

    if (isOff) return;

    const shiftStartMin = startH * 60 + startM;
    const currentMin = now.getHours() * 60 + now.getMinutes();

    if (currentMin >= shiftStartMin + grace) {
      const timeFmt = `${startH % 12 || 12}:${String(startM).padStart(2, '0')} ${startH >= 12 ? 'PM' : 'AM'}`;
      const firstName = profile.name?.split(' ')[0] ?? 'there';
      NotificationService.notifyCheckInReminder(firstName, timeFmt);
    }

    // Schedule local AlarmManager-backed shift reminder (offline fallback)
    // Fires even if app is killed or device is offline — doesn't rely on Cloud Functions + FCM
    NotificationService.scheduleShiftReminder(startH, startM, 10);
  }, [profile, todayRecord, initLoading]);

  // Cancel local reminders if employee has checked in (no need for reminder)
  useEffect(() => {
    if (todayRecord) {
      NotificationService.cancelShiftReminders();
    }
  }, [todayRecord]);

  // ── Subscribe to today's leave request (real-time) ─────────────────
  // When admin approves/rejects the request, this fires and notifies the employee.
  useEffect(() => {
    if (!profile?.id) return;
    const unsub = LeaveService.subscribeEmployeeDateRequest(
      profile.id,
      getTodayKey(),
      (req) => {
        if (leaveFirstLoadRef.current) {
          // First snapshot — just initialise, don't pop alerts
          prevLeaveStatusRef.current = req?.status ?? null;
          leaveFirstLoadRef.current  = false;
          setTodayLeaveRequest(req);
          return;
        }
        const prev = prevLeaveStatusRef.current;
        prevLeaveStatusRef.current = req?.status ?? null;
        setTodayLeaveRequest(req);

        if (prev === 'pending' && req?.status === 'approved') {
          const msg = req.adminRemark
            ? `Your leave has been approved.\n\nAdmin: "${req.adminRemark}"`
            : 'Your leave request has been approved.';
          Alert.alert('Leave Approved', msg);
          NotificationService.notifyLeaveStatus('approved', req.adminRemark);
        } else if (prev === 'pending' && req?.status === 'rejected') {
          const msg = req.adminRemark
            ? `Your request was not approved.\n\nAdmin: "${req.adminRemark}"`
            : 'Your leave request was not approved.';
          Alert.alert('Leave Not Approved', msg);
          NotificationService.notifyLeaveStatus('rejected', req.adminRemark);
        }
      },
    );
    return () => unsub();
  }, [profile?.id]);

  // ── Overtime auto-detection ─────────────────────────────────────────
  // Fires when office hours end and the employee is still checked in.
  // If the app is opened after end time, triggers after a short delay
  // to allow todayRecord to finish loading.
  useEffect(() => {
    if (!profile?.id) return;

    const triggerOvertimeIfNeeded = async () => {
      const record = todayRecordRef.current;
      if (!record?.checkInTime || record?.checkOutTime) return; // not in or already out
      if (record?.workStatus === WORK_STATUS.OVERTIME) return;  // already marked
      try {
        await AttendanceService.updateWorkStatus(profile.id, WORK_STATUS.OVERTIME);
        NotificationService.notifyOvertime();
      } catch (err) {
        console.warn('[Dashboard] overtime trigger error:', err);
      }
    };

    const now = new Date();
    const { endHour, endMinute } = SettingsService.getSettingsForUser(profile);
    const endTime = new Date();
    endTime.setHours(endHour, endMinute, 0, 0);
    const msUntilEnd = endTime.getTime() - now.getTime();

    // Already past end of day — check after 2 s to let todayRecord load first
    const delay = msUntilEnd > 0 ? msUntilEnd : 2000;
    const timerId = setTimeout(triggerOvertimeIfNeeded, delay);
    return () => clearTimeout(timerId);
  }, [profile?.id]);

  // ── Cleanup on unmount ──────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (durationTimer.current) clearInterval(durationTimer.current);
    };
  }, []);


  const handleWFHCheckIn = async () => {
    const currentRecord = todayRecordRef.current;
    if (markingRef.current) return;
    if (currentRecord) return;
    if (!missedCheckReadyRef.current) return;
    if (missedRecordsRef.current.length > 0) {
      Alert.alert(
        'Missed Checkout',
        'You did not check out on a previous day. Please resolve it before checking in today.',
      );
      return;
    }

    markingRef.current = true;

    // Optimistic instant state update (0ms UI latency)
    const now = new Date();
    const optimisticRec = {
      id: `optimistic_${Date.now()}`,
      employeeId: profileRef.current?.employeeId || profileRef.current?.id,
      userId: profileRef.current?.id,
      employeeName: profileRef.current?.name,
      checkInTime: now.toISOString(),
      date: getTodayKey(),
      status: 'present',
      workStatus: 'working',
      sessions: [{ checkInTime: now.toISOString() }],
    };
    setTodayRecord(optimisticRec);
    todayRecordRef.current = optimisticRec;
    setCurrentStatus(WORK_STATUS.WORKING);
    startDurationTick(optimisticRec);

    try {
      const localId = await getOrCreateLocalDeviceId();
      const result = await AttendanceService.markCheckIn(
        profileRef.current?.id,
        profileRef.current?.name,
        'wfh_manual',
        0,
        profileRef.current,
        true, // isWfh = true
        localId,
      );

      if (!result.alreadyCheckedIn) {
        const timeStr = formatTime(now);
        const firstName = profileRef.current?.name?.split(' ')[0] ?? 'there';
        Alert.alert(
          'WFH Checked In!',
          `Welcome ${firstName}. Manual WFH attendance marked at ${timeStr}.`,
        );
        NotificationService.notifyCheckIn(firstName, timeStr);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      markingRef.current = false;
    }
  };

  // ── Submit leave request ─────────────────────────────────────────────
  const handleSubmitLeave = async () => {
    if (leaveSubmitting) return;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(leaveStartDate) || (leaveDurationType === 'multi_day' && !dateRegex.test(leaveEndDate))) {
      Alert.alert('Invalid Date', 'Please use the format YYYY-MM-DD');
      return;
    }
    if (leaveDurationType === 'multi_day' && leaveEndDate < leaveStartDate) {
      Alert.alert('Invalid Date Range', 'End date must be on or after start date.');
      return;
    }
    setLeaveSubmitting(true);
    try {
      await LeaveService.submitRequest(
        profile.id,
        profile.name,
        leaveDurationType,
        leaveDurationType === 'half_day' ? halfDayPeriod : null,
        leaveStartDate,
        leaveEndDate,
        leaveType,
        leaveReason.trim(),
      );
      setShowLeaveModal(false);
      setLeaveReason('');
      setLeaveDurationType('full_day');
      setHalfDayPeriod('AM');
      setLeaveStartDate(getTodayKey());
      setLeaveEndDate(getTodayKey());
      setLeaveType('casual');
      Alert.alert(
        'Request Submitted',
        'Your leave request has been sent to the admin. You will be notified once it is reviewed.',
      );
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      setLeaveSubmitting(false);
    }
  };

  // ── Status chip handlers ─────────────────────────────────────────────
  const handleStatusChange = async (newStatus) => {
    if (newStatus === WORK_STATUS.WORKING      && (!todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.ON_BREAK     && (!todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.CLIENT_VISIT && (!todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.ON_LEAVE     && todayRecord) return;

    setCurrentStatus(newStatus);
    try {
      await AttendanceService.updateWorkStatus(profile.id, newStatus);
    } catch (err) {
      console.error('[Dashboard] handleStatusChange error:', err);
    }
  };

  // ── Calculate late coverage info ──────────────────────────────────────
  const coverageInfo = useMemo(() => {
    return SettingsService.calculateCoveredEndTime(
      todayRecord?.checkInTime,
      profile,
      new Date()
    );
  }, [todayRecord?.checkInTime, profile]);

  // ── Manual checkout (Only permitted if WFH is granted by Admin) ──────────
  const handleManualCheckout = async () => {
    if (profile?.allowWFH !== true && profile?.workFromHome !== true) {
      Alert.alert('Permission Denied', 'Manual check-out is restricted to employees with Work From Home permission. Please scan via office biometric device.');
      return;
    }

    const performCheckout = async () => {
      // Optimistic instant state update (0ms UI latency)
      const now = new Date();
      if (todayRecordRef.current) {
        const optimisticClosed = {
          ...todayRecordRef.current,
          checkOutTime: now.toISOString(),
          workStatus: 'offline',
        };
        setTodayRecord(optimisticClosed);
        todayRecordRef.current = optimisticClosed;
        setCurrentStatus(WORK_STATUS.OFFLINE);
      }

      try {
        await AttendanceService.markCheckOut(profile.id, profile);
        const coTimeStr = formatTime(now);
        const firstName = profile?.name?.split(' ')[0] ?? 'there';
        Alert.alert('Checked Out', `Goodbye ${firstName}! Your checkout has been recorded at ${coTimeStr}.`);
        NotificationService.notifyCheckOut(firstName, coTimeStr);
        NotificationService.notifyDailySummary(firstName, liveDuration?.netWork, liveDuration?.breakTime);
      } catch (err) {
        console.error(err);
        Alert.alert('Error', getSafeErrorMessage(err));
      }
    };

    if (coverageInfo.requiresCoverage) {
      const now = new Date();
      const currentMins = now.getHours() * 60 + now.getMinutes();
      const reqEndMins = coverageInfo.requiredEndHour * 60 + coverageInfo.requiredEndMinute;

      if (currentMins < reqEndMins) {
        const remainingMins = reqEndMins - currentMins;
        const hours = Math.floor(remainingMins / 60);
        const mins = remainingMins % 60;
        const remainStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

        Alert.alert(
          'Late Time Coverage Alert',
          `You checked in ${coverageInfo.lateMinutes} minutes late today.\n\nYour required shift end time is ${coverageInfo.requiredEndFormatted} to complete your required daily hours (${remainStr} remaining).\n\nDo you still want to check out early?`,
          [
            { text: 'Stay & Work', style: 'cancel' },
            {
              text: 'Check Out Early',
              style: 'destructive',
              onPress: performCheckout,
            },
          ]
        );
        return;
      }
    }

    Alert.alert('Check Out', 'Are you sure you want to check out?', [
      { text: 'Cancel' },
      {
        text: 'Check Out',
        style: 'destructive',
        onPress: performCheckout,
      },
    ]);
  };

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
  const inOffice = !!(todayRecord && !checkedOut);

  // On Leave chip state depends on today's leave request
  const leaveChip = (() => {
    const s = todayLeaveRequest?.status;
    if (s === 'pending')  return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Pending', emoji: '', enabled: true, disabledHint: '' };
    if (s === 'approved') return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Approved', emoji: '', enabled: true, disabledHint: '' };
    if (s === 'rejected') return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Rejected', emoji: '', enabled: true, disabledHint: '' };
    return               { key: WORK_STATUS.ON_LEAVE, label: 'Request Leave',  emoji: '', enabled: true, disabledHint: '' };
  })();

  // Build a human-readable hint that explains WHY a chip is disabled and HOW to fix it
  const officeChipHint = (() => {
    if (checkedOut)            return 'Your work day is complete for today';
    if (!todayRecord)          return 'You must be checked in to change status';
    return 'Status unavailable';
  })();

  const statusChips = [
    {
      key: WORK_STATUS.WORKING,
      label: 'Working',
      emoji: '',
      enabled: inOffice,
      disabledHint: officeChipHint,
    },
    {
      key: WORK_STATUS.ON_BREAK,
      label: 'On Break',
      emoji: '',
      enabled: inOffice,
      disabledHint: officeChipHint,
    },
    {
      key: WORK_STATUS.CLIENT_VISIT,
      label: 'Client Visit',
      emoji: '',
      enabled: inOffice,
      disabledHint: officeChipHint,
    },
    leaveChip,
  ];

  const activeStatusColor = workStatusColor(currentStatus);

  // ── Missed checkout helpers ──────────────────────────────────────────
  const currentMissed = missedRecords[missedIdx] ?? null;

  const handleMissedSubmit = async () => {
    if (!currentMissed || !missedReason.trim()) return;
    setSubmittingMissed(true);
    try {
      // Build ISO from employee-entered time
      const h24 = missedAmPm === 'PM'
        ? (missedHour === 12 ? 12 : missedHour + 12)
        : (missedHour === 12 ? 0  : missedHour);
      const base = new Date(currentMissed.date + 'T00:00:00');
      base.setHours(h24, missedMinute, 0, 0);
      const claimedISO = base.toISOString();

      await AttendanceService.submitMissedCheckoutReason(
        profile.id,
        currentMissed.dateKey,
        currentMissed.id,
        missedReason.trim(),
        claimedISO,
      );

      // Advance to next missed record, or close modal when all done
      const next = missedIdx + 1;
      if (next < missedRecords.length) {
        setMissedIdx(next);
        setMissedReason('');
        setMissedHour(6);
        setMissedMinute(0);
        setMissedAmPm('PM');
      } else {
        missedRecordsRef.current = [];
        setMissedRecords([]);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      setSubmittingMissed(false);
    }
  };

  // ── Loading ──────────────────────────────────────────────────────────
  if (initLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <Screen>
      <AppHeader
        titleTop="Ambrits"
        titleBottom="Attendance"
        onPressBell={() => navigation.navigate('Notifications')}
        onPressProfile={() => navigation.navigate('Profile')}
      />
      <View style={styles.body} pointerEvents="box-none">

      {/* ── Missed Checkout Modal (blocking) ─────────────────────────── */}
      <Modal
        visible={!!currentMissed}
        transparent={false}
        animationType="slide"
        onRequestClose={() => {}} // non-dismissable
      >
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: COLORS.background ?? '#F9FAFB' }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={mcStyles.scroll} keyboardShouldPersistTaps="handled">
            <View style={mcStyles.iconWrap}>
              <Text style={mcStyles.icon}>⚠️</Text>
            </View>
            <Text style={mcStyles.title}>Missed Checkout</Text>
            <Text style={mcStyles.subtitle}>
              You did not check out on{' '}
              <Text style={mcStyles.dateHighlight}>
                {currentMissed ? formatDateLong(currentMissed.date) : ''}
              </Text>
              .{'\n'}Please provide your reason and the time you actually left.
            </Text>

            {missedRecords.length > 1 && (
              <Text style={mcStyles.counter}>
                {missedIdx + 1} of {missedRecords.length} missed checkouts
              </Text>
            )}

            {/* Reason input */}
            <Text style={mcStyles.label}>Reason</Text>
            <TextInput
              style={mcStyles.textInput}
              placeholder="e.g. Forgot to check out before leaving"
              placeholderTextColor="#9CA3AF"
              value={missedReason}
              onChangeText={setMissedReason}
              multiline
              numberOfLines={3}
              maxLength={300}
            />

            {/* Time picker */}
            <Text style={mcStyles.label}>Time you actually left</Text>
            <View style={mcStyles.timeRow}>
              {/* Hour */}
              <View style={mcStyles.spinBox}>
                <TouchableOpacity onPress={() => setMissedHour(h => h === 12 ? 1 : h + 1)} style={mcStyles.spinBtn}>
                  <Text style={mcStyles.spinArrow}>▲</Text>
                </TouchableOpacity>
                <Text style={mcStyles.spinVal}>{String(missedHour).padStart(2, '0')}</Text>
                <TouchableOpacity onPress={() => setMissedHour(h => h === 1 ? 12 : h - 1)} style={mcStyles.spinBtn}>
                  <Text style={mcStyles.spinArrow}>▼</Text>
                </TouchableOpacity>
              </View>
              <Text style={mcStyles.timeSep}>:</Text>
              {/* Minute */}
              <View style={mcStyles.spinBox}>
                <TouchableOpacity onPress={() => setMissedMinute(m => (m + 5) % 60)} style={mcStyles.spinBtn}>
                  <Text style={mcStyles.spinArrow}>▲</Text>
                </TouchableOpacity>
                <Text style={mcStyles.spinVal}>{String(missedMinute).padStart(2, '0')}</Text>
                <TouchableOpacity onPress={() => setMissedMinute(m => (m - 5 + 60) % 60)} style={mcStyles.spinBtn}>
                  <Text style={mcStyles.spinArrow}>▼</Text>
                </TouchableOpacity>
              </View>
              {/* AM/PM */}
              <TouchableOpacity
                style={mcStyles.ampmBtn}
                onPress={() => setMissedAmPm(v => v === 'AM' ? 'PM' : 'AM')}
              >
                <Text style={mcStyles.ampmTxt}>{missedAmPm}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[mcStyles.submitBtn, (!missedReason.trim() || submittingMissed) && mcStyles.submitBtnDisabled]}
              onPress={handleMissedSubmit}
              disabled={!missedReason.trim() || submittingMissed}
              activeOpacity={0.85}
            >
              {submittingMissed
                ? <ActivityIndicator color="#fff" />
                : <Text style={mcStyles.submitTxt}>Submit &amp; Continue</Text>
              }
            </TouchableOpacity>

            <Text style={mcStyles.note}>
              Your claimed time will be reviewed and verified by your admin before it is recorded officially.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')} activeOpacity={0.8} style={styles.headerProfileBtn}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {(profile?.name ?? '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.greeting}>Hello, {profile?.name?.split(' ')[0] ?? 'there'}</Text>
          <Text style={styles.dateText}>{formatDateLong(getTodayKey())}</Text>
        </View>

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
              {coverageInfo.requiresCoverage && !checkedOut && (
                <View style={[styles.detailRow, { backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginVertical: 2 }]}>
                  <Text style={[styles.detailLabel, { color: '#D97706', fontWeight: '700' }]}>⏳ Required End</Text>
                  <Text style={[styles.detailValue, { color: '#B45309', fontWeight: '800' }]}>
                    {coverageInfo.requiredEndFormatted} ({coverageInfo.lateMinutes}m late coverage)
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
              Check in to see your status.
            </Text>
          )}
        </View>

        {/* Break Warning Indicator */}
        {currentStatus === WORK_STATUS.ON_BREAK && (
          <View style={[
            styles.statusCard, 
            { 
              borderColor: breakMinutesUsed > (profile?.workSchedule?.maxBreakTimeMinutes ?? 60) ? COLORS.error : COLORS.warning,
              backgroundColor: breakMinutesUsed > (profile?.workSchedule?.maxBreakTimeMinutes ?? 60) ? COLORS.errorLight : COLORS.warningLight,
              marginTop: 16,
              padding: 16
            }
          ]}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: breakMinutesUsed > (profile?.workSchedule?.maxBreakTimeMinutes ?? 60) ? COLORS.error : COLORS.text, textAlign: 'center' }}>
              ⚠️ Break Time Warning
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 }}>
              You have been on break for <Text style={{ fontWeight: '700' }}>{breakMinutesUsed}</Text> minutes today.
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.textMuted, textAlign: 'center', marginTop: 2 }}>
              Max allowed break: {profile?.workSchedule?.maxBreakTimeMinutes ?? 60} minutes.
            </Text>

            {/* Break Category Pills */}
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12 }}>
              {['Lunch', 'Tea', 'Personal'].map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={{
                    backgroundColor: breakCategory === cat ? COLORS.warning : '#FFF',
                    borderWidth: 1, borderColor: COLORS.warning,
                    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
                  }}
                  onPress={() => setBreakCategory(cat)}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: breakCategory === cat ? '#FFF' : COLORS.warning }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Leave Request Banner */}
        {todayLeaveRequest && (
          <View style={[
            styles.leaveBanner,
            {
              borderColor: todayLeaveRequest.status === 'approved' ? COLORS.success
                : todayLeaveRequest.status === 'rejected' ? COLORS.error
                : COLORS.warning,
            },
          ]}>
            <Text style={[
              styles.leaveBannerTitle,
              {
                color: todayLeaveRequest.status === 'approved' ? COLORS.success
                  : todayLeaveRequest.status === 'rejected' ? COLORS.error
                  : COLORS.warning,
              },
            ]}>
              {todayLeaveRequest.status === 'approved' ? 'Leave Approved'
                : todayLeaveRequest.status === 'rejected' ? 'Leave Not Approved'
                : 'Leave Request Pending'}
            </Text>
            <Text style={styles.leaveBannerReason}>{todayLeaveRequest.reason}</Text>
            {todayLeaveRequest.adminRemark ? (
              <Text style={styles.leaveBannerRemark}>
                Admin: "{todayLeaveRequest.adminRemark}"
              </Text>
            ) : todayLeaveRequest.status === 'pending' ? (
              <Text style={styles.leaveBannerHint}>Waiting for admin review…</Text>
            ) : null}
          </View>
        )}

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
                      // For leave chip: show current request details on tap when disabled
                      if (chip.key === WORK_STATUS.ON_LEAVE && todayLeaveRequest) {
                        Alert.alert(
                          'Leave Request',
                          `Status: ${todayLeaveRequest.status.toUpperCase()}` +
                          (todayLeaveRequest.adminRemark
                            ? `\n\nAdmin: "${todayLeaveRequest.adminRemark}"`
                            : ''),
                        );
                        return;
                      }
                      Alert.alert('Unavailable', chip.disabledHint);
                      return;
                    }
                    // On Leave: show submission modal instead of direct status change
                    if (chip.key === WORK_STATUS.ON_LEAVE) {
                      setShowLeaveModal(true);
                      return;
                    }
                    handleStatusChange(chip.key);
                  }}
                  activeOpacity={chip.enabled ? 0.8 : 0.4}
                >
                  {chip.emoji ? <Text style={styles.chipEmoji}>{chip.emoji}</Text> : null}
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





        {/* WFH Check-In button — only for WFH enabled staff */}
        {(profile?.allowWFH === true || profile?.workFromHome === true) && !checkedIn && (
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: COLORS.success || '#7ED957', marginTop: 12 }]}
            onPress={handleWFHCheckIn}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnTxt}>WFH Check In</Text>
          </TouchableOpacity>
        )}

        {/* Manual Check-Out button — ONLY shown for WFH-enabled staff when checked in */}
        {(profile?.allowWFH === true || profile?.workFromHome === true) && checkedIn && !checkedOut && (
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={handleManualCheckout}
            activeOpacity={0.8}
          >
            <Text style={styles.checkoutBtnTxt}>Check Out</Text>
          </TouchableOpacity>
        )}

      </ScrollView>

      {/* ── Leave Request Modal ──────────────────────────────────────── */}
      <Modal visible={showLeaveModal} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Request Leave</Text>
            
            {/* Step 1: Duration Type */}
            <Text style={[styles.modalLabel, { marginTop: 16 }]}>DURATION</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {[{ key: 'full_day', label: 'Full Day' }, { key: 'half_day', label: 'Half Day' }, { key: 'multi_day', label: 'Multi Day' }].map(t => (
                <TouchableOpacity
                  key={t.key}
                  style={{
                    flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center',
                    borderColor: leaveDurationType === t.key ? COLORS.primary : COLORS.border,
                    backgroundColor: leaveDurationType === t.key ? COLORS.primary + '15' : COLORS.background,
                  }}
                  onPress={() => setLeaveDurationType(t.key)}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: leaveDurationType === t.key ? COLORS.primary : COLORS.textSecondary }}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Half Day AM/PM toggle */}
            {leaveDurationType === 'half_day' && (
              <>
                <Text style={styles.modalLabel}>HALF DAY PERIOD</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                  {['AM', 'PM'].map(p => (
                    <TouchableOpacity
                      key={p}
                      style={{
                        flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center',
                        borderColor: halfDayPeriod === p ? COLORS.primary : COLORS.border,
                        backgroundColor: halfDayPeriod === p ? COLORS.primary + '15' : COLORS.background,
                      }}
                      onPress={() => setHalfDayPeriod(p)}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '600', color: halfDayPeriod === p ? COLORS.primary : COLORS.textSecondary }}>{p === 'AM' ? 'Morning (AM)' : 'Afternoon (PM)'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Step 2: Leave Type */}
            <Text style={styles.modalLabel}>LEAVE TYPE</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {[{ key: 'casual', label: 'Casual Leave' }, { key: 'sick', label: 'Sick Leave' }, { key: 'earned', label: 'Earned Leave' }].map(c => (
                <TouchableOpacity
                  key={c.key}
                  style={{
                    flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center',
                    borderColor: leaveType === c.key ? COLORS.primary : COLORS.border,
                    backgroundColor: leaveType === c.key ? COLORS.primary + '15' : COLORS.background,
                  }}
                  onPress={() => setLeaveType(c.key)}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: leaveType === c.key ? COLORS.primary : COLORS.textSecondary }}>{c.label.split(' ')[0]}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Date pickers */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>{leaveDurationType === 'multi_day' ? 'START DATE' : 'DATE'}</Text>
                <TextInput
                  style={[styles.modalInput, { minHeight: 48, paddingVertical: 12 }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={COLORS.textMuted}
                  value={leaveStartDate}
                  onChangeText={setLeaveStartDate}
                />
              </View>
              {leaveDurationType === 'multi_day' && (
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalLabel}>END DATE</Text>
                  <TextInput
                    style={[styles.modalInput, { minHeight: 48, paddingVertical: 12 }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.textMuted}
                    value={leaveEndDate}
                    onChangeText={setLeaveEndDate}
                  />
                </View>
              )}
            </View>

            {/* Step 3: Reason */}
            <Text style={styles.modalLabel}>REASON (OPTIONAL)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Please provide a reason for your leave request…"
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={300}
              value={leaveReason}
              onChangeText={setLeaveReason}
              textAlignVertical="top"
            />
            <Text style={styles.modalCharCount}>{leaveReason.length}/300</Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => { setShowLeaveModal(false); setLeaveReason(''); }}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalSubmitBtn,
                  leaveSubmitting && { opacity: 0.5 },
                ]}
                onPress={handleSubmitLeave}
                disabled={leaveSubmitting}
                activeOpacity={0.8}
              >
                {leaveSubmitting
                  ? <ActivityIndicator color={COLORS.white} size="small" />
                  : <Text style={styles.modalSubmitTxt}>Submit Request</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      </View>
    </Screen>
  );
};

const mcStyles = StyleSheet.create({
  scroll:          { flexGrow: 1, padding: 24, paddingTop: 60 },
  iconWrap:        { alignItems: 'center', marginBottom: 12 },
  icon:            { fontSize: 48 },
  title:           { fontSize: 22, fontWeight: '700', color: '#111827', textAlign: 'center', marginBottom: 8 },
  subtitle:        { fontSize: 15, color: '#4B5563', textAlign: 'center', lineHeight: 22, marginBottom: 6 },
  dateHighlight:   { fontWeight: '700', color: '#D97706' },
  counter:         { textAlign: 'center', color: '#6B7280', fontSize: 13, marginBottom: 16 },
  label:           { fontSize: 14, fontWeight: '600', color: '#374151', marginTop: 20, marginBottom: 6 },
  textInput:       {
    borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10,
    padding: 12, fontSize: 15, color: '#111827',
    backgroundColor: '#fff', minHeight: 80, textAlignVertical: 'top',
  },
  timeRow:         { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  spinBox:         { alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingVertical: 6, paddingHorizontal: 14 },
  spinBtn:         { padding: 6 },
  spinArrow:       { fontSize: 14, color: '#6B7280' },
  spinVal:         { fontSize: 24, fontWeight: '700', color: '#111827', minWidth: 36, textAlign: 'center' },
  timeSep:         { fontSize: 28, fontWeight: '700', color: '#374151' },
  ampmBtn:         { backgroundColor: COLORS.primary, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10 },
  ampmTxt:         { color: '#fff', fontWeight: '700', fontSize: 16 },
  submitBtn:       { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 28 },
  submitBtnDisabled: { opacity: 0.45 },
  submitTxt:       { color: '#fff', fontWeight: '700', fontSize: 16 },
  note:            { textAlign: 'center', color: '#9CA3AF', fontSize: 12, marginTop: 16, lineHeight: 18 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -18,
    overflow: 'hidden',
  },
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
  headerProfileBtn: {
    alignItems: 'center',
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
  greeting: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  dateText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },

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

  // Leave request banner
  leaveBanner: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  leaveBannerTitle:  { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  leaveBannerReason: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  leaveBannerRemark: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 6, lineHeight: 16 },
  leaveBannerHint:   { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },

  // Leave request modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle:     { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  modalDate:      { fontSize: 13, color: COLORS.textSecondary, marginBottom: 20 },
  modalLabel:     { fontSize: 11, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.5, marginBottom: 8, textTransform: 'uppercase' },
  modalInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 100,
    lineHeight: 20,
  },
  modalCharCount: { fontSize: 11, color: COLORS.textMuted, textAlign: 'right', marginTop: 4, marginBottom: 20 },
  modalBtnRow:    { flexDirection: 'row', gap: 10 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  modalCancelTxt: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  modalSubmitBtn: {
    flex: 2,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  modalSubmitTxt: { fontSize: 15, fontWeight: '700', color: COLORS.white },
});

export default EmployeeDashboard;
