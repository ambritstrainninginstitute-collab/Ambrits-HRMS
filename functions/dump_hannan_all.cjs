/**
 * Dump all 55 records of Al Hannan across all dates to inspect their exact fields!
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

async function main() {
  const token = await getToken();
  const body = JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }],
      limit: 500
    }
  });
  const result = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${PARENT}:runQuery`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);

  console.log('--- ALL RECORDS IN DATABASE FOR AL HANNAN ---');
  if (Array.isArray(result)) {
    const docs = result.filter(r => r.document).map(r => r.document);
    let count = 0;
    docs.forEach(doc => {
      const parts = doc.name.split('/');
      const date = parts[parts.length - 3];
      const docId = parts[parts.length - 1];
      const f = doc.fields || {};
      const name = f.employeeName?.stringValue || f.userName?.stringValue || '';
      const eid = f.employeeId?.stringValue || '';
      const uid = f.userId?.stringValue || '';
      const hik = f.hikvisionId?.stringValue || f.personId?.stringValue || '';

      if (name.toUpperCase().includes('HANNAN') || eid === 'AMB-002' || uid === 'emp_3' || uid === 'BDHWmaB6bKhtQJLRyMid4DJiwgn2' || docId === 'emp_3' || docId === 'BDHWmaB6bKhtQJLRyMid4DJiwgn2') {
        count++;
        console.log(`${count}. Date: ${date} | docId: ${docId.padEnd(12)} | Name: "${name}" | employeeId: "${eid}" | userId: "${uid}" | hikvisionId: "${hik}"`);
      }
    });
    console.log(`\nTOTAL MATCHING HANNAN RECORDS FOUND: ${count}`);
  }
}

main().catch(console.error);
