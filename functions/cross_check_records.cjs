/**
 * Cross-check script: inspects all attendance records across all employees and reports any duplicate date cards.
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
  console.log('1. Fetching all attendance records across entire database...');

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

  const userDateCounts = {};
  let totalDocs = 0;

  for (const item of res) {
    if (!item.document) continue;
    totalDocs++;
    const fields = item.document.fields || {};
    const date = fields.date?.stringValue || 'NO_DATE';
    const empName = fields.employeeName?.stringValue || fields.employeeId?.stringValue || fields.userId?.stringValue || 'UNKNOWN';
    const key = `${empName}___${date}`;

    if (!userDateCounts[key]) userDateCounts[key] = [];
    userDateCounts[key].push(item.document.name.split('/').pop());
  }

  console.log(`\n==============================================`);
  console.log(`TOTAL FIRESTORE RECORDS SCANNED: ${totalDocs}`);
  console.log(`==============================================`);

  let duplicateFound = false;
  for (const [key, docIds] of Object.entries(userDateCounts)) {
    if (docIds.length > 1) {
      duplicateFound = true;
      const [empName, date] = key.split('___');
      console.log(`⚠️ DUPLICATE DETECTED: Employee "${empName}" on Date ${date} has ${docIds.length} docs: [${docIds.join(', ')}]`);
    }
  }

  if (!duplicateFound) {
    console.log(`✅ PERFECT! ZERO DUPLICATES FOUND FOR ANY EMPLOYEE ON ANY DATE!`);
  }
}

main().catch(console.error);
