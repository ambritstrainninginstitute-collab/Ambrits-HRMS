process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const https = require('https');
const agent = new https.Agent({ rejectUnauthorized: false });
const fs = require('fs');
const path = require('path');

const home = process.env.USERPROFILE || process.env.HOME;
const p1 = path.join(home, '.config', 'configstore', 'firebase-tools.json');
const config = JSON.parse(fs.readFileSync(p1, 'utf8'));
const refreshToken = config.tokens?.refresh_token;

const PROJECT = 'ambrits-attendance';

function httpsRequest(options, body) {
  return new Promise((resolve, reject) => {
    options.agent = agent;
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve(data); }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function getAccessToken() {
  const postData = new URLSearchParams({
    client_id: '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',
    client_secret: 'j9iVZfS8kkCEFUPaAeJV0sAi',
    grant_type: 'refresh_token',
    refresh_token: refreshToken
  }).toString();

  const res = await httpsRequest({
    hostname: 'oauth2.googleapis.com',
    path: '/token',
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(postData)
    }
  }, postData);

  return res.access_token;
}

async function fetchFirestore(token, pathStr) {
  const options = {
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents/${pathStr}`,
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };
  return await httpsRequest(options);
}

async function run() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  console.log(`Getting OAuth token for admin inspection...`);
  const token = await getAccessToken();
  if (!token) {
    console.error('Could not obtain access token');
    process.exit(1);
  }
  console.log(`Access Token acquired successfully.`);

  console.log(`\n=== CHECKING FIRESTORE WITH ADMIN AUTH ===`);
  console.log(`Today Date Key: ${todayKey} | System Time: ${now.toISOString()}`);

  // 1. Fetch raw hikvisionLogs
  console.log('\n--- 1. HIKVISION RAW LOGS ---');
  const logsData = await fetchFirestore(token, 'hikvisionLogs?pageSize=100');
  const logDocs = logsData.documents || [];
  console.log(`Total hikvisionLogs in DB: ${logDocs.length}`);
  
  let todayCount = 0;
  logDocs.forEach(doc => {
    const f = doc.fields || {};
    const empNo = f.employeeNo?.stringValue || f.employeeNo?.integerValue || '—';
    const empName = f.employeeName?.stringValue || '—';
    const dt = f.dateTime?.stringValue || '';
    const ts = f.timestamp?.timestampValue || '';
    const mapped = f.mapped?.booleanValue;
    
    if (dt.includes(todayKey) || ts.includes(todayKey)) {
      todayCount++;
      console.log(` [TODAY LOG] Emp #${empNo} (${empName}) | DateTime: ${dt} | StoredAt: ${ts} | Mapped: ${mapped}`);
    }
  });

  if (todayCount === 0) {
    console.log(`No Hikvision logs found specifically for today (${todayKey}). Most recent 10 logs stored in DB:`);
    logDocs.slice(-10).reverse().forEach(doc => {
      const f = doc.fields || {};
      const empNo = f.employeeNo?.stringValue || f.employeeNo?.integerValue || '—';
      const empName = f.employeeName?.stringValue || '—';
      const dt = f.dateTime?.stringValue || 'no-dateTime';
      const ts = f.timestamp?.timestampValue || 'no-ts';
      console.log(` - Emp #${empNo} (${empName}) | DateTime: ${dt} | StoredAt: ${ts}`);
    });
  }

  // 2. Fetch today's attendance records
  console.log(`\n--- 2. ATTENDANCE RECORDS FOR TODAY (${todayKey}) ---`);
  const todayData = await fetchFirestore(token, `attendance/${todayKey}/records`);
  const todayDocs = todayData.documents || [];
  console.log(`Attendance records for today (${todayKey}): ${todayDocs.length}`);
  todayDocs.forEach(doc => {
    const f = doc.fields || {};
    const name = f.employeeName?.stringValue || f.name?.stringValue || '—';
    const status = f.status?.stringValue || '—';
    const checkIn = f.checkInTime?.stringValue || '—';
    const checkOut = f.checkOutTime?.stringValue || 'ACTIVE (NOT CHECKED OUT)';
    const platform = f.platform?.stringValue || '—';
    console.log(` - Employee: ${name} | Status: ${status} | Platform: ${platform} | In: ${checkIn} | Out: ${checkOut}`);
  });

  // 3. List recent date documents in /attendance
  console.log(`\n--- 3. ALL DATE DOCUMENTS IN /attendance COLLECTION ---`);
  const allAttData = await fetchFirestore(token, 'attendance');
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
