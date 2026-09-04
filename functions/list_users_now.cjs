/**
 * List all users currently in /users collection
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

async function main() {
  const token = await getToken();
  const resp = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `${BASE_PATH}/users?pageSize=100`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  console.log('--- ALL DOCUMENTS IN /users COLLECTION ---');
  if (resp.documents) {
    console.log(`Total Count: ${resp.documents.length}`);
    resp.documents.forEach((doc, idx) => {
      const docId = doc.name.split('/').pop();
      const f = doc.fields || {};
      console.log(`${idx + 1}. Name: "${f.name?.stringValue || 'N/A'}" | EmployeeID: "${f.employeeId?.stringValue || 'N/A'}" | Role: "${f.role?.stringValue || 'N/A'}" | Email: "${f.email?.stringValue || 'N/A'}" | docId: ${docId}`);
    });
  }
}

main().catch(console.error);
