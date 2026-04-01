/**
 * AttendanceService — all Firestore read/write operations for attendance.
 *
 * Firestore structure:
 *   /attendance/{YYYY-MM-DD}                   ← parent doc
 *   /attendance/{YYYY-MM-DD}/records/{autoId}
 *     employeeId    : string
 *     employeeName  : string
 *     checkInTime   : Timestamp  (first check-in of the day)
 *     checkOutTime  : Timestamp | null  (last checkout; null = currently in)
 *     beaconDeviceId: string
 *     rssi          : number
 *     status        : 'present' | 'late'  (based on first check-in time)
 *     workStatus    : string  (current work status)
 *     date          : string (YYYY-MM-DD)
 *     sessions      : Array<{ checkInTime: ISO, checkOutTime: ISO|null }>
 *     statusHistory : Array<{ status: string, timestamp: ISO }>
 */

import { firestore } from '../config/firebase';
import { COLLECTIONS, ATTENDANCE_STATUS } from '../utils/constants';
import { getTodayKey } from '../utils/helpers';
import SettingsService from './SettingsService';
import LeaveService from './LeaveService';

const attendanceRef = (dateKey) =>
  firestore()
    .collection(COLLECTIONS.ATTENDANCE)
    .doc(dateKey)
    .collection('records');

class AttendanceService {
  /**
   * Mark attendance for an employee — single session per day.
   *
   * - First check-in of the day → create new record
   * - Already has a record (checked in or checked out) → no-op
   */
  async markCheckIn(employeeId, employeeName, beaconDeviceId, rssi) {
    const dateKey = getTodayKey();
    const ref = attendanceRef(dateKey);
    const nowISO = new Date().toISOString();

    const existing = await ref
      .where('employeeId', '==', employeeId)
      .limit(1)
      .get();

    if (!existing.empty) {
      // Record already exists for today (checked in or checked out) — single session only
      return { alreadyCheckedIn: true, record: existing.docs[0].data() };
    }

    // ── First check-in of the day ────────────────────────────────────────
    const now = new Date();
    const { startHour, startMinute, lateGraceMinutes } = SettingsService.getSettings();
    const lateThresholdMinutes = startHour * 60 + startMinute + lateGraceMinutes;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const status = nowMinutes > lateThresholdMinutes
      ? ATTENDANCE_STATUS.LATE
      : ATTENDANCE_STATUS.PRESENT;

    const record = {
      employeeId,
      employeeName,
      checkInTime:    firestore.FieldValue.serverTimestamp(),
      checkOutTime:   null,
      beaconDeviceId,
      rssi,
      status,
      workStatus:     'working',
      date:           dateKey,
      sessions:       [{ checkInTime: nowISO, checkOutTime: null }],
      statusHistory:  [{ status: 'working', timestamp: nowISO }],
    };

    await ref.add(record);

    await firestore()
      .collection(COLLECTIONS.ATTENDANCE)
      .doc(dateKey)
      .set(
        { date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() },
        { merge: true },
      );

    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus: 'working',
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[AttendanceService] markCheckIn profile update error:', err.message);
    }

    // ── Check-in alert (always) — late arrivals get a 'late_arrival' type ──
    const lateByMins = nowMinutes - lateThresholdMinutes;
    LeaveService.createAdminAlert({
      type:         status === ATTENDANCE_STATUS.LATE ? 'late_arrival' : 'check_in',
      employeeId,
      employeeName,
      date:         dateKey,
      message:      status === ATTENDANCE_STATUS.LATE
        ? `${employeeName} checked in ${lateByMins} min late`
        : `${employeeName} has checked in`,
    }).catch(err => console.warn('[AttendanceService] check-in alert:', err));

