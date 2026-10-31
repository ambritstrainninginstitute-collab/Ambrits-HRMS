import { useEffect } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { firestore, functions } from '../../../config/firebase';

// Every employee shares one password (the client's rule). People the biometric machine adds on its own get a different
// one from the cloud function, so while HRMS is open as admin this sets the shared one on each such new hire, once.
// It uses the already-deployed resetEmployeePassword callable; the cloud function that creates the account is not touched.
export const SHARED_EMPLOYEE_PASSWORD = 'Employee@123';

export async function applySharedPassword(uid) {
  await httpsCallable(functions, 'resetEmployeePassword')({ targetUserId: uid, newPassword: SHARED_EMPLOYEE_PASSWORD });
  await updateDoc(doc(firestore, 'users', uid), { sharedPasswordSet: true });
}

// Exported for tests: handles one snapshot of "machine-created users", skipping those already done or already tried.
export function handleNewHires(docs, tried, { onApplied, onFailed } = {}) {
  docs.forEach((d) => {
    const data = d.data();
    if (data.sharedPasswordSet || tried.has(d.id)) return;
    tried.add(d.id); // a failure is retried next time HRMS is opened, not in a loop
    applySharedPassword(d.id).then(() => onApplied?.(data.name || d.id)).catch((e) => {
      console.warn('[SharedPassword] could not set the shared password for', d.id, e?.message || e);
      onFailed?.(data.name || d.id, e);
    });
  });
}

export default function useSharedPasswordForNewHires({ enabled = true, ...callbacks } = {}) {
  useEffect(() => {
    if (!enabled) return undefined;
    const tried = new Set();
    return onSnapshot(
      query(collection(firestore, 'users'), where('autoProvisionedFromHikvision', '==', true)),
      (snap) => handleNewHires(snap.docs, tried, callbacks),
      (e) => console.warn('[SharedPassword] watch failed:', e?.message || e),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
