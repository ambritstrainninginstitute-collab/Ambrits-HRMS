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
const db = getFirestore(app);

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const r = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${r}`;
}

async function run() {
  try {
    await signInWithEmailAndPassword(getAuth(app), 'seed_admin@ambrits.test', 'Test@1234');
    const todayKey = getTodayKey();
    const snap = await getDocs(collection(db, 'leaveRequests'));
    
    console.log("Raw Active Approved Leave Documents in Firestore:");
    snap.forEach(d => {
      const data = d.data();
      const sDate = data.startDate || data.date;
      const eDate = data.endDate || sDate;
      if (data.status === 'approved' && sDate <= todayKey && eDate >= todayKey) {
        console.log(`Document ID: ${d.id}`);
        console.log(`  employeeName: ${data.employeeName}`);
        console.log(`  employeeId:   ${data.employeeId}`);
        console.log(`  status:       ${data.status}`);
        console.log(`  type:         ${data.type}`);
        console.log(`  date:         ${data.date}`);
        console.log(`  startDate:    ${data.startDate}`);
        console.log(`  endDate:      ${data.endDate}`);
        console.log(`  -------------------------------`);
      }
    });
  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
}

run();
