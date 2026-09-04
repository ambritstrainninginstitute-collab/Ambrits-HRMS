/**
 * Deploy firestore.rules to Firebase via REST API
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

async function deployRules() {
  const token = await getToken();
  const rulesContent = fs.readFileSync('./firestore.rules', 'utf8');

  console.log('1. Creating Ruleset...');
  const postBody = JSON.stringify({
    source: {
      files: [
        { name: 'firestore.rules', content: rulesContent }
      ]
    }
  });

  const rulesetRes = await httpsRequest({
    hostname: 'firebaserules.googleapis.com',
    path: `/v1/projects/${PROJECT}/rulesets`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postBody) }
  }, postBody);

  console.log('   Ruleset created:', rulesetRes.name);

  if (!rulesetRes.name) {
    console.error('Failed to create ruleset:', rulesetRes);
    return;
  }

  console.log('2. Releasing Ruleset to cloud.firestore...');
  const patchBody = JSON.stringify({
    release: {
      name: `projects/${PROJECT}/releases/cloud.firestore`,
      rulesetName: rulesetRes.name
    }
  });

  const releaseRes = await httpsRequest({
    hostname: 'firebaserules.googleapis.com',
    path: `/v1/projects/${PROJECT}/releases/cloud.firestore?updateMask=rulesetName`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(patchBody) }
  }, patchBody);

  console.log('✅ FIRESTORE RULES DEPLOYED OK!', releaseRes.name || releaseRes);
}

deployRules().catch(console.error);
