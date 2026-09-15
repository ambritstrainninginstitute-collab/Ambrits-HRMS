/**
 * One-time fix: the existing hrms_payroll/pay-<uid> doc was written by
 * submitSalaryAppraisal() without name/employeeId/department (that bug is
 * now fixed in HrmsFirestoreAdapter.js). Backfill identity fields onto the
 * doc that already exists, by looking up the matching users doc.
 *
 * Usage: node scripts/backfill_payroll_identity.cjs [--write]
 */
'use strict';
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

if (!getApps().length) {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS first.'); process.exit(1); }
  initializeApp({ credential: cert(require(keyPath)) });
}
const db = getFirestore();
const DRY_RUN = !process.argv.includes('--write');

(async () => {
  const paySnap = await db.collection('hrms_payroll').get();
  for (const doc of paySnap.docs) {
    const data = doc.data();
    if (data.name && data.employeeId) {
      console.log(`${doc.id}: already has identity fields, skipping.`);
      continue;
    }
    const uid = doc.id.replace(/^pay-/, '');
    const userSnap = await db.collection('users').doc(uid).get();
    if (!userSnap.exists) {
      console.log(`${doc.id}: no matching users/${uid} doc found, skipping.`);
      continue;
    }
    const user = userSnap.data();
    const patch = {
      employeeId: user.employeeId || uid,
      name: user.name || 'Employee',
      department: user.department || 'General',
    };
    console.log(`${doc.id}: ${DRY_RUN ? 'WOULD SET' : 'SETTING'} ${JSON.stringify(patch)}`);
    if (!DRY_RUN) await doc.ref.set(patch, { merge: true });
  }
  console.log(DRY_RUN ? '\nDry run — re-run with --write to apply.' : '\nDone.');
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
