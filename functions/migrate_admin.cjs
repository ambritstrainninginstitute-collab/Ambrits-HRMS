/**
 * DATA MIGRATION via Firebase REST API
 * Uses Firebase Tools refresh token for auth
 * Uses https module directly instead of fetch to avoid timeout issues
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

const LEGACY_MAP = {
  'emp_2': 'AMB-001',
  'emp_3': 'AMB-002',
  'emp_4': 'AMB-003',
  'emp_5': 'AMB-004',
  'emp_6': 'AMB-005',
};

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
    req.setTimeout(30000, () => { req.destroy(); reject(new Error('timeout')); });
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
    hostname: 'oauth2.googleapis.com',
    path: '/token',
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(postData) }
  }, postData);

  if (result.access_token) return result.access_token;
  throw new Error(JSON.stringify(result));
}

function firestoreGet(path, token) {
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: path,
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
}

function firestorePatch(path, token, body) {
  const bodyStr = JSON.stringify(body);
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: path,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) }
  }, bodyStr);
}

function firestoreDelete(path, token) {
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: path,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
}

async function main() {
  console.log('Getting token...');
  const token = await getToken();
  console.log('Token OK\n');

  // Get all dates
  let allDates = [];
  let pageToken = '';
  do {
    const resp = await firestoreGet(`${BASE_PATH}/attendance?pageSize=300${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`, token);
    if (resp.documents) {
      for (const doc of resp.documents) allDates.push(doc.name.split('/').pop());
    }
    pageToken = resp.nextPageToken || '';
  } while (pageToken);
  
  allDates.sort();
  console.log(`${allDates.length} dates: ${allDates[0]} -> ${allDates[allDates.length-1]}\n`);

  let fixedEid = 0, fixedTs = 0, deletedDupes = 0, totalRecs = 0;

  for (const dateKey of allDates) {
    const resp = await firestoreGet(`${BASE_PATH}/attendance/${dateKey}/records?pageSize=100`, token);
    if (!resp.documents || resp.documents.length === 0) continue;

    const records = resp.documents.map(doc => ({
      name: doc.name,
      docId: doc.name.split('/').pop(),
      fields: doc.fields || {},
    }));
    totalRecs += records.length;

    // Group by canonical employeeId
    const byEmployee = {};
    for (const rec of records) {
      const eid = rec.fields.employeeId?.stringValue;
      let canonical = eid;
      if (LEGACY_MAP[eid]) canonical = LEGACY_MAP[eid];
      if (!canonical && LEGACY_MAP[rec.docId]) canonical = LEGACY_MAP[rec.docId];
      if (!canonical) canonical = eid || rec.docId;
      if (!byEmployee[canonical]) byEmployee[canonical] = [];
      byEmployee[canonical].push(rec);
    }

    for (const [canEid, empRecs] of Object.entries(byEmployee)) {
      const authDocs = empRecs.filter(r => !r.docId.startsWith('emp_'));
      const legacyDocs = empRecs.filter(r => r.docId.startsWith('emp_'));

      // Delete duplicates
      if (authDocs.length > 0 && legacyDocs.length > 0) {
        for (const ld of legacyDocs) {
          console.log(`  DEL ${dateKey}/${ld.docId} (dupe of ${authDocs[0].docId})`);
          await firestoreDelete(`${BASE_PATH}/${ld.name}`, token);
          deletedDupes++;
        }
      }

      const toFix = authDocs.length > 0 ? authDocs : legacyDocs;
      for (const rec of toFix) {
        const needsFix = {};
        const updateMaskParts = [];
        
        // Fix employeeId
        const eid = rec.fields.employeeId?.stringValue;
        if (eid && LEGACY_MAP[eid]) {
          needsFix.employeeId = { stringValue: LEGACY_MAP[eid] };
          updateMaskParts.push('employeeId');
          fixedEid++;
        }

        // Fix checkInTime type
        if (rec.fields.checkInTime?.timestampValue) {
          needsFix.checkInTime = { stringValue: new Date(rec.fields.checkInTime.timestampValue).toISOString() };
          updateMaskParts.push('checkInTime');
          fixedTs++;
        }

        // Fix checkOutTime type
        if (rec.fields.checkOutTime?.timestampValue) {
          needsFix.checkOutTime = { stringValue: new Date(rec.fields.checkOutTime.timestampValue).toISOString() };
          updateMaskParts.push('checkOutTime');
        }

        if (updateMaskParts.length > 0) {
          const mask = updateMaskParts.map(f => `updateMask.fieldPaths=${f}`).join('&');
          const patchPath = `/v1/${rec.name}?${mask}`;
          const body = { fields: { ...rec.fields, ...needsFix } };
          const result = await firestorePatch(patchPath, token, body);
          if (result.error) {
            console.error(`  ERR ${dateKey}/${rec.docId}: ${result.error.message}`);
          } else {
            console.log(`  FIX ${dateKey}/${rec.docId} | ${updateMaskParts.join(',')}`);
          }
        }
      }
    }
  }

  console.log(`\n=== DONE ===`);
  console.log(`Records: ${totalRecs} | Fixed EID: ${fixedEid} | Fixed TS: ${fixedTs} | Deleted: ${deletedDupes}`);
}

main().catch(console.error);
