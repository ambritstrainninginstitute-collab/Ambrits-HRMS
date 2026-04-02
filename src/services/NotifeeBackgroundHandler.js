/**
 * NotifeeBackgroundHandler — headless JS that runs when scheduled notifications
 * fire via AlarmManager, even if the app is completely killed.
 *
 * This solves the core problem: setTimeout-based timers in EmployeeDashboard die
 * when the app is killed, so the Firestore writes (markShiftEndWarning, auto-close,
 * overtime) never happen. By attaching logic to the notifee background event, the
 * AlarmManager triggers headless JS that performs the Firestore writes.
 *
 * Two events handled:
 *
 *  1. shift_end_warning (fires at shift end)
 *     → Marks shiftEndWarningAt on the attendance record
 *     → Auto-sets overtime status if minimum hours met
 *
 *  2. shift_end_deadline (fires at shift end + 1 hour)
 *     → Checks if employee updated status after the warning
 *     → If not → auto-closes the record as "no_status_confirmation"
 */

import { firestore } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';

const attendanceRef = (dateKey) =>
  firestore()
    .collection(COLLECTIONS.ATTENDANCE)
    .doc(dateKey)
    .collection('records');

/**
 * Fetch effective office settings for a specific employee directly from
 * Firestore (SettingsService singleton may not be initialised in headless
 * mode).
 *
 * Resolution order:
 *   1. Employee's own workSchedule (if useCustomSchedule === true)
 *   2. Global /config/officeSettings
 *   3. Hard-coded defaults
 */
async function getOfficeSettingsForEmployee(employeeId) {
  const defaults = { startHour: 9, startMinute: 0, endHour: 18, endMinute: 0, lateGraceMinutes: 15, minWorkHours: 8 };
  try {
    const [globalDoc, userDoc] = await Promise.all([
      firestore().collection('config').doc('officeSettings').get(),
      firestore().collection('users').doc(employeeId).get(),
    ]);
    const global = globalDoc.exists ? { ...defaults, ...globalDoc.data() } : defaults;
    const ws = userDoc.exists ? userDoc.data()?.workSchedule : null;
    if (ws?.useCustomSchedule) {
      return { ...global, ...ws };
    }
    return global;
  } catch {
    return defaults;
  }
}

/**
 * Find the open (no checkout) attendance record for a given employee + date.
 */
async function findOpenRecord(employeeId, dateKey) {
  const snap = await attendanceRef(dateKey)
    .where('employeeId', '==', employeeId)
    .where('checkOutTime', '==', null)
    .limit(1)
    .get();
  return snap.empty ? null : snap.docs[0];
}

// ── Handler: shift_end_warning ────────────────────────────────────────────────

async function handleShiftEndWarning(employeeId, dateKey) {
  const doc = await findOpenRecord(employeeId, dateKey);
  if (!doc) return;

  const data = doc.data();

  // Mark shift-end warning timestamp (so deadline handler + app recovery can use it)
  if (!data.shiftEndWarningAt) {
    await doc.ref.update({
      shiftEndWarningAt: firestore.FieldValue.serverTimestamp(),
    });
  }

  // Auto-set overtime if minimum work hours are met (using this employee's schedule)
  const settings = await getOfficeSettingsForEmployee(employeeId);
  const checkInMs = data.checkInTime?.toDate?.()?.getTime() ?? 0;
  if (checkInMs <= 0) return;

  const hoursWorked = (Date.now() - checkInMs) / (1000 * 60 * 60);
  if (hoursWorked >= settings.minWorkHours && data.workStatus !== 'overtime') {
    const nowISO = new Date().toISOString();
    await doc.ref.update({
      workStatus: 'overtime',
      statusHistory: firestore.FieldValue.arrayUnion({
        status: 'overtime',
        timestamp: nowISO,
        autoSet: true,
      }),
    });
    try {
      await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
        currentStatus: 'overtime',
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.warn('[BgHandler] overtime profile update error:', err.message);
    }
  }

  console.log('[BgHandler] shift_end_warning handled for:', employeeId);
}

// ── Handler: shift_end_deadline ───────────────────────────────────────────────

