/**
 * EmployeeDashboard
 *
 * - Shows today's check-in/check-out status with live duration counter
 * - Starts background BLE scanning on demand
 * - Auto-marks attendance when the admin beacon is detected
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

import { useAuth } from '../../context/AuthContext';
import BLEService from '../../services/BLEService';
import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import LeaveService from '../../services/LeaveService';
import NotificationService from '../../services/NotificationService';
import { COLORS, WORK_STATUS, OFFICE_HOURS } from '../../utils/constants';
import { formatTime, getTodayKey, formatDate, formatDateLong, workStatusColor, workStatusLabel } from '../../utils/helpers';

const EmployeeDashboard = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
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

  const [showLeaveModal,   setShowLeaveModal]   = useState(false);
  const [leaveReason,      setLeaveReason]      = useState('');
  const [leaveSubmitting,  setLeaveSubmitting]  = useState(false);
  const [todayLeaveRequest,setTodayLeaveRequest]= useState(null);

  const markingRef                = useRef(false);
  const todayRecordRef            = useRef(null);
  const durationTimer             = useRef(null);
  const profileRef                = useRef(null);       // stable ref to latest profile
  const shiftEndScheduledRef      = useRef(false);      // prevent double-scheduling
  const shiftEndTimerRef          = useRef(null);       // setTimeout for in-app warning
  const overtimeTimerRef          = useRef(null);       // setTimeout for overtime auto-set
  const deadlineTimerRef          = useRef(null);       // setTimeout for 1h deadline
  const shiftEndWarningFiredAtRef = useRef(null);       // ms timestamp when warning fired
  const prevLeaveStatusRef        = useRef(null);
  const leaveFirstLoadRef         = useRef(true);

  // Keep profileRef in sync so setTimeout callbacks always have the latest profile
  useEffect(() => { profileRef.current = profile; }, [profile]);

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

    // Auto-close open records from previous days
    AttendanceService.closeOpenPreviousRecords(profile.id);
    // Check if the 1-hour post-shift deadline passed while the app was killed
    AttendanceService.checkShiftEndDeadline(profile.id);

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

  // ── Shift-end logic (schedules ONCE per check-in) ─────────────────────
  //
  // Two-path behaviour at office end time:
  //
  //  Path A — Met minimum working hours:
  //    → Auto-set status to OVERTIME (system-detected, not manual)
  //    → Scheduled system notification: "Shift ended, still here? Update status"
  //    → 1-hour deadline: if no status update → auto-close as "no_status_confirmation"
  //
  //  Path B — Did NOT meet minimum working hours:
  //    → Scheduled system notification: "Shift ended, please check out"
  //    → 1-hour deadline: same auto-close behaviour
  //
  // Scheduled notifications use notifee TriggerType.TIMESTAMP (AlarmManager)
  // so they fire even when the app is completely killed.
  //
  // When employee updates any status AFTER the warning fires → confirmed
  // in-office → deadline timer and scheduled notification are cancelled.
  useEffect(() => {
    if (!todayRecord?.checkInTime || todayRecord.checkOutTime) return;
    if (shiftEndScheduledRef.current) return;

    // Use per-user schedule if the employee has a custom one, otherwise global
    const { endHour, endMinute, minWorkHours } = SettingsService.getSettingsForUser(profileRef.current);
    const now = new Date();

    // Shift end time for today
    const shiftEnd = new Date(now);
    shiftEnd.setHours(endHour, endMinute, 0, 0);

    // Midnight safety guard
    const midnight = new Date(now);
    midnight.setHours(23, 59, 0, 0);
    if (shiftEnd > midnight) return;

    // Resolve check-in time
    const checkInDate = todayRecord.checkInTime?.toDate
      ? todayRecord.checkInTime.toDate()
      : new Date(todayRecord.checkInTime);

    // Overtime = office end OR check-in + minWorkHours, whichever is later
    const minHoursAt  = new Date(checkInDate.getTime() + minWorkHours * 60 * 60 * 1000);
    const overtimeAt  = new Date(Math.max(shiftEnd.getTime(), minHoursAt.getTime()));

    // For late check-ins (e.g. 4:30 PM + 8h = 12:30 AM), overtime can't fire today.
    // But we MUST still schedule shift-end warning + deadline so auto-close works.
    // Only skip the overtime setTimeout, not the entire useEffect.
    const canSetOvertimeToday = overtimeAt <= midnight;

    // If warning was already sent in a previous app session, restore the ref
    if (todayRecord.shiftEndWarningAt) {
      shiftEndWarningFiredAtRef.current =
        todayRecord.shiftEndWarningAt.toDate?.()?.getTime() ?? null;
    }

    shiftEndScheduledRef.current = true;

    const msUntilShiftEnd  = shiftEnd.getTime()  - now.getTime();
    const msUntilOvertime  = overtimeAt.getTime() - now.getTime();
    // Deadline = overtimeAt + 1h  (= max(shiftEnd, checkIn+minWorkHours) + 1h).
    //
    // This is the critical fix: admin sets minWorkHours = 9. For a 10:54 AM
    // check-in, overtimeAt = 7:54 PM, so the deadline fires at 8:54 PM — AFTER
    // the employee has had a chance to reach minimum hours and get auto-flagged
    // as overtime. The old code used shiftEnd+1h (7:00 PM) which fired before
    // the employee could ever hit their minimum hours, making minWorkHours
    // effectively ignored for late check-ins.
    //
    // When overtime can't fire today (extreme late check-in, e.g. 4 PM + 9h =
    // 1 AM), fall back to shiftEnd+1h so the record is still eventually closed.
    const deadlineMs = canSetOvertimeToday
      ? overtimeAt.getTime() + 60 * 60 * 1000   // respects minWorkHours
      : shiftEnd.getTime()  + 60 * 60 * 1000;   // fallback: past-midnight overtime
    const msUntilDeadline  = deadlineMs - now.getTime();
    const firstName        = profileRef.current?.name?.split(' ')[0] ?? 'there';

    // ── Schedule system-bar notifications (AlarmManager, survive app kill) ──
    // Always schedule — the background handler (NotifeeBackgroundHandler) will
    // handle Firestore writes even for late check-ins where overtime can't trigger.
    if (msUntilShiftEnd > 0) {
      NotificationService.scheduleShiftEndWarning(
        firstName, shiftEnd.getTime(), deadlineMs,
        profileRef.current?.id, getTodayKey(),
      );
    }

    // ── Path A: auto-set OVERTIME when threshold is reached (app must be open) ─
    // Skip if overtime would fire past midnight (late check-ins).
    const overtimeTimer = (!canSetOvertimeToday || msUntilOvertime <= 0) ? null : setTimeout(async () => {
      const rec = todayRecordRef.current;
      if (!rec || rec.checkOutTime) return;

      const metMinHours = (Date.now() - checkInDate.getTime()) >= minWorkHours * 60 * 60 * 1000;
      if (metMinHours) {
        AttendanceService.updateWorkStatus(profileRef.current?.id, WORK_STATUS.OVERTIME, { autoSet: true })
          .catch(err => console.warn('[Dashboard] overtime set error:', err));
        NotificationService.notifyOvertime();
      }
    }, msUntilOvertime);

    // ── In-app alert at shift end (only visible if app is in foreground) ──────
    const warningTimer = msUntilShiftEnd <= 0 ? null : setTimeout(async () => {
      const rec = todayRecordRef.current;
      if (!rec || rec.checkOutTime) return;

      // Mark warning timestamp on the record (for app-kill recovery)
      shiftEndWarningFiredAtRef.current = Date.now();
      AttendanceService.markShiftEndWarning(profileRef.current?.id).catch(() => {});

      Alert.alert(
        '⏰ Shift Has Ended',
        'Your shift is over. Are you still in the office?\n\nUpdate your status in the app within 1 hour to confirm you are working overtime.\n\nNo response will mark your attendance as "No Checkout Recorded".',
        [{ text: 'Got it' }],
      );
    }, msUntilShiftEnd);

    // ── 1-hour deadline: auto-close if no status update (app must be open) ───
    const deadlineTimer = msUntilDeadline <= 0 ? null : setTimeout(async () => {
      const rec = todayRecordRef.current;
      if (!rec || rec.checkOutTime) return;

      // Do not auto-close if the employee confirmed presence after the warning.
      // Two ways confirmation can happen:
      //   1. Manual: employee explicitly updated their status (autoSet = false)
      //   2. System overtime: the system auto-set overtime because minimum work
      //      hours were already met — the employee is legitimately still working
      const warningFiredAt = shiftEndWarningFiredAtRef.current;
      if (warningFiredAt) {
        const history = rec.statusHistory ?? [];
        const manuallyConfirmed = history.some((h) => {
          if (h.status === 'offline' || h.autoSet) return false;
          return new Date(h.timestamp).getTime() > warningFiredAt;
        });
        if (manuallyConfirmed) return;

        // If system auto-flagged overtime (min hours met), skip auto-close
        const systemConfirmedOvertime = history.some((h) =>
          h.status === 'overtime' && h.autoSet === true &&
          new Date(h.timestamp).getTime() > warningFiredAt,
        );
        if (systemConfirmedOvertime) return;
      }

      // Auto-close the record
      await AttendanceService.autoCloseRecord(
        profileRef.current?.id,
        'no_status_confirmation',
      ).catch(err => console.warn('[Dashboard] autoCloseRecord error:', err));

      // Immediate in-app notification + admin alert
      NotificationService.notifyNoCheckout();
      LeaveService.createAdminAlert({
        type:         'checkout_reminder',
        employeeId:   profileRef.current?.id,
        employeeName: profileRef.current?.name ?? 'Unknown',
        date:         getTodayKey(),
        message:      `${profileRef.current?.name ?? 'Employee'} did not confirm status after shift end — marked as no checkout`,
      }).catch(() => {});
    }, Math.max(0, msUntilDeadline));

    overtimeTimerRef.current  = overtimeTimer;
    shiftEndTimerRef.current  = warningTimer;
    deadlineTimerRef.current  = deadlineTimer;

    return () => {
      if (overtimeTimer)  clearTimeout(overtimeTimer);
      if (warningTimer)   clearTimeout(warningTimer);
      if (deadlineTimer)  clearTimeout(deadlineTimer);
    };
  }, [todayRecord?.checkInTime]); // re-runs only when check-in time changes

  // ── Poll BLEService.isBeaconInRange() to keep beaconInRange state fresh ──
  // React state only updates on events (handleBeaconDetected / handleBeaconLost),
  // but handleBeaconLost waits 60 s. This poll updates state within ~3 s of
  // the admin turning off the beacon so status chips disable promptly.
  useEffect(() => {
    if (!scanning) return;
    const pollId = setInterval(() => {
      const live = BLEService.isBeaconInRange();
      setBeaconInRange(live);
      if (!live) setLastRssi(null); // clear stale RSSI so signal bars reset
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
      if (durationTimer.current)    clearInterval(durationTimer.current);
      if (overtimeTimerRef.current) clearTimeout(overtimeTimerRef.current);
      if (shiftEndTimerRef.current) clearTimeout(shiftEndTimerRef.current);
      if (deadlineTimerRef.current) clearTimeout(deadlineTimerRef.current);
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
  // Beacon loss only updates UI state — employees MUST check out manually.
  // Auto-checkout was removed: when admin turns off the beacon the signal
  // disappears for everyone in the office, which should NOT trigger checkout.
  const handleBeaconLost = () => {
    setBeaconInRange(false);
    setLastRssi(null);
  };

  // Open Android system settings to the right panel
  const openSettings = (type) => {
    if (Platform.OS === 'android') {
      const intents = {
        bluetooth: 'android.settings.BLUETOOTH_SETTINGS',
        location:  'android.settings.LOCATION_SOURCE_SETTINGS',
        app:       'android.settings.APPLICATION_DETAILS_SETTINGS',
      };
      Linking.sendIntent(intents[type] || intents.app).catch(() => Linking.openSettings());
    } else {
      Linking.openSettings();
    }
  };

  const startScan = async () => {
    // ── Step 1: Check Bluetooth is powered on ────────────────────────
    try {
      const btOn = await BLEService.isBluetoothOn();
      if (!btOn) {
        Alert.alert(
          'Bluetooth is Off',
          'Please turn on Bluetooth to scan for the office beacon.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Bluetooth Settings', onPress: () => openSettings('bluetooth') },
          ],
        );
        return;
      }
    } catch (_) {
      // If BT state check fails, proceed and let scan throw
    }

    // ── Step 2: Check & request runtime permissions ───────────────────
    const granted = await requestBLEPermissions();
    if (!granted) {
      Alert.alert(
        'Permissions Required',
        'Bluetooth and Location permissions are needed to scan for the office beacon. Please enable them in App Settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open App Settings', onPress: () => openSettings('app') },
        ],
      );
      return;
    }

    // ── Step 3: Check Location services are enabled (Android) ────────
    if (Platform.OS === 'android') {
      const locPerm = await check(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
      if (locPerm === RESULTS.BLOCKED) {
        Alert.alert(
          'Location is Disabled',
          'Android requires Location to be enabled for Bluetooth scanning. Please turn it on.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Location Settings', onPress: () => openSettings('location') },
          ],
        );
        return;
      }
    }

    // ── Step 4: Start scanning ────────────────────────────────────────
    try {
      setScanning(true);
      await BLEService.startScanning(handleBeaconDetected, handleBeaconLost);
    } catch (err) {
      setScanning(false);
      const msg = err?.message ?? '';
      if (msg.toLowerCase().includes('bluetooth') || msg.toLowerCase().includes('powered')) {
        Alert.alert(
          'Bluetooth Error',
          'Could not start scan. Make sure Bluetooth is turned on.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => openSettings('bluetooth') },
          ],
        );
      } else if (msg.toLowerCase().includes('location')) {
        Alert.alert(
          'Location Error',
          'Scanning requires Location to be enabled.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => openSettings('location') },
          ],
        );
      } else {
        Alert.alert('Scan Error', msg || 'Could not start scanning. Check Bluetooth and Location are on.');
      }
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
        profile,   // pass profile so per-user schedule is used for late detection
      );

      if (!result.alreadyCheckedIn) {
        const timeStr = formatTime(new Date());
        // In-app alert
        Alert.alert(
          'Checked In!',
          `Welcome ${profile?.name?.split(' ')[0]}. Attendance marked at ${timeStr}.`,
        );
        // System notification bar
        NotificationService.notifyCheckIn(profile?.name?.split(' ')[0] ?? 'there', timeStr);
      }
    } catch (err) {
      console.error('[Dashboard] Mark attendance error:', err);
    } finally {
      markingRef.current = false;
    }
  };

  // ── Submit leave request ─────────────────────────────────────────────
  const handleSubmitLeave = async () => {
    if (!leaveReason.trim() || leaveSubmitting) return;
    setLeaveSubmitting(true);
    try {
      await LeaveService.submitRequest(
        profile.id,
        profile.name,
        getTodayKey(),
        leaveReason.trim(),
      );
      setShowLeaveModal(false);
      setLeaveReason('');
      Alert.alert(
        'Request Submitted',
        'Your leave request has been sent to the admin. You will be notified once it is reviewed.',
      );
    } catch (err) {
      Alert.alert('Error', err?.message ?? 'Could not submit leave request.');
    } finally {
      setLeaveSubmitting(false);
    }
  };

  // ── Status chip handlers ─────────────────────────────────────────────
  const handleStatusChange = async (newStatus) => {
    const liveBeacon = BLEService.isBeaconInRange();
    if (newStatus === WORK_STATUS.WORKING      && (!liveBeacon || !todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.ON_BREAK     && (!liveBeacon || !todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.CLIENT_VISIT && (!liveBeacon || !todayRecord || checkedOut)) return;
    if (newStatus === WORK_STATUS.ON_LEAVE     && todayRecord) return;

    // If the shift-end warning has already fired and the employee is updating their
    // status, they're confirming they're still in the office → cancel the 1-hour
    // deadline timer and its scheduled notification.
    if (shiftEndWarningFiredAtRef.current && !checkedOut) {
      if (deadlineTimerRef.current) {
        clearTimeout(deadlineTimerRef.current);
        deadlineTimerRef.current = null;
      }
      NotificationService.cancelShiftEndNotifications();
    }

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
            // Cancel shift-end scheduled notifications — no longer needed
            NotificationService.cancelShiftEndNotifications();
            if (shiftEndTimerRef.current) { clearTimeout(shiftEndTimerRef.current); shiftEndTimerRef.current = null; }
            if (deadlineTimerRef.current) { clearTimeout(deadlineTimerRef.current); deadlineTimerRef.current = null; }

            await AttendanceService.markCheckOut(profile.id, profile);
            await stopScan();
            const coTimeStr = formatTime(new Date());
            const firstName = profile?.name?.split(' ')[0] ?? 'there';
            Alert.alert('Checked Out', `Goodbye ${firstName}! Your checkout has been recorded at ${coTimeStr}.`);
            NotificationService.notifyCheckOut(firstName, coTimeStr);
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

  // On Leave chip state depends on today's leave request
  const leaveChip = (() => {
    const s = todayLeaveRequest?.status;
    if (s === 'pending')  return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Pending', emoji: '🟡', enabled: false, disabledHint: 'Your request is under review' };
    if (s === 'approved') return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Approved', emoji: '✅', enabled: false, disabledHint: 'Leave approved for today' };
    if (s === 'rejected') return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Rejected', emoji: '🔵', enabled: !todayRecord, disabledHint: 'Checked in — cannot request leave' };
    return               { key: WORK_STATUS.ON_LEAVE, label: 'On Leave',       emoji: '🔵', enabled: !todayRecord, disabledHint: 'Only when not checked in' };
  })();

  // Build a human-readable hint that explains WHY a chip is disabled and HOW to fix it
  const officeChipHint = (() => {
    if (checkedOut)            return 'Your work day is complete for today';
    if (!scanning)             return 'Scanner not running — tap "Start Scanning" below to begin';
    if (beaconInRange && !todayRecord) return 'You\'re in the office — attendance is being recorded, please wait a moment';
    return 'Office beacon not found — make sure you\'re inside the building and that Bluetooth & Location are enabled on your device';
  })();

  const statusChips = [
    {
      key: WORK_STATUS.WORKING,
      label: 'Working',
      emoji: '🟢',
      enabled: inOffice,
      disabledHint: officeChipHint,
    },
    {
      key: WORK_STATUS.ON_BREAK,
      label: 'On Break',
      emoji: '🟡',
      enabled: inOffice,
      disabledHint: officeChipHint,
    },
    {
      key: WORK_STATUS.CLIENT_VISIT,
      label: 'Client Visit',
      emoji: '🔴',
      enabled: inOffice,
      disabledHint: officeChipHint,
    },
    leaveChip,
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
              {todayLeaveRequest.status === 'approved' ? '✅  Leave Approved'
                : todayLeaveRequest.status === 'rejected' ? '❌  Leave Not Approved'
                : '⏳  Leave Request Pending'}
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
            <View style={[styles.scanDot, {
              backgroundColor: scanning
                ? (beaconInRange ? COLORS.success : COLORS.warning)
                : COLORS.textMuted,
            }]} />
            <Text style={styles.scanTitle}>
              {!scanning
                ? 'Scanner inactive'
                : beaconInRange
                  ? 'Office beacon in range'
                  : 'Scanning for beacon…'}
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
                <Text style={styles.noSignalText}>Not in range</Text>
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

        {/* Your Schedule card — read-only view of effective office timings */}
        {(() => {
          const sched = SettingsService.getSettingsForUser(profile);
          const isCustom = profile?.workSchedule?.useCustomSchedule === true;
          const p2 = (n) => String(n ?? 0).padStart(2, '0');
          return (
            <View style={styles.infoCard}>
              <View style={styles.schedCardHeader}>
                <Text style={[styles.infoTitle, { marginBottom: 0 }]}>Your Schedule</Text>
                {isCustom && (
                  <View style={styles.schedCustomBadge}>
                    <Text style={styles.schedCustomTxt}>Custom</Text>
                  </View>
                )}
              </View>
              {[
                { label: 'Shift Start', val: `${p2(sched.startHour)}:${p2(sched.startMinute)}` },
                { label: 'Shift End',   val: `${p2(sched.endHour)}:${p2(sched.endMinute)}` },
                { label: 'Late Grace',  val: `${sched.lateGraceMinutes} min` },
                { label: 'Min Hours',   val: `${sched.minWorkHours}h` },
              ].map(({ label, val }) => (
                <View key={label} style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{label}</Text>
                  <Text style={[styles.infoVal, { color: COLORS.primary }]}>{val}</Text>
                </View>
              ))}
              {!isCustom && (
                <Text style={styles.schedGlobalNote}>These are the global office hours set by your admin.</Text>
              )}
            </View>
          );
        })()}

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
            <Text style={styles.modalDate}>{formatDate(getTodayKey())}</Text>

            <Text style={styles.modalLabel}>REASON FOR LEAVE</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Please provide a reason for your leave request…"
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={300}
              value={leaveReason}
              onChangeText={setLeaveReason}
              textAlignVertical="top"
              autoFocus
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
                  (!leaveReason.trim() || leaveSubmitting) && { opacity: 0.5 },
                ]}
                onPress={handleSubmitLeave}
                disabled={!leaveReason.trim() || leaveSubmitting}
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

  // Schedule card extras
  schedCardHeader:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  schedCustomBadge: { backgroundColor: COLORS.primaryLight, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: COLORS.primary + '40' },
  schedCustomTxt:   { fontSize: 10, fontWeight: '800', color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
  schedGlobalNote:  { fontSize: 11, color: COLORS.textMuted, marginTop: 8, fontStyle: 'italic' },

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
