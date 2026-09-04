const admin = require('firebase-admin');
admin.initializeApp({
  projectId: 'ambrits-attendance'
});

const db = admin.firestore();

async function check() {
  console.log("=== CHECKING ALL USERS IN FIRESTORE ===");
  const usersSnap = await db.collection('users').get();
  console.log(`Total users in DB: ${usersSnap.size}`);
  usersSnap.forEach(d => {
    const data = d.data();
    console.log(`- ID: ${d.id} | Name: ${data.name} | Role: ${data.role} | hikvisionId: "${data.hikvisionId}"`);
  });

  console.log("\n=== CHECKING ATTENDANCE RECORDS FOR YESTERDAY (2026-07-31) ===");
  const yestSnap = await db.collection('attendance').doc('2026-07-31').collection('records').get();
  console.log(`Yesterday (2026-07-31) records count: ${yestSnap.size}`);
  yestSnap.forEach(d => {
    const data = d.data();
    console.log(`- Employee: ${data.employeeName} (${data.userId}) | Status: ${data.status} | In: ${data.checkInTime} | Out: ${data.checkOutTime}`);
  });

  console.log("\n=== CHECKING ATTENDANCE RECORDS FOR TODAY (2026-08-01) ===");
  const todaySnap = await db.collection('attendance').doc('2026-08-01').collection('records').get();
  console.log(`Today (2026-08-01) records count: ${todaySnap.size}`);
  todaySnap.forEach(d => {
    const data = d.data();
    console.log(`- Employee: ${data.employeeName} (${data.userId}) | Status: ${data.status} | In: ${data.checkInTime} | Out: ${data.checkOutTime}`);
  });

  console.log("\n=== CHECKING ALL RAW HIKVISION LOGS FOR TODAY & YESTERDAY ===");
  const logsSnap = await db.collection('hikvisionLogs').get();
  console.log(`Total Hikvision raw logs stored: ${logsSnap.size}`);
  let todayCount = 0;
  let yestCount = 0;
  logsSnap.forEach(d => {
    const data = d.data();
    const dt = data.dateTime || '';
    if (dt.includes('2026-08-01')) {
      todayCount++;
      console.log(`  [TODAY 01-Aug] Emp: ${data.employeeName || data.employeeNo} (ID: ${data.employeeNo}) | Time: ${dt} | Mapped: ${data.mapped}`);
    } else if (dt.includes('2026-07-31')) {
      yestCount++;
      console.log(`  [YESTERDAY 31-Jul] Emp: ${data.employeeName || data.employeeNo} (ID: ${data.employeeNo}) | Time: ${dt} | Mapped: ${data.mapped}`);
    }
  });

  console.log(`\nRaw Logs Summary: Today = ${todayCount}, Yesterday = ${yestCount}`);
  process.exit(0);
}

check().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
