/**
 * Configure single field index exemptions for records collectionGroup via Firestore REST API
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

async function enableSingleFieldIndex(token, collectionGroup, fieldPath) {
  const body = JSON.stringify({
    indexConfig: {
      indexes: [
        { queryScope: 'COLLECTION_GROUP', order: 'ASCENDING' },
        { queryScope: 'COLLECTION_GROUP', order: 'DESCENDING' }
      ]
    }
  });

  const res = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/collectionGroups/${collectionGroup}/fields/${fieldPath}?updateMask=indexConfig`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);

  console.log(`Single-field index override for ${fieldPath}:`, res.name ? `SUCCESS (${res.name})` : JSON.stringify(res));
}

async function main() {
  const token = await getToken();
  console.log('Configuring single-field collectionGroup index exemptions...');

  await enableSingleFieldIndex(token, 'records', 'userId');
  await enableSingleFieldIndex(token, 'records', 'employeeId');
  await enableSingleFieldIndex(token, 'records', 'workStatus');
}

main().catch(console.error);
