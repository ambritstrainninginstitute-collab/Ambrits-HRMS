/**
 * AttendanceService (Web PWA)
 *
 * Manual check-in/out using the web interface.
 * Since the PWA cannot use BLE, attendance is triggered manually.
 * Cloud Functions handle the admin notification side.
 */

import {
  doc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { format } from 'date-fns';
import { firestore } from '../config/firebase';
import { COLLECTIONS, ATTENDANCE_STATUS, WORK_STATUS } from '../config/constants';

const getTodayKey = () => format(new Date(), 'yyyy-MM-dd');

class AttendanceService {
  /**
   * Check-in for today.
   * @returns {Object} attendance record
   */
  async checkIn(userId, userName, officeHours = { startHour: 9, startMinute: 0, gracePeriod: 15 }) {
    const todayKey = getTodayKey();
    const now      = new Date();

    // Prevent double check-in
    const existing = await this.getTodayRecord(userId);
    if (existing) throw new Error('Already checked in today.');

    // Determine status
    const cutoff = new Date();
    cutoff.setHours(officeHours.startHour, officeHours.startMinute + (officeHours.gracePeriod || 15), 0, 0);
    const status = now > cutoff ? ATTENDANCE_STATUS.LATE : ATTENDANCE_STATUS.PRESENT;

    const record = {
      userId,
      userName,
      date:        todayKey,
      checkInTime: serverTimestamp(),
      checkInTimeMs: now.getTime(),
      status,
      workStatus: WORK_STATUS.WORKING,
      checkOutTime:   null,
      checkOutTimeMs: null,
      totalHours:     null,
      platform:       'web',
    };

    const ref = await addDoc(collection(firestore, COLLECTIONS.ATTENDANCE), record);
    return { id: ref.id, ...record };
  }

  /**
   * Check-out for today.
   */
  async checkOut(userId) {
    const record = await this.getTodayRecord(userId);
    if (!record)             throw new Error('No check-in found for today.');
    if (record.checkOutTime) throw new Error('Already checked out today.');

    const now      = new Date();
    const checkIn  = new Date(record.checkInTimeMs);
    const diffMs   = now.getTime() - checkIn.getTime();
    const totalHrs = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

    await updateDoc(doc(firestore, COLLECTIONS.ATTENDANCE, record.id), {
      checkOutTime:   serverTimestamp(),
      checkOutTimeMs: now.getTime(),
      totalHours:     totalHrs,
      workStatus:     WORK_STATUS.OFFLINE,
    });

    return { ...record, checkOutTimeMs: now.getTime(), totalHours: totalHrs };
  }

  /**
   * Get today's attendance record for a user.
   */
  async getTodayRecord(userId) {
    const todayKey = getTodayKey();
    const q = query(
      collection(firestore, COLLECTIONS.ATTENDANCE),
      where('userId', '==', userId),
      where('date', '==', todayKey),
      limit(1),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() };
  }

  /**
   * Subscribe to today's attendance record (real-time).
   */
  subscribeToTodayRecord(userId, callback) {
    const todayKey = getTodayKey();
    const q = query(
      collection(firestore, COLLECTIONS.ATTENDANCE),
      where('userId', '==', userId),
      where('date', '==', todayKey),
      limit(1),
    );
    return onSnapshot(q, (snap) => {
      if (snap.empty) { callback(null); return; }
      const d = snap.docs[0];
      callback({ id: d.id, ...d.data() });
    });
  }

  /**
   * Get attendance history for a user.
   */
  async getHistory(userId, limitCount = 30) {
    const q = query(
      collection(firestore, COLLECTIONS.ATTENDANCE),
      where('userId', '==', userId),
      orderBy('date', 'desc'),
      limit(limitCount),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  /**
   * Admin: subscribe to today's attendance for all employees.
   */
  subscribeToTodayAll(callback) {
    const todayKey = getTodayKey();
    const q = query(
      collection(firestore, COLLECTIONS.ATTENDANCE),
      where('date', '==', todayKey),
      orderBy('checkInTimeMs', 'asc'),
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }

  /**
   * Admin: update an employee's work status.
   */
  async updateWorkStatus(attendanceId, workStatus) {
    await updateDoc(doc(firestore, COLLECTIONS.ATTENDANCE, attendanceId), { workStatus });
  }
}

export default new AttendanceService();
