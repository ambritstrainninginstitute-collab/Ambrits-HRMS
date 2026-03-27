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
import { COLLECTIONS, ATTENDANCE_STATUS, OFFICE_HOURS, LATE_GRACE_MINUTES } from '../utils/constants';
import { getTodayKey } from '../utils/helpers';

const attendanceRef = (dateKey) =>
  firestore()
    .collection(COLLECTIONS.ATTENDANCE)
    .doc(dateKey)
    .collection('records');

class AttendanceService {
  /**
   * Mark attendance (or re-check-in) for an employee.
   *
   * - First check-in of the day → create new record with sessions + statusHistory
   * - Re-check-in after checkout → append new session to existing record
   * - Active session already open → no-op (returns alreadyCheckedIn: true)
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
      const doc = existing.docs[0];
      const data = doc.data();

      // Active session — don't double-check-in
      if (!data.checkOutTime) {
        return { alreadyCheckedIn: true, record: data };
      }

      // Re-check-in: previous session was closed — start a new one
      const currentSessions = data.sessions ?? [];
      const newSession = { checkInTime: nowISO, checkOutTime: null };

      await doc.ref.update({
        checkOutTime: null,           // re-open the record
        workStatus: 'working',
        sessions: [...currentSessions, newSession],
        statusHistory: firestore.FieldValue.arrayUnion({ status: 'working', timestamp: nowISO }),
      });

      try {
        await firestore().collection('users').doc(employeeId).update({
          currentStatus: 'working',
          statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
        });
      } catch (err) {
        console.error('[AttendanceService] re-checkIn profile update error:', err.message);
      }

      console.log('[Attendance] Re-checked in (session', currentSessions.length + 1, '):', employeeId);
      return { alreadyCheckedIn: false, reCheckIn: true, sessionNumber: currentSessions.length + 1 };
    }

    // ── First check-in of the day ────────────────────────────────────────
    const now = new Date();
    const lateThresholdMinutes =
      OFFICE_HOURS.startHour * 60 + OFFICE_HOURS.startMinute + LATE_GRACE_MINUTES;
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

    console.log('[Attendance] Checked in:', employeeId, status);
    return { alreadyCheckedIn: false, reCheckIn: false, record };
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
  async updateWorkStatus(employeeId, status) {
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
        await snap.docs[0].ref.update({
          workStatus: status,
          statusHistory: firestore.FieldValue.arrayUnion({ status, timestamp: nowISO }),
        });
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
              return aTime - bTime;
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
   * Fetch last N days of attendance for one employee (history / admin detail).
   *
   * All date requests are fired in PARALLEL via Promise.all, reducing load
   * time from O(N × latency) sequential to O(1 × latency) parallel.
   */
  async getEmployeeHistory(employeeId, limitCount = 30) {
    const today = new Date();

    // Build all date keys up-front
    const dateKeys = [];
    for (let i = 0; i < limitCount; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      dateKeys.push([
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0'),
      ].join('-'));
    }

    // Fire all Firestore requests in parallel
    const settled = await Promise.all(
      dateKeys.map(async (dateKey) => {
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
      })
    );

    // Filter out days with no record and preserve newest-first order
    return settled.filter(Boolean);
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
}

export default new AttendanceService();
