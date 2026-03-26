/**
 * AttendanceService — all Firestore read/write operations for attendance.
 *
 * Firestore structure:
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
import { COLLECTIONS, ATTENDANCE_STATUS, WORK_START_HOUR } from '../utils/constants';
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
    const status =
      now.getHours() >= WORK_START_HOUR + 1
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
      date: dateKey,
    };

    await ref.add(record);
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
    });
    console.log('[Attendance] Checked out:', employeeId);
  }

  /**
   * Get all attendance records for a specific date (used by admin dashboard).
   * Returns a real-time listener — caller is responsible for unsubscribing.
   */
  subscribeToDate(dateKey, callback) {
    return attendanceRef(dateKey)
      .orderBy('checkInTime', 'asc')
      .onSnapshot((snapshot) => {
        const records = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        callback(records);
      });
  }

  /**
   * Get attendance records for a specific employee (history screen).
   */
  async getEmployeeHistory(employeeId, limitCount = 30) {
    const results = [];
    // Query across the top-level attendance docs (each doc = one day)
    const daysSnapshot = await firestore()
      .collection(COLLECTIONS.ATTENDANCE)
      .orderBy(firestore.FieldPath.documentId(), 'desc')
      .limit(limitCount)
      .get();

    for (const dayDoc of daysSnapshot.docs) {
      const recordSnapshot = await dayDoc.ref
        .collection('records')
        .where('employeeId', '==', employeeId)
        .limit(1)
        .get();

      if (!recordSnapshot.empty) {
        results.push({ id: recordSnapshot.docs[0].id, ...recordSnapshot.docs[0].data() });
      }
    }

    return results;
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
}

export default new AttendanceService();
