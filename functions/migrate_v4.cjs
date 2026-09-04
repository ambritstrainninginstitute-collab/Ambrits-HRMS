/**
 * Migration v4: Fetch ALL records in collectionGroup without field filters (bypasses index requirement),
 * normalize employeeId to canonical codes (AMB-001..005, EMP001), convert Timestamps to ISO strings,
 * and report detailed summary.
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

const LEGACY_MAP = {
  'emp_1': 'EMP001',
  'emp_2': 'AMB-001',
  'emp_3': 'AMB-002',
  'emp_4': 'AMB-003',
  'emp_5': 'AMB-004',
  'emp_6': 'AMB-005',
};

// Also map name -> employeeId if employeeId is missing or wrong
const NAME_MAP = {
  'AL HANNAN': 'AMB-002',
  'HABIBA': 'AMB-001',
  'SAFA': 'AMB-003',
  'SYID': 'AMB-004',
  'SABITA': 'AMB-005',
  'RASSHAD AHMED': 'EMP001',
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
    req.setTimeout(60000, () => { req.destroy(); reject(new Error('timeout')); });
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

// Fetch all documents under 'records' collectionGroup using pagination/offset or query
async function fetchAllRecords(token) {
  let allDocs = [];
  let offset = 0;
  const pageSize = 300;

  while (true) {
    const body = JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'records', allDescendants: true }],
        limit: pageSize,
        offset: offset
      }
    });
    const result = await httpsRequest({
      hostname: 'firestore.googleapis.com',
      path: `/v1/${PARENT}:runQuery`,
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, body);

    if (!Array.isArray(result)) break;
    const docs = result.filter(r => r.document).map(r => r.document);
    if (docs.length === 0) break;
    allDocs.push(...docs);
    if (docs.length < pageSize) break;
    offset += docs.length;
  }
  return allDocs;
}

function firestorePatch(docName, token, body, updateFields) {
  const bodyStr = JSON.stringify(body);
  const mask = updateFields.map(f => `updateMask.fieldPaths=${f}`).join('&');
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${docName}?${mask}`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) }
  }, bodyStr);
}

async function main() {
  console.log('Getting token...');
  const token = await getToken();
  console.log('Token OK\n');

  console.log('Fetching ALL records in database...');
  const allDocs = await fetchAllRecords(token);
  console.log(`Found total ${allDocs.length} record documents.\n`);

  let updatedEid = 0;
  let updatedTs = 0;
  const perEmployeeCount = {};

  for (const doc of allDocs) {
    const f = doc.fields || {};
    const pathParts = doc.name.split('/');
    const dateKey = pathParts[pathParts.length - 3];
    const recId = pathParts[pathParts.length - 1];

    let currentEid = f.employeeId?.stringValue;
    let currentUid = f.userId?.stringValue;
    let name = f.employeeName?.stringValue || f.userName?.stringValue;

    let targetEid = currentEid;

    // Resolve target employeeId
    if (LEGACY_MAP[currentEid]) targetEid = LEGACY_MAP[currentEid];
    else if (LEGACY_MAP[recId]) targetEid = LEGACY_MAP[recId];
    else if (NAME_MAP[name]) targetEid = NAME_MAP[name];

    const updates = {};
    const maskFields = [];

    // Check if employeeId needs update
    if (targetEid && targetEid !== currentEid) {
      updates.employeeId = { stringValue: targetEid };
      maskFields.push('employeeId');
    }

    // Check if checkInTime is Timestamp
    if (f.checkInTime?.timestampValue) {
      updates.checkInTime = { stringValue: new Date(f.checkInTime.timestampValue).toISOString() };
      maskFields.push('checkInTime');
    }

    // Check if checkOutTime is Timestamp
    if (f.checkOutTime?.timestampValue) {
      updates.checkOutTime = { stringValue: new Date(f.checkOutTime.timestampValue).toISOString() };
      maskFields.push('checkOutTime');
    }

    if (maskFields.length > 0) {
      const patchBody = { fields: { ...f, ...updates } };
      const res = await firestorePatch(doc.name, token, patchBody, maskFields);
      if (res.error) {
        console.error(`  ERR ${dateKey}/${recId}: ${res.error.message}`);
      } else {
        console.log(`  FIX ${dateKey}/${recId} (${name || 'no-name'}): ${maskFields.join(', ')} -> EID:${targetEid}`);
        if (maskFields.includes('employeeId')) updatedEid++;
        if (maskFields.includes('checkInTime')) updatedTs++;
      }
    }

    const finalEid = targetEid || currentEid || 'unknown';
    perEmployeeCount[finalEid] = (perEmployeeCount[finalEid] || 0) + 1;
  }

  console.log(`\n=== MIGRATION v4 COMPLETE ===`);
  console.log(`Total records processed: ${allDocs.length}`);
  console.log(`Updated employeeId fields: ${updatedEid}`);
  console.log(`Updated Timestamp fields: ${updatedTs}`);
  console.log(`\nRecord Counts Per Employee Code:`);
  Object.keys(perEmployeeCount).sort().forEach(e => {
    console.log(`  ${e}: ${perEmployeeCount[e]} records`);
  });
}

main().catch(console.error);
