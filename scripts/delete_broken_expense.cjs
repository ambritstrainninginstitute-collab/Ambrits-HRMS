/**
 * Deletes hrms_expenses/EXP-01 — a broken leftover record with only a
 * status field (no title, merchant, claimant, or amount), unusable and
 * showing as a blank row on the Expenses page.
 *
 * Usage: node scripts/delete_broken_expense.cjs [--write]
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
  const ref = db.collection('hrms_expenses').doc('EXP-01');
  const snap = await ref.get();
  if (!snap.exists) {
    console.log('hrms_expenses/EXP-01: not found, nothing to delete.');
    return;
  }
  console.log(`hrms_expenses/EXP-01: ${JSON.stringify(snap.data())}`);
  console.log(DRY_RUN ? 'WOULD DELETE' : 'DELETING');
  if (!DRY_RUN) {
    await ref.delete();
    console.log('Done.');
  } else {
    console.log('Dry run — re-run with --write to apply.');
  }
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
