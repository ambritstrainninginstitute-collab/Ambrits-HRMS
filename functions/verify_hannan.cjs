/**
 * Verify current attendance records count and dates for Al Hannan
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

async function runCollectionGroupQuery(token, field, value) {
  const body = JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }],
      where: {
        fieldFilter: {
          field: { fieldPath: field },
          op: 'EQUAL',
          value: { stringValue: value }
        }
      },
      limit: 500
    }
  });
  const result = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);
  return Array.isArray(result) ? result.filter(r => r.document).map(r => r.document) : [];
}

async function main() {
  const token = await getToken();
  
  const ids = ['AMB-002', 'emp_3', 'BDHWmaB6bKhtQJLRyMid4DJiwgn2', 'qTWcJEmFfvYJqkYeTbBKKdZMeiB2'];
  const allMap = new Map();

  for (const idVal of ids) {
    const recs1 = await runCollectionGroupQuery(token, 'employeeId', idVal);
    const recs2 = await runCollectionGroupQuery(token, 'userId', idVal);
    for (const doc of [...recs1, ...recs2]) {
      const parts = doc.name.split('/');
      const dateKey = parts[parts.length - 3];
      const docId = parts[parts.length - 1];
      const fullKey = `${dateKey}/${docId}`;
      allMap.set(fullKey, { dateKey, docId, fields: doc.fields });
    }
  }

  console.log(`Total unique record documents found for Hannan: ${allMap.size}`);
  const sortedDates = Array.from(allMap.values()).sort((a,b) => b.dateKey.localeCompare(a.dateKey));
  console.log('\nDates:');
  sortedDates.forEach(r => {
    console.log(`  ${r.dateKey} [${r.docId}] - checkInTime: ${JSON.stringify(r.fields?.checkInTime || {})}`);
  });
}

main().catch(console.error);
