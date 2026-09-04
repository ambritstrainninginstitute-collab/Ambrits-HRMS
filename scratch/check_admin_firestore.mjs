import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, getDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929",
  databaseURL: "https://ambrits-attendance-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function run() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  console.log(`=== AUTHENTICATING AS ADMIN ===`);
  try {
    const cred = await signInWithEmailAndPassword(auth, 'ambritstraininghub@gmail.com', 'REDACTED*');
    console.log(`Authenticated as admin UID: ${cred.user.uid} (${cred.user.email})`);
  } catch (err) {
    console.error('Admin Sign-in Error:', err.message);
    process.exit(1);
  }

  console.log(`\n=== CHECKING HIKVISION LOGS & TODAY'S RECORDS (${todayKey}) ===`);

  // 1. Check raw hikvisionLogs
  console.log('\n--- HIKVISION RAW LOGS ---');
  try {
    const lSnap = await getDocs(collection(db, 'hikvisionLogs'));
    console.log(`Total hikvisionLogs in DB: ${lSnap.size}`);
    let todayLogs = 0;
    lSnap.forEach(d => {
      const data = d.data();
      const dt = data.dateTime || '';
      const ts = data.timestamp ? (data.timestamp.toDate ? data.timestamp.toDate().toISOString() : String(data.timestamp)) : '';
      if (dt.includes(todayKey) || ts.includes(todayKey)) {
        todayLogs++;
        console.log(` [TODAY LOG] Emp #${data.employeeNo} (${data.employeeName}): ${dt} | Mapped: ${data.mapped}`);
      }
    });
    if (todayLogs === 0 && lSnap.size > 0) {
      console.log(`No Hikvision logs for today (${todayKey}). Most recent 10 logs stored in DB:`);
      let list = [];
      lSnap.forEach(d => list.push(d.data()));
      list.slice(-10).forEach(data => {
        console.log(` - Emp #${data.employeeNo} (${data.employeeName || 'No Name'}): dateTime="${data.dateTime}" | autoProv=${data.autoProvisioned}`);
      });
    }
  } catch (err) {
    console.error('Error fetching hikvisionLogs:', err.message);
  }

  // 2. Check today's attendance records
  console.log(`\n--- ATTENDANCE RECORDS FOR TODAY (${todayKey}) ---`);
  try {
    const tSnap = await getDocs(collection(db, 'attendance', todayKey, 'records'));
    console.log(`Attendance Records count for ${todayKey}: ${tSnap.size}`);
    tSnap.forEach(d => {
      const data = d.data();
      console.log(` - Emp: ${data.employeeName} (${data.employeeId || d.id}) | Status: ${data.status} | In: ${data.checkInTime} | Out: ${data.checkOutTime || 'ACTIVE'}`);
    });
  } catch (err) {
    console.error(`Error fetching attendance records for ${todayKey}:`, err.message);
  }

  // 3. List all dates in /attendance
  console.log(`\n--- ALL DATES IN FIRESTORE /attendance ---`);
  try {
    const aSnap = await getDocs(collection(db, 'attendance'));
    console.log(`Total date documents: ${aSnap.size}`);
    aSnap.forEach(d => {
      console.log(` Date Document: ${d.id}`);
    });
  } catch (err) {
    console.error('Error fetching attendance dates:', err.message);
  }

  process.exit(0);
}

run();
