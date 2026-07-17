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
    
    const usersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'employee')));
    console.log(`TOTAL EMPLOYEES: ${usersSnap.size}`);
    
    const attSnap = await getDocs(collection(db, 'attendance', todayKey, 'records'));
    console.log(`TODAY'S ATTENDANCE RECORDS COUNT: ${attSnap.size}`);
    attSnap.forEach(d => {
      const data = d.data();
      console.log(`  - ${data.employeeName} (${data.employeeId}): workStatus=${data.workStatus}, status=${data.status}`);
    });

    const leavesSnap = await getDocs(collection(db, 'leaveRequests'));
    let activeLeavesCount = 0;
    console.log("TODAY'S ACTIVE APPROVED LEAVES:");
    leavesSnap.forEach(d => {
      const data = d.data();
      const sDate = data.startDate || data.date;
      const eDate = data.endDate || sDate;
      if (data.status === 'approved' && sDate <= todayKey && eDate >= todayKey) {
        activeLeavesCount++;
        console.log(`  - ${data.employeeName}: ${sDate} to ${eDate} (${data.type}) [id=${d.id}]`);
      }
    });
    console.log(`TOTAL ACTIVE APPROVED LEAVES TODAY: ${activeLeavesCount}`);

  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
}

run();
