/**
 * scripts/cleanup_duplicate_identities.cjs
 *
 * Deletes confirmed duplicate/ghost records found by
 * diagnose_duplicate_identities.cjs on 2026-09-15:
 *
 * hrms_employees ghosts (created via Employee Database "Add Employee" with
 * no duplicate check — re-adds of people who already existed in `users`):
 *   AMB-007, AMB-008, AMB-009, AMB-010, AMB-011
 *
 * users duplicates (stale test accounts for the owner, Rashad Ahmed —
 * only hVQmxGvDlLSX6QkVJ9zvlcxdqez2 has the correct hikvisionId '1' that
 * matches his enrolled biometric device):
 *   fXlqRGsLd8S2oUDORaZXUnpJ2OL2 (ambritstraininginstitute@gmail.com)
 *   gSiLql452MgtRTIXsYMeZa50RZ13 (ambritstraininghub@gmail.com)
 *
 * Usage:
 *   node scripts/cleanup_duplicate_identities.cjs              # dry run (lists only)
 *   node scripts/cleanup_duplicate_identities.cjs --write       # actually deletes
 *
 * Requires GOOGLE_APPLICATION_CREDENTIALS set to your service account key.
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

const DRY_RUN = !process.argv.includes('--write');

const HRMS_EMPLOYEE_GHOSTS = ['AMB-TMP-MU2XGPU6', 'AMB-TMP-MU2XGTP8'];
const USER_DUPES = [];

(async () => {
  console.log(DRY_RUN ? 'DRY RUN — no changes will be made.\n' : 'LIVE RUN — deleting confirmed duplicates.\n');

  for (const id of HRMS_EMPLOYEE_GHOSTS) {
    const ref = db.collection('hrms_employees').doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      console.log(`hrms_employees/${id}: not found, skipping.`);
      continue;
    }
    console.log(`hrms_employees/${id}: ${DRY_RUN ? 'WOULD DELETE' : 'DELETING'} (${snap.data().name})`);
    if (!DRY_RUN) await ref.delete();
  }

  for (const id of USER_DUPES) {
    const ref = db.collection('users').doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      console.log(`users/${id}: not found, skipping.`);
      continue;
    }
    console.log(`users/${id}: ${DRY_RUN ? 'WOULD DELETE' : 'DELETING'} (${snap.data().email})`);
    if (!DRY_RUN) await ref.delete();
  }

  console.log(DRY_RUN ? '\nDry run complete. Re-run with --write to actually delete.' : '\nCleanup complete.');
})().catch((err) => {
  console.error('Cleanup failed:', err.message);
  process.exit(1);
});