    console.log('[Attendance] Checked in:', employeeId, status);
    return { alreadyCheckedIn: false, record };
  }

  /**
   * Mark check-out. Closes the active session and appends to statusHistory.
   */
  async markCheckOut(employeeId) {
    const dateKey = getTodayKey();
    const ref = attendanceRef(dateKey);
    const nowISO = new Date().toISOString();

    const snapshot = await ref
      .where('employeeId', '==', employeeId)
      .where('checkOutTime', '==', null)
      .limit(1)
      .get();

    if (snapshot.empty) return;

    const doc = snapshot.docs[0];
    const data = doc.data();

    // ── Checkout alerts ──────────────────────────────────────────────────
    const { endHour, endMinute } = SettingsService.getSettings();
    const now          = new Date();
    const nowMins      = now.getHours() * 60 + now.getMinutes();
    const officeEndMin = endHour * 60 + endMinute;
    if (nowMins < officeEndMin) {
      // Early checkout — left before end of shift
      const remainingMins = officeEndMin - nowMins;
      LeaveService.createAdminAlert({
        type:         'early_checkout',
        employeeId,
        employeeName: data.employeeName,
        date:         dateKey,
        message:      `${data.employeeName} checked out ${remainingMins} min before end of shift`,
      }).catch(err => console.warn('[AttendanceService] early checkout alert:', err));
    } else {
      // Normal checkout after shift end
      LeaveService.createAdminAlert({
        type:         'check_out',
        employeeId,
        employeeName: data.employeeName,
        date:         dateKey,
        message:      `${data.employeeName} has checked out`,
      }).catch(err => console.warn('[AttendanceService] checkout alert:', err));
    }

    // Close the last open session in the sessions array
    const sessions = data.sessions ?? [];
    const updatedSessions = sessions.length > 0
      ? sessions.map((s, idx) =>
          idx === sessions.length - 1 && !s.checkOutTime
            ? { ...s, checkOutTime: nowISO }
            : s
        )
      : [{ checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? nowISO, checkOutTime: nowISO }];

    await doc.ref.update({
      checkOutTime: firestore.FieldValue.serverTimestamp(),
      workStatus: 'offline',
      sessions: updatedSessions,
      statusHistory: firestore.FieldValue.arrayUnion({ status: 'offline', timestamp: nowISO }),
    });

    await firestore()
      .collection(COLLECTIONS.ATTENDANCE)
      .doc(dateKey)
      .set(
        { date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() },
        { merge: true },
      );

    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus: 'offline',
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[AttendanceService] markCheckOut profile update error:', err.message);
    }

    console.log('[Attendance] Checked out:', employeeId);
  }

  /**
   * Update a user's work status — also appends timestamped entry to statusHistory.
   */
  async updateWorkStatus(employeeId, status, { autoSet = false } = {}) {
    const nowISO = new Date().toISOString();
    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus: status,
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
      const dateKey = getTodayKey();
      const snap = await firestore()
        .collection(COLLECTIONS.ATTENDANCE).doc(dateKey)
        .collection('records')
        .where('employeeId', '==', employeeId).limit(1).get();
      if (!snap.empty) {
        const prevStatus = snap.docs[0].data().workStatus;
        const historyEntry = { status, timestamp: nowISO };
        if (autoSet) historyEntry.autoSet = true;
        await snap.docs[0].ref.update({
          workStatus: status,
          statusHistory: firestore.FieldValue.arrayUnion(historyEntry),
        });

        // ── Client Visit alert (only on transition TO client_visit) ───────
        if (status === 'client_visit' && prevStatus !== 'client_visit') {
          const empName = snap.docs[0].data().employeeName ?? 'Unknown';
          LeaveService.createAdminAlert({
            type:         'client_visit',
            employeeId,
            employeeName: empName,
            date:         dateKey,
            message:      `${empName} has left the office for a client visit`,
          }).catch(err => console.warn('[AttendanceService] client visit alert:', err));
        }
      }
    } catch (err) {
      console.error('[AttendanceService] updateWorkStatus error:', err.message);
    }
  }

  /**
   * Real-time listener for all attendance records on a given date (admin dashboard).
   */
  subscribeToDate(dateKey, callback) {
    return attendanceRef(dateKey)
      .onSnapshot(
        (snapshot) => {
          const records = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => {
              const aTime = a.checkInTime?.toMillis?.() ?? 0;
              const bTime = b.checkInTime?.toMillis?.() ?? 0;
              return bTime - aTime; // latest check-in first
            });
          callback(records);
        },
        (error) => {
          console.error('[AttendanceService] subscribeToDate error:', error.message);
          callback([]);
        }
      );
  }

  /**
   * Fetch the last N attendance records for one employee.
   *
   * Uses a Firestore Collection Group Query — a SINGLE round-trip across all
   * /attendance/{date}/records subcollections instead of N parallel date queries.
   *
   * Requires a composite index in Firestore:
   *   Collection group : records
   *   Fields           : employeeId ASC, checkInTime DESC
   *   Scope            : Collection group
   *
   * See firestore.indexes.json in the project root to deploy via Firebase CLI,
   * or create it manually in Firebase Console → Firestore → Indexes.
   */
  async getEmployeeHistory(employeeId, limitCount = 30) {
    const snap = await firestore()
      .collectionGroup('records')
      .where('employeeId', '==', employeeId)
      .orderBy('checkInTime', 'desc')
      .limit(limitCount)
      .get();

    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  /**
   * Get a specific employee's record for a given date.
   */
  async getEmployeeRecordForDate(employeeId, dateKey) {
    try {
      const snap = await firestore()
        .collection(COLLECTIONS.ATTENDANCE)
        .doc(dateKey)
        .collection('records')
        .where('employeeId', '==', employeeId)
        .limit(1)
        .get();
      return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
    } catch (_) {
      return null;
    }
  }

  /**
   * Real-time listener for today's record for a specific employee (employee dashboard).
   */
  subscribeTodayRecord(employeeId, callback) {
    const dateKey = getTodayKey();
    return attendanceRef(dateKey)
      .where('employeeId', '==', employeeId)
      .limit(1)
      .onSnapshot((snapshot) => {
        callback(snapshot.empty ? null : { id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      });
  }

  /**
   * Summary stats for admin dashboard.
   */
  async getTodayStats() {
    const dateKey = getTodayKey();
    const snapshot = await attendanceRef(dateKey).get();
    const records = snapshot.docs.map((d) => d.data());
    return {
      total:   records.length,
      present: records.filter((r) => r.status === ATTENDANCE_STATUS.PRESENT).length,
      late:    records.filter((r) => r.status === ATTENDANCE_STATUS.LATE).length,
    };
  }

  /**
   * Close any unchecked-out records from previous days.
   *
   * Called on EmployeeDashboard mount. Handles the case where an employee
   * never checked out — their record is closed at 23:59 of that day so it
   * does not permanently pollute the dashboard and history.
   */
  async closeOpenPreviousRecords(employeeId) {
    const todayKey = getTodayKey();
    try {
      const snap = await firestore()
        .collectionGroup('records')
        .where('employeeId', '==', employeeId)
        .where('checkOutTime', '==', null)
        .get();

      if (snap.empty) return;

      const batch = firestore().batch();
      let count = 0;

      snap.docs.forEach((doc) => {
        const data = doc.data();
        if (data.date === todayKey) return; // never touch today's open record

        // Safety window: don't close a record whose check-in was within the last
        // 24 hours — this protects night-shift employees who checked in yesterday
        // evening and may still be working past midnight.
        const checkInMs   = data.checkInTime?.toDate?.()?.getTime()
          ?? (data.checkInTime ? new Date(data.checkInTime).getTime() : 0);
        const hoursElapsed = (Date.now() - checkInMs) / (1000 * 60 * 60);

        // Override the 24h window if a shift-end warning was sent and the 1-hour
        // deadline has already passed — this catches client_visit and other
        // statuses where the employee simply didn't check out after shift end.
        const warningMs = data.shiftEndWarningAt?.toDate?.()?.getTime?.() ?? 0;
        const deadlinePassed = warningMs > 0 && Date.now() > warningMs + 60 * 60 * 1000;

        if (hoursElapsed < 24 && !deadlinePassed) return;

        // Close at end of that calendar day (23:59:00 local time)
        const closeTime = new Date(data.date + 'T23:59:00').toISOString();
        const sessions  = data.sessions ?? [];
        const updatedSessions = sessions.length > 0
          ? sessions.map((s, idx) =>
              idx === sessions.length - 1 && !s.checkOutTime
                ? { ...s, checkOutTime: closeTime }
                : s
            )
          : [{
              checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? closeTime,
              checkOutTime: closeTime,
            }];

        // Choose a reason: if we sent a shift-end warning, use that label; otherwise generic
        const closeReason = data.shiftEndWarningAt
          ? 'no_status_confirmation'
          : 'missed_checkout';

        batch.update(doc.ref, {
          checkOutTime:    closeTime,
          workStatus:      'offline',
          sessions:        updatedSessions,
          statusHistory:   firestore.FieldValue.arrayUnion({ status: 'offline', timestamp: closeTime }),
          autoCloseReason: closeReason,
        });
        count++;
      });

      if (count > 0) {
        await batch.commit();
        // Sync user profile to offline only if no active record today
        await firestore().collection('users').doc(employeeId).update({
          currentStatus:   'offline',
          statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
        });
        console.log(`[AttendanceService] Auto-closed ${count} unchecked-out record(s) from previous days`);
      }
    } catch (err) {
      console.warn('[AttendanceService] closeOpenPreviousRecords error:', err.message);
    }
  }

  /**
   * Record that the shift-end warning was sent to this employee.
   * Stored on the attendance record so closeOpenPreviousRecords / checkShiftEndDeadline
   * can detect it even after the app was killed and reopened.
   */
  async markShiftEndWarning(employeeId) {
    try {
      const dateKey = getTodayKey();
      const snap = await attendanceRef(dateKey)
        .where('employeeId', '==', employeeId)
        .where('checkOutTime', '==', null)
        .limit(1).get();
      if (!snap.empty) {
        await snap.docs[0].ref.update({
          shiftEndWarningAt: firestore.FieldValue.serverTimestamp(),
        });
      }
    } catch (err) {
      console.warn('[AttendanceService] markShiftEndWarning error:', err.message);
    }
  }

  /**
   * Auto-close an employee's open record with a reason flag.
   * Called when the 1-hour post-shift-end deadline passes without a status update.
   *
   * @param {string} employeeId
   * @param {'no_status_confirmation'|'missed_checkout'} reason
   */
  async autoCloseRecord(employeeId, reason) {
    const dateKey = getTodayKey();
    const snap = await attendanceRef(dateKey)
      .where('employeeId', '==', employeeId)
      .where('checkOutTime', '==', null)
      .limit(1).get();

    if (snap.empty) return;

    const doc  = snap.docs[0];
    const data = doc.data();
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
      autoCloseReason: reason,
    });

    await firestore()
      .collection(COLLECTIONS.ATTENDANCE)
      .doc(dateKey)
      .set({ date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });

    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus:   'offline',
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[AttendanceService] autoCloseRecord profile update error:', err.message);
    }

    console.log('[AttendanceService] Auto-closed record for:', employeeId, 'reason:', reason);
  }

  /**
   * Run on EmployeeDashboard mount (after closeOpenPreviousRecords).
   *
   * Handles the case where:
   *   - The app was killed after the shift-end warning was sent
   *   - The 1-hour deadline passed while the app was dead
   *   - The employee re-opens the app AFTER the deadline
   *
   * In this case the scheduled notifee deadline notification already fired
   * (via AlarmManager), but the Firestore auto-close could not run.
   * This method detects that and applies the auto-close retroactively.
   */
  async checkShiftEndDeadline(employeeId) {
    try {
      const dateKey = getTodayKey();
      const snap = await attendanceRef(dateKey)
        .where('employeeId', '==', employeeId)
        .where('checkOutTime', '==', null)
        .limit(1).get();

      if (snap.empty) return;

      const data = snap.docs[0].data();
      if (!data.shiftEndWarningAt) return; // warning was never sent

      const warningMs = data.shiftEndWarningAt.toDate?.()?.getTime() ?? 0;
      if (Date.now() <= warningMs + 60 * 60 * 1000) return; // 1 hour not yet passed

      // Check if employee MANUALLY updated status after the warning fired
      const history = data.statusHistory ?? [];
      const confirmedAfterWarning = history.some(h => {
        if (h.status === 'offline' || h.autoSet) return false;
        return new Date(h.timestamp).getTime() > warningMs;
      });

      if (confirmedAfterWarning) return; // they confirmed they were still in

      await this.autoCloseRecord(employeeId, 'no_status_confirmation');
    } catch (err) {
      console.warn('[AttendanceService] checkShiftEndDeadline error:', err.message);
    }
  }

  /**
   * Human-readable duration between two timestamps.
   */
  getDuration(checkInTime, checkOutTime) {
    if (!checkInTime) return null;
    const start = checkInTime?.toDate ? checkInTime.toDate() : new Date(checkInTime);
    const end = checkOutTime
      ? (checkOutTime?.toDate ? checkOutTime.toDate() : new Date(checkOutTime))
      : new Date();
    const mins = Math.floor((end - start) / 60000);
    if (mins < 0) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
  /**
   * Admin-side re-check: close all stale open records for today.
   * Called when the admin dashboard loads — catches records that the employee's
   * phone didn't close (phone dead, app killed, background handler failed).
   */
  async adminReCheckOpenRecords() {
    try {
      const dateKey = getTodayKey();
      const snap = await attendanceRef(dateKey)
        .where('checkOutTime', '==', null)
        .get();

      if (snap.empty) return 0;

      const settings = await this._getOfficeSettings();
      const now = Date.now();
      const batch = firestore().batch();
      let count = 0;

      for (const doc of snap.docs) {
        const data = doc.data();
        const warningMs = data.shiftEndWarningAt?.toDate?.()?.getTime() ?? 0;

        // Only auto-close if the 1-hour deadline has passed
        // If no warning was sent, use shift end + 1h as the deadline
        let deadlineMs;
        if (warningMs > 0) {
          deadlineMs = warningMs + 60 * 60 * 1000;
        } else {
          const today = new Date();
          const shiftEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(),
            settings.endHour ?? 18, settings.endMinute ?? 0, 0);
          deadlineMs = shiftEnd.getTime() + 60 * 60 * 1000;
        }

        if (now <= deadlineMs) continue; // deadline hasn't passed yet

        // Check if employee manually confirmed after warning
        if (warningMs > 0) {
          const history = data.statusHistory ?? [];
          const manuallyConfirmed = history.some(h => {
            if (h.status === 'offline' || h.autoSet) return false;
            return new Date(h.timestamp).getTime() > warningMs;
          });
          if (manuallyConfirmed) continue;
        }

        const nowISO = new Date().toISOString();
        const sessions = data.sessions ?? [];
        const updatedSessions = sessions.length > 0
          ? sessions.map((s, idx) =>
              idx === sessions.length - 1 && !s.checkOutTime
                ? { ...s, checkOutTime: nowISO }
                : s
            )
          : [{ checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? nowISO, checkOutTime: nowISO }];

        batch.update(doc.ref, {
          checkOutTime:    firestore.FieldValue.serverTimestamp(),
          workStatus:      'offline',
          sessions:        updatedSessions,
          statusHistory:   firestore.FieldValue.arrayUnion({ status: 'offline', timestamp: nowISO }),
          autoCloseReason: 'admin_recheck',
        });

        // Update employee profile to offline
        const userRef = firestore().collection(COLLECTIONS.USERS).doc(data.employeeId);
        batch.update(userRef, {
          currentStatus:   'offline',
          statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
        });

        count++;
      }

      if (count > 0) {
        await batch.commit();
        // Update parent attendance doc
        await firestore()
          .collection(COLLECTIONS.ATTENDANCE)
          .doc(dateKey)
          .set({ date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });
        console.log(`[AttendanceService] Admin re-check: auto-closed ${count} stale record(s)`);
      }

      return count;
    } catch (err) {
      console.warn('[AttendanceService] adminReCheckOpenRecords error:', err.message);
      return 0;
    }
  }

  /** @private Fetch office settings (for admin re-check, where SettingsService may be ready) */
  async _getOfficeSettings() {
    try {
      const settings = SettingsService.getSettings();
      if (settings.endHour != null) return settings;
    } catch {}
    const defaults = { endHour: 18, endMinute: 0, minWorkHours: 8 };
    try {
      const doc = await firestore().collection('config').doc('officeSettings').get();
      return doc.exists ? { ...defaults, ...doc.data() } : defaults;
    } catch {
      return defaults;
    }
  }
}

export default new AttendanceService();
