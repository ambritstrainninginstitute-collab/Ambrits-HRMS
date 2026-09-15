/**
 * One-time fix: hrms_payroll had two docs for AL Hannan because
 * submitSalaryAppraisal() sometimes keyed by employeeId (pay-AMB-002) and
 * sometimes by the Firestore UID (pay-<uid>) — that inconsistency is now
 * fixed in HrmsFirestoreAdapter.js (always uses employeeId going forward).
 *
 * This merges the newer/more-complete doc's fields into the canonical
 * pay-<employeeId> doc, then deletes the UID-keyed duplicate.
 *
 * Usage: node scripts/merge_duplicate_payroll_docs.cjs [--write]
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

const CANONICAL_DOC_ID = 'pay-AMB-002';
const DUPLICATE_DOC_ID = 'pay-BDHWmaB6bKhtQJLRyMid4DJiwgn2';

(async () => {
  const dupSnap = await db.collection('hrms_payroll').doc(DUPLICATE_DOC_ID).get();
  if (!dupSnap.exists) {
    console.log(`${DUPLICATE_DOC_ID}: not found, nothing to merge.`);
    return;
  }
  const dupData = dupSnap.data();
  console.log(`Merging ${DUPLICATE_DOC_ID} (newer, has status/txnId/netSalary) into ${CANONICAL_DOC_ID}:`);
  console.log(JSON.stringify(dupData, null, 2));

  if (!DRY_RUN) {
    await db.collection('hrms_payroll').doc(CANONICAL_DOC_ID).set(dupData, { merge: true });
    await db.collection('hrms_payroll').doc(DUPLICATE_DOC_ID).delete();
    console.log(`\nMerged into ${CANONICAL_DOC_ID} and deleted ${DUPLICATE_DOC_ID}.`);
  } else {
    console.log('\nDry run — re-run with --write to apply.');
  }
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
