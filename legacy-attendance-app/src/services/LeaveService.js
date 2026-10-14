/**
 * LeaveService — Firestore operations for leave requests and admin alerts.
 *
 * Collections:
 *   /leaveRequests/{id}
 *     employeeId     : string
 *     employeeName   : string
 *     durationType   : 'full_day' | 'half_day' | 'multi_day'
 *     halfDayPeriod  : 'AM' | 'PM' | null
 *     startDate      : YYYY-MM-DD
 *     endDate        : YYYY-MM-DD
 *     leaveType      : 'casual' | 'sick' | 'earned'
 *     reason         : string
 *     daysRequested  : number
 *     status         : 'pending' | 'approved' | 'rejected'
 *     createdAt      : Timestamp
 *     reviewedBy     : string | null
 *     reviewedAt     : Timestamp | null
 *
 *   /adminAlerts/{id}
 *     type           : 'leave_request' | 'checkout_reminder'
 *     employeeId     : string
 *     employeeName   : string
 *     date           : YYYY-MM-DD
 *     message        : string
 *     leaveRequestId : string | null
 *     read           : boolean
 *     createdAt      : Timestamp
 */

import { firestore } from '../config/firebase';

class LeaveService {
  // ── Leave Requests ──────────────────────────────────────────────────

  /**
   * Calculate the number of leave days requested, excluding Sundays for multi-day.
   */
  calculateDaysRequested(durationType, startDate, endDate) {
    if (durationType === 'half_day') return 0.5;
    if (durationType === 'full_day') return 1;
    // multi_day: count days between start and end (inclusive), excluding Sundays
    const start = new Date(startDate + 'T00:00:00');
    const end   = new Date(endDate + 'T00:00:00');
    let count = 0;
    const cur = new Date(start);
    while (cur <= end) {
      if (cur.getDay() !== 0) count++; // 0 = Sunday
      cur.setDate(cur.getDate() + 1);
    }
    return count;
  }

  /**
   * Apply for leave (convenience object wrapper for LeaveScreen)
   */
  async applyLeave({ userId, userName, leaveType, durationType, halfDayPeriod, startDate, endDate, reason }) {
    return this.submitRequest(
      userId,
      userName,
      durationType,
      halfDayPeriod,
      startDate,
      endDate,
      leaveType,
      reason,
    );
  }

