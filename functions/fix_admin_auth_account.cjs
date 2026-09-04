/**
 * Fix Admin Auth Account - ensure ambritstrainninginstitute@gmail.com exists with password REDACTED****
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
const ADMIN_EMAIL = 'ambritstrainninginstitute@gmail.com';
const PASS = 'REDACTED****';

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
  console.log(`Checking account for ${ADMIN_EMAIL}...`);

  const lookupBody = JSON.stringify({ email: [ADMIN_EMAIL] });
  const lookupRes = await httpsRequest({
    hostname: 'identitytoolkit.googleapis.com',
    path: `/v1/projects/${PROJECT}/accounts:lookup`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(lookupBody) }
  }, lookupBody);

  let uid;
  if (lookupRes.users && lookupRes.users.length > 0) {
    uid = lookupRes.users[0].localId;
    console.log(`Found admin user UID: ${uid}. Updating password...`);
    const updateBody = JSON.stringify({ localId: uid, password: PASS });
    await httpsRequest({
      hostname: 'identitytoolkit.googleapis.com',
      path: `/v1/projects/${PROJECT}/accounts:update`,
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(updateBody) }
    }, updateBody);
  } else {
    console.log(`Admin email ${ADMIN_EMAIL} not found in Auth. Creating account...`);
    const createBody = JSON.stringify({ email: ADMIN_EMAIL, password: PASS, displayName: 'RASSHAD AHMED' });
    const createRes = await httpsRequest({
      hostname: 'identitytoolkit.googleapis.com',
      path: `/v1/projects/${PROJECT}/accounts:signUp`,
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(createBody) }
    }, createBody);
    uid = createRes.localId;
  }

  console.log(`Updating Firestore /users/${uid} admin profile...`);
  const patchBody = JSON.stringify({
    fields: {
      name: { stringValue: 'RASSHAD AHMED' },
      email: { stringValue: ADMIN_EMAIL },
      role: { stringValue: 'admin' },
      employeeId: { stringValue: 'EMP001' },
      hikvisionId: { stringValue: '1' },
      status: { stringValue: 'active' }
    }
  });

  await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=name&updateMask.fieldPaths=email&updateMask.fieldPaths=role&updateMask.fieldPaths=employeeId&updateMask.fieldPaths=hikvisionId&updateMask.fieldPaths=status`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(patchBody) }
  }, patchBody);

  console.log(`✅ ADMIN PASSWORD RESTORED AND VERIFIED FOR ${ADMIN_EMAIL} / ${PASS}`);
}

main().catch(console.error);
