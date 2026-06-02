/**
 * Maintenance script for ambrits-attendance
 * Automatically checks out employees who forgot to clock out.
 * 
 * Run: node maintenance.js [dateKey]
 * Example: node maintenance.js 2024-05-13
 */

const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, getDocs, doc, updateDoc, query, where, Timestamp } = require('firebase/firestore');

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  storageBucket:     'ambrits-attendance.firebasestorage.app',
  messagingSenderId: '847313092876',
  appId:             '1:847313092876:web:3108606c923cce6adf8929',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function run() {
  const dateKey = process.argv[2] || new Date().toISOString().split('T')[0];
  console.log(`🚀 Running auto-checkout maintenance for: ${dateKey}`);

  try {
    // 1. Sign in as admin
    await signInWithEmailAndPassword(
  auth,
  process.env.MAINTENANCE_ADMIN_EMAIL || (() => { throw new Error('Missing MAINTENANCE_ADMIN_EMAIL'); })(),
  process.env.MAINTENANCE_ADMIN_PASSWORD || (() => { throw new Error('Missing MAINTENANCE_ADMIN_PASSWORD'); })()
);
    console.log('✅ Admin authenticated');

    // 2. Query records that are still 'working' or have no checkout time
    const recordsRef = collection(db, 'attendance', dateKey, 'records');
    const q = query(recordsRef, where('workStatus', '==', 'working'));
    const snap = await getDocs(q);

    if (snap.empty) {
      console.log('ℹ️ No active sessions found for this date.');
      process.exit(0);
    }

    console.log(`📦 Found ${snap.size} active sessions. Closing...`);

    for (const d of snap.docs) {
      const rec = d.data();
      
      // Calculate a fallback checkout time (e.g., 8 PM of that day)
      const outDate = new Date(`${dateKey}T20:00:00`);
      const checkInMs = rec.checkInTimeMs || (rec.checkInTime?.toDate ? rec.checkInTime.toDate().getTime() : new Date(rec.checkInTime).getTime());
      
      let totalHrs = 0;
      if (checkInMs) {
        const diffMs = outDate.getTime() - checkInMs;
        totalHrs = parseFloat(Math.max(0, diffMs / (1000 * 60 * 60)).toFixed(2));
      }

      await updateDoc(d.ref, {
        checkOutTime:   Timestamp.fromDate(outDate),
        checkOutTimeMs: outDate.getTime(),
        totalHours:     totalHrs,
        workStatus:     'offline',
        correctionReason: '[SYSTEM] Automated Midnight Checkout',
        missedCheckout: true,
      });
      console.log(`   ✓ ${rec.userName || rec.employeeName || d.id} checked out.`);
    }

    console.log('\n✅ Maintenance complete!');
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
  process.exit(0);
}

run();
