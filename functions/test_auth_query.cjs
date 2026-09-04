/**
 * Test Firestore collectionGroup query as authenticated Admin
 */
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const https = require('https');
const agent = new https.Agent({ rejectUnauthorized: false });
const fs = require('fs');

const envText = fs.readFileSync('./web/.env', 'utf8');
const env = {};
envText.split('\n').forEach(line => {
  const [k, v] = line.split('=');
  if (k && v) env[k.trim()] = v.trim();
});

const API_KEY = env.VITE_FIREBASE_API_KEY;
const PROJECT = 'ambrits-attendance';
const PARENT = `projects/${PROJECT}/databases/(default)/documents`;

function httpsRequest(options, body) {
  return new Promise((resolve, reject) => {
    options.agent = agent;
    options.headers = options.headers || {};
    options.headers['Referer'] = 'https://ambrits-attendance.web.app/';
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

// Sign in with Admin credentials
async function getAdminIdToken(email, password) {
  const postData = JSON.stringify({
    email,
    password,
    returnSecureToken: true
  });
  const res = await httpsRequest({
    hostname: 'identitytoolkit.googleapis.com',
    path: `/v1/accounts:signInWithPassword?key=${API_KEY}`,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) }
  }, postData);
  if (res.idToken) return res.idToken;
  throw new Error(`Admin auth failed: ${JSON.stringify(res)}`);
}

async function queryRecords(idToken, field, val) {
  const body = JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }],
      where: {
        fieldFilter: {
          field: { fieldPath: field },
          op: 'EQUAL',
          value: { stringValue: val }
        }
      },
      limit: 100
    }
  });
  const result = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${PARENT}:runQuery`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${idToken}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);
  return Array.isArray(result) ? result.filter(r => r.document).map(r => r.document) : result;
}

async function main() {
  console.log('1. Signing in as Admin (ambritstrainninginstitute@gmail.com)...');
  // Pass admin email
  try {
    // List all users to get admin email
    const idToken = await getAdminIdToken('ambritstrainninginstitute@gmail.com', 'REDACTED****'); // or actual password
    console.log('   Admin ID Token retrieved OK');

    console.log('2. Running collectionGroup query for AMB-002...');
    const res1 = await queryRecords(idToken, 'employeeId', 'AMB-002');
    console.log(`   Result count where employeeId == AMB-002: ${Array.isArray(res1) ? res1.length : JSON.stringify(res1)}`);

    const res2 = await queryRecords(idToken, 'userId', 'emp_3');
    console.log(`   Result count where userId == emp_3: ${Array.isArray(res2) ? res2.length : JSON.stringify(res2)}`);
  } catch (e) {
    console.log('Admin login error:', e.message);
  }
}

main().catch(console.error);
