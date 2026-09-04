/**
 * Purge remaining legacy duplicate documents across all employees in Firestore:
 * 1. Legacy emp_1 documents for Rasshad (keeps primary UID hVQmxGvDlLSX6QkVJ9zvlcxdqez2)
 * 2. Legacy test documents for "Alhannan Test"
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
  console.log('1. Querying all records in collectionGroup records...');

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

  let deletedCount = 0;
  for (const item of res) {
    if (!item.document) continue;
    const docPath = item.document.name;
    const docId = docPath.split('/').pop();
    const fields = item.document.fields || {};
    const empName = fields.employeeName?.stringValue || '';

    // Condition 1: Legacy emp_1 documents (Rasshad test ID)
    // Condition 2: "Alhannan Test" documents
    if (docId === 'emp_1' || empName === 'Alhannan Test' || docId === 'ILGz2ni2ikZN82n1VrfoDhYnvtJ3') {
      console.log(`Deleting legacy duplicate document: ${docPath}`);
      await httpsRequest({
        hostname: 'firestore.googleapis.com',
        path: `/v1/${docPath}`,
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      deletedCount++;
    }
  }

  console.log(`\n==============================================`);
  console.log(`SUCCESSFULLY DELETED ${deletedCount} LEGACY DUPLICATE DOCUMENTS!`);
  console.log(`==============================================`);
}

main().catch(console.error);
