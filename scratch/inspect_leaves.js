/**
 * Inspect leave requests in Firestore
 */
const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, getDocs, query, where } = require('firebase/firestore');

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
    console.log('✅ Logged in.');

    const snap = await getDocs(collection(db, 'leaveRequests'));
    console.log(`Loaded ${snap.size} leave requests:`);
    snap.forEach(d => {
      console.log(`- ID: ${d.id}, Emp: ${d.data().employeeName}, Status: ${d.data().status}, Date: ${d.data().date}, StartDate: ${d.data().startDate}, EndDate: ${d.data().endDate}`);
    });
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
  process.exit(0);
}

run();
