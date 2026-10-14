import { collection, doc, getDoc, getDocs, limit, query, updateDoc, where } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';

// The employee app decides whether to show "WFH Check In" from the person's LOGIN record (users/{uid}.allowWFH). The HRMS
// profile keeps its own copy, so a change made in the HRMS profile is copied across here. Returns the uid it updated, or null
// when the person has no login (nothing to update).
// The person's login (users/{uid}) behind an HRMS entry: by any id it carries, then employee id, then email. null = no login yet.
export async function findLoginUid(emp) {
  for (const id of [...new Set([emp?.attendanceUid, emp?.uid, emp?.id].filter(Boolean).map(String))]) {
    if ((await getDoc(doc(firestore, 'users', id))).exists()) return id;
  }
  for (const [field, val] of [['employeeId', emp?.employeeId], ['email', (emp?.email || '').trim().toLowerCase()]]) {
    if (!val) continue;
    const snap = await getDocs(query(collection(firestore, 'users'), where(field, '==', val), limit(1)));
    if (!snap.empty) return snap.docs[0].id;
  }
  return null;
}

export async function syncWfhToLogin(emp, allow) {
  const uid = await findLoginUid(emp);
  if (uid) await updateDoc(doc(firestore, 'users', uid), { allowWFH: Boolean(allow) });
  return uid;
}
