import { collection, doc, getDoc, getDocs, limit, query, updateDoc, where } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';

// The employee app decides whether to show "WFH Check In" from the person's LOGIN record (users/{uid}.allowWFH). The HRMS
// profile keeps its own copy, so a change made in the HRMS profile is copied across here. The login record is found by any id
// the HRMS entry carries, then by employee id, then by email. Returns the uid it updated, or null when the person has no login
// (nothing to update).
export async function syncWfhToLogin(emp, allow) {
  const value = Boolean(allow);
  for (const id of [...new Set([emp?.attendanceUid, emp?.uid, emp?.id].filter(Boolean).map(String))]) {
    const ref = doc(firestore, 'users', id);
    if ((await getDoc(ref)).exists()) { await updateDoc(ref, { allowWFH: value }); return id; }
  }
  for (const [field, val] of [['employeeId', emp?.employeeId], ['email', (emp?.email || '').trim().toLowerCase()]]) {
    if (!val) continue;
    const snap = await getDocs(query(collection(firestore, 'users'), where(field, '==', val), limit(1)));
    if (!snap.empty) { await updateDoc(snap.docs[0].ref, { allowWFH: value }); return snap.docs[0].id; }
  }
  return null;
}
