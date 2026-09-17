/**
 * Read-only: checks whether ambritstraininghub@gmail.com still exists in
 * Firebase Auth (even though its users/ Firestore doc was deleted earlier),
 * so we know whether to recreate its profile doc or its Auth account too.
 *
 * Usage: node scripts/check_auth_account.cjs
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

(async () => {
  for (const email of ['ambritstraininghub@gmail.com', 'ambritstrainninginstitute@gmail.com']) {
    try {
      const user = await auth.getUserByEmail(email);
      console.log(`AUTH: ${email} -> uid=${user.uid}`);
      const profSnap = await db.collection('users').doc(user.uid).get();
      console.log(`  users/${user.uid} exists: ${profSnap.exists}`);
      if (profSnap.exists) console.log(`  data: ${JSON.stringify(profSnap.data())}`);
    } catch (err) {
      console.log(`AUTH: ${email} -> NOT FOUND (${err.code})`);
    }
  }
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
