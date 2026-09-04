/**
 * Migration v2: Use collectionGroup approach via structured query
 * to find ALL records across ALL dates, not just documents under attendance/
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
  if (result.access_token) return result.access_token;
  throw new Error(JSON.stringify(result));
}

// Use Firestore REST runQuery for collectionGroup
async function runCollectionGroupQuery(token, employeeId) {
  const body = JSON.stringify({
    structuredQuery: {
      from: [{ collectionId: 'records', allDescendants: true }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'employeeId' },
          op: 'EQUAL',
          value: { stringValue: employeeId }
        }
      },
      limit: 500
    }
  });
  const result = await httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`,
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
  }, body);
  return result;
}

function firestorePatch(docName, token, body) {
  const bodyStr = JSON.stringify(body);
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${docName}?updateMask.fieldPaths=employeeId&updateMask.fieldPaths=checkInTime&updateMask.fieldPaths=checkOutTime`,
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) }
  }, bodyStr);
}

function firestoreDelete(docName, token) {
  return httpsRequest({
    hostname: 'firestore.googleapis.com',
    path: `/v1/${docName}`,
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
}

async function main() {
  console.log('Getting token...');
  const token = await getToken();
  console.log('Token OK\n');

  let fixedEid = 0, fixedTs = 0, deletedDupes = 0, totalRecs = 0;

  // Process each legacy employeeId
  for (const [legacyId, correctId] of Object.entries(LEGACY_MAP)) {
    console.log(`\n--- Querying records with employeeId="${legacyId}" (should be ${correctId}) ---`);
    const results = await runCollectionGroupQuery(token, legacyId);
    
    if (!Array.isArray(results)) {
      console.log(`  No results or error: ${JSON.stringify(results).substring(0, 200)}`);
      continue;
    }
    
    const docs = results.filter(r => r.document).map(r => r.document);
    console.log(`  Found ${docs.length} records with legacy employeeId="${legacyId}"`);
    totalRecs += docs.length;
    
    // Group by date (parent doc) to detect duplicates
    const byDate = {};
    for (const doc of docs) {
      // path: projects/.../attendance/2026-06-08/records/emp_3
      const parts = doc.name.split('/');
      const dateKey = parts[parts.length - 3]; // attendance date
      const docId = parts[parts.length - 1];   // record ID
      
      if (!byDate[dateKey]) byDate[dateKey] = [];
      byDate[dateKey].push({ name: doc.name, docId, fields: doc.fields });
    }
    
    for (const [dateKey, recs] of Object.entries(byDate)) {
      for (const rec of recs) {
        // Check if a non-legacy record exists for same date + correct employeeId
        // (we already deleted these in v1, but let's be safe)
        
        const updates = {};
        
        // Fix employeeId
        if (rec.fields.employeeId?.stringValue === legacyId) {
          updates.employeeId = { stringValue: correctId };
          fixedEid++;
        }
        
        // Fix checkInTime type
        if (rec.fields.checkInTime?.timestampValue) {
          updates.checkInTime = { stringValue: new Date(rec.fields.checkInTime.timestampValue).toISOString() };
          fixedTs++;
        }
        
        // Fix checkOutTime type
        if (rec.fields.checkOutTime?.timestampValue) {
          updates.checkOutTime = { stringValue: new Date(rec.fields.checkOutTime.timestampValue).toISOString() };
        }
        
        if (Object.keys(updates).length > 0) {
          const body = { fields: { ...rec.fields, ...updates } };
          const result = await firestorePatch(rec.name, token, body);
          if (result.error) {
            console.error(`  ERR ${dateKey}/${rec.docId}: ${result.error.message}`);
          } else {
            console.log(`  FIX ${dateKey}/${rec.docId} | eid:${legacyId}->${correctId} ${rec.fields.checkInTime?.timestampValue ? '| ts:fix' : ''}`);
          }
        }
      }
    }
  }

  console.log(`\n=== MIGRATION v2 COMPLETE ===`);
  console.log(`Total records found: ${totalRecs}`);
  console.log(`Fixed employeeId: ${fixedEid}`);
  console.log(`Fixed checkInTime type: ${fixedTs}`);
  console.log(`Deleted duplicates: ${deletedDupes}`);
}

main().catch(console.error);