  /**
   * Real-time subscription to current employee's leave requests
   */
  subscribeToMyRequests(employeeId, callback) {
    if (!employeeId) {
      callback([]);
      return () => {};
    }
    return firestore()
      .collection('leaveRequests')
      .where('employeeId', '==', employeeId)
      .limit(60)
      .onSnapshot(
        snap => {
          const list = (snap?.docs ?? []).map(d => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => {
            const aT = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0);
            const bT = b.createdAt?.toMillis?.() ?? (b.createdAt ? new Date(b.createdAt).getTime() : 0);
            return bT - aT;
          });
          callback(list);
        },
        err => {
          console.warn('[LeaveService] subscribeToMyRequests error:', err);
          callback([]);
        }
      );
  }

  /**
   * Submit a new leave request and create an admin alert.
   * Returns the new document ID.
   */
  async submitRequest(employeeId, employeeName, durationType, halfDayPeriod, startDate, endDate, leaveType, reason) {
    let finalDurationType = durationType;
    let finalHalfDayPeriod = halfDayPeriod;
    let finalStartDate = startDate;
    let finalEndDate = endDate;
    let finalLeaveType = leaveType;
    let finalReason = reason;

    // Detect legacy signature: submitRequest(employeeId, employeeName, durationType, startDate, endDate, reason)
    if (typeof halfDayPeriod === 'string' && halfDayPeriod.includes('-')) {
      // Legacy call: 4th arg is startDate, 5th arg is endDate, 6th arg is reason
      finalStartDate = halfDayPeriod;
      finalEndDate = startDate;
      finalReason = endDate;
      finalLeaveType = 'casual'; // default
      finalHalfDayPeriod = null;
      if (durationType === 'Single-Day') {
        finalDurationType = 'full_day';
      } else if (durationType === 'Multi-Day') {
        finalDurationType = 'multi_day';
      }
    }

    const reqRef = firestore().collection('leaveRequests').doc();
    const resolvedEndDate = finalDurationType === 'multi_day' ? finalEndDate : finalStartDate;
    const daysRequested = this.calculateDaysRequested(finalDurationType, finalStartDate, resolvedEndDate);
    await reqRef.set({
      id:            reqRef.id,
      employeeId,
      employeeName,
      durationType:  finalDurationType,
      halfDayPeriod: finalDurationType === 'half_day' ? finalHalfDayPeriod : null,
      startDate:     finalStartDate,
      endDate:       resolvedEndDate,
      leaveType:     finalLeaveType || 'casual',
      reason:        (finalReason || '').trim(),
      daysRequested,
      status:        'pending',
      createdAt:     firestore.FieldValue.serverTimestamp(),
      reviewedBy:    null,
      reviewedAt:    null,
      // Legacy compat
      date:          finalStartDate,
    });
    const durationLabel = durationType === 'half_day' ? 'Half Day' : durationType === 'multi_day' ? 'Multi Day' : 'Full Day';
    await this.createAdminAlert({
      type:           'leave_request',
      employeeId,
      employeeName,
      date:           startDate,
      message:        `${employeeName} requested ${durationLabel} ${leaveType} leave for ${startDate}`,
      leaveRequestId: reqRef.id,
    });
    return reqRef.id;
  }

  /**
   * Approve or reject a leave request.
   * Also marks the corresponding leave_request admin alert as read.
   */
  async resolveRequest(requestId, status, adminRemark = null, reviewedBy = null) {
    await firestore().collection('leaveRequests').doc(requestId).update({
      status,
      adminRemark:  adminRemark?.trim() || null,
      reviewedBy,
      reviewedAt:   firestore.FieldValue.serverTimestamp(),
    });
    // Mark corresponding leave_request alerts as read
    const alertSnap = await firestore()
      .collection('adminAlerts')
      .where('leaveRequestId', '==', requestId)
      .get();
    if (!alertSnap.empty) {
      const batch = firestore().batch();
      alertSnap.docs.forEach(d => batch.update(d.ref, { read: true }));
      await batch.commit();
    }
  }

  /** Real-time: all requests ordered newest-first (for admin view) */
  subscribeAllRequests(callback) {
    return firestore()
      .collection('leaveRequests')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .onSnapshot(
        snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
        err  => { console.error('[LeaveService] subscribeAllRequests:', err); callback([]); },
      );
  }

  /** Real-time: count of pending requests (for tab badge) */
  subscribePendingCount(callback) {
    return firestore()
      .collection('leaveRequests')
      .where('status', '==', 'pending')
      .onSnapshot(
        snap => callback(snap.size),
        _    => callback(0),
      );
  }

  /** Fetch all leave requests for an employee (for history screen) */
  async getEmployeeLeaveHistory(employeeId, limitCount = 60) {
    // No orderBy in Firestore query — avoids needing a composite index.
    // Sort client-side instead.
    const snap = await firestore()
      .collection('leaveRequests')
      .where('employeeId', '==', employeeId)
      .limit(limitCount)
      .get();
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    docs.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() ?? 0;
      const bTime = b.createdAt?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
    return docs;
  }

  /** Real-time: employee's approved leave requests */
  subscribeEmployeeLeaves(employeeId, callback) {
    return firestore()
      .collection('leaveRequests')
      .where('employeeId', '==', employeeId)
      .where('status', '==', 'approved')
      .onSnapshot(
        snap => {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          callback(list);
        },
        err => {
          console.warn('[LeaveService] subscribeEmployeeLeaves:', err.message);
          callback([]);
        }
      );
  }

  /** Real-time: employee's request that covers a specific date (handles multi-day leaves) */
  subscribeEmployeeDateRequest(employeeId, date, callback) {
    // Fetch the employee's last 20 requests without a date filter — avoids needing
    // a composite index on (employeeId + startDate range) — then resolve client-side.
    // Employees rarely accumulate more than 20 requests so this is safe.
    return firestore()
      .collection('leaveRequests')
      .where('employeeId', '==', employeeId)
      .limit(20)
      .onSnapshot(
        snap => {
          const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          // Sort newest first, then find the first request whose date window covers today.
          // For Single/Half-Day leaves startDate == endDate == date.
          // For Multi-Day leaves the window is [startDate, endDate] inclusive.
          const active = docs
            .sort((a, b) => {
              const aT = a.createdAt?.toMillis?.() ?? 0;
              const bT = b.createdAt?.toMillis?.() ?? 0;
              return bT - aT;
            })
            .find(r => {
              const start = r.startDate ?? r.date;
              const end   = r.endDate   ?? r.date ?? r.startDate;
              if (!start) return false;
              return start <= date && end >= date;
            });
          callback(active ?? null);
        },
        _ => callback(null),
      );
  }


  // ── Admin Alerts ────────────────────────────────────────────────────

  async createAdminAlert({ type, employeeId, employeeName, date, message, leaveRequestId = null }) {
    await firestore().collection('adminAlerts').add({
      type,
      employeeId,
      employeeName,
      date,
      message,
      leaveRequestId,
      read:      false,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
  }

  /** Real-time: unread admin alerts (for Requests screen) */
  subscribeUnreadAlerts(callback) {
    // No orderBy — avoids needing a composite index on adminAlerts(read, createdAt).
    // Sort client-side after each snapshot.
    return firestore()
      .collection('adminAlerts')
      .where('read', '==', false)
      .limit(200)
      .onSnapshot(
        snap => {
          const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          docs.sort((a, b) => {
            const aTime = a.createdAt?.toMillis?.() ?? 0;
            const bTime = b.createdAt?.toMillis?.() ?? 0;
            return bTime - aTime;
          });
          callback(docs);
        },
        err => { console.error('[LeaveService] subscribeUnreadAlerts:', err); callback([]); },
      );
  }

  /** Real-time: count of unread alerts (for tab badge) */
  subscribeUnreadAlertsCount(callback) {
    return firestore()
      .collection('adminAlerts')
      .where('read', '==', false)
      .onSnapshot(
        snap => callback(snap.size),
        _    => callback(0),
      );
  }

  async dismissAlert(alertId) {
    await firestore().collection('adminAlerts').doc(alertId).update({ read: true });
  }

  async dismissAllAlerts() {
    const snap = await firestore()
      .collection('adminAlerts')
      .where('read', '==', false)
      .get();
    if (snap.empty) return;
    const batch = firestore().batch();
    snap.docs.forEach(d => batch.update(d.ref, { read: true }));
    await batch.commit();
  }
}

export default new LeaveService();
