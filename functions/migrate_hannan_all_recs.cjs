/**
 * Script to migrate all 60 attendance records for Al Hannan so every record doc
 * has employeeId = "AMB-002" and userId = "BDHWmaB6bKhtQJLRyMid4DJiwgn2"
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
const PARENT = `projects/${PROJECT}/databases/(default)/documents`;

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

async function patchDoc(docPath, token, fields) {
  const mask = Object.keys(fields).map(k => `updateMask.fieldPaths=${k}`).join('&');
  const body = JSON.stringify({ fields });
  return await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${docPath}?${mask}`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);
}

async function main() {
  const token = await getToken();
  console.log('Fetching all records in database...');
  const queryBody = JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }],
      limit: 1000
    }
  });

  const res = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${PARENT}:runQuery`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(queryBody) }
  }, queryBody);

  if (Array.isArray(res)) {
    const docs = res.filter(r => r.document).map(r => r.document);
    let patchedCount = 0;

    for (const doc of docs) {
      const f = doc.fields || {};
      const name = f.employeeName?.stringValue || f.userName?.stringValue || '';
      const eid = f.employeeId?.stringValue || '';
      const uid = f.userId?.stringValue || '';
      const docId = doc.name.split('/').pop();

      if (name.toUpperCase().includes('HANNAN') || eid === 'AMB-002' || uid === 'emp_3' || docId === 'emp_3') {
        const patches = {};
        if (f.employeeId?.stringValue !== 'AMB-002') {
          patches.employeeId = { stringValue: 'AMB-002' };
        }
        if (f.userId?.stringValue !== 'BDHWmaB6bKhtQJLRyMid4DJiwgn2') {
          patches.userId = { stringValue: 'BDHWmaB6bKhtQJLRyMid4DJiwgn2' };
        }
        if (f.employeeName?.stringValue !== 'AL HANNAN') {
          patches.employeeName = { stringValue: 'AL HANNAN' };
        }

        if (Object.keys(patches).length > 0) {
          const docRelPath = doc.name.replace(`projects/${PROJECT}/databases/(default)/documents/`, '');
          await patchDoc(docRelPath, token, patches);
          patchedCount++;
          console.log(`Patched ${docRelPath}:`, Object.keys(patches).join(', '));
        }
      }
    }

    console.log(`\nDONE! Patched ${patchedCount} records for Al Hannan.`);
  }
}

main().catch(console.error);
