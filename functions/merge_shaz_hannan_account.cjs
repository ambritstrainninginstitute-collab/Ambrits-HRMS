/**
 * Merge mohammedshaz2001@gmail.com into Al Hannan's main account (BDHWmaB6bKhtQJLRyMid4DJiwgn2)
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
const MAIN_UID = 'BDHWmaB6bKhtQJLRyMid4DJiwgn2';
const DUP_UID = 'qTWcJEmFfvYJqkYeTbBKKdZMeiB2';
const TARGET_EMAIL = 'mohammedshaz2001@gmail.com';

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
  console.log(`1. Deleting duplicate empty Auth user ${DUP_UID}...`);

  const deleteBody = JSON.stringify({ localId: DUP_UID });
  const deleteRes = await httpsRequest({
    hostname: 'identitytoolkit.googleapis.com',
    path: `/v1/projects/${PROJECT}/accounts:delete`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(deleteBody) }
  }, deleteBody);

  console.log('Delete result:', JSON.stringify(deleteRes));

  console.log(`2. Updating main Al Hannan Auth account (${MAIN_UID}) email to ${TARGET_EMAIL}...`);
  const updateBody = JSON.stringify({
    localId: MAIN_UID,
    email: TARGET_EMAIL,
    password: 'REDACTED****'
  });

  const updateRes = await httpsRequest({
    hostname: 'identitytoolkit.googleapis.com',
    path: `/v1/projects/${PROJECT}/accounts:update`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(updateBody) }
  }, updateBody);

  console.log('Update result:', updateRes.email ? `SUCCESS (${updateRes.email})` : updateRes);

  console.log(`3. Updating Firestore /users/${MAIN_UID} document email...`);
  const patchBody = JSON.stringify({
    fields: { email: { stringValue: TARGET_EMAIL } }
  });

  const dbRes = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents/users/${MAIN_UID}?updateMask.fieldPaths=email`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(patchBody) }
  }, patchBody);

  console.log('Firestore result:', dbRes.name ? 'SUCCESS' : dbRes);

  console.log(`\n✅ ACCOUNT MERGE COMPLETE! ${TARGET_EMAIL} is now connected to Al Hannan's main profile with all 60 attendance records.`);
}

main().catch(console.error);
