/**
 * LeaveService — Firestore operations for leave requests and admin alerts.
 *
 * Collections:
 *   /leaveRequests/{id}
 *     employeeId     : string
 *     employeeName   : string
 *     date           : YYYY-MM-DD
 *     reason         : string
 *     status         : 'pending' | 'approved' | 'rejected'
 *     adminRemark    : string | null
 *     requestedAt    : Timestamp
 *     resolvedAt     : Timestamp | null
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
   * Submit a new leave request and create an admin alert.
   * Returns the new document ID.
   */
  async submitRequest(employeeId, employeeName, leaveType, startDate, endDate, reason) {
    const reqRef = firestore().collection('leaveRequests').doc();
    const finalEndDate = leaveType === 'Multi-Day' ? endDate : startDate;
    await reqRef.set({
      id:          reqRef.id,
      employeeId,
      employeeName,
      type:        leaveType,
      date:        startDate, // Fallback for older code
      startDate:   startDate,
      endDate:     finalEndDate,
      reason:      reason.trim(),
      status:      'pending',
      adminRemark: null,
      requestedAt: firestore.FieldValue.serverTimestamp(),
      resolvedAt:  null,
    });
    await this.createAdminAlert({
      type:           'leave_request',
      employeeId,
      employeeName,
      date:           startDate,
      message:        `${employeeName} requested ${leaveType} leave for ${startDate}`,
      leaveRequestId: reqRef.id,
    });
    return reqRef.id;
  }

  /**
   * Approve or reject a leave request.
   * Also marks the corresponding leave_request admin alert as read.
   */
  async resolveRequest(requestId, status, adminRemark = null) {
    await firestore().collection('leaveRequests').doc(requestId).update({
      status,
      adminRemark:  adminRemark?.trim() || null,
      resolvedAt:   firestore.FieldValue.serverTimestamp(),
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
      .orderBy('requestedAt', 'desc')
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
      const aTime = a.requestedAt?.toMillis?.() ?? 0;
      const bTime = b.requestedAt?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
    return docs;
  }

  /** Real-time: employee's request for a specific date */
  subscribeEmployeeDateRequest(employeeId, date, callback) {
    return firestore()
      .collection('leaveRequests')
      .where('employeeId', '==', employeeId)
      .where('date', '==', date)
      .limit(1)
      .onSnapshot(
        snap => callback(snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() }),
        _    => callback(null),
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
