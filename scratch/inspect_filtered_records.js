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
    
    // Fetch today's records
    const attSnap = await getDocs(collection(db, 'attendance', todayKey, 'records'));
    const records = attSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Fetch approved leaves
    const leavesSnap = await getDocs(query(collection(db, 'leaveRequests'), where('status', '==', 'approved')));
    const approvedLeaves = leavesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Combine them like AdminDashboard.js does
    const list = [...records];
    const checkedInEmployeeIds = new Set(records.map(r => r.employeeId));

    approvedLeaves.forEach(leave => {
      const sDate = leave.startDate || leave.date;
      const eDate = leave.endDate || sDate;
      if (sDate && eDate && sDate <= todayKey && eDate >= todayKey) {
        if (!checkedInEmployeeIds.has(leave.employeeId)) {
          list.push({
            id: `virtual_leave_${leave.id}_${leave.employeeId}`,
            employeeId: leave.employeeId,
            employeeName: leave.employeeName,
            workStatus: 'on_leave',
            status: 'present',
            checkInTime: null,
            checkOutTime: null,
            isVirtual: true,
            startDate: sDate,
            endDate: eDate,
            leaveType: leave.type || 'Casual',
          });
        }
      }
    });

    console.log(`\n--- LIST OF 'on_leave' ITEMS in combinedRecords (Total: ${list.filter(r => r.workStatus === 'on_leave').length}) ---`);
    list.filter(r => r.workStatus === 'on_leave').forEach(item => {
      console.log('Item:', JSON.stringify(item, null, 2));
    });

  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
}

run();
