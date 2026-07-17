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

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const r = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${r}`;
}

async function run() {
  try {
    await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
    console.log('✅ Logged in.');

    const todayKey = getTodayKey();
    console.log('Today Key:', todayKey);

    const usersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'employee')));
    console.log(`\n--- EMPLOYEES in 'users' collection (Total: ${usersSnap.size}) ---`);
    const usersMap = {};
    usersSnap.forEach(d => {
      const data = d.data();
      usersMap[d.id] = data.name;
      console.log(`UID: ${d.id} | Name: ${data.name} | Email: ${data.email} | Dept: ${data.department}`);
    });

    const attSnap = await getDocs(collection(db, 'attendance', todayKey, 'records'));
    console.log(`\n--- TODAY'S ATTENDANCE RECORDS (Total: ${attSnap.size}) ---`);
    attSnap.forEach(d => {
      const data = d.data();
      console.log(`UID: ${d.id} | EmpID: ${data.employeeId} | Name: ${data.employeeName} | workStatus: ${data.workStatus} | status: ${data.status}`);
    });

    const leavesSnap = await getDocs(collection(db, 'leaveRequests'));
    console.log(`\n--- ALL LEAVE REQUESTS (Total: ${leavesSnap.size}) ---`);
    leavesSnap.forEach(d => {
      const data = d.data();
      const sDate = data.startDate || data.date;
      const eDate = data.endDate || sDate;
      const isApprovedForToday = data.status === 'approved' && sDate <= todayKey && eDate >= todayKey;
      console.log(`ID: ${d.id} | Name: ${data.employeeName} | Status: ${data.status} | Dates: ${sDate} to ${eDate} | type: ${data.type} | Active today? ${isApprovedForToday ? 'YES' : 'NO'}`);
    });

  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
}

run();
