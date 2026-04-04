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
} from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { LEAVE_REQUEST_STATUS } from '../config/constants';

const LEAVE_COLLECTION = 'leaveRequests';

class LeaveService {
  async submitRequest(userId, userName, { startDate, endDate, reason, type }) {
    const ref = await addDoc(collection(firestore, LEAVE_COLLECTION), {
      userId,
      userName,
      startDate,
      endDate,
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

  subscribeToAllRequests(callback) {
    const q = query(
      collection(firestore, LEAVE_COLLECTION),
      orderBy('createdAt', 'desc'),
    );
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }

  async updateStatus(requestId, status, adminRemark = '') {
    await updateDoc(doc(firestore, LEAVE_COLLECTION, requestId), {
      status,
      adminRemark: adminRemark || null,
      reviewedAt: serverTimestamp(),
    });
  }
}

export default new LeaveService();
