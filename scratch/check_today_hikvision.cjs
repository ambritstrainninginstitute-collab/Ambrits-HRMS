const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'ambrits-attendance'
  });
}

const db = admin.firestore();

async function checkToday() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const utcTodayKey = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;

  console.log(`=== CHECKING HIKVISION LOGS & ATTENDANCE ===`);
  console.log(`Local Today: ${todayKey} | UTC Today: ${utcTodayKey} | System Time: ${now.toISOString()}`);

  // 1. Check raw hikvisionLogs (most recent 20)
  const logsSnap = await db.collection('hikvisionLogs').orderBy('timestamp', 'desc').limit(20).get();
  console.log(`\n--- RECENT HIKVISION LOGS (Total in DB: ${logsSnap.size}) ---`);
  if (logsSnap.empty) {
    console.log('No hikvisionLogs documents found.');
  } else {
    logsSnap.docs.forEach(doc => {
      const d = doc.data();
      const timeStr = d.timestamp?.toDate ? d.timestamp.toDate().toISOString() : d.dateTime || 'no-time';
      console.log(`[LOG] EmpNo: ${d.employeeNo} | Name: ${d.employeeName || '—'} | Verify: ${d.verifyMode || d.eventType} | LogTime: ${d.dateTime} | StoredAt: ${timeStr}`);
    });
  }

  // 2. Check today's attendance records for local dateKey
  console.log(`\n--- ATTENDANCE RECORDS FOR LOCAL DATE (${todayKey}) ---`);
  const localRecsSnap = await db.collection('attendance').doc(todayKey).collection('records').get();
  console.log(`Local Date (${todayKey}) Record Count: ${localRecsSnap.size}`);
  localRecsSnap.docs.forEach(doc => {
    const d = doc.data();
    console.log(`- Emp: ${d.employeeName} (${d.employeeId || doc.id}) | Status: ${d.status} | In: ${d.checkInTime} | Out: ${d.checkOutTime || 'ACTIVE'}`);
  });

  // 3. Check UTC dateKey if different
  if (utcTodayKey !== todayKey) {
    console.log(`\n--- ATTENDANCE RECORDS FOR UTC DATE (${utcTodayKey}) ---`);
    const utcRecsSnap = await db.collection('attendance').doc(utcTodayKey).collection('records').get();
    console.log(`UTC Date (${utcTodayKey}) Record Count: ${utcRecsSnap.size}`);
    utcRecsSnap.docs.forEach(doc => {
      const d = doc.data();
      console.log(`- Emp: ${d.employeeName} (${d.employeeId || doc.id}) | Status: ${d.status} | In: ${d.checkInTime} | Out: ${d.checkOutTime || 'ACTIVE'}`);
    });
  }

  // 4. List all date documents in /attendance
  const allAttSnap = await db.collection('attendance').get();
  console.log(`\n--- ALL DATES IN FIRESTORE /attendance (${allAttSnap.size}) ---`);
  allAttSnap.docs.forEach(doc => {
    console.log(`Date: ${doc.id}`);
  });

  process.exit(0);
}

checkToday().catch(err => {
  console.error('Error running check:', err);
  process.exit(1);
});