async function handleShiftEndDeadline(employeeId, dateKey) {
  const doc = await findOpenRecord(employeeId, dateKey);
  if (!doc) return; // already checked out

  const data = doc.data();
  const warningMs = data.shiftEndWarningAt?.toDate?.()?.getTime() ?? 0;

  // If no warning was recorded, still close — the warning handler may have failed
  // but the deadline is definitive.

  // Check if any status was updated AFTER the warning fired
  if (warningMs > 0) {
    const history = data.statusHistory ?? [];

    // A manual status update (non-autoSet) after the warning = employee confirmed presence
    const manuallyConfirmed = history.some((h) => {
      if (h.status === 'offline') return false;
      if (h.autoSet) return false;
      return new Date(h.timestamp).getTime() > warningMs;
    });
    if (manuallyConfirmed) {
      console.log('[BgHandler] deadline: employee manually confirmed after warning, skipping auto-close');
      return;
    }

    // If the system itself auto-set the employee to OVERTIME after the warning,
    // that means they already met the minimum work-hours requirement and are
    // legitimately still at the office. Do NOT auto-close them in this case —
    // they should stay checked-in until they manually check out.
    const systemConfirmedOvertime = history.some((h) =>
      h.status === 'overtime' && h.autoSet === true &&
      new Date(h.timestamp).getTime() > warningMs,
    );
    if (systemConfirmedOvertime) {
      console.log('[BgHandler] deadline: system auto-confirmed overtime (min hours met), skipping auto-close');
      return;
    }
  }

  // Auto-close the record
  const nowISO = new Date().toISOString();
  const sessions = data.sessions ?? [];
  const updatedSessions = sessions.length > 0
    ? sessions.map((s, idx) =>
        idx === sessions.length - 1 && !s.checkOutTime
          ? { ...s, checkOutTime: nowISO }
          : s
      )
    : [{ checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? nowISO, checkOutTime: nowISO }];

  await doc.ref.update({
    checkOutTime:    firestore.FieldValue.serverTimestamp(),
    workStatus:      'offline',
    sessions:        updatedSessions,
    statusHistory:   firestore.FieldValue.arrayUnion({ status: 'offline', timestamp: nowISO }),
    autoCloseReason: 'no_status_confirmation',
  });

  // Update parent attendance doc
  await firestore()
    .collection(COLLECTIONS.ATTENDANCE)
    .doc(dateKey)
    .set({ date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });

  // Update user profile to offline
  try {
    await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
      currentStatus:   'offline',
      statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.warn('[BgHandler] auto-close profile update error:', err.message);
  }

  // Create admin alert
  try {
    const userData = await firestore().collection(COLLECTIONS.USERS).doc(employeeId).get();
    const empName = userData.data()?.name ?? 'Employee';
    await firestore().collection('adminAlerts').add({
      type:         'checkout_reminder',
      employeeId,
      employeeName: empName,
      date:         dateKey,
      message:      `${empName} did not confirm status after shift end — marked as no checkout`,
      createdAt:    firestore.FieldValue.serverTimestamp(),
      dismissed:    false,
    });
  } catch (err) {
    console.warn('[BgHandler] admin alert error:', err.message);
  }

  console.log('[BgHandler] shift_end_deadline: auto-closed record for:', employeeId);
}

// ── Main dispatcher ───────────────────────────────────────────────────────────

/**
 * Called by notifee.onBackgroundEvent() registered in index.js.
 * Runs as headless JS — no React tree, no UI.
 */
export async function onNotifeeBackgroundEvent({ type, detail }) {
  // We act on DELIVERED (notification shown) — this fires even when app is killed.
  // Also handle PRESS (user tapped notification) as a safety net.
  // EventType numeric values: DISMISSED=0, PRESS=1, ACTION_PRESS=2, DELIVERED=3
  const DELIVERED = 3;
  const PRESS = 1;

  if (type !== DELIVERED && type !== PRESS) return;

  const data = detail?.notification?.data;
  if (!data?.action || !data?.employeeId || !data?.dateKey) return;

  try {
    if (data.action === 'shift_end_warning') {
      await handleShiftEndWarning(data.employeeId, data.dateKey);
    } else if (data.action === 'shift_end_deadline') {
      await handleShiftEndDeadline(data.employeeId, data.dateKey);
    }
  } catch (err) {
    console.error('[BgHandler] error handling event:', data.action, err);
  }
}
