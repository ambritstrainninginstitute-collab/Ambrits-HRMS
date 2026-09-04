/**
 * Sync Al Hannan email to mohammedshaz2001@gmail.com in BOTH Firebase Auth and Firestore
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
const UID = 'BDHWmaB6bKhtQJLRyMid4DJiwgn2';
const NEW_EMAIL = 'mohammedshaz2001@gmail.com';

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
  console.log(`1. Updating Firebase Auth email for UID ${UID} to ${NEW_EMAIL}...`);

  const authBody = JSON.stringify({
    localId: UID,
    email: NEW_EMAIL,
    password: 'REDACTED****'
  });

  const authRes = await httpsRequest({
    hostname: 'identitytoolkit.googleapis.com',
    path: `/v1/projects/${PROJECT}/accounts:update`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(authBody) }
  }, authBody);

  console.log('Firebase Auth update result:', authRes.email ? `SUCCESS (${authRes.email})` : authRes);

  console.log(`2. Updating Firestore /users/${UID} doc email to ${NEW_EMAIL}...`);
  const patchBody = JSON.stringify({
    fields: { email: { stringValue: NEW_EMAIL } }
  });

  const dbRes = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents/users/${UID}?updateMask.fieldPaths=email`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(patchBody) }
  }, patchBody);

  console.log('Firestore update result:', dbRes.name ? 'SUCCESS' : dbRes);
}

main().catch(console.error);
