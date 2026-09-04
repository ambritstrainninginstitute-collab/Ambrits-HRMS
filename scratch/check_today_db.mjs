import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc } from 'firebase/firestore';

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
const db = getFirestore(app);

async function run() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  console.log(`=== CHECKING HIKVISION LOGS & TODAY'S RECORDS ===`);
  console.log(`Target Date Key: ${todayKey}`);

  // 1. Check raw hikvisionLogs
  console.log("\n--- RECENT HIKVISION LOGS ---");
  try {
    const lSnap = await getDocs(collection(db, 'hikvisionLogs'));
    console.log(`Total Hikvision raw logs stored: ${lSnap.size}`);
    let countToday = 0;
    lSnap.forEach(d => {
      const data = d.data();
      const dt = data.dateTime || '';
      if (dt.includes(todayKey) || (data.timestamp && String(data.timestamp).includes(todayKey))) {
        countToday++;
        console.log(` [TODAY LOG] Emp #${data.employeeNo} (${data.employeeName}): ${dt} | Mapped: ${data.mapped}`);
      }
    });
    if (countToday === 0) {
      console.log(`No Hikvision logs found for today (${todayKey}). Showing last 5 stored logs:`);
      let list = [];
      lSnap.forEach(d => list.push(d.data()));
      list.slice(-5).forEach(data => {
        console.log(` - Emp #${data.employeeNo} (${data.employeeName || 'No Name'}): ${data.dateTime} | Mapped: ${data.mapped}`);
      });
    }
  } catch (err) {
    console.error('Error reading hikvisionLogs:', err.message);
  }

  // 2. Check today's attendance records
  console.log(`\n--- ATTENDANCE RECORDS FOR ${todayKey} ---`);
  try {
    const tSnap = await getDocs(collection(db, 'attendance', todayKey, 'records'));
    console.log(`Records count for ${todayKey}: ${tSnap.size}`);
    tSnap.forEach(d => {
      const data = d.data();
      console.log(` - Employee: ${data.employeeName} (${data.employeeId || d.id}) | Status: ${data.status} | In: ${data.checkInTime} | Out: ${data.checkOutTime || 'ACTIVE'}`);
    });
  } catch (err) {
    console.error('Error reading today attendance:', err.message);
  }

  // 3. Check all date documents under /attendance
  console.log(`\n--- ALL DATES IN FIRESTORE /attendance ---`);
  try {
    const aSnap = await getDocs(collection(db, 'attendance'));
    console.log(`Total date documents: ${aSnap.size}`);
    aSnap.forEach(d => {
      console.log(` Date Document: ${d.id}`);
    });
  } catch (err) {
    console.error('Error reading attendance collection:', err.message);
  }

  process.exit(0);
}

run();
