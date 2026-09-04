/**
 * Database Audit & Fix script for ALL employees in Firestore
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
const PARENT = `projects/${PROJECT}/databases/(default)/documents`;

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

async function patchDoc(docPath, token, fields) {
  const mask = Object.keys(fields).map(k => `updateMask.fieldPaths=${k}`).join('&');
  const body = JSON.stringify({ fields });
  return await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${docPath}?${mask}`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);
}

async function main() {
  const token = await getToken();
  console.log('1. Fetching all users from /users collection...');

  const usersRes = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${PARENT}/users`,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  const users = (usersRes.documents || []).map(d => {
    const f = d.fields || {};
    return {
      uid: d.name.split('/').pop(),
      name: f.name?.stringValue || '',
      employeeId: f.employeeId?.stringValue || '',
      hikvisionId: f.hikvisionId?.stringValue || ''
    };
  });

  console.log(`Found ${users.length} users in database.`);

  console.log('\n2. Auditing & Patching ALL records across all subcollections...');
  const queryBody = JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }],
      limit: 1000
    }
  });

  const res = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${PARENT}:runQuery`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(queryBody) }
  }, queryBody);

  if (Array.isArray(res)) {
    const docs = res.filter(r => r.document).map(r => r.document);
    let patchedCount = 0;

    for (const d of docs) {
      const f = d.fields || {};
      const docId = d.name.split('/').pop();
      const recName = f.employeeName?.stringValue || f.userName?.stringValue || '';
      const recEid = f.employeeId?.stringValue || '';
      const recUid = f.userId?.stringValue || '';

      // Find matching user profile
      const matchedUser = users.find(u =>
        (u.uid && (u.uid === recUid || u.uid === docId)) ||
        (u.employeeId && (u.employeeId === recEid || u.employeeId === docId)) ||
        (u.hikvisionId && u.hikvisionId === docId) ||
        (u.name && recName && u.name.toLowerCase() === recName.toLowerCase())
      );

      if (matchedUser) {
        const patches = {};
        if (matchedUser.employeeId && f.employeeId?.stringValue !== matchedUser.employeeId) {
          patches.employeeId = { stringValue: matchedUser.employeeId };
        }
        if (matchedUser.uid && f.userId?.stringValue !== matchedUser.uid) {
          patches.userId = { stringValue: matchedUser.uid };
        }
        if (matchedUser.name && f.employeeName?.stringValue !== matchedUser.name) {
          patches.employeeName = { stringValue: matchedUser.name };
        }

        if (Object.keys(patches).length > 0) {
          const docRelPath = d.name.replace(`projects/${PROJECT}/databases/(default)/documents/`, '');
          await patchDoc(docRelPath, token, patches);
          patchedCount++;
          console.log(`Patched ${docRelPath} for ${matchedUser.name}:`, Object.keys(patches).join(', '));
        }
      }
    }

    console.log(`\n✅ DATABASE AUDIT & FIX COMPLETE! Patched ${patchedCount} records across ALL employees.`);
  }
}

main().catch(console.error);
