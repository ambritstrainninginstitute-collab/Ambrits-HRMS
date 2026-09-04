const https = require('https');

const PROJECT_ID = 'ambrits-attendance';

function fetchCollection(path) {
  return new Promise((resolve, reject) => {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${path}`;
    https.get(url, { rejectUnauthorized: false }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function run() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  console.log(`=== FIRESTORE REST API CHECK ===`);
  console.log(`Today Date Key: ${todayKey}`);

  // 1. Fetch hikvisionLogs
  console.log('\n--- HIKVISION RAW LOGS ---');
  const logsData = await fetchCollection('hikvisionLogs');
  const logDocs = logsData.documents || [];
  console.log(`Total hikvisionLogs in DB: ${logDocs.length}`);
  let todayLogs = 0;
  logDocs.forEach(doc => {
    const f = doc.fields || {};
    const empNo = f.employeeNo?.stringValue || f.employeeNo?.integerValue || '—';
    const empName = f.employeeName?.stringValue || '—';
    const dt = f.dateTime?.stringValue || '';
    const mapped = f.mapped?.booleanValue;
    if (dt.includes(todayKey)) {
      todayLogs++;
      console.log(` [TODAY LOG] Emp #${empNo} (${empName}): ${dt} | Mapped: ${mapped}`);
    }
  });
  if (todayLogs === 0 && logDocs.length > 0) {
    console.log(`No logs specifically for ${todayKey}. Showing most recent 5 logs in DB:`);
    logDocs.slice(-5).forEach(doc => {
      const f = doc.fields || {};
      console.log(` - Emp #${f.employeeNo?.stringValue || f.employeeNo?.integerValue} (${f.employeeName?.stringValue || 'No Name'}): ${f.dateTime?.stringValue} | Mapped: ${f.mapped?.booleanValue}`);
    });
  }

  // 2. Fetch today's attendance records
  console.log(`\n--- ATTENDANCE RECORDS FOR ${todayKey} ---`);
  const todayData = await fetchCollection(`attendance/${todayKey}/records`);
  const todayDocs = todayData.documents || [];
  console.log(`Total attendance records for ${todayKey}: ${todayDocs.length}`);
  todayDocs.forEach(doc => {
    const f = doc.fields || {};
    console.log(` - Emp: ${f.employeeName?.stringValue} (${f.employeeId?.stringValue}) | Status: ${f.status?.stringValue} | In: ${f.checkInTime?.stringValue} | Out: ${f.checkOutTime?.stringValue || 'ACTIVE'}`);
  });

  // 3. Fetch all date documents in /attendance
  console.log(`\n--- ALL DATES IN FIRESTORE /attendance ---`);
  const allAttData = await fetchCollection('attendance');
  const dateDocs = allAttData.documents || [];
  console.log(`Total date documents in /attendance: ${dateDocs.length}`);
  dateDocs.forEach(doc => {
    const parts = doc.name.split('/');
    console.log(` Date Document: ${parts[parts.length - 1]}`);
  });

  process.exit(0);
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
