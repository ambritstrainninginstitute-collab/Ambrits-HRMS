'use strict';
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

if (!getApps().length) {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS first.'); process.exit(1); }
  initializeApp({ credential: cert(require(keyPath)) });
}
const db = getFirestore();

(async () => {
  const snap = await db.collection('hrms_payroll').get();
  console.log(`hrms_payroll: ${snap.size} docs\n`);
  snap.forEach((doc) => {
    console.log(`docId=${doc.id}`);
    console.log(JSON.stringify(doc.data(), null, 2));
    console.log('---');
  });
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
