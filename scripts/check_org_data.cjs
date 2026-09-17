/**
 * Read-only: dumps hrms_departments, hrms_teams, hrms_designations, and
 * each real employee's department/designation, to diagnose why the
 * Organization page shows 0 counts after fix_org_departments.cjs ran.
 *
 * Usage: node scripts/check_org_data.cjs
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

(async () => {
  for (const col of ['hrms_departments', 'hrms_teams', 'hrms_designations']) {
    const snap = await db.collection(col).get();
    console.log(`\n${col}: ${snap.size} doc(s)`);
    snap.forEach((d) => console.log(`  ${d.id}: ${JSON.stringify(d.data())}`));
  }

  console.log('\n--- users (name/department/designation) ---');
  const usersSnap = await db.collection('users').get();
  usersSnap.forEach((d) => {
    const u = d.data();
    console.log(`  users/${d.id}: name=${u.name} dept=${u.department} desig=${u.designation}`);
  });

  console.log('\n--- hrms_employees (overrides) ---');
  const empSnap = await db.collection('hrms_employees').get();
  empSnap.forEach((d) => {
    const e = d.data();
    console.log(`  hrms_employees/${d.id}: dept=${e.department} desig=${e.designation}`);
  });
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
