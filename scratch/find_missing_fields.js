/**
 * Find leaves with missing fields
 */
const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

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
    const snap = await getDocs(collection(db, 'leaveRequests'));
    snap.forEach(d => {
      const data = d.data();
      if (!data.startDate || !data.endDate) {
        console.log(`Missing fields in leave request ID: ${d.id}, Emp: ${data.employeeName}, Status: ${data.status}, Date: ${data.date}, StartDate: ${data.startDate}, EndDate: ${data.endDate}`);
      }
    });
  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
}

run();
