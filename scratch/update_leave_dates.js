/**
 * Migrate/Update missing 'date' fields in Firestore leaveRequests collection
 */
const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, getDocs, doc, updateDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  storageBucket:     'ambrits-attendance.firebasestorage.app',
  messagingSenderId: '847313092876',
  appId:             '1:847313092876:web:3108606c923cce6adf8929',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function run() {
  try {
    await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
    console.log('🔑 Authenticated.');

    const snap = await getDocs(collection(db, 'leaveRequests'));
    console.log(`Checking ${snap.size} leave requests...`);
    let updatedCount = 0;
    
    for (const d of snap.docs) {
      const data = d.data();
      if (!data.date) {
        const targetDate = data.startDate || data.endDate || '2026-06-08';
        console.log(`   Fixing document ${d.id} (${data.employeeName}): setting date = ${targetDate}`);
        await updateDoc(d.ref, { date: targetDate });
        updatedCount++;
      }
    }
    console.log(`🎉 Done! Updated ${updatedCount} documents.`);
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
  process.exit(0);
}

run();
