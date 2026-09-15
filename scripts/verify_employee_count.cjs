/**
 * scripts/verify_employee_count.cjs
 *
 * Read-only check: lists what EmployeeContext's fixed getEmployees() call
 * will now surface, by dumping users + hrms_employees post-cleanup, so we
 * can confirm the merge won't drop anyone before checking the live app.
 *
 * Usage: node scripts/verify_employee_count.cjs
 * Requires GOOGLE_APPLICATION_CREDENTIALS.
 */

'use strict';

const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

if (!getApps().length) {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) {
    console.error('Set GOOGLE_APPLICATION_CREDENTIALS first.');
    process.exit(1);
  }
  initializeApp({ credential: cert(require(keyPath)) });
}
const db = getFirestore();

const isExcluded = (d) => {
  const n = (d.name || '').toLowerCase();
  const em = (d.email || '').toLowerCase();
  return (
    n === 'seed admin' || n === 'rashad ahmed' || em.includes('rashad') ||
    d.role === 'admin' || em === 'ambritstrainninginstitute@gmail.com' ||
    em === 'ambritstraininghub@gmail.com'
  );
};

(async () => {
  const usersSnap = await db.collection('users').get();
  const hrmsSnap = await db.collection('hrms_employees').get();

  console.log(`users collection: ${usersSnap.size} docs`);
  console.log(`hrms_employees collection: ${hrmsSnap.size} docs\n`);

  console.log('=== users (excluding admin/owner) ===');
  usersSnap.forEach((doc) => {
    const d = doc.data();
    if (isExcluded(d)) { console.log(`  [EXCLUDED] ${d.name} (${d.email})`); return; }
    console.log(`  ${d.employeeId || '—'} | ${d.name} | hikvisionId=${d.hikvisionId || '—'} | ${d.email}`);
  });

  console.log('\n=== hrms_employees (overrides) ===');
  hrmsSnap.forEach((doc) => {
    const d = doc.data();
    console.log(`  docId=${doc.id} | employeeId=${d.employeeId || '—'} | ${d.name} | ${d.email || '—'}`);
  });
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
