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
import LeaveService from '../../services/LeaveService';
import NotificationService from '../../services/NotificationService';
import { COLORS, WORK_STATUS, OFFICE_HOURS } from '../../utils/constants';
import { formatTime, getTodayKey, formatDate, formatDateLong, workStatusColor, workStatusLabel } from '../../utils/helpers';
import Screen from '../../ui/components/Screen';
import AppHeader from '../../ui/components/AppHeader';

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
  const [leaveType,        setLeaveType]        = useState('Full Day');
  const [leaveStartDate,   setLeaveStartDate]   = useState(getTodayKey());
  const [leaveEndDate,     setLeaveEndDate]     = useState(getTodayKey());

  const markingRef                = useRef(false);
  const todayRecordRef            = useRef(null);
  const durationTimer             = useRef(null);
  const profileRef                = useRef(null);       // stable ref to latest profile
  const prevLeaveStatusRef        = useRef(null);
  const leaveFirstLoadRef         = useRef(true);
  const missedRecordsRef          = useRef([]);         // mirror of missedRecords for BLE callback
  const missedCheckReadyRef       = useRef(false);      // true once getMissedCheckouts has resolved
  const lastVerifRef              = useRef(null);       // tracks last seen verifiedAt to avoid duplicate alerts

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

    // Check for any previous-day records where employee didn't checkout.
    // Must resolve before BLE auto-checkin is allowed (missedCheckReadyRef gates it).
    AttendanceService.getMissedCheckouts(profile.id).then(records => {
      missedRecordsRef.current   = records;
      missedCheckReadyRef.current = true;
      if (records.length > 0) {
        setMissedRecords(records);
        setMissedIdx(0);
        setMissedReason('');
        setMissedHour(6);
        setMissedMinute(0);
        setMissedAmPm('PM');
      }
    });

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
    const endTime = new Date();
    endTime.setHours(OFFICE_HOURS.endHour, OFFICE_HOURS.endMinute, 0, 0);
    const msUntilEnd = endTime.getTime() - now.getTime();

    // Already past end of day — check after 2 s to let todayRecord load first
    const delay = msUntilEnd > 0 ? msUntilEnd : 2000;
    const timerId = setTimeout(triggerOvertimeIfNeeded, delay);
    return () => clearTimeout(timerId);
  }, [profile?.id]);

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
      if (durationTimer.current) clearInterval(durationTimer.current);
    };
  }, []);

  const requestBLEPermissions = async () => {
    // Let BleManager handle iOS permissions natively.
    // react-native-permissions manual check was failing and causing an infinite loop.
    if (Platform.OS === 'ios') return true;

    const optionalPerms = new Set([PERMISSIONS.ANDROID.POST_NOTIFICATIONS]);
    const perms = [
      PERMISSIONS.ANDROID.BLUETOOTH_SCAN,
      PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
      PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
      PERMISSIONS.ANDROID.POST_NOTIFICATIONS,
    ];

    for (const perm of perms) {
      if (!perm) {
        console.error('[Dashboard] Missing BLE permission constant for platform:', Platform.OS);
        return false;
      }
      try {
        const status = await check(perm);
        if (status === RESULTS.UNAVAILABLE) continue;
        if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) continue;
        if (status === RESULTS.BLOCKED) {
          if (optionalPerms.has(perm)) continue;
          return false;
        }

        const result = await request(perm);
        if (
          result !== RESULTS.GRANTED &&
          result !== RESULTS.LIMITED &&
          result !== RESULTS.UNAVAILABLE &&
          !optionalPerms.has(perm)
        ) {
          return false;
        }
      } catch (err) {
        console.error('[Dashboard] BLE permission check failed:', perm, err);
        if (!optionalPerms.has(perm)) return false;
      }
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
    const granted = await requestBLEPermissions();
    if (!granted) {
      Alert.alert(
        'Permissions Required',
        Platform.OS === 'android'
          ? 'Bluetooth and Location permissions are needed to scan for the office beacon. Please enable them in App Settings.'
          : 'Bluetooth permission is needed to scan for the office beacon. Please enable it in App Settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open App Settings', onPress: () => openSettings('app') },
        ],
      );
      return;
    }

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
    } catch (err) {
      console.warn('[Dashboard] Bluetooth state check failed before scan:', err);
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
      const lowerMsg = msg.toLowerCase();
      if (lowerMsg.includes('permission') || lowerMsg.includes('authorized')) {
        Alert.alert(
          'Permissions Required',
          'Bluetooth permission is needed to scan for the office beacon. Please enable it in App Settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open App Settings', onPress: () => openSettings('app') },
          ],
        );
      } else if (lowerMsg.includes('bluetooth') || lowerMsg.includes('powered')) {
        Alert.alert(
          'Bluetooth Error',
          'Could not start scan. Make sure Bluetooth is turned on.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => openSettings('bluetooth') },
          ],
        );
      } else if (lowerMsg.includes('location')) {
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
    // Block checkin until missed-checkout fetch has resolved
    if (!missedCheckReadyRef.current) return;
    // Block checkin until all previous missed checkouts are resolved
    if (missedRecordsRef.current.length > 0) {
      Alert.alert(
        'Missed Checkout',
        'You did not check out on a previous day. Please resolve it before checking in today.',
      );
      return;
    }

    markingRef.current = true;
    try {
      const result = await AttendanceService.markCheckIn(
        profileRef.current?.id,
        profileRef.current?.name,
        deviceId,
        rssi,
        profileRef.current,   // pass profile so per-user schedule is used for late detection
      );

      if (!result.alreadyCheckedIn) {
        const timeStr = formatTime(new Date());
        const firstName = profileRef.current?.name?.split(' ')[0] ?? 'there';
        // In-app alert
        Alert.alert(
          'Checked In!',
          `Welcome ${firstName}. Attendance marked at ${timeStr}.`,
        );
        // System notification bar
        NotificationService.notifyCheckIn(firstName, timeStr);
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
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(leaveStartDate) || (leaveType === 'Multi-Day' && !dateRegex.test(leaveEndDate))) {
      Alert.alert('Invalid Date', 'Please use the format YYYY-MM-DD');
      return;
    }
    if (leaveType === 'Multi-Day' && leaveEndDate < leaveStartDate) {
      Alert.alert('Invalid Date Range', 'End date must be on or after start date.');
      return;
    }
    setLeaveSubmitting(true);
    try {
      await LeaveService.submitRequest(
        profile.id,
        profile.name,
        leaveType,
        leaveStartDate,
        leaveEndDate,
        leaveReason.trim(),
      );
      setShowLeaveModal(false);
      setLeaveReason('');
      setLeaveType('Full Day');
      setLeaveStartDate(getTodayKey());
      setLeaveEndDate(getTodayKey());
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
    if (s === 'pending')  return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Pending', emoji: '🟡', enabled: true, disabledHint: '' };
    if (s === 'approved') return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Approved', emoji: '✅', enabled: true, disabledHint: '' };
    if (s === 'rejected') return { key: WORK_STATUS.ON_LEAVE, label: 'Leave Rejected', emoji: '🔵', enabled: true, disabledHint: '' };
    return               { key: WORK_STATUS.ON_LEAVE, label: 'Request Leave',  emoji: '🔵', enabled: true, disabledHint: '' };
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
      Alert.alert('Error', err.message);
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
            
            <Text style={[styles.modalLabel, { marginTop: 16 }]}>LEAVE TYPE</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {['Full Day', 'Half Day', 'Multi-Day'].map(t => (
                <TouchableOpacity
                  key={t}
                  style={{
                    flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center',
                    borderColor: leaveType === t ? COLORS.primary : COLORS.border,
                    backgroundColor: leaveType === t ? COLORS.primary + '15' : COLORS.background,
                  }}
                  onPress={() => setLeaveType(t)}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: leaveType === t ? COLORS.primary : COLORS.textSecondary }}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>{leaveType === 'Multi-Day' ? 'START DATE' : 'DATE'}</Text>
                <TextInput
                  style={[styles.modalInput, { minHeight: 48, paddingVertical: 12 }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={COLORS.textMuted}
                  value={leaveStartDate}
                  onChangeText={setLeaveStartDate}
                />
              </View>
              {leaveType === 'Multi-Day' && (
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
