/**
 * Migration v3: Properly structured runQuery with parent field
 * Normalizes all record employeeId fields from emp_1..emp_6 to EMP001, AMB-001..AMB-005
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

// Run collectionGroup query with parent specified
async function queryRecordsByField(token, field, value) {
  const body = JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }],
      where: {
        fieldFilter: {
          field: { fieldPath: field },
          op: 'EQUAL',
          value: { stringValue: value }
        }
      },
      limit: 1000
    }
  });
  const result = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${PARENT}:runQuery`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);
  return Array.isArray(result) ? result.filter(r => r.document).map(r => r.document) : [];
}

function firestorePatch(docPath, token, body) {
  const bodyStr = JSON.stringify(body);
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${docPath}?updateMask.fieldPaths=employeeId`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) }
  }, bodyStr);
}

async function main() {
  console.log('Getting token...');
  const token = await getToken();
  console.log('Token OK\n');

  let fixedCount = 0;

  for (const [legacyId, canonicalId] of Object.entries(LEGACY_MAP)) {
    console.log(`\n=== Migrating legacy employeeId="${legacyId}" -> "${canonicalId}" ===`);
    
    // Query both employeeId and userId
    const byEid = await queryRecordsByField(token, 'employeeId', legacyId);
    const byUid = await queryRecordsByField(token, 'userId', legacyId);
    
    const docMap = new Map();
    [...byEid, ...byUid].forEach(d => docMap.set(d.name, d));
    
    console.log(`Found ${docMap.size} records matching "${legacyId}"`);
    
    for (const [docName, doc] of docMap.entries()) {
      const currentEid = doc.fields?.employeeId?.stringValue;
      if (currentEid === legacyId || !currentEid) {
        const patchBody = {
          fields: {
            ...doc.fields,
            employeeId: { stringValue: canonicalId }
          }
        };
        const res = await firestorePatch(doc.name, token, patchBody);
        if (res.error) {
          console.error(`  ERROR updating ${doc.name}:`, res.error.message);
        } else {
          const date = doc.name.split('/').slice(-3, -2)[0];
          const recId = doc.name.split('/').pop();
          console.log(`  Updated ${date}/records/${recId}: employeeId "${currentEid}" -> "${canonicalId}"`);
          fixedCount++;
        }
      }
    }
  }

  console.log(`\n=== MIGRATION COMPLETE ===`);
  console.log(`Total records updated: ${fixedCount}`);
}

main().catch(console.error);
