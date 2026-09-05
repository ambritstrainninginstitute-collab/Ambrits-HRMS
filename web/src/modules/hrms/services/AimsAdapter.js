// web/src/modules/hrms/services/AimsAdapter.js
// Lean read bridge → AIMS (ambrits-training-hub) Firestore.
// 3 operations: getStaff, listenIncentives, markIncentivePaid.
// Zero cost: direct client-side secondary Firebase app, no Cloud Functions.

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, addDoc } from 'firebase/firestore';

const AIMS_CONFIG = {
  apiKey:            import.meta.env.VITE_AIMS_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_AIMS_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_AIMS_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_AIMS_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_AIMS_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_AIMS_FIREBASE_APP_ID,
};

// Singleton secondary app — won't re-init on hot reload
function getAimsApp() {
  return getApps().find(a => a.name === 'aimsApp')
    || initializeApp(AIMS_CONFIG, 'aimsApp');
}

export function getAimsDb() {
  return getFirestore(getAimsApp());
}

export const isAimsConfigured = Boolean(
  AIMS_CONFIG.apiKey && AIMS_CONFIG.projectId
);

/**
 * Fetch all active AIMS staff (trainers + counselors).
 * Returns array of { uid, name, email, phone, role }
 */
export async function getAimsStaff() {
  if (!isAimsConfigured) return [];
  const { getDocs } = await import('firebase/firestore');
  const snap = await getDocs(
    query(collection(getAimsDb(), 'users'),
      where('role', 'in', ['counselor', 'trainer', 'super_admin']),
      where('isActive', '==', true)
    )
  );
  return snap.docs.map(d => ({
    uid: d.id,
    name: d.data().name,
    email: d.data().email,
    phone: d.data().phone,
    role: d.data().role,
  }));
}

/**
 * Real-time listener for a staff member's active AIMS incentives.
 * Calls callback({ totalIncentive, items }) on every update.
 * Returns unsubscribe function — call on cleanup.
 */
export function listenAimsIncentives(staffUid, callback) {
  if (!isAimsConfigured || !staffUid) {
    callback({ totalIncentive: 0, items: [] });
    return () => {};
  }

  const q = query(
    collection(getAimsDb(), 'incentives'),
    where('userId', '==', staffUid),
    where('status', 'in', ['Active', 'Pending'])
  );

  return onSnapshot(
    q,
    snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const totalIncentive = items.reduce((sum, i) => sum + (i.amount || 0), 0);
      callback({ totalIncentive, items });
    },
    err => {
      console.warn(`[AIMS Sync] Listener error for staff ${staffUid}:`, err?.message || err);
      callback({ totalIncentive: 0, items: [], error: err?.message });
    }
  );
}

/**
 * Mark AIMS incentive as Paid after HRMS processes salary.
 * Closes the loop so the counselor isn't paid twice.
 */
export async function markAimsIncentivePaid(incentiveId) {
  if (!isAimsConfigured || !incentiveId) return;
  await updateDoc(doc(getAimsDb(), 'incentives', incentiveId), {
    status: 'Paid',
    paidAt: serverTimestamp(),
  });
}

/**
 * Batch close all Active incentives for a staff member after payroll is marked Paid.
 */
export async function closeAllIncentivesForStaff(staffUid, incentiveIds = []) {
  if (!isAimsConfigured || !incentiveIds.length) return;
  await Promise.all(incentiveIds.map(id => markAimsIncentivePaid(id)));
}

/**
 * Post salary payout to AIMS expenses collection under "Salaries" category.
 * Completes client requirement: Sync salary expense directly to AIMS accounting.
 */
export async function postAimsSalaryExpense(employeeRow, netPay, cycle = 'August 2026') {
  if (!isAimsConfigured || !netPay) return;
  try {
    const expensesRef = collection(getAimsDb(), 'expenses');
    await addDoc(expensesRef, {
      title: `Faculty Salary - ${employeeRow.name} (${cycle})`,
      category: 'Salaries',
      amount: Number(netPay),
      paymentMode: 'Bank',
      expenseDate: new Date().toISOString().split('T')[0],
      description: `HRMS Auto-Posted Payout: ${employeeRow.employeeId} (${employeeRow.department})`,
      createdBy: 'HRMS_ENGINE',
      createdAt: serverTimestamp(),
    });
    console.log(`[AIMS Sync] Salary expense posted to AIMS for ${employeeRow.name}: ₹${netPay}`);
  } catch (err) {
    console.warn('[AIMS Sync] Failed to post salary expense to AIMS:', err?.message || err);
  }
}
