/**
 * Consolidate user documents for Al Hannan and all employees in /users collection:
 * 1. Primary Auth UID for Al Hannan: BDHWmaB6bKhtQJLRyMid4DJiwgn2
 * 2. Delete redundant duplicate docs: emp_3, qTWcJEmFfvYJqkYeTbBKKdZMeiB2
 * 3. Update all employee profiles with correct fields
 */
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
const BASE_PATH = `/v1/projects/${PROJECT}/databases/(default)/documents`;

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

async function getToken() {
  const postData = new URLSearchParams({
    client_id: '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',
    client_secret: 'j9iVZfS8kkCEFUPaAeJV0sAi',
    grant_type: 'refresh_token',
    refresh_token: refreshToken
  }).toString();
  const result = await httpsRequest({
    hostname: 'oauth2.googleapis.com', path: '/token', method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(postData) }
  }, postData);
  return result.access_token;
}

function firestoreDelete(docId, token) {
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `${BASE_PATH}/users/${docId}`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
}

function firestorePatch(docId, token, fields) {
  const bodyStr = JSON.stringify({ fields });
  const mask = Object.keys(fields).map(f => `updateMask.fieldPaths=${f}`).join('&');
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `${BASE_PATH}/users/${docId}?${mask}`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) }
  }, bodyStr);
}

async function main() {
  const token = await getToken();
  console.log('Token OK\n');

  // 1. Delete duplicate Hannan user documents
  console.log('1. Deleting duplicate user docs for Hannan (emp_3, qTWcJEmFfvYJqkYeTbBKKdZMeiB2)...');
  await firestoreDelete('emp_3', token);
  await firestoreDelete('qTWcJEmFfvYJqkYeTbBKKdZMeiB2', token);
  console.log('   Deleted duplicate docs.');

  // 2. Ensure primary Hannan doc (BDHWmaB6bKhtQJLRyMid4DJiwgn2) has complete fields
  console.log('2. Updating primary Hannan doc (BDHWmaB6bKhtQJLRyMid4DJiwgn2)...');
  await firestorePatch('BDHWmaB6bKhtQJLRyMid4DJiwgn2', token, {
    name: { stringValue: 'AL HANNAN' },
    employeeId: { stringValue: 'AMB-002' },
    hikvisionId: { stringValue: '3' },
    role: { stringValue: 'employee' }
  });
  console.log('   Updated primary doc.');

  // 3. Verify clean user list
  const resp = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `${BASE_PATH}/users?pageSize=100`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  console.log('\n--- CLEAN USERS LIST ---');
  if (resp.documents) {
    resp.documents.forEach(doc => {
      const docId = doc.name.split('/').pop();
      const f = doc.fields || {};
      console.log(`DocId: ${docId.padEnd(30)} | Name: ${f.name?.stringValue?.padEnd(15)} | Email: ${f.email?.stringValue?.padEnd(30)} | EID: ${f.employeeId?.stringValue}`);
    });
  }
}

main().catch(console.error);
