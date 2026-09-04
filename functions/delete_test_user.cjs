/**
 * Script to completely remove TEST USER (emp_TEST01 / AMB-006) and all associated records from Firebase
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

async function main() {
  const token = await getToken();
  console.log('1. Deleting Firestore user profile /users/emp_TEST01...');

  // 1. Delete /users/emp_TEST01 document
  await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents/users/emp_TEST01`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('   User doc /users/emp_TEST01 deleted.');

  // 2. Query and delete all attendance records for emp_TEST01 / AMB-006 / TEST01
  console.log('\n2. Querying all attendance records for TEST USER...');
  const res = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`,
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }, JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }]
    }
  }));

  let deletedRecords = 0;
  for (const item of res) {
    if (!item.document) continue;
    const docPath = item.document.name;
    const fields = item.document.fields || {};
    const empId = fields.employeeId?.stringValue || '';
    const userId = fields.userId?.stringValue || '';
    const name = fields.employeeName?.stringValue || '';

    if (empId === 'AMB-006' || userId === 'emp_TEST01' || name.toLowerCase().includes('test user')) {
      console.log(`   Deleting record: ${docPath}`);
      await httpsRequest({
        hostname: 'firestore.googleapis.com',
        path: `/v1/${docPath}`,
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      deletedRecords++;
    }
  }

  console.log(`\n==============================================`);
  console.log(`PURGED TEST USER COMPLETELY (${deletedRecords} ATTENDANCE RECORDS DELETED)!`);
  console.log(`==============================================`);
}

main().catch(console.error);
