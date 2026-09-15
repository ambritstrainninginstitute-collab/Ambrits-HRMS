/**
 * scripts/diagnose_duplicate_identities.cjs
 *
 * Read-only diagnostic: lists all docs in `users` (attendance) and
 * `hrms_employees` grouped by normalized name, to find auto-provisioned
 * duplicate identities (same person, multiple employeeId/hikvisionId).
 *
 * Cause: functions/index.js hikvisionWebhook auto-provisions a brand-new
 * employee whenever a punch's employeeNo doesn't match any stored
 * hikvisionId. A device re-enrollment (new finger, reset) sends a new
 * employeeNo for the same physical person -> new ghost record.
 *
 * Usage:
 *   node scripts/diagnose_duplicate_identities.cjs
 *
 * Requires: GOOGLE_APPLICATION_CREDENTIALS env var pointing to a service
 * account key file with Firestore read access to the Attendance App project.
 * Makes NO writes.
 */

'use strict';

const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

if (!getApps().length) {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) {
    console.error('Set GOOGLE_APPLICATION_CREDENTIALS to your service account key file path first.');
    process.exit(1);
  }
  const serviceAccount = require(keyPath);
  initializeApp({ credential: cert(serviceAccount) });
}
const db = getFirestore();

const normalizeName = (n) => String(n || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 8);

async function dumpCollection(name) {
  const snap = await db.collection(name).get();
  const groups = {};
  snap.forEach((doc) => {
    const d = doc.data();
    const key = normalizeName(d.name || d.employeeName || d.displayName);
    if (!key) return;
    if (!groups[key]) groups[key] = [];
    groups[key].push({
      docId: doc.id,
      employeeId: d.employeeId || '—',
      hikvisionId: d.hikvisionId || '—',
      name: d.name || d.employeeName || d.displayName || '—',
      email: d.email || '—',
      autoProvisionedFromHikvision: Boolean(d.autoProvisionedFromHikvision),
      createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : (d.createdAt || '—'),
    });
  });
  return groups;
}

(async () => {
  console.log('Scanning users + hrms_employees for duplicate identities...\n');

  const usersGroups = await dumpCollection('users');
  const hrmsGroups = await dumpCollection('hrms_employees');

  const allKeys = new Set([...Object.keys(usersGroups), ...Object.keys(hrmsGroups)]);

  let foundDupes = false;
  allKeys.forEach((key) => {
    const uRecords = usersGroups[key] || [];
    const hRecords = hrmsGroups[key] || [];
    const total = uRecords.length + hRecords.length;
    if (total <= 1) return;
    foundDupes = true;
    console.log(`=== Possible duplicate: "${key}" (${total} records) ===`);
    uRecords.forEach((r) => console.log('  [users]         ', JSON.stringify(r)));
    hRecords.forEach((r) => console.log('  [hrms_employees]', JSON.stringify(r)));
    console.log('');
  });

  if (!foundDupes) {
    console.log('No name-collision duplicates found. If counts still look wrong in the UI,');
    console.log('the issue may be in how attendance records reference employeeId, not in the');
    console.log('employee/user records themselves — check hikvisionLogs collection for');
    console.log('unmapped/auto-provisioned punches.');
  } else {
    console.log('Review the docIds above. Ghost/duplicate docs (autoProvisionedFromHikvision:');
    console.log('true, or an employeeId that does not match your real AMB-XXX roster) should');
    console.log('be merged into the canonical record\'s hikvisionId field, then deleted.');
    console.log('Send me this output and I will write the exact merge commands.');
  }
})().catch((err) => {
  console.error('Diagnostic failed:', err.message);
  process.exit(1);
});
