/**
 * Loads backups/prod_export_for_demo.json (real users, hrms_employees,
 * attendance) into the LOCAL EMULATOR ONLY. Never touches production —
 * this connects via FIRESTORE_EMULATOR_HOST, not real credentials.
 *
 * Clears the seed script's FAKE employee docs (AMB-001..AMB-005, and every
 * seeded attendance date) first, so the real and fake staff never mix in the
 * same list. Keeps the seeded admin login (AMB-000 / admin@ambrits.test)
 * untouched so you can still sign in — it's excluded from the staff view by
 * role === 'admin' either way, same as it is in production.
 *
 * Usage: node scripts/import_prod_export_to_emulator.cjs
 * Requires the emulator running (npm run emulator).
 */
'use strict';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const fs = require('fs');
const path = require('path');

initializeApp({ projectId: 'ambrits-attendance' });
const db = getFirestore();

const FAKE_EMPLOYEE_IDS = ['AMB-001', 'AMB-002', 'AMB-003', 'AMB-004', 'AMB-005'];

(async () => {
  const dataPath = path.join(__dirname, '..', 'backups', 'prod_export_for_demo.json');
  if (!fs.existsSync(dataPath)) {
    console.error('Run scripts/export_prod_for_demo.cjs first (from your own terminal — it needs production access).');
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

  console.log('[import] Clearing seeded FAKE employee docs (keeping the admin login doc)...');
  for (const id of FAKE_EMPLOYEE_IDS) {
    await db.collection('users').doc(id).delete().catch(() => {});
    await db.collection('hrms_employees').doc(id).delete().catch(() => {});
  }
  // The seed script keys `users` by employeeId in some paths and by a
  // generated auth uid in others — sweep by employeeId field too, so a
  // stray doc under a different doc-id doesn't linger and double up the list.
  for (const col of ['users', 'hrms_employees']) {
    const snap = await db.collection(col).where('employeeId', 'in', FAKE_EMPLOYEE_IDS).get();
    for (const d of snap.docs) await d.ref.delete();
  }

  console.log('[import] Clearing all seeded attendance dates...');
  const attCol = await db.collection('attendance').listDocuments();
  for (const dateDoc of attCol) {
    const records = await dateDoc.collection('records').listDocuments();
    for (const r of records) await r.delete();
  }

  console.log(`[import] Writing real users (${data.users.length})...`);
  for (const u of data.users) {
    const { id, ...fields } = u;
    await db.collection('users').doc(id).set(fields);
  }

  console.log(`[import] Writing real hrms_employees (${data.hrms_employees.length})...`);
  for (const e of data.hrms_employees) {
    const { id, ...fields } = e;
    await db.collection('hrms_employees').doc(id).set(fields);
  }

  const dateKeys = Object.keys(data.attendance);
  console.log(`[import] Writing real attendance for ${dateKeys.length} date(s): ${dateKeys.join(', ')}`);
  for (const dateKey of dateKeys) {
    for (const rec of data.attendance[dateKey]) {
      const { id, ...fields } = rec;
      await db.collection('attendance').doc(dateKey).collection('records').doc(id).set(fields);
    }
  }

  console.log('\n[import] Done. The emulator now shows your real staff and real attendance, including today.');
  console.log('[import] Sign in with admin@ambrits.test / TestAdmin123! — the real users\' production UIDs');
  console.log('[import]   have no matching Auth account in this local emulator, so their own logins will NOT work');
  console.log('[import]   here; only the seeded admin account can view the imported data.');
  process.exit(0);
})().catch(err => {
  console.error('[import] FAILED:', err.message);
  process.exit(1);
});
