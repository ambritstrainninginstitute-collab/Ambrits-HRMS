/**
 * Restore Admin password in Firebase Authentication to REDACTED****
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
  console.log('1. Fetching accounts list from Firebase Identity Toolkit...');

  const listRes = await httpsRequest({
    hostname: 'identitytoolkit.googleapis.com',
    path: `/v1/projects/ambrits-attendance/accounts:batchGet`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  // Find admin user
  const adminEmail = 'ambritstrainninginstitute@gmail.com';
  let adminUid = 'BDHWmaB6bKhtQJLRyMid4DJiwgn2';

  if (listRes.users) {
    const found = listRes.users.find(u => u.email?.toLowerCase() === adminEmail);
    if (found) adminUid = found.localId;
  }

  console.log(`2. Updating password for admin (${adminEmail}, UID: ${adminUid}) to REDACTED****...`);
  const updateBody = JSON.stringify({
    localId: adminUid,
    password: 'REDACTED****'
  });

  const updateRes = await httpsRequest({
    hostname: 'identitytoolkit.googleapis.com',
    path: `/v1/projects/ambrits-attendance/accounts:update`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(updateBody) }
  }, updateBody);

  if (updateRes.localId) {
    console.log('✅ ADMIN PASSWORD RESTORED TO REDACTED**** SUCCESSFULLY!');
  } else {
    console.error('Failed to update password:', updateRes);
  }
}

main().catch(console.error);
