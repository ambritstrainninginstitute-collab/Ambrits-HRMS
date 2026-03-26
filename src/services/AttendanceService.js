/**
 * AttendanceService — all Firestore read/write operations for attendance.
 *
 * Firestore structure:
 *   /attendance/{YYYY-MM-DD}                   ← parent doc (set on every check-in)
 *   /attendance/{YYYY-MM-DD}/records/{autoId}
 *     employeeId    : string
 *     employeeName  : string
 *     checkInTime   : Timestamp
 *     checkOutTime  : Timestamp | null
 *     beaconDeviceId: string
 *     rssi          : number
 *     status        : 'present' | 'late'
 *     date          : string (YYYY-MM-DD)
 */

import { firestore } from '../config/firebase';
import { COLLECTIONS, ATTENDANCE_STATUS, OFFICE_HOURS, LATE_GRACE_MINUTES } from '../utils/constants';
import { getTodayKey } from '../utils/helpers';

const attendanceRef = (dateKey) =>
  firestore()
    .collection(COLLECTIONS.ATTENDANCE)
    .doc(dateKey)
    .collection('records');

class AttendanceService {
  /**
   * Mark attendance for an employee when their device detects the admin beacon.
   * Idempotent — if already checked in today, this is a no-op.
   */
  async markCheckIn(employeeId, employeeName, beaconDeviceId, rssi) {
    const dateKey = getTodayKey();
    const ref = attendanceRef(dateKey);

    // Check for existing record today
    const existing = await ref
      .where('employeeId', '==', employeeId)
      .limit(1)
      .get();

    if (!existing.empty) {
      console.log('[Attendance] Already checked in today:', employeeId);
      return { alreadyCheckedIn: true, record: existing.docs[0].data() };
    }

    const now = new Date();
    // Late if check-in is after office start + grace period
    const lateThresholdMinutes =
      OFFICE_HOURS.startHour * 60 + OFFICE_HOURS.startMinute + LATE_GRACE_MINUTES;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const status = nowMinutes > lateThresholdMinutes
      ? ATTENDANCE_STATUS.LATE
      : ATTENDANCE_STATUS.PRESENT;

    const record = {
      employeeId,
      employeeName,
      checkInTime: firestore.FieldValue.serverTimestamp(),
      checkOutTime: null,
      beaconDeviceId,
      rssi,
      status,
      workStatus: 'working',
      date: dateKey,
    };

    await ref.add(record);

    // Ensure the parent document exists so getEmployeeHistory can find it
    await firestore()
      .collection(COLLECTIONS.ATTENDANCE)
      .doc(dateKey)
      .set(
        { date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() },
        { merge: true },
      );

    // Update user profile currentStatus
    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus: 'working',
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[AttendanceService] markCheckIn profile update error:', err.message);
    }

    console.log('[Attendance] Checked in:', employeeId, status);
    return { alreadyCheckedIn: false, record };
  }

  /**
   * Mark check-out for an employee.
   */
  async markCheckOut(employeeId) {
    const dateKey = getTodayKey();
    const ref = attendanceRef(dateKey);

    const snapshot = await ref
      .where('employeeId', '==', employeeId)
      .where('checkOutTime', '==', null)
      .limit(1)
      .get();

    if (snapshot.empty) return;

    await snapshot.docs[0].ref.update({
      checkOutTime: firestore.FieldValue.serverTimestamp(),
      workStatus: 'offline',
    });

    // Update parent doc timestamp
    await firestore()
      .collection(COLLECTIONS.ATTENDANCE)
      .doc(dateKey)
      .set(
        { date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() },
        { merge: true },
      );

    // Update user profile currentStatus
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
   * Get all attendance records for a specific date (used by admin dashboard).
   * Returns a real-time listener — caller is responsible for unsubscribing.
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
              return aTime - bTime;
            });
          callback(records);
        },
        (error) => {
          console.error('[AttendanceService] subscribeToDate error:', error.message);
          callback([]); // return empty so UI doesn't hang
        }
      );
  }

  /**
   * Get attendance records for a specific employee (history screen).
   * Iterates the last N calendar dates directly instead of querying parent docs.
   */
  async getEmployeeHistory(employeeId, limitCount = 30) {
    const results = [];
    const today = new Date();
    for (let i = 0; i < limitCount; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0'),
      ].join('-');
      try {
        const snap = await firestore()
          .collection(COLLECTIONS.ATTENDANCE)
          .doc(dateKey)
          .collection('records')
          .where('employeeId', '==', employeeId)
          .limit(1)
          .get();
        if (!snap.empty) {
          results.push({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }
      } catch (_) {}
    }
    return results;
  }

  /**
   * Get a specific employee's attendance record for a given date.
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
   * Update a user's work status both on their profile and on today's attendance record.
   */
  async updateWorkStatus(employeeId, status) {
    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus: status,
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
      // Also update the today attendance record if it exists
      const dateKey = getTodayKey();
      const snap = await firestore()
        .collection(COLLECTIONS.ATTENDANCE).doc(dateKey)
        .collection('records')
        .where('employeeId', '==', employeeId).limit(1).get();
      if (!snap.empty) {
        await snap.docs[0].ref.update({ workStatus: status });
      }
    } catch (err) {
      console.error('[AttendanceService] updateWorkStatus error:', err.message);
    }
  }

  /**
   * Get today's record for a specific employee (employee dashboard).
   * Returns a real-time listener.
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
   * Get summary stats for admin dashboard (present today, late today).
   */
  async getTodayStats() {
    const dateKey = getTodayKey();
    const snapshot = await attendanceRef(dateKey).get();
    const records = snapshot.docs.map((d) => d.data());
    return {
      total: records.length,
      present: records.filter((r) => r.status === ATTENDANCE_STATUS.PRESENT).length,
      late: records.filter((r) => r.status === ATTENDANCE_STATUS.LATE).length,
    };
  }

  /**
   * Calculate human-readable duration between check-in and check-out (or now).
   * @param {Timestamp|Date|string|null} checkInTime
   * @param {Timestamp|Date|string|null} checkOutTime  — omit/null to use current time
   * @returns {string|null}  e.g. "2h 34m" or "45m"
   */
  getDuration(checkInTime, checkOutTime) {
    if (!checkInTime) return null;
    const start = checkInTime?.toDate ? checkInTime.toDate() : new Date(checkInTime);
    const end = checkOutTime
      ? checkOutTime?.toDate ? checkOutTime.toDate() : new Date(checkOutTime)
      : new Date();
    const mins = Math.floor((end - start) / 60000);
    if (mins < 0) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
}

export default new AttendanceService();
