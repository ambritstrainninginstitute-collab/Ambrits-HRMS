import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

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
  console.log("=== CHECKING ALL USERS ===");
  const uSnap = await getDocs(collection(db, 'users'));
  console.log(`Users total count: ${uSnap.size}`);
  uSnap.forEach(d => {
    const data = d.data();
    console.log(`User: ${data.name} | Role: ${data.role} | hikvisionId: "${data.hikvisionId}" | email: ${data.email}`);
  });

  console.log("\n=== CHECKING ATTENDANCE FOR YESTERDAY (2026-07-31) ===");
  const ySnap = await getDocs(collection(db, 'attendance', '2026-07-31', 'records'));
  console.log(`Yesterday (2026-07-31) total records: ${ySnap.size}`);
  ySnap.forEach(d => {
    const data = d.data();
    console.log(` - Employee: ${data.employeeName} (${data.userId}) | Status: ${data.status} | CheckIn: ${data.checkInTime} | CheckOut: ${data.checkOutTime}`);
  });

  console.log("\n=== CHECKING ATTENDANCE FOR TODAY (2026-08-01) ===");
  const tSnap = await getDocs(collection(db, 'attendance', '2026-08-01', 'records'));
  console.log(`Today (2026-08-01) total records: ${tSnap.size}`);
  tSnap.forEach(d => {
    const data = d.data();
    console.log(` - Employee: ${data.employeeName} (${data.userId}) | Status: ${data.status} | CheckIn: ${data.checkInTime} | CheckOut: ${data.checkOutTime}`);
  });

  console.log("\n=== CHECKING HIKVISION RAW LOGS ===");
  const lSnap = await getDocs(collection(db, 'hikvisionLogs'));
  console.log(`Hikvision raw logs stored total: ${lSnap.size}`);
  let todayCount = 0, yestCount = 0;
  lSnap.forEach(d => {
    const data = d.data();
    const dt = data.dateTime || '';
    if (dt.includes('2026-08-01')) {
      todayCount++;
      console.log(`  [TODAY LOG] Emp #${data.employeeNo} (${data.employeeName}): ${dt} (Mapped: ${data.mapped})`);
    } else if (dt.includes('2026-07-31')) {
      yestCount++;
      console.log(`  [YEST LOG] Emp #${data.employeeNo} (${data.employeeName}): ${dt} (Mapped: ${data.mapped})`);
    }
  });

  console.log(`\nSummary: Today logs = ${todayCount}, Yesterday logs = ${yestCount}`);
  process.exit(0);
}

run().catch(err => {
  console.error("Error running check:", err);
  process.exit(1);
});
