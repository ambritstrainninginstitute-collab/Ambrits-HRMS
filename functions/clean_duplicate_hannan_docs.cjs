/**
 * Clean duplicate documents for Al Hannan across /attendance/{date}/records subcollections
 * Keeps the canonical doc (e.g. BDHWmaB6bKhtQJLRyMid4DJiwgn2 or AMB-002) and deletes duplicate emp_3 docs if both exist on the same date.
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
  console.log('Scanning attendance dates for duplicate records...');

  const datesRes = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents/attendance?pageSize=300`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  const docs = datesRes.documents || [];
  let deletedCount = 0;

  for (const dateDoc of docs) {
    const parts = dateDoc.name.split('/');
    const dateKey = parts[parts.length - 1];

    const subRes = await httpsRequest({
      hostname: 'firestore.googleapis.com',
      path: `/v1/projects/${PROJECT}/databases/(default)/documents/attendance/${dateKey}/records`,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const recs = subRes.documents || [];
    const hannanRecs = recs.filter(r => {
      const f = r.fields || {};
      const eId = f.employeeId?.stringValue;
      const uId = f.userId?.stringValue;
      const name = f.employeeName?.stringValue;
      const docId = r.name.split('/').pop();
      return docId === 'BDHWmaB6bKhtQJLRyMid4DJiwgn2' || docId === 'emp_3' || eId === 'AMB-002' || uId === 'BDHWmaB6bKhtQJLRyMid4DJiwgn2' || (name && name.toLowerCase().includes('hannan'));
    });

    if (hannanRecs.length > 1) {
      // Keep docId BDHWmaB6bKhtQJLRyMid4DJiwgn2 or AMB-002, delete legacy emp_3 doc
      const legacyDoc = hannanRecs.find(r => r.name.endsWith('/emp_3'));
      if (legacyDoc) {
        console.log(`Deleting duplicate legacy doc on ${dateKey}: ${legacyDoc.name}`);
        await httpsRequest({
          hostname: 'firestore.googleapis.com',
          path: `/v1/${legacyDoc.name}`,
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        deletedCount++;
      }
    }
  }

  console.log(`✅ DATABASE DEDUPLICATION COMPLETE! Deleted ${deletedCount} duplicate legacy documents.`);
}

main().catch(console.error);
