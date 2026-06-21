import {
  collection,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  orderBy,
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

  async submitRequest(userId, userName, { startDate, endDate, reason, type, date }) {
    const ref = await addDoc(collection(firestore, LEAVE_COLLECTION), {
      employeeId:   userId,
      employeeName: userName,
      userId,
      userName,
      startDate:   startDate || date,
      endDate:     endDate   || date,
      date:        date      || startDate,
      reason,
      type:      type || 'annual',
      status:    LEAVE_REQUEST_STATUS.PENDING,
      createdAt: serverTimestamp(),
      adminRemark: null,
    });
    return ref.id;
  }

  subscribeToMyRequests(userId, callback) {
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }

  // Subscribe to today's leave request for an employee (handles multi-day leaves)
  subscribeEmployeeDateRequest(userId, date, callback) {
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      where('userId', '==', userId),
    );
    return onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const active = docs
        .sort((a, b) => {
          const aT = a.createdAt?.toMillis?.() ?? 0;
          const bT = b.createdAt?.toMillis?.() ?? 0;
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
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      orderBy('createdAt', 'desc'),
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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
      orderBy('createdAt', 'desc'),
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }

  subscribeUnreadAlertsCount(callback) {
    const q = query(
      collection(firestore, ALERTS_COLLECTION),
      where('read', '==', false),
    );
    return onSnapshot(q, (snap) => callback(snap.size));
  }

  async dismissAlert(alertId) {
    await updateDoc(doc(firestore, ALERTS_COLLECTION, alertId), { read: true });
  }

  async dismissAllAlerts() {
    const q    = query(collection(firestore, ALERTS_COLLECTION), where('read', '==', false));
    const snap = await getDocs(q);
    const ops  = snap.docs.map((d) => updateDoc(d.ref, { read: true }));
    await Promise.all(ops);
  }

  async createAdminAlert({ type, employeeId, employeeName, date, message }) {
    await addDoc(collection(firestore, ALERTS_COLLECTION), {
      type,
      employeeId,
      employeeName,
      date,
      message,
      read:      false,
      createdAt: serverTimestamp(),
    });
  }
}

export default new LeaveService();
