/**
 * ambritstraininghub@gmail.com still exists in Firebase Auth, but its
 * Firestore users/ profile doc was deleted earlier this session as part of
 * duplicate-account cleanup (it was one of 2 stale owner login duplicates).
 * Login now fails: AuthContext finds no profile doc and signs out.
 *
 * User wants BOTH ambritstrainninginstitute@gmail.com (primary, has the
 * biometric device link) and ambritstraininghub@gmail.com to work as owner
 * logins. This creates a fresh, clean profile for the hub account — same
 * role/admin access as the primary, but NOT the old hikvisionId/employeeId
 * (those stay unique to the primary account to avoid re-creating the
 * duplicate-identity bug fixed earlier).
 *
 * Usage: node scripts/recreate_secondary_owner_login.cjs [--write]
 */
'use strict';
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

if (!getApps().length) {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS first.'); process.exit(1); }
  initializeApp({ credential: cert(require(keyPath)) });
}
const auth = getAuth();
const db = getFirestore();
const DRY_RUN = !process.argv.includes('--write');

(async () => {
  const hubUser = await auth.getUserByEmail('ambritstraininghub@gmail.com');
  const uid = hubUser.uid;

  const profile = {
    createdAt: new Date().toISOString(),
    role: 'admin',
    name: 'RASSHAD AHMED',
    designation: 'Administrator',
    department: 'Admin',
    status: 'active',
    email: 'ambritstraininghub@gmail.com',
    employeeId: 'EMP001-ALT',
    // Deliberately no hikvisionId — that stays unique to the primary
    // account so attendance/biometric matching isn't duplicated.
  };

  console.log(`users/${uid} (${hubUser.email}): ${DRY_RUN ? 'WOULD CREATE' : 'CREATING'}`);
  console.log(JSON.stringify(profile, null, 2));
  if (!DRY_RUN) {
    await db.collection('users').doc(uid).set(profile);
    console.log('\nDone.');
  } else {
    console.log('\nDry run — re-run with --write to apply.');
  }
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
