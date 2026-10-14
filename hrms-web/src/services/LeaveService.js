import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  serverTimestamp,
  getCountFromServer,
} from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { LEAVE_REQUEST_STATUS } from '../config/constants';

const LEAVE_COLLECTION  = 'leaveRequests';
const ALERTS_COLLECTION = 'adminAlerts';

class LeaveService {
  // ── Employee ──────────────────────────────────────────────────────

  async submitRequest(userId, userName, data) {
    // Overlap validation: reject if any pending/approved leave overlaps the requested range
    const existingSnap = await getDocs(
      query(collection(firestore, LEAVE_COLLECTION), where('employeeId', '==', userId))
    );
    const overlapping = existingSnap.docs.find(d => {
      const r = d.data();
      if (r.status === 'rejected') return false;
      const rStart = r.startDate || r.date;
      const rEnd = r.endDate || r.startDate || r.date;
      return rStart <= data.endDate && rEnd >= data.startDate;
    });
    if (overlapping) {
      throw new Error('You already have a leave request for these dates.');
    }

    const ref = await addDoc(collection(firestore, LEAVE_COLLECTION), {
      employeeId:   userId,
      employeeName: userName,
      userId,
      userName,
      startDate:   data.startDate,
      endDate:     data.endDate,
      date:        data.startDate,
      reason:      data.reason,
      leaveType:   data.leaveType || 'casual',
      type:        data.leaveType || 'casual', // fallback
      halfDay:     data.halfDay || false,
      halfDayPeriod: data.halfDayPeriod || null,
      totalDays:   data.totalDays || 0,
      status:    LEAVE_REQUEST_STATUS.PENDING,
      createdAt: serverTimestamp(),
      adminRemark: null,
    });
    return ref.id;
  }

  async applyLeave({ userId, userName, leaveType, durationType, halfDayPeriod, startDate, endDate, reason }) {
    return this.submitRequest(userId, userName, {
      startDate,
      endDate,
      reason,
      leaveType,
      halfDay: durationType === 'half_day',
      halfDayPeriod,
    });
  }

  subscribeToMyRequests(userId, callback) {
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      where('employeeId', '==', userId),
    );
    return onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const bTime = b.createdAt?.toMillis?.() ?? (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return bTime - aTime;
      });
      callback(docs);
    });
  }

  async getEmployeeLeaveHistory(userId, limitCount = 80) {
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      where('employeeId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  // Subscribe to today's leave request for an employee (handles multi-day leaves)
  subscribeEmployeeDateRequest(userId, date, callback) {
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      where('employeeId', '==', userId),
    );
    return onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const active = docs
        .sort((a, b) => {
          const aT = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0);
          const bT = b.createdAt?.toMillis?.() ?? (b.createdAt ? new Date(b.createdAt).getTime() : 0);
          return bT - aT;
        })
        .find((r) => {
          const start = r.startDate || r.date;
          const end   = r.endDate   || r.date || r.startDate;
          if (!start) return false;
          return start <= date && end >= date;
        });
      callback(active || null);
    });
  }

  // ── Admin ─────────────────────────────────────────────────────────

  subscribeToAllRequests(callback) {
    const q = collection(firestore, LEAVE_COLLECTION);
    return onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const bTime = b.createdAt?.toMillis?.() ?? (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return bTime - aTime;
      });
      callback(docs);
    });
  }

  // Alias used by Android-style RequestsScreen
  subscribeAllRequests(callback) {
    return this.subscribeToAllRequests(callback);
  }

  subscribePendingCount(callback) {
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      where('status', '==', 'pending'),
    );
    return onSnapshot(q, (snap) => callback(snap.size));
  }

  async resolveRequest(requestId, status, adminRemark = '') {
    await updateDoc(doc(firestore, LEAVE_COLLECTION, requestId), {
      status,
      adminRemark: adminRemark || null,
      reviewedAt:  serverTimestamp(),
      resolvedAt:  serverTimestamp(),
    });
  }

  // Keep old name for compatibility
  async updateStatus(requestId, status, adminRemark = '') {
    return this.resolveRequest(requestId, status, adminRemark);
  }

  // ── Admin Alerts ──────────────────────────────────────────────────

  subscribeUnreadAlerts(callback) {
    const q = query(
      collection(firestore, ALERTS_COLLECTION),
      where('read', '==', false),
      limit(50)
    );
    return onSnapshot(q, (snap) => {
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      const docs = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter(a => {
          if (a.type === 'clock_drift') return false;
          const t = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0);
          return t === 0 || t >= sevenDaysAgo;
        });
      docs.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const bTime = b.createdAt?.toMillis?.() ?? (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return bTime - aTime;
      });
      callback(docs);
    }, (err) => {
      console.warn('subscribeUnreadAlerts error', err);
      callback([]);
    });
  }

  subscribeUnreadAlertsCount(callback) {
    const q = query(
      collection(firestore, ALERTS_COLLECTION),
      where('read', '==', false),
      limit(100)
    );
    return onSnapshot(q, (snap) => {
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      const valid = snap.docs.filter(d => {
        const data = d.data();
        if (data.type === 'clock_drift') return false;
        const t = data.createdAt?.toMillis?.() ?? (data.createdAt ? new Date(data.createdAt).getTime() : 0);
        return t === 0 || t >= sevenDaysAgo;
      });
      callback(valid.length);
    }, () => callback(0));
  }

  async dismissAlert(alertId) {
    try {
      await deleteDoc(doc(firestore, ALERTS_COLLECTION, alertId));
    } catch (err) {
      console.error('[LeaveService] dismissAlert error:', err);
    }
  }

  async dismissAllAlerts() {
    try {
      const snap = await getDocs(collection(firestore, ALERTS_COLLECTION));
      const deleteOps = snap.docs.map((d) => deleteDoc(d.ref));
      await Promise.all(deleteOps);
    } catch (err) {
      console.error('[LeaveService] dismissAllAlerts error:', err);
    }
  }

  async cleanOldAlerts() {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const q = query(
        collection(firestore, ALERTS_COLLECTION),
        limit(300)
      );
      const snap = await getDocs(q);
      const deletePromises = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        const created = data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt ? new Date(data.createdAt) : null);
        if (!created || created < sevenDaysAgo || data.read === true || data.type === 'clock_drift') {
          deletePromises.push(deleteDoc(d.ref));
        }
      });
      if (deletePromises.length > 0) {
        await Promise.all(deletePromises);
        console.log(`[cleanOldAlerts] Purged ${deletePromises.length} old/read/clock_drift alerts.`);
      }
    } catch (e) {
      console.warn('cleanOldAlerts error', e);
    }
  }
}

export default new LeaveService();
