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
  console.log(`Getting OAuth access token...`);
  const token = await getAccessToken();
  if (!token) {
    console.error('Could not get OAuth token');
    process.exit(1);
  }

  console.log(`\n=== SEARCHING HIKVISION LOGS FOR FINGERPRINT / VERIFY MODES ===`);
  const logsData = await fetchFirestore(token, 'hikvisionLogs?pageSize=100');
  const logDocs = logsData.documents || [];
  console.log(`Total raw Hikvision logs analyzed: ${logDocs.length}`);

  const verifyModeCounts = {};
  const fingerprintLogs = [];

  logDocs.forEach(doc => {
    const f = doc.fields || {};
    const empNo = f.employeeNo?.stringValue || f.employeeNo?.integerValue || '—';
    const empName = f.employeeName?.stringValue || '—';
    const dt = f.dateTime?.stringValue || '—';
    const verifyMode = f.verifyMode?.stringValue || f.verifyMode?.integerValue || 'unknown';

    verifyModeCounts[verifyMode] = (verifyModeCounts[verifyMode] || 0) + 1;

    if (String(verifyMode).toLowerCase().includes('finger') || String(verifyMode).toLowerCase().includes('fp')) {
      fingerprintLogs.push({ empNo, empName, dt, verifyMode });
    }
  });

  console.log(`\n--- SUMMARY OF VERIFICATION MODES IN DB ---`);
  console.log(JSON.stringify(verifyModeCounts, null, 2));

  console.log(`\n--- FINGERPRINT SPECIFIC LOGS (${fingerprintLogs.length}) ---`);
  if (fingerprintLogs.length === 0) {
    console.log('No logs specifically flagged with verifyMode="fingerPrint" yet in stored sample.');
  } else {
    fingerprintLogs.forEach(l => {
      console.log(` - Emp #${l.empNo} (${l.empName}) | DateTime: ${l.dt} | Mode: ${l.verifyMode}`);
    });
  }

  // Also check recent attendance records for platform or verifyMode
  console.log(`\n--- CHECKING ATTENDANCE RECORDS METADATA ---`);
  const datesData = await fetchFirestore(token, 'attendance');
  const dateDocs = datesData.documents || [];
  for (const dateDoc of dateDocs.slice(-3)) {
    const dateParts = dateDoc.name.split('/');
    const dateKey = dateParts[dateParts.length - 1];
    const recsData = await fetchFirestore(token, `attendance/${dateKey}/records`);
    const recDocs = recsData.documents || [];
    console.log(`Date: ${dateKey} (${recDocs.length} records)`);
    recDocs.forEach(rd => {
      const rf = rd.fields || {};
      console.log(`  - Emp: ${rf.employeeName?.stringValue} | In: ${rf.checkInTime?.stringValue} | Platform: ${rf.platform?.stringValue || 'biometric'} | VerifyMode: ${rf.verifyMode?.stringValue || 'default'}`);
    });
  }

  process.exit(0);
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
